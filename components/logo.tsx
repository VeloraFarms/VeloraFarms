import Image from "next/image";
import Link from "next/link";

/**
 * The Farmly Farms logo artwork (built by scripts/make_logo.py). Set its height with className.
 * Its lettering is dark green: on a dark background put it on a cream tile.
 * Loaded eagerly so it is there when a print-only invoice is printed.
 */
export function LogoImage({ className, sizes, alt = "Farmly Farms" }: { className: string; sizes: string; alt?: string }) {
  return (
    <Image
      src="/images/logo.png"
      alt={alt}
      width={919}
      height={978}
      sizes={sizes}
      quality={85}
      loading="eager"
      className={`w-auto max-w-none object-contain ${className}`}
    />
  );
}

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <Link href="/" aria-label="Farmly Farms home" className="inline-flex shrink-0">
      {size === "lg" ? (
        <LogoImage alt="" sizes="220px" className="h-[clamp(9rem,7.5rem+4vw,13rem)]" />
      ) : (
        <LogoImage alt="" sizes="110px" className="h-[clamp(72px,5.9vw,106px)]" />
      )}
    </Link>
  );
}
