import type { Metadata } from "next";

import PageHeader from "@/components/admin/PageHeader";
import { listStaff } from "@/server/queries/users";
import { requirePageRole } from "@/server/session";

import AddStaffForm from "./AddStaffForm";
import StaffTable from "./StaffTable";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const me = await requirePageRole("admin");
  const staff = await listStaff();
  return (
    <>
      <PageHeader
        title="Users"
        description="Only emails on this list can sign in. Editors manage content; admins can also manage this list."
      />
      <AddStaffForm />
      <StaffTable staff={staff} myEmail={me.user.email.toLowerCase()} />
    </>
  );
}
