"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Toast = { id: number; text: string; tone: "ok" | "error" };

const ToastContext = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});

/** Short "Saved" / error messages in the corner of the admin panel. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const show = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === "error" ? 6000 : 3000);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-3 bottom-3 z-[100] flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:items-end"
      >
        {toasts.map((t) => (
          <p
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className={`pointer-events-auto max-w-sm rounded-lg px-4 py-3 text-sm font-semibold shadow-lg ${
              t.tone === "error" ? "bg-red-700 text-white" : "bg-forest-900 text-cream-50"
            }`}
          >
            {t.text}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/** Runs an admin action and shows the result as a toast. Returns true when it worked. */
export function useRunAction() {
  const toast = useToast();
  return useCallback(
    async (action: () => Promise<{ ok: boolean; error?: string }>, success?: string): Promise<boolean> => {
      try {
        const res = await action();
        if (!res.ok) {
          toast(res.error ?? "Something went wrong.", "error");
          return false;
        }
        if (success) toast(success);
        return true;
      } catch {
        toast("Could not reach the server. Please try again.", "error");
        return false;
      }
    },
    [toast],
  );
}
