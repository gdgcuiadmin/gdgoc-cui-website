import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";

// "content" covers events, team, gallery, resources, certificates and email campaigns.
// "staff" covers the allowlist; Better Auth's own "user"/"session" statements cover user management.
const statement = {
  ...defaultStatements,
  content: ["write"],
  staff: ["manage"],
} as const;

export const ac = createAccessControl(statement);

export const editor = ac.newRole({ content: ["write"] });

export const admin = ac.newRole({ ...adminAc.statements, content: ["write"], staff: ["manage"] });

export const roles = { admin, editor };

export type StaffRole = keyof typeof roles;

export const STAFF_ROLES = ["admin", "editor"] as const satisfies readonly StaffRole[];

export const isStaffRole = (value: unknown): value is StaffRole =>
  value === "admin" || value === "editor";
