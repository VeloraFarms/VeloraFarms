"use client";

import { useState, useTransition, type FormEvent } from "react";
import { sendInquiry } from "@/app/(store)/contact/actions";
import { MailIcon } from "./icons";
import { PickField } from "./pick-field";
import { btnGold, fieldInput, fieldLabel } from "./ui";

const TOPICS = ["General question", "My order", "Bulk or gifting order", "Feedback"];

/** Contact form: the message is saved for the admin (Admin > Inquiries). */
export function ContactForm() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = e.currentTarget;
    if (!f.reportValidity()) return;
    const fd = new FormData(f);
    const get = (k: string) => String(fd.get(k) ?? "");
    setError("");
    start(async () => {
      const res = await sendInquiry({
        name: get("name"),
        phone: get("phone"),
        email: get("email"),
        topic: get("topic"),
        message: get("message"),
        website: get("website"),
      });
      if (res.ok) {
        f.reset();
        setSent(true);
      } else setError(res.error);
    });
  };

  if (sent) {
    return (
      <div role="status" className="rounded-xl border border-forest-700/30 bg-forest-800/5 px-5 py-6">
        <p className="text-(length:--text-fluid-lg) font-semibold text-forest-900">Thank you, your message has been sent.</p>
        <p className="mt-1 text-ink">We will get back to you soon, usually within one working day.</p>
        <button type="button" onClick={() => setSent(false)} className="mt-3 min-h-11 font-semibold text-forest-700 underline">
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="ct-name" className={fieldLabel}>
          Your name
        </label>
        <input id="ct-name" name="name" required minLength={2} maxLength={80} autoComplete="name" className={fieldInput} />
      </div>
      <div>
        <label htmlFor="ct-phone" className={fieldLabel}>
          Mobile number
        </label>
        <input id="ct-phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel" maxLength={14} className={fieldInput} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="ct-email" className={fieldLabel}>
          Email <span className="font-normal text-ink-muted">(optional if you gave a mobile number)</span>
        </label>
        <input id="ct-email" name="email" type="email" autoComplete="email" maxLength={120} className={fieldInput} />
      </div>
      {/* honeypot: hidden from people, bots fill it in */}
      <div aria-hidden="true" className="hidden">
        <label htmlFor="ct-website">Website</label>
        <input id="ct-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="ct-topic" className={fieldLabel}>
          Topic
        </label>
        <PickField id="ct-topic" name="topic" options={TOPICS} defaultValue="General question" icon={MailIcon} listLabel="Topics" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="ct-message" className={fieldLabel}>
          Message
        </label>
        <textarea id="ct-message" name="message" required minLength={5} maxLength={3000} rows={5} className={`${fieldInput} min-h-32 resize-y`} />
      </div>
      {error && (
        <p role="alert" className="text-[length:var(--field-hint)] font-medium text-red-700 sm:col-span-2">
          {error}
        </p>
      )}
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} className={btnGold}>
          {pending ? "Sending..." : "Send Message"}
        </button>
      </div>
    </form>
  );
}
