"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { loginCustomer, registerCustomer, requestPasswordReset, resetPassword, type AuthResult } from "@/app/(store)/account/actions";
import { btnGold, fieldInput, fieldLabel } from "./ui";

type Mode = "login" | "register" | "forgot";

/** Log in / create account, with tabs. On success the server redirects. */
export function AuthForms() {
  const params = useSearchParams();
  const next = params.get("next") ?? "/account";
  const [mode, setMode] = useState<Mode>(() => {
    const m = params.get("mode");
    return m === "register" || m === "forgot" ? m : "login";
  });
  const [error, setError] = useState<{ msg: string; field?: string } | null>(null);
  const [pending, start] = useTransition();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) ?? "");
    setError(null);
    start(async () => {
      // On success the action redirects, so only a failure comes back.
      const res: AuthResult =
        mode === "login"
          ? await loginCustomer({ email: get("email"), password: get("password"), next })
          : await registerCustomer({ name: get("name"), email: get("email"), phone: get("phone"), password: get("password"), next });
      if (!res.ok) {
        setError({ msg: res.error, field: res.field });
        if (res.field) document.getElementById(`au-${res.field}`)?.focus();
      }
    });
  };

  const invalid = (f: string) => (error?.field === f ? true : undefined);

  // why they were sent here
  const reason = next.startsWith("/checkout")
    ? "Log in or create an account to save your details and see your orders. Your cart is saved."
    : next.startsWith("/products/")
      ? "Please log in or create an account to write a review."
      : null;

  if (mode === "forgot") return <ForgotForm onBack={() => setMode("login")} />;

  return (
    <div className="mt-6">
      {reason && (
        <p role="status" className="mb-5 rounded-xl border border-gold-400/50 bg-gold-400/10 px-4 py-3 text-center font-medium text-forest-900">
          {reason}
        </p>
      )}
      <div role="tablist" aria-label="Account" className="grid grid-cols-2 rounded-full border border-cream-200 bg-cream-100 p-1">
        {(["login", "register"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className="min-h-11 rounded-full font-semibold text-forest-900 transition-colors aria-selected:bg-forest-800 aria-selected:text-cream-50"
          >
            {m === "login" ? "Log In" : "Create Account"}
          </button>
        ))}
      </div>

      <form key={mode} onSubmit={onSubmit} className="mt-6 flex flex-col gap-4" noValidate>
        {mode === "register" && (
          <div>
            <label htmlFor="au-name" className={fieldLabel}>
              Full name
            </label>
            <input id="au-name" name="name" required autoComplete="name" maxLength={80} aria-invalid={invalid("name")} className={fieldInput} />
          </div>
        )}
        <div>
          <label htmlFor="au-email" className={fieldLabel}>
            Email
          </label>
          <input id="au-email" name="email" type="email" required autoComplete="email" maxLength={120} aria-invalid={invalid("email")} className={fieldInput} />
        </div>
        {mode === "register" && (
          <div>
            <label htmlFor="au-phone" className={fieldLabel}>
              Mobile number <span className="font-normal text-ink-muted">(optional)</span>
            </label>
            <input id="au-phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={14} aria-invalid={invalid("phone")} className={fieldInput} />
          </div>
        )}
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="au-password" className={fieldLabel}>
              Password
            </label>
            {mode === "login" && (
              <button
                type="button"
                onClick={() => {
                  setMode("forgot");
                  setError(null);
                }}
                className="text-[length:var(--field-hint)] font-semibold text-forest-700 underline-offset-2 hover:underline"
              >
                Forgot password?
              </button>
            )}
          </div>
          <input
            id="au-password"
            name="password"
            type="password"
            required
            minLength={mode === "register" ? 8 : undefined}
            maxLength={128}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            aria-invalid={invalid("password")}
            aria-describedby={mode === "register" ? "au-pw-hint" : undefined}
            className={fieldInput}
          />
          {mode === "register" && (
            <p id="au-pw-hint" className="mt-1 text-[length:var(--field-hint)] text-ink-muted">
              At least 8 characters, with a letter and a number.
            </p>
          )}
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
            {error.msg}
          </p>
        )}

        <button type="submit" disabled={pending} className={`${btnGold} w-full`}>
          {pending ? "Please wait..." : mode === "login" ? "Log In" : "Create Account"}
        </button>
      </form>
    </div>
  );
}

