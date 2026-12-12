"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { loginCustomer, registerCustomer, type AuthResult } from "@/app/(store)/account/actions";
import { btnGold, fieldInput, fieldLabel } from "./ui";

type Mode = "login" | "register";

/** Log in / create account, with tabs. On success the server redirects. */
export function AuthForms() {
  const params = useSearchParams();
  const next = params.get("next") ?? "/account";
  const [mode, setMode] = useState<Mode>(params.get("mode") === "register" ? "register" : "login");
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
    ? "Please log in or create an account to place your order. Your cart is saved."
    : next.startsWith("/products/")
      ? "Please log in or create an account to write a review."
      : null;

  return (
    <div className="mt-6">
      {reason && (
        <p role="status" className="mb-5 rounded-xl border border-gold-400/50 bg-gold-400/10 px-4 py-3 text-center font-medium text-forest-900">
          {reason}
        </p>
      )}
      <div role="tablist" aria-label="Account" className="grid grid-cols-2 rounded-full border border-cream-200 bg-cream-100 p-1">
        {(["login", "register"] as Mode[]).map((m) => (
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
          <label htmlFor="au-password" className={fieldLabel}>
            Password
          </label>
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
        {mode === "login" && (
          <p className="text-center text-sm text-ink-muted">
            Forgot your password? Please <Link href="/contact" className="font-semibold text-forest-700 underline">contact us</Link> and we will help.
          </p>
        )}
      </form>
    </div>
  );
}
