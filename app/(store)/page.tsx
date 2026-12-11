import { HomeView, PLACEHOLDER_TESTIMONIALS } from "@/components/views/home-view";
import { getCatalog, getPage, getSettings, getTestimonials } from "@/lib/server/catalog";

// Words, pictures and section order come from Admin > Pages > Home.
export default async function Home() {
  const [{ products }, { content }, featured, home] = await Promise.all([
    getCatalog(),
    getSettings(),
    getTestimonials(),
    getPage("home"),
  ]);
  return (
    <HomeView
      home={home}
      trust={content.trust}
      faqs={content.faqs}
      products={products}
      testimonials={featured.length > 0 ? featured : PLACEHOLDER_TESTIMONIALS}
    />
  );
}
