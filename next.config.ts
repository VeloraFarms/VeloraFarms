import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // product pages from before the sizes moved to litres
  async redirects() {
    return [
      ["a2-desi-cow-ghee-500g", "a2-cow-bilona-ghee-500ml"],
      ["a2-desi-cow-ghee-1kg", "a2-cow-bilona-ghee-1l"],
      ["a2-desi-cow-ghee-5kg", "a2-cow-bilona-ghee-5l"],
      ["pure-buffalo-ghee-1kg", "buffalo-bilona-ghee-1l"],
    ]
      .map(([from, to]) => ({ source: `/products/${from}`, destination: `/products/${to}`, permanent: true }))
      // stock is now edited inside each product
      .concat([{ source: "/admin/stock", destination: "/admin/products", permanent: false }]);
  },
  partialPrefetching: true,
  images: {
    // product photos uploaded from the admin panel are served by ImageKit
    remotePatterns: [{ protocol: "https", hostname: "ik.imagekit.io" }],
    qualities: [75, 85],
    formats: ["image/avif", "image/webp"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
