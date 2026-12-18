"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type ReactNode } from "react";
import type { PreviewView } from "@/components/preview/preview-client";
import { DEFAULT_PAGES, HOME_SECTIONS, POLICY_PATHS } from "@/lib/pages";
import { POLICY_KEYS, type PageContent, type PageKey, type PolicyKey } from "@/lib/types";
import { savePage } from "../../../_actions/content";
import { CtaInput, IconItems, IconPick, ListEditor, Picture, SaveBar, Section, Text } from "../../../_ui/editor";
import { EditorWithPreview, LivePreview } from "../../../_ui/LivePreview";
import { useRunAction } from "../../../_ui/Toast";
import { Card, inputCls } from "../../../_ui/ui";

/** Draft of one page: edit, preview, save or undo. */
function usePageDraft<K extends PageKey>(key: K, saved: PageContent[K]) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const [base, setBase] = useState(saved);
  const [value, setValue] = useState(saved);
  const dirty = useMemo(() => JSON.stringify(value) !== JSON.stringify(base), [value, base]);

  const save = () =>
    start(async () => {
      let cleaned: PageContent[K] | undefined;
      const ok = await run(async () => {
        const res = await savePage(key, value);
        if (res.ok) cleaned = res.data;
        return res;
      }, "Saved. The site shows it now.");
      if (ok && cleaned) {
        setBase(cleaned);
        setValue(cleaned);
        router.refresh();
      }
    });

  return { value, setValue, dirty, pending, save, reset: () => setValue(base) };
}

/** Updates one part of an object: up("hero", { title }) */
const updater =
  <T extends object>(set: (fn: (v: T) => T) => void) =>
  <S extends keyof T>(k: S, patch: Partial<T[S]>) =>
    set((v) => ({ ...v, [k]: { ...v[k], ...patch } }));

const LIVE_PATH: Record<PageKey, string> = { home: "/", about: "/about", benefits: "/benefits", shop: "/shop", contact: "/contact", policies: "/shipping-policy" };

export default function PageEditor({ page, pages }: { page: PageKey; pages: PageContent }) {
  switch (page) {
    case "home":
      return <HomeEditor pages={pages} />;
    case "about":
      return <AboutEditor pages={pages} />;
    case "benefits":
      return <BenefitsEditor pages={pages} />;
    case "shop":
      return <ShopEditor pages={pages} />;
    case "contact":
      return <ContactEditor pages={pages} />;
    case "policies":
      return <PoliciesEditor pages={pages} />;
  }
}

/** Editor column + live preview, with the save bar under the editor. */
function Layout<K extends PageKey>({
  pageKey,
  pages,
  draft,
  view,
  section,
  openHref,
  children,
}: {
  pageKey: K;
  pages: PageContent;
  draft: ReturnType<typeof usePageDraft<K>>;
  view: PreviewView;
  section: string;
  openHref?: string;
  children: ReactNode;
}) {
  const previewDraft = useMemo(() => ({ pages: { ...pages, [pageKey]: draft.value } }), [pages, pageKey, draft.value]);
  return (
    <EditorWithPreview preview={<LivePreview view={view} draft={previewDraft} section={section} openHref={openHref ?? LIVE_PATH[pageKey]} />}>
      <div className="flex flex-col gap-3">
        {children}
        <SaveBar dirty={draft.dirty} pending={draft.pending} onSave={draft.save} onReset={draft.reset} />
      </div>
    </EditorWithPreview>
  );
}

const Note = ({ children }: { children: ReactNode }) => (
  <p className="rounded-lg bg-cream-100 px-3 py-2 text-sm text-ink">{children}</p>
);

/* ===================================================================== home */

