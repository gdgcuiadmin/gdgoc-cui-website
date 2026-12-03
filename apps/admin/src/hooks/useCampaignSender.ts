import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  certificateAttachment,
  claimRecipient,
  loadCertificateTemplate,
  pendingEmails,
  recordResult,
  sendOne,
  setCampaignStatus,
  type Campaign,
  type CertificateTemplate,
} from "../lib/campaigns";

const DELAY_MS = 1000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Sends a campaign from this tab: one API call per recipient, 1s apart.
 * Progress lives in Firestore, so closing the tab and resuming later is safe.
 * A certificate campaign builds each recipient's PDF here and attaches it.
 */
export function useCampaignSender(campaign: Campaign | null) {
  const [running, setRunning] = useState(false);
  const stopRef = useRef(false);

  useEffect(() => {
    if (!running) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [running]);

  // Stop the loop when leaving the page.
  useEffect(() => () => void (stopRef.current = true), []);

  const start = useCallback(async () => {
    if (!campaign || running) return;
    stopRef.current = false;
    setRunning(true);
    try {
      let template: CertificateTemplate | null = null;
      if (campaign.certificate) {
        try {
          template = await loadCertificateTemplate(campaign.certificate.id);
        } catch (err) {
          toast.error((err as Error).message);
          return;
        }
      }
      await setCampaignStatus(campaign.id, "sending");
      for (const email of await pendingEmails(campaign.id)) {
        if (stopRef.current) break;
        const recipient = await claimRecipient(campaign.id, email);
        if (!recipient) continue; // another tab took it
        const to = { name: recipient.name, email: recipient.email };
        let result: Awaited<ReturnType<typeof sendOne>>;
        try {
          const attachment = template ? await certificateAttachment(template, to.name) : undefined;
          result = await sendOne(campaign.sender, campaign.content, to, attachment);
        } catch (err) {
          result = { error: `Could not build certificate: ${(err as Error).message}` };
        }
        await recordResult(campaign.id, email, result);
        if (!stopRef.current) await sleep(DELAY_MS);
      }
      await setCampaignStatus(campaign.id, stopRef.current ? "paused" : "completed");
    } finally {
      setRunning(false);
    }
  }, [campaign, running]);

  const pause = useCallback(() => {
    stopRef.current = true;
  }, []);

  return { running, start, pause };
}
