"use client";

import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/admin/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/admin/ui/dropdown-menu";
import type { ActionResult } from "@/lib/admin/action-result";

import ConfirmAction from "./ConfirmAction";

// Edit link plus a confirmed delete, for the last column of a list.
export default function RowActions({
  label,
  editHref,
  deleteTitle,
  deleteDescription,
  onDelete,
  children,
}: {
  label: string;
  editHref: string;
  deleteTitle: string;
  deleteDescription: React.ReactNode;
  onDelete: () => Promise<ActionResult<unknown>>;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex justify-end gap-1">
      <Button asChild variant="ghost" size="icon-sm">
        <Link href={editHref} aria-label={`Edit ${label}`}>
          <Pencil />
        </Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`More actions for ${label}`}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {children}
          {children && <DropdownMenuSeparator />}
          <ConfirmAction
            trigger={
              <DropdownMenuItem variant="destructive" onSelect={(e) => e.preventDefault()}>
                <Trash2 /> Delete
              </DropdownMenuItem>
            }
            title={deleteTitle}
            description={deleteDescription}
            success="Deleted."
            action={onDelete}
          />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