function HomeEditor({ pages }: { pages: PageContent }) {
  const draft = usePageDraft("home", pages.home);
  const h = draft.value;
  const up = updater(draft.setValue);
  const D = DEFAULT_PAGES.home;
  const [section, setSection] = useState("hero");
  const focus = setSection;
  const label = (k: string) => HOME_SECTIONS.find((s) => s.key === k)?.label ?? k;

  return (
    <Layout pageKey="home" pages={pages} draft={draft} view="home" section={section}>
      <Section id="hero" title="Top banner" hint="The big picture with the headline" onFocusSection={focus} defaultOpen>
        <Text label="Small line above the headline" value={h.hero.eyebrow} max={60} optional onChange={(eyebrow) => up("hero", { eyebrow })} />
        <Text label="Headline" value={h.hero.title} max={120} rows={2} hint="Press Enter to start a new line." onChange={(title) => up("hero", { title })} />
        <Text label="Text" value={h.hero.text} max={800} rows={3} optional onChange={(text) => up("hero", { text })} />
        <CtaInput label="First button" value={h.hero.primary} onChange={(primary) => up("hero", { primary })} />
        <CtaInput label="Second button" value={h.hero.secondary} onChange={(secondary) => up("hero", { secondary })} />
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <Picture label="Picture, laptop and desktop" aspect="aspect-[16/9]" value={h.hero.imageDesktop} fallback={D.hero.imageDesktop} onChange={(imageDesktop) => up("hero", { imageDesktop })} />
          <Picture label="Picture, phones" aspect="aspect-[9/16]" value={h.hero.imageMobile} fallback={D.hero.imageMobile} onChange={(imageMobile) => up("hero", { imageMobile })} />
        </div>
        <Text label="Picture description" value={h.hero.imageAlt} max={200} hint="Read out by screen readers. Describe the photo." onChange={(imageAlt) => up("hero", { imageAlt })} />
      </Section>

      <Section id="trust" title="Trust badges" hint="The four badges under the banner" onFocusSection={focus}>
        <Note>
          These badges are shared with the Shop page. Change them in <Link href="/admin/settings" className="font-semibold underline">Site Settings</Link>.
        </Note>
      </Section>

      <Section id="order" title="Section order" hint="Move sections up or down the page" onFocusSection={() => {}}>
        <ol className="flex flex-col gap-2">
          {h.order.map((k, i) => (
            <li key={k} className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-cream-200 bg-cream-50 px-3">
              <span className="font-medium text-forest-900">
                {i + 1}. {label(k)}
                {!h[k].show && <span className="ml-2 text-sm text-ink-muted">(hidden)</span>}
              </span>
              <span className="flex">
                {[
                  { t: "Move up", to: i - 1 },
                  { t: "Move down", to: i + 1 },
                ].map(({ t, to }) => (
                  <button
                    key={t}
                    type="button"
                    disabled={to < 0 || to >= h.order.length}
                    onClick={() => {
                      const order = [...h.order];
                      [order[i], order[to]] = [order[to], order[i]];
                      draft.setValue((v) => ({ ...v, order }));
                      setSection(k);
                    }}
                    className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-forest-700 hover:underline disabled:opacity-40"
                  >
                    {t}
                  </button>
                ))}
              </span>
            </li>
          ))}
        </ol>
      </Section>

      {h.order.map((k) => {
        const common = { id: k, title: label(k), onFocusSection: focus, show: h[k].show, onShow: (show: boolean) => up(k, { show }) };
        switch (k) {
          case "products":
            return (
              <Section key={k} {...common} hint="Products marked “Feature on the home page”">
                <Text label="Small line above the title" value={h.products.eyebrow} max={60} optional onChange={(eyebrow) => up("products", { eyebrow })} />
                <Text label="Title" value={h.products.title} max={120} onChange={(title) => up("products", { title })} />
                <Text label="Text under the title" value={h.products.sub} max={800} rows={2} optional onChange={(sub) => up("products", { sub })} />
                <div>
                  <label htmlFor="home-limit" className="mb-1 block text-sm font-semibold text-forest-900">
                    How many product cards (one per jar size)
                  </label>
                  <select id="home-limit" value={h.products.limit} onChange={(e) => up("products", { limit: Number(e.target.value) })} className={inputCls}>
                    {[4, 8, 12].map((n) => (
                      <option key={n} value={n}>
                        Up to {n}
                      </option>
                    ))}
                  </select>
                </div>
                <CtaInput label="Button under the products" value={h.products.button} onChange={(button) => up("products", { button })} />
              </Section>
            );
          case "trustbar":
            return (
              <Section key={k} {...common} hint="Slim gold band of short promises">
                <Note>Keep each line short (two to four words). Up to six.</Note>
                <ListEditor
                  items={h.trustbar.items}
                  onChange={(items) => up("trustbar", { items })}
                  max={6}
                  addLabel="Add Promise"
                  make={() => ({ icon: "check" as const, label: "" })}
                  render={(it, set) => (
                    <div className="grid gap-2 sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)]">
                      <IconPick value={it.icon} onChange={(icon) => set({ ...it, icon })} />
                      <Text label="Text" value={it.label} max={40} onChange={(l) => set({ ...it, label: l })} />
                    </div>
                  )}
                />
              </Section>
            );
          case "chooser":
            return (
              <Section key={k} {...common} hint="Our ghee side by side: colour, texture, taste and what each is best for">
                <Text label="Small line above the title" value={h.chooser.eyebrow} max={60} optional onChange={(eyebrow) => up("chooser", { eyebrow })} />
                <Text label="Title" value={h.chooser.title} max={120} onChange={(title) => up("chooser", { title })} />
                <Text label="Text under the title" value={h.chooser.sub} max={800} rows={2} optional onChange={(sub) => up("chooser", { sub })} />
                <ListEditor
                  items={h.chooser.items}
                  onChange={(items) => up("chooser", { items })}
                  max={4}
                  addLabel="Add Ghee"
                  make={() => ({ short: "", title: "", tagline: "", badge: "", colour: "", texture: "", taste: "", bestFor: "", image: "", imageAlt: "", href: "/shop", buttonLabel: "" })}
                  render={(it, set, i) => (
                    <div className="grid gap-2">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <Text label="Name" value={it.title} max={120} onChange={(title) => set({ ...it, title })} />
                        <Text label="Short name (tab on phones)" value={it.short} max={24} onChange={(short) => set({ ...it, short })} />
                      </div>
                      <Text label="Tagline" value={it.tagline} max={80} optional onChange={(tagline) => set({ ...it, tagline })} />
                      <Text label="Badge" value={it.badge} max={30} optional hint="e.g. Most premium. Leave empty for none." onChange={(badge) => set({ ...it, badge })} />
                      <div className="grid gap-2 sm:grid-cols-3">
                        <Text label="Colour" value={it.colour} max={60} optional onChange={(colour) => set({ ...it, colour })} />
                        <Text label="Texture" value={it.texture} max={60} optional onChange={(texture) => set({ ...it, texture })} />
                        <Text label="Taste" value={it.taste} max={60} optional onChange={(taste) => set({ ...it, taste })} />
                      </div>
                      <Text label="Best for" value={it.bestFor} max={160} optional onChange={(bestFor) => set({ ...it, bestFor })} />
                      <Picture label="Picture" value={it.image} fallback={D.chooser.items[i]?.image ?? ""} aspect="aspect-square" onChange={(image) => set({ ...it, image })} />
                      <Text label="Picture description" value={it.imageAlt} max={200} onChange={(imageAlt) => set({ ...it, imageAlt })} />
                      <CtaInput
                        label="Button (link it to a product page to show its sizes and price per litre)"
                        value={{ label: it.buttonLabel, href: it.href }}
                        onChange={(b) => set({ ...it, buttonLabel: b.label, href: b.href })}
                      />
                    </div>
                  )}
                />
              </Section>
            );
          case "journey":
            return (
              <Section key={k} {...common} hint="Scroll story from milk to jar. The photo changes as each step scrolls past.">
                <Text label="Small line above the title" value={h.journey.eyebrow} max={60} optional onChange={(eyebrow) => up("journey", { eyebrow })} />
                <Text label="Title" value={h.journey.title} max={120} onChange={(title) => up("journey", { title })} />
                <Text label="Text under the title" value={h.journey.text} max={800} rows={3} optional onChange={(text) => up("journey", { text })} />
                <p className="text-sm text-ink-muted">Numbers (optional, up to 4), e.g. “40 L” and “milk for 1 L of ghee”. Use only real figures from the farm.</p>
                <ListEditor
                  items={h.journey.stats}
                  onChange={(stats) => up("journey", { stats })}
                  max={4}
                  addLabel="Add Number"
                  make={() => ({ value: "", label: "" })}
                  render={(st, set) => (
                    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                      <Text label="Number" value={st.value} max={20} onChange={(value) => set({ ...st, value })} />
                      <Text label="What it means" value={st.label} max={60} onChange={(label) => set({ ...st, label })} />
                    </div>
                  )}
                />
                <ListEditor
                  items={h.journey.steps}
                  onChange={(steps) => up("journey", { steps })}
                  max={8}
                  addLabel="Add Step"
                  make={() => ({ title: "", text: "", image: "", imageAlt: "" })}
                  render={(st, set, i) => (
                    <div className="grid gap-2">
                      <Text label={`Step ${i + 1} title`} value={st.title} max={120} onChange={(title) => set({ ...st, title })} />
                      <Text label="Text" value={st.text} max={400} rows={3} optional onChange={(text) => set({ ...st, text })} />
                      <Picture label="Picture" value={st.image} fallback={D.journey.steps[i]?.image ?? ""} onChange={(image) => set({ ...st, image })} />
                      <Text label="Picture description" value={st.imageAlt} max={200} onChange={(imageAlt) => set({ ...st, imageAlt })} />
                    </div>
                  )}
                />
              </Section>
            );
          case "purity":
            return (
              <Section key={k} {...common} hint="Lab tests, FSSAI licence and what is not in the jar">
                <Text label="Small line above the title" value={h.purity.eyebrow} max={60} optional onChange={(eyebrow) => up("purity", { eyebrow })} />
                <Text label="Title" value={h.purity.title} max={120} onChange={(title) => up("purity", { title })} />
                <Text label="Text" value={h.purity.text} max={800} rows={3} optional onChange={(text) => up("purity", { text })} />
                <IconItems items={h.purity.checks} onChange={(checks) => up("purity", { checks })} max={6} addLabel="Add Point" />
                <Text label="FSSAI licence number" value={h.purity.fssai} max={20} optional hint="Shown as a badge. Leave empty to hide it." onChange={(fssai) => up("purity", { fssai })} />
                <CtaInput label="Lab report button (link to the report PDF or page)" value={h.purity.report} onChange={(report) => up("purity", { report })} />
                <Picture label="Picture" value={h.purity.image} fallback={D.purity.image} aspect="aspect-square" onChange={(image) => up("purity", { image })} />
                <Text label="Picture description" value={h.purity.imageAlt} max={200} onChange={(imageAlt) => up("purity", { imageAlt })} />
              </Section>
            );
          case "compare":
            return (
              <Section key={k} {...common} hint="Table of our ghee next to regular ghee, with two photos">
                <Text label="Small line above the title" value={h.compare.eyebrow} max={60} optional onChange={(eyebrow) => up("compare", { eyebrow })} />
                <Text label="Title" value={h.compare.title} max={120} onChange={(title) => up("compare", { title })} />
                <Text label="Text under the title" value={h.compare.sub} max={800} rows={2} optional onChange={(sub) => up("compare", { sub })} />
                <div className="grid gap-2 sm:grid-cols-2">
                  <Text label="Our column heading" value={h.compare.oursTitle} max={60} onChange={(oursTitle) => up("compare", { oursTitle })} />
                  <Text label="Other column heading" value={h.compare.otherTitle} max={60} onChange={(otherTitle) => up("compare", { otherTitle })} />
                </div>
                <ListEditor
                  items={h.compare.rows}
                  onChange={(rows) => up("compare", { rows })}
                  max={8}
                  addLabel="Add Row"
                  make={() => ({ label: "", ours: "", other: "" })}
                  render={(r, set) => (
                    <div className="grid gap-2">
                      <Text label="Compared on" value={r.label} max={40} onChange={(label) => set({ ...r, label })} />
                      <div className="grid gap-2 sm:grid-cols-2">
                        <Text label="Our ghee" value={r.ours} max={120} onChange={(ours) => set({ ...r, ours })} />
                        <Text label="Regular ghee" value={r.other} max={120} onChange={(other) => set({ ...r, other })} />
                      </div>
                    </div>
                  )}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Picture label="Main picture" value={h.compare.image} fallback={D.compare.image} onChange={(image) => up("compare", { image })} />
                  <Picture label="Small picture (on its corner)" value={h.compare.image2} fallback={D.compare.image2} onChange={(image2) => up("compare", { image2 })} />
                </div>
                <Text label="Main picture description" value={h.compare.imageAlt} max={200} onChange={(imageAlt) => up("compare", { imageAlt })} />
                <Text label="Small picture description" value={h.compare.image2Alt} max={200} onChange={(image2Alt) => up("compare", { image2Alt })} />
                <CtaInput label="Button under the table" value={h.compare.button} onChange={(button) => up("compare", { button })} />
              </Section>
            );
          case "bilona":
            return (
              <Section key={k} {...common} hint="Dark section with a photo and three points">
                <Text label="Small line above the title" value={h.bilona.eyebrow} max={60} optional onChange={(eyebrow) => up("bilona", { eyebrow })} />
                <Text label="Title" value={h.bilona.title} max={120} onChange={(title) => up("bilona", { title })} />
                <Text label="Text" value={h.bilona.text} max={800} rows={4} optional onChange={(text) => up("bilona", { text })} />
                <Picture label="Picture" value={h.bilona.image} fallback={D.bilona.image} onChange={(image) => up("bilona", { image })} />
                <Text label="Picture description" value={h.bilona.imageAlt} max={200} onChange={(imageAlt) => up("bilona", { imageAlt })} />
                <IconItems items={h.bilona.points} onChange={(points) => up("bilona", { points })} max={6} addLabel="Add Point" />
              </Section>
            );
          case "process":
            return (
              <Section key={k} {...common} hint="Numbered steps, also shown on the About page">
                <Text label="Small line above the title" value={h.process.eyebrow} max={60} optional onChange={(eyebrow) => up("process", { eyebrow })} />
                <Text label="Title" value={h.process.title} max={120} onChange={(title) => up("process", { title })} />
                <IconItems items={h.process.steps} onChange={(steps) => up("process", { steps })} max={6} addLabel="Add Step" />
              </Section>
            );
          case "benefits":
            return (
              <Section key={k} {...common} hint="Green band with icons">
                <Text label="Small line above the title" value={h.benefits.eyebrow} max={60} optional onChange={(eyebrow) => up("benefits", { eyebrow })} />
                <Text label="Title" value={h.benefits.title} max={120} onChange={(title) => up("benefits", { title })} />
                <ListEditor
                  items={h.benefits.items}
                  onChange={(items) => up("benefits", { items })}
                  max={12}
                  addLabel="Add Benefit"
                  make={() => ({ icon: "leaf" as const, label: "" })}
                  render={(it, set) => (
                    <div className="grid gap-2 sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)]">
                      <IconPick value={it.icon} onChange={(icon) => set({ ...it, icon })} />
                      <Text label="Text" value={it.label} max={60} onChange={(l) => set({ ...it, label: l })} />
                    </div>
                  )}
                />
              </Section>
            );
          case "farm":
            return (
              <Section key={k} {...common} hint="Photo, text and three facts">
                <Text label="Small line above the title" value={h.farm.eyebrow} max={60} optional onChange={(eyebrow) => up("farm", { eyebrow })} />
                <Text label="Title" value={h.farm.title} max={120} onChange={(title) => up("farm", { title })} />
                <Text label="Text" value={h.farm.text} max={800} rows={4} optional onChange={(text) => up("farm", { text })} />
                <Picture label="Picture" value={h.farm.image} fallback={D.farm.image} onChange={(image) => up("farm", { image })} />
                <Text label="Picture description" value={h.farm.imageAlt} max={200} onChange={(imageAlt) => up("farm", { imageAlt })} />
                <IconItems items={h.farm.facts} onChange={(facts) => up("farm", { facts })} max={6} addLabel="Add Fact" textRows={1} />
                <CtaInput label="Button" value={h.farm.button} onChange={(button) => up("farm", { button })} />
              </Section>
            );
          case "testimonials":
            return (
              <Section key={k} {...common} hint="Customer reviews">
                <Text label="Small line above the title" value={h.testimonials.eyebrow} max={60} optional onChange={(eyebrow) => up("testimonials", { eyebrow })} />
                <Text label="Title" value={h.testimonials.title} max={120} onChange={(title) => up("testimonials", { title })} />
                <Note>
                  Reviews you mark “Show on homepage” in <Link href="/admin/reviews" className="font-semibold underline">Reviews</Link> appear here. Until then, sample reviews are shown.
                </Note>
              </Section>
            );
          case "faq":
            return (
              <Section key={k} {...common} hint="Questions with a photo">
                <Text label="Small line above the title" value={h.faq.eyebrow} max={60} optional onChange={(eyebrow) => up("faq", { eyebrow })} />
                <Text label="Title" value={h.faq.title} max={120} onChange={(title) => up("faq", { title })} />
                <Text label="Text under the title" value={h.faq.sub} max={800} rows={2} optional onChange={(sub) => up("faq", { sub })} />
                <Picture label="Picture (laptop and up)" aspect="aspect-square" value={h.faq.image} fallback={D.faq.image} onChange={(image) => up("faq", { image })} />
                <Text label="Picture description" value={h.faq.imageAlt} max={200} onChange={(imageAlt) => up("faq", { imageAlt })} />
                <Note>
                  The questions themselves are in <Link href="/admin/settings" className="font-semibold underline">Site Settings</Link> (they are shared with the Contact page).
                </Note>
              </Section>
            );
          case "cta":
            return (
              <Section key={k} {...common} hint="Full-width picture at the end">
                <Text label="Small line above the title" value={h.cta.eyebrow} max={60} optional onChange={(eyebrow) => up("cta", { eyebrow })} />
                <Text label="Title" value={h.cta.title} max={120} onChange={(title) => up("cta", { title })} />
                <Text label="Text" value={h.cta.text} max={800} rows={2} optional onChange={(text) => up("cta", { text })} />
                <CtaInput label="Button" value={h.cta.button} onChange={(button) => up("cta", { button })} />
                <div className="grid gap-4 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                  <Picture label="Picture, laptop and desktop" aspect="aspect-[16/9]" value={h.cta.imageDesktop} fallback={D.cta.imageDesktop} onChange={(imageDesktop) => up("cta", { imageDesktop })} />
                  <Picture label="Picture, phones" aspect="aspect-[9/16]" value={h.cta.imageMobile} fallback={D.cta.imageMobile} onChange={(imageMobile) => up("cta", { imageMobile })} />
                </div>
                <Text label="Picture description" value={h.cta.imageAlt} max={200} onChange={(imageAlt) => up("cta", { imageAlt })} />
              </Section>
            );
        }
      })}
    </Layout>
  );
}

