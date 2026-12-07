"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, authApi } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import {
  AuthLayout,
  Field,
  FormError,
  FormNotice,
  SubmitButton,
  messageForError,
} from "@/components/auth";

const MIN_PASSWORD = 15;

export default function ChangePasswordPage() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const clear = useAuthStore((s) => s.clear);

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  // This page lives outside the dashboard layout, so rehydrate the session here
  // too; wait for it before deciding there's nothing to change.
  useEffect(() => {
    void useAuthStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (hydrated && !token) router.replace("/login");
  }, [hydrated, token, router]);

  if (!token) return null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !token) return;

    if (next.length < MIN_PASSWORD) {
      setFields({ new_password: `Use at least ${MIN_PASSWORD} characters.` });
      return;
    }

    setBusy(true);
    setError(null);
    setFields({});
    try {
      await authApi.changePassword(token, current, next);
      // Changing the password ends every session, including this one.
      clear();
      router.replace("/login?notice=password_changed");
    } catch (err) {
      if (err instanceof ApiError && err.code === "validation_error") {
        setFields(err.fieldErrors());
      } else if (
        err instanceof ApiError &&
        (err.code === "not_authenticated" || err.code === "password_changed")
      ) {
        // Session is gone — send them to sign in again.
        clear();
        router.replace("/login?notice=session_ended");
        return;
      } else {
        setError(messageForError(err));
      }
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Change your password"
      subtitle={
        user?.must_change_password
          ? "You're using a temporary password. Choose a new one to continue."
          : "Choose a new password for your account."
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <FormError message={error} />}
        <FormNotice message="Changing your password signs you out of every device, including this one." />
        <Field
          id="current_password"
          label="Current password"
          type="password"
          autoComplete="current-password"
          required
          value={current}
          error={fields.current_password}
          onChange={(e) => setCurrent(e.target.value)}
        />
        <Field
          id="new_password"
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD}
          maxLength={128}
          value={next}
          error={fields.new_password}
          hint={`${MIN_PASSWORD}–128 characters. Must differ from your current password.`}
          onChange={(e) => setNext(e.target.value)}
        />
        <SubmitButton busy={busy}>Change password</SubmitButton>
      </form>
    </AuthLayout>
  );
}
