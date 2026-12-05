"use client";

import ColorDot from "@/components/admin/ColorDot";
import DataTable, { type ColumnDef } from "@/components/admin/DataTable";
import { formatDay } from "@/components/admin/format";
import RowActions from "@/components/admin/RowActions";
import { Badge } from "@/components/admin/ui/badge";
import { deleteEvent } from "@/server/actions/content";
import type { EventRow } from "@/server/queries/content";

const STATUS_VARIANT = {
  upcoming: "default",
  completed: "secondary",
  cancelled: "outline",
} as const;

const columns: ColumnDef<EventRow, unknown>[] = [
  {
    accessorKey: "title",
    header: "Event",
    cell: ({ row }) => (
      <div className="flex min-w-0 items-center gap-3">
        <ColorDot color={row.original.color} />
        <div className="min-w-0">
          <p className="truncate font-medium">{row.original.title}</p>
          {row.original.location && (
            <p className="truncate text-sm text-muted-foreground">{row.original.location}</p>
          )}
        </div>
      </div>
    ),
  },
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ row }) => (
      <span className="whitespace-nowrap tabular-nums">{formatDay(row.original.date)}</span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <Badge variant={STATUS_VARIANT[row.original.status]} className="capitalize">
        {row.original.status}
      </Badge>
    ),
    meta: { className: "hidden sm:table-cell" },
  },
  {
    id: "tags",
    accessorFn: (row) => row.tags.join(" "),
    header: "Tags",
    enableSorting: false,
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">{row.original.tags.join(", ")}</span>
    ),
    meta: { className: "hidden lg:table-cell" },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    enableSorting: false,
    cell: ({ row }) => (
      <RowActions
        label={row.original.title}
        editHref={`/admin/events/${row.original.id}`}
        deleteTitle={`Delete “${row.original.title}”?`}
        deleteDescription={
          <>
            <p>It disappears from the site straight away.</p>
            <p>
              If this event has a certificate, the certificate and its attendee list are deleted
              too. Gallery photos from it stay, without the event label.
            </p>
          </>
        }
        onDelete={() => deleteEvent(row.original.id)}
      />
    ),
  },
];

export default function EventsTable({ events }: { events: EventRow[] }) {
  return (
    <DataTable
      columns={columns}
      data={events}
      searchPlaceholder="Search events"
      empty="No events yet. Add the first one."
    />
  );
}
