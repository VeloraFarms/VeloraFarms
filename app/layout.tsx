import type { Metadata } from "next";
import { Playfair_Display, Poppins } from "next/font/google";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  style: ["normal", "italic"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Farmly Farms | Pure A2 Bilona Cow & Buffalo Ghee",
    template: "%s | Farmly Farms",
  },
  description:
    "Handcrafted A2 Bilona Cow and Buffalo Ghee from our own farm in Kemthal, Aligarh. Lab tested, 100% natural, no additives. Free shipping across India and COD available.",
  openGraph: { type: "website", siteName: "Farmly Farms", locale: "en_IN", images: ["/images/hero-desktop.png"] },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${playfair.variable} ${poppins.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
