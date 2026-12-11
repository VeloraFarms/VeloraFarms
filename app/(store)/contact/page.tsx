import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { MailIcon, PhoneIcon, PinIcon, PlusIcon } from "@/components/icons";
import { PageHeader, SectionHeading } from "@/components/ui";
import { CONTACT, FAQS } from "@/lib/content";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Call, email or write to Velora Farms in Kemthal, Aligarh for orders, bulk enquiries and questions about our ghee.",
  alternates: { canonical: "/contact" },
};

const [emailUser, emailDomain] = CONTACT.email.split("@");

const CARDS = [
  {
    icon: PhoneIcon,
    title: "Call Us",
    body: CONTACT.phone,
    href: CONTACT.phoneHref,
    note: "For orders and delivery questions",
  },
  {
    icon: MailIcon,
    title: "Email Us",
    body: (
      <>
        {emailUser}
        <wbr />@{emailDomain}
      </>
    ),
    href: `mailto:${CONTACT.email}`,
    note: "For questions, feedback and bulk orders",
  },
  {
    icon: PinIcon,
    title: "Our Farm",
    body: CONTACT.address.join(" "),
    note: "Velora Farms",
  },
];

export default function ContactPage() {
  return (
    <main className="flex-1">
      <PageHeader
        crumbs={[{ href: "/", label: "Home" }, { label: "Contact" }]}
        eyebrow="We're Here to Help"
        title="Contact Us"
        sub="Questions about our ghee, your order or bulk and gifting orders? Call, email or send us a message."
      />

      <section aria-label="Contact details and form" className="section-y w-full">
        <div className="container-main grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-14">
          <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 lg:gap-4">
            {CARDS.map(({ icon: I, title, body, href, note }) => {
              const content = (
                <>
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cream-100 text-forest-800">
                    <I className="h-6 w-6" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold uppercase tracking-[0.15em] text-gold-600">{title}</span>
                    <span className="mt-0.5 block wrap-break-word text-(length:--text-fluid-lg) font-semibold leading-snug text-forest-900">
                      {body}
                    </span>
                    <span className="mt-0.5 block text-[0.95rem] text-ink-muted">{note}</span>
                  </span>
                </>
              );
              const cls =
                "flex h-full items-start gap-4 rounded-2xl border border-cream-200 bg-white p-5 shadow-sm sm:flex-col lg:flex-row";
              return (
                <li key={title}>
                  {href ? (
                    <a href={href} className={`${cls} transition-colors hover:border-forest-700`}>
                      {content}
                    </a>
                  ) : (
                    <div className={cls}>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="rounded-2xl border border-cream-200 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
            <h2 className="font-serif text-(length:--text-fluid-h3) font-bold text-forest-900">Send Us a Message</h2>
            <div className="mt-5">
              <ContactForm />
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="contact-faq" className="section-y w-full bg-cream-100">
        <div className="container-main">
          <SectionHeading id="contact-faq" eyebrow="FAQs" title="Common Questions" />
          <div className="mx-auto mt-[clamp(2rem,4vw,3rem)] flex max-w-4xl flex-col gap-3">
            {FAQS.map((f) => (
              <details key={f.q} name="faq" className="rounded-xl border border-cream-200 bg-cream-50">
                <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 px-4 py-4 font-semibold text-forest-900 sm:px-6">
                  <span className="text-[clamp(1rem,0.95rem+0.25vw,1.2rem)]">{f.q}</span>
                  <PlusIcon className="faq-plus h-5 w-5 shrink-0 text-forest-700 transition-transform" />
                </summary>
                <p className="max-w-[65ch] px-4 pb-5 text-[clamp(0.95rem,0.9rem+0.2vw,1.125rem)] leading-relaxed text-ink sm:px-6">
                  {f.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
