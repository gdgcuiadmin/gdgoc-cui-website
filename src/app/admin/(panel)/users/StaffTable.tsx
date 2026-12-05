"use client";

import { LogOut, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import ConfirmAction from "@/components/admin/ConfirmAction";
import DataTable, { type ColumnDef } from "@/components/admin/DataTable";
import { formatDateTime } from "@/components/admin/format";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/admin/ui/avatar";
import { Badge } from "@/components/admin/ui/badge";
import { Button } from "@/components/admin/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/admin/ui/select";
import { removeFromAllowlist, revokeSessions, setStaffRole } from "@/server/actions/users";
import type { StaffRow } from "@/server/queries/users";

function RoleSelect({ row, disabled }: { row: StaffRow; disabled: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  if (!row.role) return <Badge variant="outline">No access</Badge>;
  return (
    <Select
      value={row.role}
      disabled={disabled || pending}
      onValueChange={(role) =>
        startTransition(async () => {
          const result = await setStaffRole(row.email, role);
          if (result.ok)
            toast.success(`${row.email} is now ${role === "admin" ? "an admin" : "an editor"}.`);
          else toast.error(result.error);
          router.refresh();
        })
      }
    >
      <SelectTrigger size="sm" className="w-28" aria-label={`Role for ${row.email}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="editor">Editor</SelectItem>
        <SelectItem value="admin">Admin</SelectItem>
      </SelectContent>
    </Select>
  );
}

export default function StaffTable({ staff, myEmail }: { staff: StaffRow[]; myEmail: string }) {
  const columns: ColumnDef<StaffRow, unknown>[] = [
    {
      accessorKey: "email",
      header: "Person",
      cell: ({ row }) => (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar className="size-8">
            {row.original.image && <AvatarImage src={row.original.image} alt="" />}
            <AvatarFallback className="text-xs">
              {(row.original.name ?? row.original.email).slice(0, 1).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-medium">
              {row.original.name ?? row.original.email}
              {row.original.email === myEmail && (
                <span className="font-normal text-muted-foreground"> (you)</span>
              )}
            </p>
            {row.original.name && (
              <p className="truncate text-sm text-muted-foreground">{row.original.email}</p>
            )}
          </div>
        </div>
      ),
    },
    {
      id: "role",
      accessorFn: (r) => r.role ?? "",
      header: "Role",
      cell: ({ row }) => (
        <RoleSelect row={row.original} disabled={row.original.email === myEmail} />
      ),
    },
    {
      id: "lastSeen",
      accessorFn: (r) => r.lastSeen?.valueOf() ?? 0,
      header: "Last active",
      cell: ({ row }) => (
        <span className="text-sm whitespace-nowrap text-muted-foreground">
          {row.original.lastSeen
            ? formatDateTime(row.original.lastSeen)
            : row.original.userId
              ? "—"
              : "Hasn't signed in yet"}
        </span>
      ),
      meta: { className: "hidden md:table-cell" },
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      enableSorting: false,
      cell: ({ row }) => {
        const r = row.original;
        const isMe = r.email === myEmail;
        return (
          <div className="flex justify-end gap-1">
            {r.userId && r.activeSessions > 0 && (
              <ConfirmAction
                trigger={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Sign ${r.email} out everywhere`}
                  >
                    <LogOut />
                  </Button>
                }
                title={
                  isMe
                    ? "Sign out your other devices?"
                    : `Sign ${r.name ?? r.email} out everywhere?`
                }
                description={
                  <p>
                    {isMe
                      ? "This browser stays signed in."
                      : "They can sign in again while they're on the allowlist."}
                  </p>
                }
                confirmLabel="Sign out"
                success="Signed out."
                action={() => revokeSessions(r.userId!)}
              />
            )}
            {r.role && !isMe && (
              <ConfirmAction
                trigger={
                  <Button variant="ghost" size="icon-sm" aria-label={`Remove ${r.email}`}>
                    <Trash2 />
                  </Button>
                }
                title={`Remove ${r.email}?`}
                description={
                  <p>
                    They&rsquo;re signed out straight away and can&rsquo;t sign in again unless you
                    add them back.
                  </p>
                }
                confirmLabel="Remove"
                success="Removed."
                action={() => removeFromAllowlist(r.email)}
              />
            )}
          </div>
        );
      },
    },
  ];
  return (
    <DataTable
      columns={columns}
      data={staff}
      searchPlaceholder="Search people"
      empty="Nobody on the allowlist yet."
    />
  );
}
