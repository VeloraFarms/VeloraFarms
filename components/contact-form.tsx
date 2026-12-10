"use client";

import { useState, type FormEvent } from "react";
import { CONTACT } from "@/lib/content";
import { btnGold, fieldInput, fieldLabel } from "./ui";

// No backend: the form opens the visitor's email app with the message filled in.
// TODO: switch to a server action / email service if you want messages to arrive without an email app.
export function ContactForm() {
  const [sent, setSent] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = e.currentTarget;
    if (!f.reportValidity()) return;
    const fd = new FormData(f);
    const name = String(fd.get("name") ?? "").trim();
    const phone = String(fd.get("phone") ?? "").trim();
    const topic = String(fd.get("topic") ?? "General question");
    const message = String(fd.get("message") ?? "").trim();
    const subject = `${topic}: ${name}`;
    const body = `${message}\n\nName: ${name}${phone ? `\nPhone: ${phone}` : ""}`;
    window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="ct-name" className={fieldLabel}>
          Your name
        </label>
        <input id="ct-name" name="name" required minLength={2} autoComplete="name" className={fieldInput} />
      </div>
      <div>
        <label htmlFor="ct-phone" className={fieldLabel}>
          Mobile number <span className="font-normal text-ink-muted">(optional)</span>
        </label>
        <input id="ct-phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel" className={fieldInput} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="ct-topic" className={fieldLabel}>
          Topic
        </label>
        <select id="ct-topic" name="topic" className={fieldInput} defaultValue="General question">
          <option>General question</option>
          <option>My order</option>
          <option>Bulk or gifting order</option>
          <option>Feedback</option>
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="ct-message" className={fieldLabel}>
          Message
        </label>
        <textarea id="ct-message" name="message" required minLength={5} rows={5} className={`${fieldInput} min-h-32 resize-y`} />
      </div>
      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center">
        <button type="submit" className={btnGold}>
          Send Message
        </button>
        <p aria-live="polite" className="text-sm text-ink-muted">
          {sent
            ? `Your email app should open now. If it doesn't, write to us at ${CONTACT.email}.`
            : "This opens your email app with your message ready to send."}
        </p>
      </div>
    </form>
  );
}
