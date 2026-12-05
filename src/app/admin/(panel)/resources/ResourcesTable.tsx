"use client";

import DataTable, { type ColumnDef } from "@/components/admin/DataTable";
import RowActions from "@/components/admin/RowActions";
import { deleteResource } from "@/server/actions/content";
import type { ResourceRow } from "@/server/queries/content";

const columns: ColumnDef<ResourceRow, unknown>[] = [
  {
    accessorKey: "name",
    header: "Resource",
    cell: ({ row }) => (
      <div className="min-w-0">
        <p className="truncate font-medium">{row.original.name}</p>
        <a
          href={row.original.url}
          target="_blank"
          rel="noreferrer"
          className="block max-w-[32ch] truncate text-sm text-muted-foreground hover:underline"
        >
          {row.original.url.replace(/^https?:\/\//, "")}
        </a>
      </div>
    ),
  },
  { accessorKey: "category", header: "Category" },
  {
    accessorKey: "orderIndex",
    header: "Order",
    cell: ({ row }) => <span className="tabular-nums">{row.original.orderIndex}</span>,
    meta: { className: "hidden sm:table-cell" },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    enableSorting: false,
    cell: ({ row }) => (
      <RowActions
        label={row.original.name}
        editHref={`/admin/resources/${row.original.id}`}
        deleteTitle={`Delete “${row.original.name}”?`}
        deleteDescription={<p>It disappears from the resources section straight away.</p>}
        onDelete={() => deleteResource(row.original.id)}
      />
    ),
  },
];

export default function ResourcesTable({ resources }: { resources: ResourceRow[] }) {
  return (
    <DataTable
      columns={columns}
      data={resources}
      searchPlaceholder="Search resources"
      empty="No resources yet."
    />
  );
}
