import type { Metadata } from "next";
import Link from "next/link";
import { UserIcon } from "@/components/icons";
import { btnGold, btnOutline } from "@/components/ui";
import { CONTACT } from "@/lib/content";

export const metadata: Metadata = {
  title: "Login",
  robots: { index: false },
};

// TODO: customer accounts are not built yet (needs auth + a database). This page is the
// entry point the "Login to Write a Review" button links to.
export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center bg-cream-100/50">
      <div className="container-main py-[clamp(3rem,8vw,7rem)]">
        <div className="mx-auto max-w-lg rounded-2xl border border-cream-200 bg-white px-6 py-10 text-center shadow-sm sm:px-10">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-cream-100 text-forest-800">
            <UserIcon className="h-8 w-8" />
          </span>
          <h1 className="mt-5 font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-forest-900">
            Customer Login
          </h1>
          <p className="mx-auto mt-3 max-w-[40ch] text-(length:--text-fluid-base) leading-relaxed text-ink-muted">
            Customer accounts are coming soon. Until then, we would love to hear about your ghee by email.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <a
              href={`mailto:${CONTACT.email}?subject=${encodeURIComponent("My review of Velora Farms ghee")}`}
              className={btnGold}
            >
              Email Your Review
            </a>
            <Link href="/shop" className={btnOutline}>
              Back to Shop
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
