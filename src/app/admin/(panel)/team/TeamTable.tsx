"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";

import DataTable, { type ColumnDef } from "@/components/admin/DataTable";
import RowActions from "@/components/admin/RowActions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/admin/ui/avatar";
import { Badge } from "@/components/admin/ui/badge";
import { Switch } from "@/components/admin/ui/switch";
import { sizedImage } from "@/lib/images";
import { deleteMember, setMemberActive } from "@/server/actions/content";
import type { MemberRow } from "@/server/queries/content";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

function ActiveSwitch({ member }: { member: MemberRow }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [active, setActive] = useOptimistic(member.active);
  return (
    <Switch
      checked={active}
      disabled={pending}
      aria-label={`Show ${member.name} on the site`}
      onCheckedChange={(next) =>
        startTransition(async () => {
          setActive(next);
          const result = await setMemberActive(member.id, next);
          if (!result.ok) toast.error(result.error);
          router.refresh();
        })
      }
    />
  );
}

const columns: ColumnDef<MemberRow, unknown>[] = [
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }) => (
      <div className="flex min-w-0 items-center gap-3">
        <Avatar className="size-9">
          {row.original.imageUrl && (
            <AvatarImage src={sizedImage(row.original.imageUrl, 96)} alt="" />
          )}
          <AvatarFallback className="text-xs">{initials(row.original.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="flex items-center gap-2 truncate font-medium">
            {row.original.name}
            {row.original.isLead && <Badge>Lead</Badge>}
          </p>
          <p className="truncate text-sm text-muted-foreground">{row.original.position}</p>
        </div>
      </div>
    ),
  },
  { accessorKey: "department", header: "Department", meta: { className: "hidden md:table-cell" } },
  {
    accessorKey: "orderIndex",
    header: "Order",
    cell: ({ row }) => <span className="tabular-nums">{row.original.orderIndex}</span>,
    meta: { className: "hidden sm:table-cell" },
  },
  {
    accessorKey: "active",
    header: "On site",
    cell: ({ row }) => <ActiveSwitch member={row.original} />,
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    enableSorting: false,
    cell: ({ row }) => (
      <RowActions
        label={row.original.name}
        editHref={`/admin/team/${row.original.id}`}
        deleteTitle={`Delete ${row.original.name}?`}
        deleteDescription={
          row.original.isLead ? (
            <p>
              They&rsquo;re the team lead. Until you mark someone else as lead, /team shows no lead
              section.
            </p>
          ) : (
            <p>To hide them without deleting, switch off &ldquo;On site&rdquo; instead.</p>
          )
        }
        onDelete={() => deleteMember(row.original.id)}
      />
    ),
  },
];

export default function TeamTable({ members }: { members: MemberRow[] }) {
  return (
    <DataTable
      columns={columns}
      data={members}
      searchPlaceholder="Search the team"
      empty="No team members yet."
    />
  );
}
