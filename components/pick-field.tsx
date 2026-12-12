"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentType, type KeyboardEvent, type SVGProps } from "react";
import { CheckIcon } from "./icons";
import { fieldInput } from "./ui";

/**
 * Brand-styled choice field for store forms, in place of the OS-native <select> popup
 * (which can't be styled and fills the whole screen on desktop). Used for the checkout
 * State and the contact Topic.
 * searchable: type to filter the list (long lists); otherwise it acts like a select and
 * no phone keyboard opens. Arrow keys, Enter and Escape work; browser autofill is
 * accepted when it matches an option. The choice is sent as a hidden form field.
 */
export function PickField({
  id,
  name,
  options,
  defaultValue = "",
  icon: Icon,
  searchable = false,
  placeholder = "Select",
  autoComplete = "off",
  listLabel,
  invalid,
  describedBy,
  required,
  onPick,
}: {
  id: string;
  name: string;
  options: readonly string[];
  defaultValue?: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  searchable?: boolean;
  placeholder?: string;
  autoComplete?: string;
  /** read out for the open list, e.g. "States" */
  listLabel: string;
  invalid?: boolean;
  describedBy?: string;
  required?: boolean;
  onPick?: (v: string) => void;
}) {
  const uid = useId();
  const listId = `${uid}-list`;
  const [value, setValue] = useState(options.includes(defaultValue) ? defaultValue : "");
  const [query, setQuery] = useState(value);
  const [typing, setTyping] = useState(false); // filter only after the customer types
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [up, setUp] = useState(false);
  const [maxH, setMaxH] = useState<number>();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  // was the list already open when this press began? (focus opens it before the click lands)
  const openAtPress = useRef(false);

  const q = query.trim().toLowerCase();
  const shown = searchable && typing && q ? options.filter((s) => s.toLowerCase().includes(q)) : options;

  const exact = (text: string) => options.find((s) => s.toLowerCase() === text.trim().toLowerCase());

  const pick = (s: string) => {
    setValue(s);
    setQuery(s);
    setTyping(false);
    setOpen(false);
    onPick?.(s);
  };

  const openList = () => {
    if (open) return;
    setActive(Math.max(0, options.indexOf(value)));
    setOpen(true);
  };

  // Open downwards, or upwards when the screen has more room above. Never taller than the room.
  // Measured again when the phone keyboard opens or the window changes size.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      if (!inputRef.current) return;
      const r = inputRef.current.getBoundingClientRect();
      const vv = window.visualViewport;
      const viewTop = vv?.offsetTop ?? 0;
      const viewBottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
      // the mobile tab bar and the sticky header cover the screen edges
      const bar = document.querySelector<HTMLElement>(".mobile-tabbar");
      const barTop = bar && getComputedStyle(bar).display !== "none" ? bar.getBoundingClientRect().top : viewBottom;
      const header = document.querySelector<HTMLElement>("header");
      const headerBottom = header ? header.getBoundingClientRect().bottom : 0;
      const below = Math.min(viewBottom, barTop) - r.bottom - 12;
      const above = r.top - Math.max(viewTop, headerBottom) - 12;
      // a short list that fits below stays below
      const need = Math.min(240, listRef.current?.scrollHeight ?? 240);
      const flip = below < need && above > below;
      setUp(flip);
      setMaxH(Math.max(160, Math.min(flip ? above : below, Math.max(288, (viewBottom - viewTop) * 0.45))));
    };
    place();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", place);
    window.addEventListener("resize", place);
    return () => {
      vv?.removeEventListener("resize", place);
      window.removeEventListener("resize", place);
    };
  }, [open]);

  // on opening, show the chosen option in the middle of the list
  useEffect(() => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (open && list && el) list.scrollTop = el.offsetTop - (list.clientHeight - el.offsetHeight) / 2;
  }, [open, maxH]);

  // keep the highlighted option in view: scroll the list only, never the page
  useEffect(() => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>(`[data-i="${active}"]`);
    if (!list || !el) return;
    const pad = 6;
    if (el.offsetTop - pad < list.scrollTop) list.scrollTop = el.offsetTop - pad;
    else if (el.offsetTop + el.offsetHeight + pad > list.scrollTop + list.clientHeight)
      list.scrollTop = el.offsetTop + el.offsetHeight + pad - list.clientHeight;
  }, [active, shown.length]);

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const last = shown.length - 1;
    if (!searchable && !open && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault(); // open, don't submit the form
      return openList();
    }
    if (!searchable && open && e.key === " ") {
      e.preventDefault();
      if (shown[active]) pick(shown[active]);
      return;
    }
    if (!searchable && open && e.key.length === 1) {
      // jump to the next option starting with that letter
      const k = e.key.toLowerCase();
      const next = shown.findIndex((o, i) => i > active && o.toLowerCase().startsWith(k));
      const from0 = shown.findIndex((o) => o.toLowerCase().startsWith(k));
      if (next >= 0 || from0 >= 0) setActive(next >= 0 ? next : from0);
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return openList();
      setActive((a) => (e.key === "ArrowDown" ? (a >= last ? 0 : a + 1) : a <= 0 ? last : a - 1));
    } else if (e.key === "Enter" && open) {
      e.preventDefault(); // pick, don't submit the order
      if (shown[active]) pick(shown[active]);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
      setTyping(false);
      setQuery(value);
    } else if ((e.key === "Home" || e.key === "End") && open && !typing) {
      e.preventDefault();
      setActive(e.key === "Home" ? 0 : last);
    }
  };

  const onBlur = () => {
    const m = exact(query);
    if (m) {
      if (m !== value) pick(m);
      else setQuery(m);
    } else setQuery(value);
    setTyping(false);
    setOpen(false);
  };

  return (
    <div className="relative">
      <input type="hidden" name={name} value={value} />
      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete={searchable ? "list" : "none"}
          aria-activedescendant={open && shown[active] ? `${uid}-opt-${active}` : undefined}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={describedBy}
          aria-required={required || undefined}
          readOnly={!searchable}
          inputMode={searchable ? undefined : "none"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            const text = e.target.value;
            const m = exact(text);
            // autofill fills the whole name at once: take it straight away
            if (m && !document.activeElement?.isSameNode(e.target)) return pick(m);
            setQuery(text);
            setTyping(true);
            setActive(0);
            setOpen(true);
          }}
          onFocus={openList}
          onPointerDown={() => (openAtPress.current = open)}
          onClick={() => (!searchable && openAtPress.current ? setOpen(false) : openList())}
          onKeyDown={onKey}
          onBlur={onBlur}
          className={`${fieldInput} cursor-pointer pr-[calc(var(--field-px)+2rem)] ${searchable ? "" : "select-none caret-transparent"} ${open ? "border-forest-700 ring-2 ring-forest-700/20" : ""}`}
        />
        <Icon
          aria-hidden
          className="pointer-events-none absolute right-[var(--field-px)] top-[calc(50%+0.1875rem)] size-[clamp(1.125rem,1rem+0.3vw,1.375rem)] -translate-y-1/2 text-forest-700"
        />
      </div>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={listLabel}
          style={{ maxHeight: maxH }}
          // keep focus in the field while choosing with the mouse or a finger
          onPointerDown={(e) => e.preventDefault()}
          className={`absolute inset-x-0 z-30 overflow-y-auto overscroll-contain rounded-[clamp(0.875rem,0.8rem+0.3vw,1.25rem)] border border-cream-200 bg-white p-[clamp(0.375rem,0.3rem+0.25vw,0.5rem)] shadow-xl shadow-forest-950/10 ${
            up ? "bottom-[calc(100%-0.375rem+0.5rem)]" : "top-[calc(100%+0.5rem)]"
          }`}
        >
          {shown.length === 0 ? (
            <li className="px-4 py-3 text-[length:var(--field-text)] text-ink-muted">Nothing matches “{query.trim()}”</li>
          ) : (
            shown.map((s, i) => {
              const selected = s === value;
              return (
                <li
                  key={s}
                  id={`${uid}-opt-${i}`}
                  data-i={i}
                  role="option"
                  aria-selected={selected}
                  onPointerEnter={() => setActive(i)}
                  onClick={() => pick(s)}
                  className={`flex min-h-[max(2.75rem,calc(var(--field-h)-0.25rem))] cursor-pointer items-center justify-between gap-3 rounded-[clamp(0.625rem,0.55rem+0.25vw,0.875rem)] px-[clamp(0.75rem,0.6rem+0.4vw,1.125rem)] py-1.5 text-[length:var(--field-text)] leading-snug transition-colors ${
                    i === active ? "bg-cream-100" : ""
                  } ${selected ? "font-semibold text-forest-900" : "text-ink"}`}
                >
                  {s}
                  {selected && <CheckIcon aria-hidden className="size-[var(--control-icon)] shrink-0 text-forest-700" strokeWidth={2.2} />}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
