"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type Dispatch, type ReactNode, type SetStateAction } from "react";
import type { PreviewView } from "@/components/preview/preview-client";
import { ICON_KEYS } from "@/lib/settings";
import type { ContentSettings, IconKey, SiteSettings, StoreSettings } from "@/lib/types";
import { saveContentSettings, saveStoreSettings } from "../../_actions/content";
import { EditorWithPreview, LivePreview } from "../../_ui/LivePreview";
import { useRunAction } from "../../_ui/Toast";
import { btn, Card, CardTitle, Field, inputCls, textareaCls } from "../../_ui/ui";

type Setter<T> = Dispatch<SetStateAction<T>>;

/** Site settings with a live preview of the page they show up on. */
export default function SettingsForm({ settings, alertEmail }: { settings: SiteSettings; alertEmail: string }) {
  const [store, setStore] = useState(settings.store);
  const [alert, setAlert] = useState(alertEmail);
  const [ann, setAnn] = useState(settings.content.announcements);
  const [trust, setTrust] = useState(settings.content.trust);
  const [faqs, setFaqs] = useState(settings.content.faqs);
  const [view, setView] = useState<PreviewView>("home");
  const [section, setSection] = useState("top");

  const draft = useMemo(
    () => ({ settings: { ...settings, store, content: { announcements: ann, trust, faqs } } }),
    [settings, store, ann, trust, faqs],
  );
  // focusing a part of the form shows where it appears on the site
  const focus = (v: PreviewView, s: string) => () => {
    setView(v);
    setSection(s);
  };

  return (
    <EditorWithPreview
      preview={
        <LivePreview
          view={view}
          draft={draft}
          section={section}
          openHref={view === "contact" ? "/contact" : "/"}
          extra={
            <select aria-label="Page to preview" value={view} onChange={(e) => setView(e.target.value as PreviewView)} className="min-h-9 rounded-lg border border-cream-200 bg-white px-2 text-sm font-semibold">
              <option value="home">Home page</option>
              <option value="contact">Contact page</option>
              <option value="shop">Shop page</option>
            </select>
          }
        />
      }
    >
      <div className="@container flex flex-col gap-6">
        <div onFocusCapture={focus("contact", "details")}>
          <StoreForm s={store} setS={setStore} alert={alert} setAlert={setAlert} />
        </div>
        <ContentForm ann={ann} setAnn={setAnn} trust={trust} setTrust={setTrust} faqs={faqs} setFaqs={setFaqs} focus={focus} />
      </div>
    </EditorWithPreview>
  );
}

