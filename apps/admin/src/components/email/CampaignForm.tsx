import React, { useMemo, useState } from "react";
import { ArrowLeft, FlaskConical, Save, Upload } from "lucide-react";
import toast from "react-hot-toast";
import * as v from "valibot";
import * as XLSX from "xlsx";
import {
  CampaignInputSchema,
  ContentSchema,
  DEFAULT_SENDER,
  MAX_RECIPIENTS,
  PLACEHOLDERS,
  formatIssues,
  parseRecipientRows,
  parseRecipientText,
  renderContent,
  SenderSchema,
  type ParsedRecipients,
} from "@gdgoc/mail";
import { auth } from "../../lib/firebase";
import { certificateAttachment, createCampaign, sendOne } from "../../lib/campaigns";
import { useCertificates } from "../../hooks/CertificationsManagerHooks";

interface Props {
  onCancel: () => void;
  onCreated: (id: string) => void;
}

const inputClass =
  "w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-google-blue focus:border-transparent";
const EMPTY: ParsedRecipients = { recipients: [], rejected: [] };
const SOURCES = {
  file: "Upload file",
  paste: "Paste list",
  certificate: "Certificate attendees",
} as const;
type Source = keyof typeof SOURCES;

const Field: React.FC<{ label: string; hint?: string; children: React.ReactNode }> = ({
  label,
  hint,
  children,
}) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
    {hint && <p className="text-xs text-gray-400 mb-2">{hint}</p>}
    {children}
  </div>
);

