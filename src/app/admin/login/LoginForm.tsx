"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { Label } from "@/components/admin/ui/label";
import { authClient } from "@/lib/auth-client";
import type { DevAccount } from "@/lib/dev-accounts";

const passwordSchema = z.object({
  email: z.email("Enter an email."),
  password: z.string().min(1, "Enter the password."),
});

const ALLOWLIST_MESSAGE =
  "That account isn't on the admin allowlist. Ask an admin to add your email.";

// Better Auth sends OAuth failures back as ?error=<code>.
function describeError(code: string | null) {
  if (!code) return null;
  if (/allowlist|unable_to_create_user|forbidden|access_denied/i.test(code))
    return ALLOWLIST_MESSAGE;
  return "Sign-in didn't finish. Try again.";
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}

interface DevLogin {
  accounts: readonly DevAccount[];
  password: string;
}

// APP_ENV=dev gets the email and password form with the seeded accounts; prod gets Google only.
export default function LoginForm({ dev, error }: { dev: DevLogin | null; error: string | null }) {
  const [message, setMessage] = useState(describeError(error));

  return (
    <div className="mt-8 space-y-6">
      {message && (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {message}
        </p>
      )}
      {dev ? (
        <PasswordForm dev={dev} setMessage={setMessage} />
      ) : (
        <GoogleButton setMessage={setMessage} />
      )}
    </div>
  );
}

function GoogleButton({ setMessage }: { setMessage: (message: string | null) => void }) {
  const [redirecting, setRedirecting] = useState(false);

  const signIn = async () => {
    setRedirecting(true);
    setMessage(null);
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/admin",
      errorCallbackURL: "/admin/login",
    });
    if (error) {
      setRedirecting(false);
      setMessage(describeError(error.code ?? error.message ?? "error"));
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="w-full"
      onClick={() => void signIn()}
      disabled={redirecting}
    >
      <GoogleIcon />
      {redirecting ? "Opening Google…" : "Continue with Google"}
    </Button>
  );
}

function PasswordForm({
  dev,
  setMessage,
}: {
  dev: DevLogin;
  setMessage: (message: string | null) => void;
}) {
  const router = useRouter();
  const first = dev.accounts[0];
  const form = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { email: first?.email ?? "", password: dev.password },
  });
  const email = form.watch("email");

  const signIn = form.handleSubmit(async (values) => {
    setMessage(null);
    const { error } = await authClient.signIn.email(values);
    if (error) {
      if (error.code === "NOT_ALLOWLISTED") setMessage(ALLOWLIST_MESSAGE);
      else if (error.code === "INVALID_EMAIL_OR_PASSWORD")
        setMessage(
          "Wrong email or password. Run pnpm db:seed if this database has no accounts yet.",
        );
      else setMessage(error.message ?? "Sign-in failed.");
      return;
    }
    router.replace("/admin");
    router.refresh();
  });

  return (
    <form className="space-y-4" noValidate onSubmit={(e) => void signIn(e)}>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Seeded accounts">
        {dev.accounts.map((account) => (
          <Button
            key={account.email}
            type="button"
            size="sm"
            variant={email === account.email ? "secondary" : "ghost"}
            aria-pressed={email === account.email}
            onClick={() => form.reset({ email: account.email, password: dev.password })}
          >
            {account.name} ({account.role})
          </Button>
        ))}
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="username"
          aria-invalid={Boolean(form.formState.errors.email)}
          {...form.register("email")}
        />
        {form.formState.errors.email && (
          <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="text"
          autoComplete="current-password"
          aria-invalid={Boolean(form.formState.errors.password)}
          {...form.register("password")}
        />
        {form.formState.errors.password && (
          <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>
        )}
      </div>
      <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
