"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { deleteInquiry, setInquiryStatus } from "../../../_actions/content";
import { useRunAction } from "../../../_ui/Toast";
import { btn } from "../../../_ui/ui";

/** Reply buttons (call, WhatsApp, email) and Mark as Done / Delete for one message. */
export default function InquiryActions({
  id,
  status,
  phone,
  email,
  topic,
  name,
}: {
  id: string;
  status: "unresolved" | "resolved";
  phone: string;
  email: string;
  topic: string;
  name: string;
}) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const digits = phone.replace(/[^\d+]/g, "");
  const wa = digits.length === 10 ? `91${digits}` : digits.replace("+", "");
  const done = status === "resolved";

  return (
    <div className="flex flex-wrap gap-2">
      {digits && (
        <>
          <a href={`tel:${digits}`} className={btn.secondary}>
            Call {phone}
          </a>
          <a
            href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hello ${name}, this is Farmly Farms about your message (${topic}).`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={btn.secondary}
          >
            WhatsApp
          </a>
        </>
      )}
      {email && (
        <a href={`mailto:${email}?subject=${encodeURIComponent(`Re: ${topic}`)}`} className={btn.secondary}>
          Email
        </a>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            if (await run(() => setInquiryStatus(id, done ? "unresolved" : "resolved"), done ? "Marked as new" : "Marked as done")) router.refresh();
          })
        }
        className={btn.primary}
      >
        {done ? "Mark as New" : "Mark as Done"}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!confirm("Delete this message?")) return;
          start(async () => {
            if (await run(() => deleteInquiry(id), "Message deleted")) router.push("/admin/inquiries");
          });
        }}
        className={btn.danger}
      >
        Delete
      </button>
    </div>
  );
}
