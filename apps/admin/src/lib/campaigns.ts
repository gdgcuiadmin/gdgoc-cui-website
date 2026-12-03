import {
  collection,
  doc,
  getDoc,
  increment,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  updateDoc,
  where,
  getDocs,
  writeBatch,
} from "firebase/firestore";
import type { Attachment, CampaignInput, Content, Recipient, Sender } from "@gdgoc/mail";
import { auth, db } from "./firebase";

export type CampaignStatus = "draft" | "sending" | "paused" | "completed";
export type RecipientStatus = "pending" | "sending" | "sent" | "failed";

/** The event certificate attached to every email, built for each recipient's name. */
export interface CampaignCertificate {
  id: string;
  event_title: string;
}

export interface Campaign {
  id: string;
  name: string;
  status: CampaignStatus;
  sender: Sender;
  content: Content;
  certificate?: CampaignCertificate;
  counts: { total: number; sent: number; failed: number };
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CampaignRecipient extends Recipient {
  status: RecipientStatus;
  attempts: number;
  error: string | null;
  message_id: string | null;
  sent_at: string | null;
  updated_at: string;
}

const campaignsCol = collection(db, "campaigns");
const recipientsCol = (campaignId: string) =>
  collection(db, "campaigns", campaignId, "recipients");
const now = () => new Date().toISOString();

// Firestore drops undefined fields only when told to; strip optional replyTo instead.
const cleanSender = (sender: Sender): Sender =>
  sender.replyTo ? sender : { name: sender.name, email: sender.email };

/** Creates the campaign and its recipients (keyed by email) in one batch. */
export async function createCampaign(
  input: CampaignInput,
  certificate?: CampaignCertificate,
): Promise<string> {
  const ref = doc(campaignsCol);
  const batch = writeBatch(db);
  const timestamp = now();
  batch.set(ref, {
    name: input.name,
    status: "draft",
    sender: cleanSender(input.sender),
    content: input.content,
    ...(certificate && { certificate }),
    counts: { total: input.recipients.length, sent: 0, failed: 0 },
    created_by: auth.currentUser?.email ?? "",
    created_at: timestamp,
    updated_at: timestamp,
  });
  for (const r of input.recipients) {
    batch.set(doc(recipientsCol(ref.id), r.email), {
      name: r.name,
      email: r.email,
      status: "pending",
      attempts: 0,
      error: null,
      message_id: null,
      sent_at: null,
      updated_at: timestamp,
    });
  }
  await batch.commit();
  return ref.id;
}

export function watchCampaigns(onChange: (campaigns: Campaign[]) => void) {
  return onSnapshot(query(campaignsCol, orderBy("created_at", "desc")), (snap) =>
    onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Campaign)),
  );
}

export function watchCampaign(id: string, onChange: (campaign: Campaign | null) => void) {
  return onSnapshot(doc(campaignsCol, id), (snap) =>
    onChange(snap.exists() ? ({ id: snap.id, ...snap.data() } as Campaign) : null),
  );
}

export function watchRecipients(
  campaignId: string,
  onChange: (recipients: CampaignRecipient[]) => void,
) {
  return onSnapshot(query(recipientsCol(campaignId), orderBy("email")), (snap) =>
    onChange(snap.docs.map((d) => d.data() as CampaignRecipient)),
  );
}

export const setCampaignStatus = (id: string, status: CampaignStatus) =>
  updateDoc(doc(campaignsCol, id), { status, updated_at: now() });

export async function pendingEmails(campaignId: string): Promise<string[]> {
  const snap = await getDocs(query(recipientsCol(campaignId), where("status", "==", "pending")));
  return snap.docs.map((d) => d.id).sort();
}

/**
 * Atomically moves a recipient from pending to sending so that two open tabs
 * never send to the same person. Returns the recipient, or null if already taken.
 */
export async function claimRecipient(campaignId: string, email: string) {
  const ref = doc(recipientsCol(campaignId), email);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists() || snap.data().status !== "pending") return null;
    const data = snap.data() as CampaignRecipient;
    tx.update(ref, { status: "sending", attempts: data.attempts + 1, updated_at: now() });
    return data;
  });
}

export async function recordResult(
  campaignId: string,
  email: string,
  result: { messageId: string } | { error: string },
) {
  const batch = writeBatch(db);
  const timestamp = now();
  const sent = "messageId" in result;
  batch.update(doc(recipientsCol(campaignId), email), {
    status: sent ? "sent" : "failed",
    message_id: sent ? result.messageId : null,
    error: sent ? null : result.error,
    sent_at: sent ? timestamp : null,
    updated_at: timestamp,
  });
  batch.update(doc(campaignsCol, campaignId), {
    [sent ? "counts.sent" : "counts.failed"]: increment(1),
    updated_at: timestamp,
  });
  await batch.commit();
}

/**
 * Puts failed recipients, and any left in "sending" by a closed tab, back to pending.
 * Only call while no tab is sending this campaign.
 */
export async function resetForRetry(campaignId: string): Promise<number> {
  const snap = await getDocs(
    query(recipientsCol(campaignId), where("status", "in", ["failed", "sending"])),
  );
  if (snap.empty) return 0;
  const batch = writeBatch(db);
  let failed = 0;
  snap.docs.forEach((d) => {
    if (d.data().status === "failed") failed++;
    batch.update(d.ref, { status: "pending", error: null, updated_at: now() });
  });
  batch.update(doc(campaignsCol, campaignId), {
    "counts.failed": increment(-failed),
    updated_at: now(),
  });
  await batch.commit();
  return snap.size;
}

export interface CertificateTemplate {
  eventTitle: string;
  templateBase64: string;
}

export async function loadCertificateTemplate(id: string): Promise<CertificateTemplate> {
  const snap = await getDoc(doc(db, "event_certificates", id));
  const data = snap.data();
  if (!data?.template_base64) throw new Error("The certificate for this campaign no longer exists");
  return { eventTitle: data.event_title, templateBase64: data.template_base64 };
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

/** Builds the same PDF the public certificates page downloads, ready to attach. */
export async function certificateAttachment(
  template: CertificateTemplate,
  name: string,
): Promise<Attachment> {
  // pdf-lib is large, so it loads only when a certificate is actually built.
  const { buildCertificatePdf, certificateFileName } = await import("@gdgoc/certificates");
  const pdf = await buildCertificatePdf(template.templateBase64, name, template.eventTitle);
  return {
    filename: certificateFileName(name),
    contentType: "application/pdf",
    contentBase64: toBase64(pdf),
  };
}

/** Calls the send API for one recipient. */
export async function sendOne(
  sender: Sender,
  content: Content,
  recipient: Recipient,
  attachment?: Attachment,
): Promise<{ messageId: string } | { error: string }> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) return { error: "Not signed in" };
  try {
    const res = await fetch("/api/send", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ sender: cleanSender(sender), content, recipient, attachment }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { error: body.error ?? `HTTP ${res.status}` };
    return { messageId: body.messageId };
  } catch (err) {
    return { error: (err as Error).message };
  }
}