/** Asks for the account email and sends a reset link (Brevo). */
function ForgotForm({ onBack }: { onBack: () => void }) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    setError(null);
    start(async () => {
      const res = await requestPasswordReset({ email });
      if (res.ok) setSentTo(email);
      else {
        setError(res.error);
        document.getElementById("fp-email")?.focus();
      }
    });
  };

  return (
    <div className="mt-6">
      <h2 className="text-center font-serif text-(length:--text-fluid-h3) font-bold text-forest-900">Forgot Password</h2>
      {sentTo ? (
        <div role="status" className="mt-4 flex flex-col gap-4">
          <p className="rounded-xl border border-forest-700/20 bg-forest-700/5 px-4 py-3 text-ink">
            If an account exists for <strong className="break-all">{sentTo}</strong>, we have sent it a link to reset your password. The link expires in 30
            minutes. Please check your spam folder too.
          </p>
          <p className="text-center text-sm text-ink-muted">
            No email? Wait a couple of minutes and try again, or{" "}
            <Link href="/contact" className="font-semibold text-forest-700 underline">
              contact us
            </Link>
            .
          </p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-4" noValidate>
          <p className="text-center text-ink-muted">Enter the email of your account and we will send you a link to choose a new password.</p>
          <div>
            <label htmlFor="fp-email" className={fieldLabel}>
              Email
            </label>
            <input id="fp-email" name="email" type="email" required autoComplete="email" maxLength={120} aria-invalid={error ? true : undefined} className={fieldInput} />
          </div>
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
              {error}
            </p>
          )}
          <button type="submit" disabled={pending} className={`${btnGold} w-full`}>
            {pending ? "Sending..." : "Send Reset Link"}
          </button>
        </form>
      )}
      <button type="button" onClick={onBack} className="mt-4 min-h-11 w-full font-semibold text-forest-700 underline-offset-2 hover:underline">
        Back to Log In
      </button>
    </div>
  );
}

/** New password from a reset link. On success the server logs them in and redirects. */
export function ResetPasswordForm({ token, email }: { token: string; email: string }) {
  const [error, setError] = useState<{ msg: string; field?: string } | null>(null);
  const [pending, start] = useTransition();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const password = String(fd.get("password") ?? "");
    if (password !== String(fd.get("confirm") ?? "")) {
      setError({ msg: "The two passwords don't match.", field: "confirm" });
      document.getElementById("rp-confirm")?.focus();
      return;
    }
    setError(null);
    start(async () => {
      const res = await resetPassword({ token, password });
      if (!res.ok) {
        setError({ msg: res.error, field: res.field });
        if (res.field) document.getElementById(`rp-${res.field}`)?.focus();
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4" noValidate>
      <p className="text-center text-ink-muted">
        Choose a new password for <strong className="break-all text-forest-900">{email}</strong>.
      </p>
      {/* lets password managers save the new password against the right account */}
      <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />
      <div>
        <label htmlFor="rp-password" className={fieldLabel}>
          New password
        </label>
        <input
          id="rp-password"
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          aria-invalid={error?.field === "password" ? true : undefined}
          aria-describedby="rp-hint"
          className={fieldInput}
        />
        <p id="rp-hint" className="mt-1 text-[length:var(--field-hint)] text-ink-muted">
          At least 8 characters, with a letter and a number.
        </p>
      </div>
      <div>
        <label htmlFor="rp-confirm" className={fieldLabel}>
          Confirm new password
        </label>
        <input
          id="rp-confirm"
          name="confirm"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          aria-invalid={error?.field === "confirm" ? true : undefined}
          className={fieldInput}
        />
      </div>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
          {error.msg}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${btnGold} w-full`}>
        {pending ? "Saving..." : "Set New Password"}
      </button>
    </form>
  );
}
