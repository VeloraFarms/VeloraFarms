import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReviewComposerFallback } from "@/components/product-reviews";
import { ReviewComposer } from "@/components/review-composer";
import { ProductView, productImages } from "@/components/views/product-view";
import { getCatalog, getProduct, getProductReviews, getSettings } from "@/lib/server/catalog";
import { SITE_URL } from "@/lib/site";

export async function generateStaticParams() {
  const { products } = await getCatalog();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return {};
  const title = `${p.name} ${p.sizeLabel}`;
  return {
    title,
    description: p.short,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title, description: p.short, images: [p.image] },
  };
}

const abs = (src: string) => (src.startsWith("/") ? `${SITE_URL}${src}` : src);

export default async function ProductPage({
  params,
}: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const [{ products }, { delivery }] = await Promise.all([getCatalog(), getSettings()]);
  const p = products.find((x) => x.slug === slug);
  if (!p) notFound();
  const reviews = await getProductReviews(p.id);
  const images = productImages(p);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${p.name} ${p.sizeLabel}`,
    description: p.short,
    image: images.slice(0, 3).map((i) => abs(i.src)),
    sku: p.slug,
    brand: { "@type": "Brand", name: "Velora Farms" },
    ...(p.reviewCount
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.reviewCount } }
      : {}),
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/products/${p.slug}`,
      priceCurrency: "INR",
      price: p.price,
      availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <ProductView
        product={p}
        products={products}
        delivery={delivery}
        reviews={reviews}
        reviewSlot={
          <Suspense fallback={<ReviewComposerFallback />}>
            <ReviewComposer productId={p.id} productName={`${p.name} ${p.sizeLabel}`} slug={p.slug} />
          </Suspense>
        }
      />
    </>
  );
}