/* ==================================================================== about */

function AboutEditor({ pages }: { pages: PageContent }) {
  const draft = usePageDraft("about", pages.about);
  const a = draft.value;
  const up = updater(draft.setValue);
  const D = DEFAULT_PAGES.about;
  const [section, setSection] = useState("hero");

  return (
    <Layout pageKey="about" pages={pages} draft={draft} view="about" section={section}>
      <Section id="hero" title="Top section" hint="Headline, story and photo" onFocusSection={setSection} defaultOpen>
        <Text label="Small line above the headline" value={a.hero.eyebrow} max={60} optional onChange={(eyebrow) => up("hero", { eyebrow })} />
        <Text label="Headline" value={a.hero.title} max={120} onChange={(title) => up("hero", { title })} />
        <Text label="Text" value={a.hero.text} max={1200} rows={4} optional onChange={(text) => up("hero", { text })} />
        <Text label="Location" value={a.hero.location} max={120} optional onChange={(location) => up("hero", { location })} />
        <Picture label="Picture" value={a.hero.image} fallback={D.hero.image} onChange={(image) => up("hero", { image })} />
        <Text label="Picture description" value={a.hero.imageAlt} max={200} onChange={(imageAlt) => up("hero", { imageAlt })} />
      </Section>

      <Section id="values" title="What we stand for" hint="Cards with icons" onFocusSection={setSection} show={a.values.show} onShow={(show) => up("values", { show })}>
        <Text label="Small line above the title" value={a.values.eyebrow} max={60} optional onChange={(eyebrow) => up("values", { eyebrow })} />
        <Text label="Title" value={a.values.title} max={120} onChange={(title) => up("values", { title })} />
        <Text label="Text under the title" value={a.values.sub} max={800} rows={2} optional onChange={(sub) => up("values", { sub })} />
        <IconItems items={a.values.items} onChange={(items) => up("values", { items })} max={8} addLabel="Add Card" />
      </Section>

      <Section id="story" title="Our tradition" hint="Photo with paragraphs" onFocusSection={setSection} show={a.story.show} onShow={(show) => up("story", { show })}>
        <Text label="Small line above the title" value={a.story.eyebrow} max={60} optional onChange={(eyebrow) => up("story", { eyebrow })} />
        <Text label="Title" value={a.story.title} max={120} onChange={(title) => up("story", { title })} />
        <Text label="Text" value={a.story.text} max={3000} rows={7} hint="Leave an empty line between paragraphs." onChange={(text) => up("story", { text })} />
        <Text label="Line at the end" value={a.story.note} max={120} optional onChange={(note) => up("story", { note })} />
        <Picture label="Picture" value={a.story.image} fallback={D.story.image} onChange={(image) => up("story", { image })} />
        <Text label="Picture description" value={a.story.imageAlt} max={200} onChange={(imageAlt) => up("story", { imageAlt })} />
      </Section>

      <Section id="process" title="5-step process" onFocusSection={setSection} show={a.process.show} onShow={(show) => up("process", { show })}>
        <Text label="Small line above the title" value={a.process.eyebrow} max={60} optional onChange={(eyebrow) => up("process", { eyebrow })} />
        <Text label="Title" value={a.process.title} max={120} onChange={(title) => up("process", { title })} />
        <Note>
          The steps are shared with the home page. Change them in <Link href="/admin/pages/home" className="font-semibold underline">Home</Link>, under 5-step process.
        </Note>
      </Section>

      <Section id="cta" title="Closing banner" hint="Green band with two buttons" onFocusSection={setSection} show={a.cta.show} onShow={(show) => up("cta", { show })}>
        <Text label="Title" value={a.cta.title} max={120} onChange={(title) => up("cta", { title })} />
        <Text label="Text" value={a.cta.text} max={800} rows={2} optional onChange={(text) => up("cta", { text })} />
        <CtaInput label="First button" value={a.cta.primary} onChange={(primary) => up("cta", { primary })} />
        <CtaInput label="Second button" value={a.cta.secondary} onChange={(secondary) => up("cta", { secondary })} />
      </Section>
    </Layout>
  );
}

