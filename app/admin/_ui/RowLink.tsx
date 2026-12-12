"use client";

import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";

/**
 * A table row that opens `href` when clicked anywhere on it.
 * Keyboard and screen-reader users still use the real link inside the row;
 * Ctrl/Cmd-click and middle-click open a new tab; selecting text does not navigate.
 */
export function RowLink({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  const router = useRouter();

  const go = (e: MouseEvent<HTMLTableRowElement>, newTab: boolean) => {
    if ((e.target as HTMLElement).closest("a, button, input, select, textarea, label")) return;
    if (window.getSelection()?.toString()) return;
    if (newTab) window.open(href, "_blank", "noopener");
    else router.push(href);
  };

  return (
    <tr
      onClick={(e) => go(e, e.metaKey || e.ctrlKey)}
      onAuxClick={(e) => e.button === 1 && go(e, true)}
      onMouseEnter={() => router.prefetch(href)}
      className={`cursor-pointer ${className}`}
    >
      {children}
    </tr>
  );
}
