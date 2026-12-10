import Link from "next/link";
import { btnGold, btnOutline } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center">
      <div className="container-main flex flex-col items-center py-[clamp(4rem,10vw,9rem)] text-center">
        <p className="font-serif text-[clamp(4rem,3rem+5vw,8rem)] font-bold leading-none text-gold-400">404</p>
        <h1 className="mt-4 font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-forest-900">
          This page could not be found
        </h1>
        <p className="mt-3 max-w-[48ch] text-(length:--text-fluid-base) text-ink-muted">
          The page may have moved, or the link may be wrong. Our ghee is still right here.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/shop" className={btnGold}>
            Shop Ghee
          </Link>
          <Link href="/" className={btnOutline}>
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
