import { ContactForm } from "@/components/contact-form";
import { MailIcon, PhoneIcon, PinIcon } from "@/components/icons";
import { PageHeader, SectionHeading } from "@/components/ui";
import type { ContactContent, ContentSettings, StoreSettings } from "@/lib/types";
import { phoneHref } from "@/lib/settings";
import { FaqList } from "./home-view";

/** The Contact page, built only from its props (storefront and admin preview). */
export function ContactView({ contact, store, faqs }: { contact: ContactContent; store: StoreSettings; faqs: ContentSettings["faqs"] }) {
  const [emailUser, emailDomain] = store.email.split("@");
  const address = [store.addressLine1, store.addressLine2].filter(Boolean).join(" ");

  const cards = [
    store.phone &&
      (store.phone2
        ? {
            // two numbers: each is its own link, so the card itself is not one
            icon: PhoneIcon,
            title: "Call Us",
            body: (
              <span className="flex flex-col">
                {[store.phone, store.phone2].map((p) => (
                  <a key={p} href={phoneHref(p)} className="w-fit py-1 hover:text-forest-700 hover:underline">
                    {p}
                  </a>
                ))}
              </span>
            ),
            href: "",
            note: contact.phoneNote,
          }
        : { icon: PhoneIcon, title: "Call Us", body: store.phone, href: phoneHref(store.phone), note: contact.phoneNote }),
    store.email && {
      icon: MailIcon,
      title: "Email Us",
      body: (
        <>
          {emailUser}
          <wbr />@{emailDomain}
        </>
      ),
      href: `mailto:${store.email}`,
      note: contact.emailNote,
    },
    address && { icon: PinIcon, title: "Our Farm", body: address, href: "", note: contact.addressNote },
  ].filter((c) => !!c);

  return (
    <main className="flex-1">
      <PageHeader
        crumbs={[{ href: "/", label: "Home" }, { label: "Contact" }]}
        eyebrow={contact.header.eyebrow || undefined}
        title={contact.header.title}
        sub={contact.header.sub || undefined}
      />

      <section data-section="details" aria-label="Contact details and form" className="section-y w-full">
        <div className="container-main grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-14">
          <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 lg:gap-4">
            {cards.map(({ icon: I, title, body, href, note }) => {
              const content = (
                <>
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cream-100 text-forest-800">
                    <I className="h-6 w-6" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold uppercase tracking-[0.15em] text-gold-600">{title}</span>
                    <span className="mt-0.5 block wrap-break-word text-(length:--text-fluid-lg) font-semibold leading-snug text-forest-900">{body}</span>
                    {note && <span className="mt-0.5 block text-[0.95rem] text-ink-muted">{note}</span>}
                  </span>
                </>
              );
              const cls = "flex h-full items-start gap-4 rounded-2xl border border-cream-200 bg-white p-5 shadow-sm sm:flex-col lg:flex-row";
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
            <h2 className="font-serif text-(length:--text-fluid-h3) font-bold text-forest-900">{contact.formTitle}</h2>
            <div className="mt-5">
              <ContactForm />
            </div>
          </div>
        </div>
      </section>

      {contact.faq.show && faqs.length > 0 && (
        <section data-section="faq" aria-labelledby="contact-faq" className="section-y w-full bg-cream-100">
          <div className="container-main">
            <SectionHeading id="contact-faq" eyebrow={contact.faq.eyebrow} title={contact.faq.title} />
            <div className="mx-auto mt-[clamp(2rem,4vw,3rem)] max-w-4xl">
              <FaqList faqs={faqs} itemClass="bg-cream-50" />
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
