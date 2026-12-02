import React, { useEffect, useState } from "react";
import { Mail, Plus } from "lucide-react";
import { watchCampaigns, type Campaign } from "../lib/campaigns";
import CampaignForm from "./email/CampaignForm";
import CampaignDetail from "./email/CampaignDetail";
import StatusBadge from "./email/StatusBadge";

type View = { kind: "list" } | { kind: "new" } | { kind: "detail"; id: string };

const EmailManager: React.FC = () => {
  const [view, setView] = useState<View>({ kind: "list" });
  const [campaigns, setCampaigns] = useState<Campaign[] | null>(null);

  useEffect(() => watchCampaigns(setCampaigns), []);

  if (view.kind === "new") {
    return (
      <CampaignForm
        onCancel={() => setView({ kind: "list" })}
        onCreated={(id) => setView({ kind: "detail", id })}
      />
    );
  }
  if (view.kind === "detail") {
    return <CampaignDetail id={view.id} onBack={() => setView({ kind: "list" })} />;
  }

  return (
    <div>
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-google-sans font-bold text-gray-900">Email campaigns</h2>
        <button
          onClick={() => setView({ kind: "new" })}
          className="bg-google-blue text-white px-4 py-2 rounded-lg flex items-center space-x-2 shadow-lg hover:bg-blue-600 transition-colors"
        >
          <Plus size={20} />
          <span>New campaign</span>
        </button>
      </div>

      <div className="mt-6 grid gap-4">
        {campaigns === null ? (
          <div className="flex items-center justify-center h-64">
            <div className="loading-spinner"></div>
          </div>
        ) : campaigns.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <Mail className="mx-auto text-gray-300 mb-4" size={48} />
            <p className="text-gray-500">No campaigns yet</p>
          </div>
        ) : (
          campaigns.map((c) => (
            <button
              key={c.id}
              onClick={() => setView({ kind: "detail", id: c.id })}
              className="text-left bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:border-google-blue transition-colors"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold text-gray-900 truncate">{c.name}</h3>
                  <p className="text-sm text-gray-500 truncate">{c.content.subject}</p>
                </div>
                <StatusBadge status={c.status} />
              </div>
              <p className="text-sm text-gray-500 mt-3">
                {c.counts.sent}/{c.counts.total} sent
                {c.counts.failed > 0 && `, ${c.counts.failed} failed`} ·{" "}
                {new Date(c.created_at).toLocaleString()} · {c.created_by}
              </p>
            </button>
          ))
        )}
      </div>
    </div>
  );
};

export default EmailManager;
