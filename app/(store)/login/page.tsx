import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForms } from "@/components/auth-forms";
import { UserIcon } from "@/components/icons";
import { safeNext } from "@/lib/safe-next";
import { currentCustomer } from "@/lib/server/session";

export const metadata: Metadata = {
  title: "Login",
  robots: { index: false },
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 items-center bg-cream-100/50">
      <div className="container-main py-[clamp(3rem,8vw,7rem)]">
        <div className="mx-auto max-w-lg rounded-2xl border border-cream-200 bg-white px-5 py-8 shadow-sm sm:px-10 sm:py-10">
          <div className="text-center">
            <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-cream-100 text-forest-800">
              <UserIcon className="h-8 w-8" />
            </span>
            <h1 className="mt-4 font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-forest-900">My Account</h1>
            <p className="mx-auto mt-2 max-w-[40ch] text-ink-muted">Track your orders, check out faster and review our ghee.</p>
          </div>
          <Suspense fallback={<div aria-busy="true" className="mt-6 h-80 animate-pulse rounded-xl bg-cream-100" />}>
            <Gate searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

/** Already logged in: straight on to where they were going (checkout, say). */
async function Gate({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next } = await searchParams;
  if (await currentCustomer()) redirect(safeNext(Array.isArray(next) ? next[0] : next));
  return <AuthForms />;
}
