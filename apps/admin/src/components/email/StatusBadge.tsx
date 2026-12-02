import React from "react";
import type { CampaignStatus, RecipientStatus } from "../../lib/campaigns";

const COLORS: Record<CampaignStatus | RecipientStatus, string> = {
  draft: "bg-gray-100 text-gray-600",
  pending: "bg-gray-100 text-gray-600",
  sending: "bg-blue-100 text-blue-700",
  paused: "bg-amber-100 text-amber-700",
  sent: "bg-green-100 text-green-700",
  completed: "bg-green-100 text-green-700",
  failed: "bg-red-100 text-red-700",
};

const StatusBadge: React.FC<{ status: CampaignStatus | RecipientStatus }> = ({ status }) => (
  <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${COLORS[status]}`}>
    {status}
  </span>
);

export default StatusBadge;
