"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import ConfirmAction from "@/components/admin/ConfirmAction";
import DataTable, { type ColumnDef } from "@/components/admin/DataTable";
import FormSection from "@/components/admin/FormSection";
import ImageField from "@/components/admin/ImageField";
import PeopleImport, { type Person } from "@/components/admin/PeopleImport";
import { Button } from "@/components/admin/ui/button";
import { addAttendees, removeAttendees, replaceTemplate } from "@/server/actions/certificates";
import type { CertificateDetail as Detail } from "@/server/queries/certificates";

type Row = Detail["attendees"][number];

function AddAttendees({ certificateId }: { certificateId: string }) {
  const router = useRouter();
  const [attendees, setAttendees] = useState<Person[]>([]);
  const [key, setKey] = useState(0);
  const [pending, startTransition] = useTransition();
  const save = () =>
    startTransition(async () => {
      const result = await addAttendees(certificateId, attendees);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(
        `${result.data.added} added${result.data.skipped ? `, ${result.data.skipped} were already on the list` : ""}.`,
      );
      setAttendees([]);
      setKey((k) => k + 1);
      router.refresh();
    });
  return (
    <div className="space-y-3">
      <PeopleImport key={key} onChange={setAttendees} />
      {attendees.length > 0 && (
        <Button type="button" onClick={save} disabled={pending}>
          {pending ? "Adding…" : `Add ${attendees.length} attendees`}
        </Button>
      )}
    </div>
  );
}

function Template({ certificateId, url }: { certificateId: string; url: string }) {
  const router = useRouter();
  const [value, setValue] = useState(url);
  const [pending, startTransition] = useTransition();
  const save = () =>
    startTransition(async () => {
      const result = await replaceTemplate(certificateId, value);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Template replaced.");
      router.refresh();
    });
  return (
    <div className="space-y-3">
      <ImageField
        target="certificates"
        accept="image/png,image/jpeg"
        aspect="aspect-[1.414/1]"
        value={value}
        onChange={setValue}
      />
      {value !== url && value && (
        <Button type="button" onClick={save} disabled={pending}>
          {pending ? "Saving…" : "Use this template"}
        </Button>
      )}
    </div>
  );
}

export default function CertificateDetail({ certificate }: { certificate: Detail }) {
  const columns: ColumnDef<Row, unknown>[] = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => <span className="text-muted-foreground">{row.original.email}</span>,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <ConfirmAction
            trigger={
              <Button variant="ghost" size="icon-sm" aria-label={`Remove ${row.original.name}`}>
                <Trash2 />
              </Button>
            }
            title={`Remove ${row.original.name}?`}
            description={<p>They won&rsquo;t be able to download this certificate any more.</p>}
            confirmLabel="Remove"
            success="Removed."
            action={() => removeAttendees(certificate.id, [row.original.id])}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="mt-10">
      <FormSection
        title="Attendees"
        description="Everyone here can download the certificate with their email."
      >
        <DataTable
          columns={columns}
          data={certificate.attendees}
          searchPlaceholder="Search by name or email"
          empty="No attendees yet. Import a list below."
        />
      </FormSection>
      <FormSection
        title="Add attendees"
        description="Import another list. People already on it are skipped."
      >
        <AddAttendees certificateId={certificate.id} />
      </FormSection>
      <FormSection
        title="Template"
        description="Replacing it changes the PDF for everyone from now on."
      >
        <Template certificateId={certificate.id} url={certificate.templateUrl} />
      </FormSection>
    </div>
  );
}