/* ================================================================= benefits */

function BenefitsEditor({ pages }: { pages: PageContent }) {
  const draft = usePageDraft("benefits", pages.benefits);
  const b = draft.value;
  const up = updater(draft.setValue);
  const D = DEFAULT_PAGES.benefits;
  const [section, setSection] = useState("hero");
  const column = (k: "bilona" | "regular", patch: Partial<typeof b.compare.bilona>) => up("compare", { [k]: { ...b.compare[k], ...patch } });

  return (
    <Layout pageKey="benefits" pages={pages} draft={draft} view="benefits" section={section}>
      <Section id="hero" title="Top section" hint="Headline, text and photo" onFocusSection={setSection} defaultOpen>
        <Text label="Small line above the headline" value={b.hero.eyebrow} max={60} optional onChange={(eyebrow) => up("hero", { eyebrow })} />
        <Text label="Headline" value={b.hero.title} max={120} onChange={(title) => up("hero", { title })} />
        <Text label="Text" value={b.hero.text} max={1200} rows={4} optional onChange={(text) => up("hero", { text })} />
        <Picture label="Picture" value={b.hero.image} fallback={D.hero.image} onChange={(image) => up("hero", { image })} />
        <Text label="Picture description" value={b.hero.imageAlt} max={200} onChange={(imageAlt) => up("hero", { imageAlt })} />
      </Section>

      <Section id="benefits" title="Benefits" hint="Cards with icons" onFocusSection={setSection} show={b.benefits.show} onShow={(show) => up("benefits", { show })}>
        <Text label="Small line above the title" value={b.benefits.eyebrow} max={60} optional onChange={(eyebrow) => up("benefits", { eyebrow })} />
        <Text label="Title" value={b.benefits.title} max={120} onChange={(title) => up("benefits", { title })} />
        <Text label="Text under the title" value={b.benefits.sub} max={800} rows={2} optional onChange={(sub) => up("benefits", { sub })} />
        <IconItems items={b.benefits.items} onChange={(items) => up("benefits", { items })} max={12} addLabel="Add Benefit" />
      </Section>

      <Section id="compare" title="Comparison" hint="Bilona ghee next to regular ghee" onFocusSection={setSection} show={b.compare.show} onShow={(show) => up("compare", { show })}>
        <Text label="Small line above the title" value={b.compare.eyebrow} max={60} optional onChange={(eyebrow) => up("compare", { eyebrow })} />
        <Text label="Title" value={b.compare.title} max={120} onChange={(title) => up("compare", { title })} />
        <Text label="Text under the title" value={b.compare.sub} max={800} rows={2} optional onChange={(sub) => up("compare", { sub })} />
        <Text label="Our ghee: title" value={b.compare.bilona.title} max={120} onChange={(title) => column("bilona", { title })} />
        <Text label="Our ghee: points" value={b.compare.bilona.points.join("\n")} max={1600} rows={5} hint="One per line." onChange={(t) => column("bilona", { points: t.split("\n") })} />
        <Text label="Regular ghee: title" value={b.compare.regular.title} max={120} onChange={(title) => column("regular", { title })} />
        <Text label="Regular ghee: points" value={b.compare.regular.points.join("\n")} max={1600} rows={5} hint="One per line." onChange={(t) => column("regular", { points: t.split("\n") })} />
      </Section>

      <Section id="uses" title="Everyday use" hint="Ways to use ghee" onFocusSection={setSection} show={b.uses.show} onShow={(show) => up("uses", { show })}>
        <Text label="Small line above the title" value={b.uses.eyebrow} max={60} optional onChange={(eyebrow) => up("uses", { eyebrow })} />
        <Text label="Title" value={b.uses.title} max={120} onChange={(title) => up("uses", { title })} />
        <Text label="Text under the title" value={b.uses.sub} max={800} rows={2} optional onChange={(sub) => up("uses", { sub })} />
        <IconItems items={b.uses.items} onChange={(items) => up("uses", { items })} max={8} addLabel="Add Card" />
      </Section>

      <Section id="note" title="Small print" hint="Health note under the cards" onFocusSection={setSection}>
        <Text
          label="Note"
          value={b.note}
          max={800}
          rows={3}
          optional
          hint="Keep a line saying this is not medical advice, since the page talks about health."
          onChange={(note) => draft.setValue((v) => ({ ...v, note }))}
        />
      </Section>

      <Section id="cta" title="Closing banner" hint="Green band with two buttons" onFocusSection={setSection} show={b.cta.show} onShow={(show) => up("cta", { show })}>
        <Text label="Title" value={b.cta.title} max={120} onChange={(title) => up("cta", { title })} />
        <Text label="Text" value={b.cta.text} max={800} rows={2} optional onChange={(text) => up("cta", { text })} />
        <CtaInput label="First button" value={b.cta.primary} onChange={(primary) => up("cta", { primary })} />
        <CtaInput label="Second button" value={b.cta.secondary} onChange={(secondary) => up("cta", { secondary })} />
      </Section>
    </Layout>
  );
}

