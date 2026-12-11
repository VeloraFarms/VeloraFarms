"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { Inquiry } from "@/lib/server/admin";
import { deleteInquiry, setInquiryStatus } from "../../_actions/content";
import { useRunAction } from "../../_ui/Toast";
import { Badge, btn, EmptyState, formatDate } from "../../_ui/ui";

export default function InquiriesManager({ items }: { items: Inquiry[] }) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) =>
    start(async () => {
      if (await run(fn, msg)) router.refresh();
    });

  if (items.length === 0) return <EmptyState title="No messages here" />;
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {items.map((m) => {
        const phone = m.phone.replace(/[^\d+]/g, "");
        return (
          <li key={m.id} className="flex flex-col rounded-xl border border-cream-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <span className="min-w-0">
                <span className="block font-semibold text-forest-900">{m.name}</span>
                <span className="block text-sm text-ink-muted">
                  {m.topic} · {formatDate(m.createdAt, true)}
                </span>
              </span>
              <Badge tone={m.status === "resolved" ? "green" : "amber"}>{m.status === "resolved" ? "Done" : "New"}</Badge>
            </div>
            <p className="mt-2 max-w-[65ch] whitespace-pre-line leading-relaxed">{m.message}</p>
            <div className="mt-auto flex flex-wrap gap-2 pt-3">
              {phone && (
                <>
                  <a href={`tel:${phone}`} className={btn.secondary}>
                    Call {m.phone}
                  </a>
                  <a href={`https://wa.me/${phone.length === 10 ? `91${phone}` : phone.replace("+", "")}`} target="_blank" rel="noopener noreferrer" className={btn.secondary}>
                    WhatsApp
                  </a>
                </>
              )}
              {m.email && (
                <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.topic}`)}`} className={btn.secondary}>
                  Email
                </a>
              )}
              <button
                type="button"
                disabled={pending}
                onClick={() => act(() => setInquiryStatus(m.id, m.status === "resolved" ? "unresolved" : "resolved"), m.status === "resolved" ? "Marked as new" : "Marked as done")}
                className={btn.primary}
              >
                {m.status === "resolved" ? "Mark as New" : "Mark as Done"}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => confirm("Delete this message?") && act(() => deleteInquiry(m.id), "Message deleted")}
                className={btn.danger}
              >
                Delete
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
