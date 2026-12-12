"use client";

/** Opens the browser's print dialog, where the customer can also choose "Save as PDF". */
export function PrintButton({ className = "", children = "Print or Save PDF" }: { className?: string; children?: React.ReactNode }) {
  return (
    <button type="button" onClick={() => window.print()} className={className}>
      {children}
    </button>
  );
}