/* ===================================================================== shop */

function ShopEditor({ pages }: { pages: PageContent }) {
  const draft = usePageDraft("shop", pages.shop);
  const s = draft.value;
  const up = updater(draft.setValue);
  const [section, setSection] = useState("header");

  return (
    <Layout pageKey="shop" pages={pages} draft={draft} view="shop" section={section}>
      <Section id="header" title="Page heading" onFocusSection={setSection} defaultOpen>
        <Text label="Small line above the title" value={s.header.eyebrow} max={60} optional onChange={(eyebrow) => up("header", { eyebrow })} />
        <Text label="Title" value={s.header.title} max={120} onChange={(title) => up("header", { title })} />
        <Text label="Text under the title" value={s.header.sub} max={800} rows={2} optional onChange={(sub) => up("header", { sub })} />
      </Section>

      <Section id="products" title="Products" onFocusSection={setSection}>
        <Note>
          Products, prices and filters come from <Link href="/admin/products" className="font-semibold underline">Products</Link>.
        </Note>
      </Section>

      <Section id="trust" title="Trust badges" onFocusSection={setSection} show={s.showTrust} onShow={(showTrust) => draft.setValue((v) => ({ ...v, showTrust }))}>
        <Note>
          The badges are shared with the home page. Change them in <Link href="/admin/settings" className="font-semibold underline">Site Settings</Link>.
        </Note>
      </Section>

      <Section id="compare" title="Comparison" hint="Which ghee to choose" onFocusSection={setSection} show={s.compare.show} onShow={(show) => up("compare", { show })}>
        <Text label="Small line above the title" value={s.compare.eyebrow} max={60} optional onChange={(eyebrow) => up("compare", { eyebrow })} />
        <Text label="Title" value={s.compare.title} max={120} onChange={(title) => up("compare", { title })} />
        <Text label="Text under the title" value={s.compare.sub} max={800} rows={2} optional onChange={(sub) => up("compare", { sub })} />
        <ListEditor
          items={s.compare.columns}
          onChange={(columns) => up("compare", { columns })}
          max={3}
          addLabel="Add Column"
          make={() => ({ title: "", points: [] })}
          render={(c, set) => (
            <div className="flex flex-col gap-2">
              <Text label="Column title" value={c.title} max={120} onChange={(title) => set({ ...c, title })} />
              <Text label="Points" value={c.points.join("\n")} max={1600} rows={5} hint="One per line." onChange={(t) => set({ ...c, points: t.split("\n") })} />
            </div>
          )}
        />
      </Section>
    </Layout>
  );
}

