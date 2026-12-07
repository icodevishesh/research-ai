"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, authApi } from "@/lib/api";
import {
  AuthLayout,
  AuthLink,
  Field,
  FormError,
  SubmitButton,
  messageForError,
} from "@/components/auth";

const MIN_PASSWORD = 15;

export default function RegisterPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;

    // Mirror the server rule so users get instant feedback.
    if (password.length < MIN_PASSWORD) {
      setFields({ password: `Use at least ${MIN_PASSWORD} characters.` });
      return;
    }

    setBusy(true);
    setError(null);
    setFields({});
    try {
      // Registering does NOT sign the user in, so send them to the login page.
      await authApi.register(email.trim(), password);
      router.replace("/login?notice=registered");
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
      title="Create your account"
      subtitle="Start tracking competitor content."
      footer={<>Already have an account? <AuthLink href="/login">Sign in</AuthLink></>}
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <FormError message={error} />}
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
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD}
          maxLength={128}
          value={password}
          error={fields.password}
          hint={`${MIN_PASSWORD}–128 characters. A long passphrase works well.`}
          onChange={(e) => setPassword(e.target.value)}
        />
        <SubmitButton busy={busy}>Create account</SubmitButton>
      </form>
    </AuthLayout>
  );
}
