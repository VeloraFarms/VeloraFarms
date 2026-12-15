import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth-forms";
import { UserIcon } from "@/components/icons";
import { btnGold } from "@/components/ui";
import { readResetToken } from "@/lib/server/session";

export const metadata: Metadata = {
  title: "Reset Password",
  robots: { index: false },
  // the link carries the reset token: don't hand it to other sites
  referrer: "no-referrer",
};

/** Opened from the "forgot password" email (/reset-password?token=...). */
export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <main className="flex flex-1 items-center bg-cream-100/50">
      <div className="container-main py-[clamp(3rem,8vw,7rem)]">
        <div className="mx-auto max-w-lg rounded-2xl border border-cream-200 bg-white px-5 py-8 shadow-sm sm:px-10 sm:py-10">
          <div className="text-center">
            <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-cream-100 text-forest-800">
              <UserIcon className="h-8 w-8" />
            </span>
            <h1 className="mt-4 font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-forest-900">Reset Password</h1>
          </div>
          <Suspense fallback={<div aria-busy="true" className="mt-6 h-64 animate-pulse rounded-xl bg-cream-100" />}>
            <Reset searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

async function Reset({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token: raw } = await searchParams;
  const token = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  const who = token ? await readResetToken(token) : null;

  if (!who) {
    return (
      <div className="mt-6 flex flex-col items-center gap-5 text-center">
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 font-medium text-red-800">
          This reset link has expired or was already used. Links work once and expire after 30 minutes.
        </p>
        <Link href="/login?mode=forgot" className={`${btnGold} w-full`}>
          Ask for a New Link
        </Link>
      </div>
    );
  }
  return <ResetPasswordForm token={token} email={who.email} />;
}
