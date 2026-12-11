"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { PREVIEW_READY, type PreviewData, type PreviewMessage, type PreviewView } from "@/components/preview/preview-client";

const DEVICES = {
  desktop: { label: "Desktop", width: 1440 },
  mobile: { label: "Mobile", width: 390 },
} as const;
type Device = keyof typeof DEVICES;

const send = (frame: HTMLIFrameElement | null, msg: PreviewMessage) => frame?.contentWindow?.postMessage(msg, window.location.origin);

/**
 * The real storefront page in a frame, updated as you type. Desktop shows a
 * 1440px-wide page scaled to fit; Mobile shows it 390px wide. Just the page,
 * with a thin border: no device drawn around it.
 */
export function LivePreview({
  view,
  draft,
  section,
  openHref,
  extra,
}: {
  view: PreviewView;
  /** unsaved values to show instead of the saved ones */
  draft: Partial<Omit<PreviewData, "view">>;
  /** a [data-section] to scroll to, e.g. the section being edited */
  section?: string;
  /** the live page, opened in a new tab */
  openHref?: string;
  /** extra controls for the toolbar */
  extra?: ReactNode;
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [ready, setReady] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  // the frame loads once; later views are sent by message
  const [src] = useState(`/admin/preview?view=${view}`);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.source === frameRef.current?.contentWindow && e.data?.type === PREVIEW_READY) setReady(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (ready) send(frameRef.current, { type: "vf-preview:data", data: { ...draft, view } });
  }, [ready, draft, view]);

  useEffect(() => {
    if (ready && section) send(frameRef.current, { type: "vf-preview:scroll", section });
  }, [ready, section]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const width = DEVICES[device].width;
  const scale = box.w ? Math.min(1, box.w / width) : 1;
  const seg = "min-h-9 rounded-md px-3 text-sm font-semibold transition-colors";

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="radiogroup" aria-label="Preview size" className="inline-flex rounded-lg border border-cream-200 bg-white p-0.5">
          {(Object.keys(DEVICES) as Device[]).map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={device === d}
              onClick={() => setDevice(d)}
              className={`${seg} ${device === d ? "bg-forest-800 text-cream-50" : "text-forest-900 hover:bg-cream-100"}`}
            >
              {DEVICES[d].label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {extra}
          {openHref && (
            <a href={openHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center text-sm font-semibold text-forest-700 underline">
              Open live page
            </a>
          )}
        </div>
      </div>

      <div ref={boxRef} className="relative min-h-0 flex-1 overflow-hidden">
        {box.w > 0 && (
          <div
            className="absolute top-0 overflow-hidden rounded-lg border border-cream-200 bg-cream-50"
            style={{ width: width * scale, height: box.h, left: (box.w - width * scale) / 2 }}
          >
            <iframe
              ref={frameRef}
              src={src}
              title="Live preview"
              className="origin-top-left border-0"
              style={{ width, height: box.h / scale, transform: `scale(${scale})` }}
            />
            {!ready && <div className="absolute inset-0 animate-pulse bg-cream-100" aria-label="Loading preview" />}
          </div>
        )}
      </div>
    </div>
  );
}

const wideQuery = "(min-width: 1280px)";
const subscribeWide = (cb: () => void) => {
  const mq = window.matchMedia(wideQuery);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/**
 * An editor with its live preview: side by side on wide screens (the preview
 * stays in view while you scroll the form), behind a Preview button on smaller ones.
 */
export function EditorWithPreview({ children, preview }: { children: ReactNode; preview: ReactNode }) {
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(wideQuery).matches, () => true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open || wide) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open, wide]);

  if (wide) {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] items-start gap-6 2xl:gap-8">
        <div className="min-w-0">{children}</div>
        <aside aria-label="Live preview" className="sticky top-6 h-[calc(100dvh-3rem)] min-w-0">
          {preview}
        </aside>
      </div>
    );
  }

  return (
    <>
      {children}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-30 inline-flex min-h-12 items-center rounded-full bg-forest-800 px-5 font-semibold text-cream-50 shadow-lg shadow-forest-950/25 hover:bg-forest-700 print:hidden"
      >
        Preview
      </button>
      {open &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label="Live preview" className="fixed inset-0 z-50 flex flex-col gap-3 bg-cream-50 p-3 sm:p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-serif text-lg font-bold text-forest-900">Live preview</p>
              <button type="button" onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center rounded-lg border border-cream-200 bg-white px-4 font-semibold text-forest-900">
                Close
              </button>
            </div>
            <div className="min-h-0 flex-1">{preview}</div>
          </div>,
          document.body,
        )}
    </>
  );
}
