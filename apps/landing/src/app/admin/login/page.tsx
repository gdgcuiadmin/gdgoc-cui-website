import type { Metadata } from "next";
import { redirect } from "next/navigation";
import GdgMark from "@/components/ui/GdgMark";
import { googleSignInEnabled, passwordSignInEnabled } from "@/server/auth";
import { getSession } from "@/server/session";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getSession()) redirect("/admin");
  const { error } = await searchParams;

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-12">
      <div className="w-full max-w-sm">
        <GdgMark className="h-9 w-auto" />
        <h1 className="mt-8 text-3xl font-semibold tracking-tight">Sign in to the admin</h1>
        <p className="mt-2 text-muted-foreground">For the GDG on Campus COMSATS Lahore team. Use the Google account an admin added to the allowlist.</p>
        <LoginForm google={googleSignInEnabled} password={passwordSignInEnabled} error={error ?? null} />
      </div>
    </main>
  );
}