const CampaignForm: React.FC<Props> = ({ onCancel, onCreated }) => {
  const [name, setName] = useState("");
  const [senderName, setSenderName] = useState<string>(DEFAULT_SENDER.name);
  const [senderEmail, setSenderEmail] = useState<string>(DEFAULT_SENDER.email);
  const [replyTo, setReplyTo] = useState("");
  const [source, setSource] = useState<Source>("file");
  const [certificateId, setCertificateId] = useState("");
  const [previewEmail, setPreviewEmail] = useState("");
  const [fileName, setFileName] = useState("");
  const [pasted, setPasted] = useState("");
  const [fromFile, setFromFile] = useState<ParsedRecipients>(EMPTY);
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const { data: certificates } = useCertificates();
  const certificate =
    source === "certificate" ? certificates?.find((c) => c.id === certificateId) : undefined;

  const parsed = useMemo(() => {
    if (source === "file") return fromFile;
    if (source === "paste") return parseRecipientText(pasted);
    return certificate
      ? parseRecipientRows(certificate.attendees.map(({ name, email }) => ({ name, email })))
      : EMPTY;
  }, [source, fromFile, pasted, certificate]);
  // The previewed recipient; falls back to the first when the pick is no longer in the list.
  const sample = parsed.recipients.find((r) => r.email === previewEmail) ?? parsed.recipients[0];

  const input = {
    name,
    sender: { name: senderName, email: senderEmail, replyTo: replyTo.trim() || undefined },
    content: { subject, text },
    recipients: parsed.recipients,
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    file
      .arrayBuffer()
      .then((buf) => {
        const workbook = XLSX.read(new Uint8Array(buf), { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const result = parseRecipientRows(XLSX.utils.sheet_to_json(sheet));
        setFromFile(result);
        toast.success(`${result.recipients.length} recipients loaded`);
      })
      .catch((err: Error) => {
        setFromFile(EMPTY);
        toast.error(err.message || "Could not read the file");
      });
  };

  const handleTest = async () => {
    const sender = v.safeParse(SenderSchema, input.sender);
    const content = v.safeParse(ContentSchema, input.content);
    if (!sender.success || !content.success) {
      return setErrors(formatIssues([...(sender.issues ?? []), ...(content.issues ?? [])]));
    }
    const me = auth.currentUser?.email;
    if (!me) return toast.error("Your account has no email address");

    setErrors([]);
    setTesting(true);
    const name = sample?.name ?? "Test Recipient";
    let res: Awaited<ReturnType<typeof sendOne>>;
    try {
      // The test carries the previewed recipient's certificate, so any attendee's can be checked.
      const attachment = certificate
        ? await certificateAttachment(
            { eventTitle: certificate.event_title, templateBase64: certificate.template_base64 },
            name,
          )
        : undefined;
      res = await sendOne(
        sender.output,
        { ...content.output, subject: `[Test] ${content.output.subject}` },
        { name, email: me },
        attachment,
      );
    } catch (err) {
      res = { error: `Could not build certificate: ${(err as Error).message}` };
    }
    setTesting(false);
    if ("error" in res) toast.error(`Test failed: ${res.error}`);
    else toast.success(`Test sent to ${me} as ${name}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = v.safeParse(CampaignInputSchema, input);
    if (!result.success) return setErrors(formatIssues(result.issues));
    setErrors([]);
    setSaving(true);
    try {
      onCreated(
        await createCampaign(
          result.output,
          certificate && { id: certificate.id, event_title: certificate.event_title },
        ),
      );
      toast.success("Campaign saved");
    } catch (err) {
      console.error(err);
      toast.error("Failed to save campaign");
      setSaving(false);
    }
  };

  const preview = sample ? renderContent({ subject, text }, sample) : null;

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-8">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onCancel} className="text-gray-500 hover:text-gray-800">
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-2xl font-google-sans font-bold text-gray-900">New campaign</h2>
      </div>

      <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <Field label="Campaign name" hint="Only visible in the admin panel.">
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Sender name">
            <input className={inputClass} value={senderName} onChange={(e) => setSenderName(e.target.value)} />
          </Field>
          <Field label="Sender email">
            <input className={inputClass} value={senderEmail} onChange={(e) => setSenderEmail(e.target.value)} />
          </Field>
        </div>
        <p className="text-xs text-gray-400">
          Gmail sends from the account the server signs in with. A different sender email only works if
          it is a verified &quot;Send mail as&quot; alias of that account.
        </p>
        <Field label="Reply-to (optional)">
          <input className={inputClass} value={replyTo} onChange={(e) => setReplyTo(e.target.value)} />
        </Field>
      </section>

      <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">Recipients</h3>
          <div className="flex rounded-lg border border-gray-200 text-sm overflow-hidden">
            {(Object.keys(SOURCES) as Source[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSource(s)}
                className={`px-3 py-1.5 ${source === s ? "bg-google-blue text-white" : "text-gray-600"}`}
              >
                {SOURCES[s]}
              </button>
            ))}
          </div>
        </div>

        {source === "certificate" ? (
          <div className="space-y-2">
            <select
              className={inputClass}
              value={certificateId}
              onChange={(e) => setCertificateId(e.target.value)}
            >
              <option value="">{certificates ? "Pick an event" : "Loading certificates..."}</option>
              {certificates?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.event_title} ({c.attendees.length} attendees)
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-400">
              Every attendee gets their certificate as a PDF attachment, with their name on it. It is the
              same file the public certificates page downloads.
            </p>
          </div>
        ) : source === "file" ? (
          <label className="flex items-center justify-center w-full h-24 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-google-blue transition-colors bg-gray-50">
            <div className="text-center">
              <Upload className="mx-auto text-gray-400 mb-1" size={20} />
              <span className="text-sm text-gray-500">
                {fileName || "Upload .xlsx, .xls or .csv with name and email columns"}
              </span>
            </div>
            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFile} className="hidden" />
          </label>
        ) : (
          <textarea
            rows={6}
            className={`${inputClass} font-mono text-sm`}
            placeholder={"Jane Doe, jane@example.com\nJohn Doe <john@example.com>"}
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
          />
        )}

        <p className="text-sm text-gray-600">
          {parsed.recipients.length} valid
          {parsed.rejected.length > 0 && `, ${parsed.rejected.length} rejected`}
          <span className="text-gray-400"> (max {MAX_RECIPIENTS})</span>
        </p>
        {parsed.rejected.length > 0 && (
          <ul className="text-xs text-red-600 space-y-0.5 max-h-28 overflow-y-auto">
            {parsed.rejected.map((r) => (
              <li key={r.row}>
                Row {r.row} ({r.value || "empty"}): {r.reason}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h3 className="font-semibold text-gray-900">Message</h3>
        <p className="text-xs text-gray-400">
          Plain text. Placeholders: {PLACEHOLDERS.map((p) => `{{${p}}}`).join(", ")}
        </p>
        <Field label="Subject">
          <input className={inputClass} value={subject} onChange={(e) => setSubject(e.target.value)} />
        </Field>
        <Field label="Body">
          <textarea
            rows={12}
            className={`${inputClass} font-mono text-sm`}
            placeholder={"Hi {{name}},\n\n..."}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
        {preview && (
          <div className="rounded-lg bg-gray-50 border border-gray-200 p-4 text-sm">
            <div className="flex items-center gap-2 mb-3 text-xs text-gray-400">
              <label htmlFor="preview-recipient" className="shrink-0">
                Preview for
              </label>
              <select
                id="preview-recipient"
                className="min-w-0 border border-gray-300 rounded-md bg-white px-2 py-1 text-gray-700"
                value={sample.email}
                onChange={(e) => setPreviewEmail(e.target.value)}
              >
                {parsed.recipients.map((r) => (
                  <option key={r.email} value={r.email}>
                    {r.name} &lt;{r.email}&gt;
                  </option>
                ))}
              </select>
            </div>
            <p className="font-medium text-gray-900 mb-2">{preview.subject || "(no subject)"}</p>
            <pre className="whitespace-pre-wrap font-sans text-gray-700">{preview.text}</pre>
            {certificate && (
              <p className="text-xs text-gray-500 mt-3 pt-3 border-t border-gray-200">
                Attached: {certificate.event_title} certificate for {sample.name} (PDF)
              </p>
            )}
          </div>
        )}
      </section>

      {errors.length > 0 && (
        <ul className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700 space-y-1">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={handleTest}
          disabled={testing}
          className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 flex items-center gap-2 hover:bg-gray-50 disabled:opacity-50"
        >
          <FlaskConical size={16} />
          {testing ? "Sending test..." : "Send test to me"}
        </button>
        <button
          type="submit"
          disabled={saving}
          className="bg-google-blue text-white px-6 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-600 disabled:opacity-50"
        >
          <Save size={16} />
          {saving ? "Saving..." : "Save campaign"}
        </button>
      </div>
    </form>
  );
};

export default CampaignForm;