/* ================================================================== contact */

function ContactEditor({ pages }: { pages: PageContent }) {
  const draft = usePageDraft("contact", pages.contact);
  const c = draft.value;
  const up = updater(draft.setValue);
  const set = (patch: Partial<typeof c>) => draft.setValue((v) => ({ ...v, ...patch }));
  const [section, setSection] = useState("header");

  return (
    <Layout pageKey="contact" pages={pages} draft={draft} view="contact" section={section}>
      <Section id="header" title="Page heading" onFocusSection={setSection} defaultOpen>
        <Text label="Small line above the title" value={c.header.eyebrow} max={60} optional onChange={(eyebrow) => up("header", { eyebrow })} />
        <Text label="Title" value={c.header.title} max={120} onChange={(title) => up("header", { title })} />
        <Text label="Text under the title" value={c.header.sub} max={800} rows={2} optional onChange={(sub) => up("header", { sub })} />
      </Section>

      <Section id="details" title="Contact cards and form" onFocusSection={setSection}>
        <Note>
          The phone number, email and address come from <Link href="/admin/settings" className="font-semibold underline">Site Settings</Link>.
        </Note>
        <Text label="Line under the phone number" value={c.phoneNote} max={120} optional onChange={(phoneNote) => set({ phoneNote })} />
        <Text label="Line under the email" value={c.emailNote} max={120} optional onChange={(emailNote) => set({ emailNote })} />
        <Text label="Line under the address" value={c.addressNote} max={120} optional onChange={(addressNote) => set({ addressNote })} />
        <Text label="Form title" value={c.formTitle} max={120} onChange={(formTitle) => set({ formTitle })} />
      </Section>

      <Section id="faq" title="FAQs" onFocusSection={setSection} show={c.faq.show} onShow={(show) => up("faq", { show })}>
        <Text label="Small line above the title" value={c.faq.eyebrow} max={60} optional onChange={(eyebrow) => up("faq", { eyebrow })} />
        <Text label="Title" value={c.faq.title} max={120} onChange={(title) => up("faq", { title })} />
        <Note>
          The questions are in <Link href="/admin/settings" className="font-semibold underline">Site Settings</Link> (shared with the home page).
        </Note>
      </Section>
    </Layout>
  );
}

