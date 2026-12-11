import { Drawers } from "@/components/drawers";
import { MobileTabBar } from "@/components/mobile-tabbar";
import { Navbar } from "@/components/navbar";
import { SiteFooter, TopBar } from "@/components/site-chrome";
import { SiteDataProvider } from "@/components/site-data";
import { StoreProvider } from "@/components/store";
import { getCatalog, getSettings } from "@/lib/server/catalog";

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const [{ products, categories }, settings] = await Promise.all([getCatalog(), getSettings()]);
  return (
    <SiteDataProvider value={{ products, categories, settings }}>
      <StoreProvider>
        <TopBar items={settings.content.announcements} />
        <Navbar />
        <div className="flex flex-1 flex-col">{children}</div>
        <SiteFooter settings={settings} />
        <MobileTabBar />
        <Drawers />
      </StoreProvider>
    </SiteDataProvider>
  );
}
