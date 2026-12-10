import type { Metadata } from "next";
import { Playfair_Display, Poppins } from "next/font/google";
import { Drawers } from "@/components/drawers";
import { MobileTabBar } from "@/components/mobile-tabbar";
import { Navbar } from "@/components/navbar";
import { SiteFooter, TopBar } from "@/components/site-chrome";
import { StoreProvider } from "@/components/store";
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
    default: "Velora Farms | Pure A2 Bilona Cow & Buffalo Ghee",
    template: "%s | Velora Farms",
  },
  description:
    "Handcrafted A2 Bilona Cow and Buffalo Ghee from our own farm in Kemthal, Aligarh. Lab tested, 100% natural, no additives. Free shipping across India and COD available.",
  openGraph: { type: "website", siteName: "Velora Farms", locale: "en_IN", images: ["/images/hero-desktop.png"] },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${playfair.variable} ${poppins.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <StoreProvider>
          <TopBar />
          <Navbar />
          <div className="flex flex-1 flex-col">{children}</div>
          <SiteFooter />
          <MobileTabBar />
          <Drawers />
        </StoreProvider>
      </body>
    </html>
  );
}
