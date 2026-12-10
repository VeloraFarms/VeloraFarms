"use client";

import Image from "next/image";
import { useEffect, useRef, type PointerEvent } from "react";
import { CloseIcon } from "./icons";

export type LightboxImage = { src: string; alt: string };

const navBtn =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-white/30 px-5 text-[0.95rem] font-semibold text-white transition-colors hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300 sm:px-6";

/** Full-screen image viewer on a black background (native <dialog>). */
export function Lightbox({
  images,
  index,
  open,
  onIndex,
  onClose,
}: {
  images: LightboxImage[];
  index: number;
  open: boolean;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const startX = useRef<number | null>(null);
  const last = images.length - 1;
  const current = images[index];

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, [open]);

  const go = (i: number) => onIndex(Math.max(0, Math.min(last, i)));

  // swipe left / right on touch screens
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") startX.current = e.clientX;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
  };

  return (
    <dialog
      ref={ref}
      aria-label="Product images, full screen"
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1);
        else if (e.key === "ArrowLeft") go(index - 1);
        else return;
        e.preventDefault();
      }}
      className="lightbox fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-black p-0 text-white backdrop:bg-black"
    >
      {open && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 px-4 py-2 sm:px-6">
            <p aria-live="polite" className="text-[0.95rem] font-medium tabular-nums text-white/80">
              {index + 1} / {images.length}
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close full screen view"
              className="-mr-2 inline-flex h-12 w-12 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-gold-300"
            >
              <CloseIcon className="h-7 w-7" />
            </button>
          </div>

          <div
            className="relative min-h-0 flex-1 touch-pan-y select-none"
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (startX.current = null)}
            // clicking the empty black area around the photo closes the viewer
            onClick={(e) => e.target === e.currentTarget && onClose()}
          >
            <Image
              key={current.src}
              src={current.src}
              alt={current.alt}
              fill
              quality={85}
              loading="eager"
              sizes="100vw"
              draggable={false}
              className="pointer-events-none object-contain p-2 sm:p-6"
            />
          </div>

          <div className="flex flex-col items-center gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className={navBtn}>
                Previous
              </button>
              <button type="button" onClick={() => go(index + 1)} disabled={index === last} className={navBtn}>
                Next
              </button>
            </div>
            <ul className="flex gap-2" aria-label="Choose image">
              {images.map((img, i) => (
                <li key={img.src}>
                  <button
                    type="button"
                    onClick={() => go(i)}
                    aria-pressed={i === index}
                    aria-label={`Show image ${i + 1} of ${images.length}`}
                    className="relative block h-12 w-12 overflow-hidden rounded-lg border-2 border-transparent opacity-60 transition aria-pressed:border-gold-300 aria-pressed:opacity-100 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-gold-300 sm:h-14 sm:w-14"
                  >
                    <Image src={img.src} alt="" fill sizes="56px" className="object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </dialog>
  );
}
