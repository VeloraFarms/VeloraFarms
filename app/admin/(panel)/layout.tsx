import { cookies } from "next/headers";
import { Suspense } from "react";
import { adminBadges } from "@/lib/server/admin";
import { ADMIN_NAV_COOKIE } from "@/lib/auth-cookies";
import AdminNav from "../_ui/AdminNav";
import { ToastProvider } from "../_ui/Toast";

async function NavWithBadges() {
  const [badges, jar] = await Promise.all([adminBadges(), cookies()]);
  return <AdminNav badges={badges} collapsed={jar.get(ADMIN_NAV_COOKIE)?.value === "collapsed"} />;
}

export default function AdminPanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <ToastProvider>
      <div className="min-h-dvh w-full bg-cream-50 text-ink lg:grid lg:grid-cols-[auto_minmax(0,1fr)] print:block print:bg-white">
        <Suspense
          fallback={
            <>
              <div aria-hidden="true" className="sticky top-0 hidden h-dvh w-64 bg-forest-900 lg:block print:hidden 3xl:w-72" />
              <div aria-hidden="true" className="sticky top-0 z-40 h-16 bg-forest-900 lg:hidden print:hidden" />
            </>
          }
        >
          <NavWithBadges />
        </Suspense>
        <main className="min-w-0 px-[clamp(1rem,3vw,2.5rem)] py-5 lg:py-8 print:p-0">
          <div className="mx-auto w-full max-w-[1800px]">{children}</div>
        </main>
      </div>
    </ToastProvider>
  );
}
