"use client";

import Link from "next/link";

import DataTable, { type ColumnDef } from "@/components/admin/DataTable";
import { formatDateTime } from "@/components/admin/format";
import StatusBadge from "@/components/admin/StatusBadge";
import type { CampaignListRow } from "@/server/queries/campaigns";

const columns: ColumnDef<CampaignListRow, unknown>[] = [
  {
    accessorKey: "name",
    header: "Campaign",
    cell: ({ row }) => (
      <Link href={`/admin/email/${row.original.id}`} className="block min-w-0 hover:underline">
        <span className="block truncate font-medium">{row.original.name}</span>
        <span className="block truncate text-sm text-muted-foreground">{row.original.subject}</span>
      </Link>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    id: "progress",
    accessorFn: (r) => r.sentCount / Math.max(r.totalCount, 1),
    header: "Sent",
    cell: ({ row }) => (
      <span className="whitespace-nowrap tabular-nums">
        {row.original.sentCount} / {row.original.totalCount}
        {row.original.failedCount > 0 && (
          <span className="text-destructive"> · {row.original.failedCount} failed</span>
        )}
      </span>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Created",
    cell: ({ row }) => (
      <span className="text-sm whitespace-nowrap text-muted-foreground">
        {formatDateTime(row.original.createdAt)}
      </span>
    ),
    meta: { className: "hidden md:table-cell" },
  },
];

export default function CampaignsTable({ campaigns }: { campaigns: CampaignListRow[] }) {
  return (
    <DataTable
      columns={columns}
      data={campaigns}
      searchPlaceholder="Search campaigns"
      empty="No campaigns yet."
    />
  );
}
