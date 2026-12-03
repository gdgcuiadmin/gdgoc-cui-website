// The local staff accounts `pnpm db:seed` creates. With APP_ENV=dev the login page fills them in.
export const DEV_PASSWORD = "dev-password";

export const DEV_ACCOUNTS = [
  { email: "dev-admin@example.com", name: "Dev Admin", role: "admin" },
  { email: "dev-editor@example.com", name: "Dev Editor", role: "editor" },
] as const;

export type DevAccount = (typeof DEV_ACCOUNTS)[number];
