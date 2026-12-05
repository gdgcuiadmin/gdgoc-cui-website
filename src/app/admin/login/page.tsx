import type { Metadata } from "next";
import { redirect } from "next/navigation";

import GdgMark from "@/components/ui/GdgMark";
import { DEV_ACCOUNTS, DEV_PASSWORD } from "@/lib/dev-accounts";
import { appEnv, googleSignInEnabled } from "@/server/auth";
import { getSession } from "@/server/session";

import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await getSession()) redirect("/admin");
  const { error } = await searchParams;
  const dev = appEnv === "dev";

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-12">
      <div className="w-full max-w-sm">
        <GdgMark className="h-9 w-auto" />
        <h1 className="mt-8 text-3xl font-semibold tracking-tight">Sign in to the admin</h1>
        <p className="mt-2 text-muted-foreground">
          {dev
            ? "Local development: the accounts from pnpm db:seed are filled in."
            : "For the GDG on Campus COMSATS Lahore team. Use the Google account an admin added under Users."}
        </p>
        {dev || googleSignInEnabled ? (
          <LoginForm
            dev={dev ? { accounts: DEV_ACCOUNTS, password: DEV_PASSWORD } : null}
            error={error ?? null}
          />
        ) : (
          <p
            role="alert"
            className="mt-8 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
          >
            Google sign-in isn&rsquo;t set up on this deployment. Set GOOGLE_CLIENT_ID and
            GOOGLE_CLIENT_SECRET, or APP_ENV=dev for local development.
          </p>
        )}
      </div>
    </main>
  );
}
