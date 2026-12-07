"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ApiError } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import {
  AuthLayout,
  AuthLink,
  Field,
  FormError,
  FormNotice,
  SubmitButton,
  messageForError,
} from "@/components/auth";

const NOTICES: Record<string, string> = {
  registered: "Account created. Please sign in.",
  password_changed: "Your password was changed. Please sign in again.",
  signed_out: "You've been signed out.",
  session_ended: "Your session has ended. Please sign in again.",
};

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const login = useAuthStore((s) => s.login);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const notice = params.get("notice");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setFields({});
    try {
      const { mustChangePassword } = await login(email.trim(), password);
      router.replace(mustChangePassword ? "/change-password" : "/");
    } catch (err) {
      if (err instanceof ApiError && err.code === "validation_error") {
        setFields(err.fieldErrors());
      } else {
        setError(messageForError(err));
      }
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Welcome back to Research AI."
      footer={<>No account? <AuthLink href="/register">Create one</AuthLink></>}
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <FormError message={error} />}
        {!error && notice && NOTICES[notice] && (
          <FormNotice message={NOTICES[notice]} />
        )}
        <Field
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          error={fields.email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          error={fields.password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <SubmitButton busy={busy}>Sign in</SubmitButton>
      </form>
    </AuthLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
