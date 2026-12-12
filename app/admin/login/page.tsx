import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { currentAdmin } from "@/lib/server/session";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Log In" };

export default function AdminLoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-forest-900 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-cream-50 p-6 shadow-2xl sm:p-8">
        <p className="text-center font-serif text-3xl font-extrabold tracking-[0.05em] text-forest-800">FARMLY</p>
        <p className="mt-1 text-center text-xs font-bold tracking-[0.4em] text-gold-600">ADMIN PANEL</p>
        <Suspense fallback={<div aria-busy="true" className="mt-8 h-64 animate-pulse rounded-xl bg-cream-100" />}>
          <Gate />
        </Suspense>
      </div>
    </main>
  );
}

async function Gate() {
  if (await currentAdmin()) redirect("/admin");
  return <LoginForm />;
}