function StoreForm({ s, setS, alert, setAlert }: { s: StoreSettings; setS: Setter<StoreSettings>; alert: string; setAlert: Setter<string> }) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const set = (k: keyof StoreSettings) => (e: { target: { value: string } }) => setS((x) => ({ ...x, [k]: e.target.value }));

  return (
    <Card className="p-4 sm:p-5 lg:p-6">
      <CardTitle hint="Shown in the footer, Contact page, policy pages and order confirmation.">Store details</CardTitle>
      <form
        className="grid gap-4 @lg:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            if (await run(() => saveStoreSettings(s, alert), "Store details saved")) router.refresh();
          });
        }}
      >
        <Field label="Store name" htmlFor="s-name">
          <input id="s-name" value={s.name} onChange={set("name")} required maxLength={80} className={inputCls} />
        </Field>
        <Field label="Phone" htmlFor="s-phone">
          <input id="s-phone" type="tel" value={s.phone} onChange={set("phone")} maxLength={20} placeholder="+91 98765 43210" className={inputCls} />
        </Field>
        <Field label="Secondary phone" htmlFor="s-phone2" hint="Optional. Shown under the main number in the footer and on the Contact page.">
          <input id="s-phone2" type="tel" value={s.phone2} onChange={set("phone2")} maxLength={20} placeholder="+91 98765 43210" className={inputCls} />
        </Field>
        <Field label="Email" htmlFor="s-email" hint="Shown to customers in the footer and on the Contact page.">
          <input id="s-email" type="email" value={s.email} onChange={set("email")} maxLength={120} className={inputCls} />
        </Field>
        <Field
          label="Order alert email"
          htmlFor="s-alert"
          hint="New orders and payment alerts are sent here. Not shown on the site. Leave empty to use the email above."
        >
          <input id="s-alert" type="email" value={alert} onChange={(e) => setAlert(e.target.value)} maxLength={120} placeholder={s.email || undefined} className={inputCls} />
        </Field>
        <Field label="Footer line" htmlFor="s-tagline" className="@lg:col-span-2">
          <input id="s-tagline" value={s.tagline} onChange={set("tagline")} maxLength={200} className={inputCls} />
        </Field>
        <Field label="Address, line 1" htmlFor="s-a1">
          <input id="s-a1" value={s.addressLine1} onChange={set("addressLine1")} maxLength={120} className={inputCls} />
        </Field>
        <Field label="Address, line 2" htmlFor="s-a2">
          <input id="s-a2" value={s.addressLine2} onChange={set("addressLine2")} maxLength={120} className={inputCls} />
        </Field>
        <Field label="Instagram link" htmlFor="s-ig" optional>
          <input id="s-ig" type="url" value={s.instagram} onChange={set("instagram")} placeholder="https://instagram.com/..." className={inputCls} />
        </Field>
        <Field label="Facebook link" htmlFor="s-fb" optional>
          <input id="s-fb" type="url" value={s.facebook} onChange={set("facebook")} placeholder="https://facebook.com/..." className={inputCls} />
        </Field>
        <Field label="YouTube link" htmlFor="s-yt" optional>
          <input id="s-yt" type="url" value={s.youtube} onChange={set("youtube")} placeholder="https://youtube.com/..." className={inputCls} />
        </Field>
        <p className="text-sm text-ink-muted @lg:col-span-2">Social icons only show in the footer once you add their links.</p>
        <div className="@lg:col-span-2">
          <button type="submit" disabled={pending} className={btn.primary}>
            Save Store Details
          </button>
        </div>
      </form>
    </Card>
  );
}

function IconSelect({ id, value, onChange }: { id: string; value: IconKey; onChange: (v: IconKey) => void }) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value as IconKey)} className={inputCls}>
      {ICON_KEYS.map((k) => (
        <option key={k.key} value={k.key}>
          {k.label}
        </option>
      ))}
    </select>
  );
}

/** One row in an editable list, with move up / down / remove. */
function ListRow({ index, count, onMove, onRemove, children }: { index: number; count: number; onMove: (to: number) => void; onRemove: () => void; children: ReactNode }) {
  const small = "inline-flex min-h-11 items-center px-2 text-sm font-semibold text-forest-700 hover:underline disabled:opacity-40";
  return (
    <li className="rounded-lg border border-cream-200 bg-cream-50 p-3">
      {children}
      <div className="mt-1 flex flex-wrap justify-end">
        <button type="button" disabled={index === 0} onClick={() => onMove(index - 1)} className={small}>
          Move up
        </button>
        <button type="button" disabled={index === count - 1} onClick={() => onMove(index + 1)} className={small}>
          Move down
        </button>
        <button type="button" onClick={onRemove} className={`${small} text-red-700`}>
          Remove
        </button>
      </div>
    </li>
  );
}

const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
};

