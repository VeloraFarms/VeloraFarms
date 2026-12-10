import Link from "next/link";
import type { ReactNode } from "react";
import { CONTACT } from "@/lib/content";
import { AnnouncementBar } from "./announcement-bar";
import { Logo } from "./logo";
import { NAV_LINKS, POLICY_LINKS } from "./nav-links";
import {
  FacebookIcon,
  InstagramIcon,
  LeafIcon,
  MailIcon,
  PhoneIcon,
  PinIcon,
  PlusIcon,
  TruckIcon,
  WalletIcon,
  YoutubeIcon,
} from "./icons";

export function TopBar() {
  return <AnnouncementBar />;
}

// footer: one text size + line height so icons sit on the first line of text
const footHeading = "text-[clamp(1rem,0.95rem+0.25vw,1.2rem)] font-semibold leading-tight text-forest-900";
const footText = "text-[clamp(0.95rem,0.9rem+0.15vw,1.05rem)] leading-normal text-ink";
// bigger tap area without changing the layout
const footLink = "-my-1.5 py-1.5 transition-colors hover:text-gold-600";
const footIcon = "mt-[0.15em] h-[1.2em] w-[1.2em] shrink-0 text-forest-700";

const [emailUser, emailDomain] = CONTACT.email.split("@");

/**
 * Footer column. Phones: a collapsible accordion row (one open at a time).
 * Tablet+: a normal heading with the content always visible.
 */
function FootSection({ title, label, children }: { title: string; label?: string; children: ReactNode }) {
  const Wrap = label ? "nav" : "div";
  return (
    <Wrap aria-label={label} className="min-w-0">
      <details name="footer" className="border-b border-cream-200 sm:hidden">
        <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-3 text-[1.05rem] font-semibold text-forest-900">
          {title}
          <PlusIcon className="faq-plus h-5 w-5 shrink-0 text-forest-700 transition-transform" />
        </summary>
        <div className="pb-5">{children}</div>
      </details>
      <div className="hidden sm:block">
        <h3 className={footHeading}>{title}</h3>
        <div className="mt-4">{children}</div>
      </div>
    </Wrap>
  );
}

const linkList = (links: { href: string; label: string }[]) => (
  <ul className="flex flex-col gap-3">
    {links.map((l) => (
      <li key={l.href}>
        <Link href={l.href} className={`block w-fit ${footText} ${footLink}`}>
          {l.label}
        </Link>
      </li>
    ))}
  </ul>
);

export function SiteFooter() {
  return (
    <footer id="contact" className="w-full border-t border-cream-200 bg-cream-100">
      <div className="container-main grid grid-cols-1 gap-x-10 py-[clamp(2rem,5vw,4.5rem)] sm:grid-cols-2 sm:gap-y-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.7fr)_minmax(0,0.95fr)_minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-x-10">
        <div className="mb-5 sm:col-span-2 sm:mb-0 lg:col-span-1">
          <Logo size="lg" />
          <p className={`mt-4 max-w-[34ch] ${footText}`}>
            Traditional A2 Bilona Ghee from our family farm in Kemthal, Aligarh.
          </p>
        </div>

        {/* top border for the first accordion row on phones */}
        <div className="border-t border-cream-200 sm:contents sm:border-0">
          <FootSection title="Quick Links" label="Footer">
            {linkList(NAV_LINKS)}
          </FootSection>
        </div>

        <FootSection title="Help" label="Help">
          {linkList(POLICY_LINKS)}
        </FootSection>

        <FootSection title="Contact Us">
          <ul className="flex flex-col gap-3 leading-normal">
            <li>
              <a href={CONTACT.phoneHref} className={`flex items-start gap-3 ${footText} ${footLink}`}>
                <PhoneIcon className={footIcon} />
                <span>{CONTACT.phone}</span>
              </a>
            </li>
            <li>
              <a href={`mailto:${CONTACT.email}`} className={`flex items-start gap-3 ${footText} ${footLink}`}>
                <MailIcon className={footIcon} />
                <span className="min-w-0 wrap-break-word">
                  {emailUser}
                  <wbr />@{emailDomain}
                </span>
              </a>
            </li>
            <li className={`flex items-start gap-3 ${footText}`}>
              <PinIcon className={footIcon} />
              <address className="not-italic">
                {CONTACT.address[0]}
                <br />
                {CONTACT.address[1]}
              </address>
            </li>
          </ul>
        </FootSection>

        <FootSection title="Delivery & Payment">
          <ul className="flex flex-col gap-3">
            <li className={`flex items-start gap-3 font-medium ${footText}`}>
              <TruckIcon className={footIcon} /> Free Pan-India Shipping
            </li>
            <li className={`flex items-start gap-3 font-medium ${footText}`}>
              <WalletIcon className={footIcon} />
              <span>
                Cash on Delivery
                <span className="block font-normal text-ink-muted">Pay by cash or UPI at your door</span>
              </span>
            </li>
          </ul>
        </FootSection>
      </div>

      <div className="w-full bg-forest-900 text-cream-100">
        <div className="container-main flex flex-col items-center justify-between gap-3 py-4 text-[clamp(0.85rem,0.82rem+0.15vw,1rem)] sm:flex-row">
          <p className="flex items-center gap-2">
            <LeafIcon className="h-4 w-4 text-gold-300" />© 2026 Velora Farms. All Rights Reserved.
          </p>
          <ul className="flex items-center gap-1">
            {[
              { icon: InstagramIcon, label: "Instagram" },
              { icon: FacebookIcon, label: "Facebook" },
              { icon: YoutubeIcon, label: "YouTube" },
            ].map(({ icon: I, label }) => (
              <li key={label}>
                {/* TODO: add real social profile URLs */}
                <a
                  href="#"
                  aria-label={`Velora Farms on ${label}`}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-forest-800"
                >
                  <I className="h-5 w-5" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
