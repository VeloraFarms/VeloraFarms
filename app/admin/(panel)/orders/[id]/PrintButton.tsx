"use client";

import { btn } from "../../../_ui/ui";

export default function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={`${btn.secondary} print:hidden`}>
      Print Invoice
    </button>
  );
}
