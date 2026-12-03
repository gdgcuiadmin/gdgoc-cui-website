import React, { useEffect, useState } from "react";
import { ArrowLeft, Pause, Play, RotateCcw } from "lucide-react";
import toast from "react-hot-toast";
import {
  resetForRetry,
  watchCampaign,
  watchRecipients,
  type Campaign,
  type CampaignRecipient,
  type RecipientStatus,
} from "../../lib/campaigns";
import { useCampaignSender } from "../../hooks/useCampaignSender";
import StatusBadge from "./StatusBadge";

interface Props {
  id: string;
  onBack: () => void;
}

const FILTERS: (RecipientStatus | "all")[] = ["all", "pending", "sending", "sent", "failed"];

const CampaignDetail: React.FC<Props> = ({ id, onBack }) => {
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [recipients, setRecipients] = useState<CampaignRecipient[]>([]);
  const [filter, setFilter] = useState<RecipientStatus | "all">("all");
  const { running, start, pause } = useCampaignSender(campaign);

  useEffect(() => watchCampaign(id, setCampaign), [id]);
  useEffect(() => watchRecipients(id, setRecipients), [id]);

  if (!campaign) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  const { total, sent, failed } = campaign.counts;
  const pending = recipients.filter((r) => r.status === "pending").length;
  const stuck = recipients.filter((r) => r.status === "sending").length;
  const visible = filter === "all" ? recipients : recipients.filter((r) => r.status === filter);

  const handleRetry = async () => {
    const count = await resetForRetry(id);
    toast.success(`${count} recipients queued again`);
  };

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <button onClick={onBack} disabled={running} className="text-gray-500 hover:text-gray-800 disabled:opacity-30">
            <ArrowLeft size={20} />
          </button>
          <h2 className="text-2xl font-google-sans font-bold text-gray-900">{campaign.name}</h2>
          <StatusBadge status={campaign.status} />
        </div>
        <div className="flex gap-3">
          {running ? (
            <button onClick={pause} className="px-4 py-2 rounded-lg border border-gray-300 flex items-center gap-2 hover:bg-gray-50">
              <Pause size={16} /> Pause
            </button>
          ) : (
            <>
              {(failed > 0 || stuck > 0) && (
                <button onClick={handleRetry} className="px-4 py-2 rounded-lg border border-gray-300 flex items-center gap-2 hover:bg-gray-50">
                  <RotateCcw size={16} /> Retry {failed + stuck}
                </button>
              )}
              {pending > 0 && (
                <button onClick={start} className="bg-google-blue text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-600">
                  <Play size={16} /> {sent + failed > 0 ? "Resume" : "Start sending"}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {running && (
        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2">
          Sending from this tab. Keep it open; pausing or closing it is safe and you can resume later.
        </p>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-3">
        <div className="flex justify-between text-sm text-gray-600">
          <span>
            {sent} sent, {failed} failed, {total - sent - failed} remaining
          </span>
          <span>{total} total</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden flex">
          <div className="bg-google-green" style={{ width: `${(sent / total) * 100}%` }} />
          <div className="bg-google-red" style={{ width: `${(failed / total) * 100}%` }} />
        </div>
        <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-1 text-sm pt-2">
          <dt className="text-gray-400">From</dt>
          <dd className="text-gray-700">
            {campaign.sender.name} &lt;{campaign.sender.email}&gt;
          </dd>
          {campaign.sender.replyTo && (
            <>
              <dt className="text-gray-400">Reply-to</dt>
              <dd className="text-gray-700">{campaign.sender.replyTo}</dd>
            </>
          )}
          <dt className="text-gray-400">Subject</dt>
          <dd className="text-gray-700">{campaign.content.subject}</dd>
          {campaign.certificate && (
            <>
              <dt className="text-gray-400">Attachment</dt>
              <dd className="text-gray-700">{campaign.certificate.event_title} certificate, per recipient</dd>
            </>
          )}
        </dl>
        <pre className="whitespace-pre-wrap font-sans text-sm text-gray-700 bg-gray-50 rounded-lg p-4 max-h-60 overflow-y-auto">
          {campaign.content.text}
        </pre>
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex gap-2 p-4 border-b border-gray-200 text-sm flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded-full capitalize ${filter === f ? "bg-google-blue text-white" : "bg-gray-100 text-gray-600"}`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-gray-400">
              <tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Email</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Error</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.email} className="border-t border-gray-100">
                  <td className="px-4 py-2 text-gray-900">{r.name}</td>
                  <td className="px-4 py-2 text-gray-600">{r.email}</td>
                  <td className="px-4 py-2">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-2 text-red-600 text-xs">{r.error}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default CampaignDetail;
