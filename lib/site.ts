// TODO: set NEXT_PUBLIC_SITE_URL to the live domain (e.g. https://velorafarms.in) before launch.
// Used for canonical URLs, Open Graph images, sitemap.xml and product structured data.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