function ContentForm({
  ann,
  setAnn,
  trust,
  setTrust,
  faqs,
  setFaqs,
  focus,
}: {
  ann: ContentSettings["announcements"];
  setAnn: Setter<ContentSettings["announcements"]>;
  trust: ContentSettings["trust"];
  setTrust: Setter<ContentSettings["trust"]>;
  faqs: ContentSettings["faqs"];
  setFaqs: Setter<ContentSettings["faqs"]>;
  focus: (v: PreviewView, s: string) => () => void;
}) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      if (await run(() => saveContentSettings({ announcements: ann, trust, faqs }), "Saved")) router.refresh();
    });

  const saveBar = (
    <button type="button" disabled={pending} onClick={save} className={btn.primary}>
      Save
    </button>
  );

  return (
    <>
      <div className="flex flex-col gap-6">
        <Card className="p-4 sm:p-5 lg:p-6" onFocusCapture={focus("home", "top")}>
          <CardTitle hint="The green strip at the very top. Phones show one message at a time, in this order.">Announcement bar</CardTitle>
          <ul className="flex flex-col gap-2">
            {ann.map((a, i) => (
              <ListRow key={i} index={i} count={ann.length} onMove={(to) => setAnn(move(ann, i, to))} onRemove={() => setAnn(ann.filter((_, j) => j !== i))}>
                <div className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] gap-2">
                  <div>
                    <label htmlFor={`an-i-${i}`} className="sr-only">
                      Icon
                    </label>
                    <IconSelect id={`an-i-${i}`} value={a.icon} onChange={(v) => setAnn(ann.map((x, j) => (j === i ? { ...x, icon: v } : x)))} />
                  </div>
                  <div>
                    <label htmlFor={`an-t-${i}`} className="sr-only">
                      Message
                    </label>
                    <input id={`an-t-${i}`} value={a.text} maxLength={60} onChange={(e) => setAnn(ann.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} className={inputCls} />
                  </div>
                </div>
              </ListRow>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            {ann.length < 8 && (
              <button type="button" onClick={() => setAnn([...ann, { icon: "leaf", text: "" }])} className={btn.secondary}>
                Add Message
              </button>
            )}
            {saveBar}
          </div>
        </Card>

        <Card className="p-4 sm:p-5 lg:p-6" onFocusCapture={focus("home", "trust")}>
          <CardTitle hint="The four badges under the home page banner and on the Shop page.">Trust badges</CardTitle>
          <ul className="flex flex-col gap-2">
            {trust.map((t, i) => (
              <ListRow key={i} index={i} count={trust.length} onMove={(to) => setTrust(move(trust, i, to))} onRemove={() => setTrust(trust.filter((_, j) => j !== i))}>
                <div className="grid gap-2 @lg:grid-cols-[minmax(0,8rem)_minmax(0,1fr)_minmax(0,1fr)]">
                  <div>
                    <label htmlFor={`tr-i-${i}`} className="sr-only">
                      Icon
                    </label>
                    <IconSelect id={`tr-i-${i}`} value={t.icon} onChange={(v) => setTrust(trust.map((x, j) => (j === i ? { ...x, icon: v } : x)))} />
                  </div>
                  <div>
                    <label htmlFor={`tr-t-${i}`} className="sr-only">
                      Title
                    </label>
                    <input id={`tr-t-${i}`} value={t.title} placeholder="Title" maxLength={40} onChange={(e) => setTrust(trust.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} className={inputCls} />
                  </div>
                  <div>
                    <label htmlFor={`tr-s-${i}`} className="sr-only">
                      Second line
                    </label>
                    <input id={`tr-s-${i}`} value={t.sub} placeholder="Second line" maxLength={50} onChange={(e) => setTrust(trust.map((x, j) => (j === i ? { ...x, sub: e.target.value } : x)))} className={inputCls} />
                  </div>
                </div>
              </ListRow>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            {trust.length < 4 && (
              <button type="button" onClick={() => setTrust([...trust, { icon: "leaf", title: "", sub: "" }])} className={btn.secondary}>
                Add Badge
              </button>
            )}
            {saveBar}
          </div>
        </Card>
      </div>

      <Card className="p-4 sm:p-5 lg:p-6" onFocusCapture={focus("home", "faq")}>
        <CardTitle hint="Shown on the home page and the Contact page.">FAQs</CardTitle>
        <ul className="grid gap-2">
          {faqs.map((f, i) => (
            <ListRow key={i} index={i} count={faqs.length} onMove={(to) => setFaqs(move(faqs, i, to))} onRemove={() => setFaqs(faqs.filter((_, j) => j !== i))}>
              <div className="flex flex-col gap-2">
                <Field label="Question" htmlFor={`fq-q-${i}`}>
                  <input id={`fq-q-${i}`} value={f.q} maxLength={200} onChange={(e) => setFaqs(faqs.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} className={inputCls} />
                </Field>
                <Field label="Answer" htmlFor={`fq-a-${i}`}>
                  <textarea id={`fq-a-${i}`} value={f.a} maxLength={1500} rows={3} onChange={(e) => setFaqs(faqs.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} className={textareaCls} />
                </Field>
              </div>
            </ListRow>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setFaqs([...faqs, { q: "", a: "" }])} className={btn.secondary}>
            Add Question
          </button>
          {saveBar}
        </div>
      </Card>
    </>
  );
}
