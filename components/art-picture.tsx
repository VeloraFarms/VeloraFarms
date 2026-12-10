import { getImageProps } from "next/image";

type Src = { src: string; width: number; height: number };

/**
 * Art-directed <picture>: wide image from `md` (768px) up, tall image below.
 * The parent sets the aspect ratio per breakpoint; the image fills it with
 * object-cover. Aspect ratios match the source images, so nothing is cropped
 * on mobile (9:16) or laptop/desktop (16:9).
 */
export function ArtPicture({
  alt,
  desktop,
  mobile,
  sizes = "100vw",
  eager = false,
  className = "",
}: {
  alt: string;
  desktop: Src;
  mobile: Src;
  sizes?: string;
  eager?: boolean;
  className?: string;
}) {
  const common = { alt, sizes, quality: 85 };
  const {
    props: { srcSet: desktopSet },
  } = getImageProps({ ...common, ...desktop });
  const {
    props: { srcSet: mobileSet, ...rest },
  } = getImageProps({ ...common, ...mobile });

  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={desktopSet} />
      <img
        {...rest}
        alt={alt}
        srcSet={mobileSet}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        className={`absolute inset-0 h-full w-full object-cover ${className}`}
      />
    </picture>
  );
}
