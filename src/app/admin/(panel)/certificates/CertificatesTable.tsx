"use client";

import DataTable, { type ColumnDef } from "@/components/admin/DataTable";
import { formatDay } from "@/components/admin/format";
import RowActions from "@/components/admin/RowActions";
import { deleteCertificate } from "@/server/actions/certificates";
import type { CertificateRow } from "@/server/queries/certificates";

const columns: ColumnDef<CertificateRow, unknown>[] = [
  {
    accessorKey: "eventTitle",
    header: "Event",
    cell: ({ row }) => <span className="font-medium">{row.original.eventTitle}</span>,
  },
  {
    accessorKey: "eventDate",
    header: "Date",
    cell: ({ row }) => (
      <span className="whitespace-nowrap tabular-nums">{formatDay(row.original.eventDate)}</span>
    ),
    meta: { className: "hidden sm:table-cell" },
  },
  {
    accessorKey: "attendees",
    header: "Attendees",
    cell: ({ row }) => <span className="tabular-nums">{row.original.attendees}</span>,
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    enableSorting: false,
    cell: ({ row }) => (
      <RowActions
        label={row.original.eventTitle}
        editHref={`/admin/certificates/${row.original.id}`}
        deleteTitle={`Delete the certificate for “${row.original.eventTitle}”?`}
        deleteDescription={
          <p>
            The attendee list is deleted with it, and the event disappears from /certificates. The
            event itself stays.
          </p>
        }
        onDelete={() => deleteCertificate(row.original.id)}
      />
    ),
  },
];

export default function CertificatesTable({ certificates }: { certificates: CertificateRow[] }) {
  return (
    <DataTable
      columns={columns}
      data={certificates}
      searchPlaceholder="Search certificates"
      empty="No certificates yet. Mark an event as completed, then add its certificate."
    />
  );
}
