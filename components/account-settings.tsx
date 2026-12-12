"use client";

import { useState, useTransition, type FormEvent } from "react";
import { changeCustomerPassword, updateProfile } from "@/app/(store)/account/actions";
import { btnForest, fieldInput, fieldLabel } from "./ui";

export function AccountSettings({ name, email, phone }: { name: string; email: string; phone: string }) {
  return (
    <>
      <ProfileForm name={name} email={email} phone={phone} />
      <PasswordForm />
    </>
  );
}

function Status({ msg }: { msg: { ok: boolean; text: string } | null }) {
  if (!msg) return null;
  return (
    <p role={msg.ok ? "status" : "alert"} className={`text-[length:var(--field-hint)] font-medium ${msg.ok ? "text-forest-700" : "text-red-700"}`}>
      {msg.text}
    </p>
  );
}

function ProfileForm({ name, email, phone }: { name: string; email: string; phone: string }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      const res = await updateProfile({ name: String(fd.get("name") ?? ""), phone: String(fd.get("phone") ?? "") });
      setMsg(res.ok ? { ok: true, text: "Your details are saved." } : { ok: false, text: res.error });
    });
  };
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-2xl border border-cream-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="font-serif text-(length:--text-fluid-h3) font-bold text-forest-900">My Details</h2>
      <p className="text-ink">
        <span className="block text-sm font-semibold text-forest-900">Email</span>
        <span className="break-all">{email}</span>
      </p>
      <div>
        <label htmlFor="ac-name" className={fieldLabel}>
          Full name
        </label>
        <input id="ac-name" name="name" defaultValue={name} required maxLength={80} autoComplete="name" className={fieldInput} />
      </div>
      <div>
        <label htmlFor="ac-phone" className={fieldLabel}>
          Mobile number
        </label>
        <input id="ac-phone" name="phone" type="tel" inputMode="numeric" defaultValue={phone} maxLength={14} autoComplete="tel-national" className={fieldInput} />
      </div>
      <Status msg={msg} />
      <button type="submit" disabled={pending} className={btnForest}>
        {pending ? "Saving..." : "Save Details"}
      </button>
    </form>
  );
}

function PasswordForm() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = e.currentTarget;
    const fd = new FormData(f);
    const next = String(fd.get("next") ?? "");
    if (next !== String(fd.get("confirm") ?? "")) return setMsg({ ok: false, text: "The new passwords don't match." });
    start(async () => {
      const res = await changeCustomerPassword({ current: String(fd.get("current") ?? ""), next });
      if (res.ok) f.reset();
      setMsg(res.ok ? { ok: true, text: "Password changed. Other devices are logged out." } : { ok: false, text: res.error });
    });
  };
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-2xl border border-cream-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="font-serif text-(length:--text-fluid-h3) font-bold text-forest-900">Change Password</h2>
      <div>
        <label htmlFor="pw-current" className={fieldLabel}>
          Current password
        </label>
        <input id="pw-current" name="current" type="password" required autoComplete="current-password" maxLength={128} className={fieldInput} />
      </div>
      <div>
        <label htmlFor="pw-next" className={fieldLabel}>
          New password
        </label>
        <input id="pw-next" name="next" type="password" required minLength={8} maxLength={128} autoComplete="new-password" className={fieldInput} />
      </div>
      <div>
        <label htmlFor="pw-confirm" className={fieldLabel}>
          Confirm new password
        </label>
        <input id="pw-confirm" name="confirm" type="password" required minLength={8} maxLength={128} autoComplete="new-password" className={fieldInput} />
      </div>
      <Status msg={msg} />
      <button type="submit" disabled={pending} className={btnForest}>
        {pending ? "Saving..." : "Change Password"}
      </button>
    </form>
  );
}