/* ================================================================= policies */

const POLICY_LABELS: Record<PolicyKey, string> = { shipping: "Shipping", refund: "Returns", privacy: "Privacy", terms: "Terms" };

function PoliciesEditor({ pages }: { pages: PageContent }) {
  const draft = usePageDraft("policies", pages.policies);
  const p = draft.value;
  const [which, setWhich] = useState<PolicyKey>("shipping");
  const doc = p[which];
  const setDoc = (patch: Partial<typeof doc>) => draft.setValue((v) => ({ ...v, [which]: { ...v[which], ...patch } }));

  return (
    <Layout pageKey="policies" pages={pages} draft={draft} view={which} section="top" openHref={POLICY_PATHS[which]}>
      <Card className="flex flex-col gap-4 p-4 sm:p-5">
        <Text label="Last updated" value={p.updated} max={40} hint="Shown under the title of every policy, e.g. 10 December 2026." onChange={(updated) => draft.setValue((v) => ({ ...v, updated }))} />
        <div role="tablist" aria-label="Policy" className="flex flex-wrap gap-1">
          {POLICY_KEYS.map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={which === k}
              onClick={() => setWhich(k)}
              className="inline-flex min-h-11 items-center rounded-full border border-cream-200 bg-white px-4 text-sm font-semibold text-ink-muted aria-selected:border-forest-800 aria-selected:bg-forest-800 aria-selected:text-cream-50"
            >
              {POLICY_LABELS[k]}
            </button>
          ))}
        </div>
        <Text label="Title" value={doc.title} max={120} onChange={(title) => setDoc({ title })} />
        <Text
          label="Text"
          value={doc.body}
          max={20000}
          rows={22}
          onChange={(body) => setDoc({ body })}
          hint={
            <>
              <code>## Heading</code> starts a section, <code>- </code> starts a bullet, an empty line starts a new paragraph, <code>**bold**</code>,{" "}
              <code>[link text](/shipping-policy)</code>. <code>{"{phone}"}</code>, <code>{"{email}"}</code>, <code>{"{shipping}"}</code> and <code>{"{store}"}</code>{" "}
              are filled in from Site Settings and Delivery.
            </>
          }
        />
      </Card>
    </Layout>
  );
}
