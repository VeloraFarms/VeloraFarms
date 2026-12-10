import Link from "next/link";

/** Same mark as the jar label (scripts/jar-label.html): filled sprout, VELORA, FARMS. */
export function Logo({ tone = "dark", size = "md" }: { tone?: "dark" | "light"; size?: "md" | "lg" }) {
  const main = tone === "dark" ? "text-forest-800" : "text-cream-50";
  const accent = tone === "dark" ? "text-gold-600" : "text-gold-300";
  const brand =
    size === "lg"
      ? "text-[clamp(2.25rem,1.8rem+1.6vw,3.5rem)]"
      : "text-[clamp(1.875rem,1.45rem+1.3vw,2.875rem)]";

  return (
    <Link
      href="/"
      aria-label="Velora Farms home"
      className={`inline-flex flex-col items-center leading-none ${brand}`}
    >
      <svg viewBox="2 4 20 10.5" fill="currentColor" aria-hidden="true" className={`mb-[0.04em] h-[0.3em] w-auto ${accent}`}>
        <path d="M11.2 22V12.8C11.2 8 8 4.6 2.6 4.6 2.6 9.4 5.8 12.8 11.2 12.8Z" />
        <path d="M12.8 22V12.8C12.8 8 16 4.6 21.4 4.6 21.4 9.4 18.2 12.8 12.8 12.8Z" />
      </svg>
      <span className={`mt-[0.03em] font-serif font-extrabold leading-[0.95] tracking-[0.05em] ${main}`}>
        VELORA
      </span>
      <span
        className={`mt-[0.12em] mr-[-0.55em] text-[max(0.3em,0.7rem)] font-bold leading-none tracking-[0.55em] ${accent}`}
      >
        FARMS
      </span>
    </Link>
  );
}
