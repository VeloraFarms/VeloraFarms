"use client";

import { useSearchParams } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { adminLogin } from "../_actions/auth";
import { btn, Field, inputCls } from "../_ui/ui";

export default function LoginForm() {
  const from = useSearchParams().get("from") ?? "/admin";
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setError("");
    start(async () => {
      // On success the action redirects, so only a failure comes back.
      const res = await adminLogin({ email: String(fd.get("email") ?? ""), password: String(fd.get("password") ?? ""), from });
      if (!res.ok) setError(res.error);
    });
  };

  return (
    <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-4">
      <Field label="Email" htmlFor="ad-email">
        <input id="ad-email" name="email" type="email" required autoComplete="username" className={inputCls} />
      </Field>
      <Field label="Password" htmlFor="ad-password">
        <input id="ad-password" name="password" type="password" required autoComplete="current-password" className={inputCls} />
      </Field>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${btn.primary} w-full`}>
        {pending ? "Logging in..." : "Log In"}
      </button>
    </form>
  );
}
