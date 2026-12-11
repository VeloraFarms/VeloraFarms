import Link from "next/link";
import type { ReactNode } from "react";
import { isPageHref } from "@/lib/pages";

/**
 * Renders the simple text format used for policy pages:
 *   ## Heading          a section heading
 *   - item              a bullet (consecutive lines make one list)
 *   blank line          a new paragraph
 *   **bold**            bold text
 *   [text](/page)       a link
 *   {phone} {email}     the store's phone / email, as links
 *   {shipping} {store}  the current shipping line / store name
 * Everything becomes React elements, so nothing in the text can inject HTML.
 */
export type RichVars = { phone: string; phoneHref: string; email: string; shipping: string; store: string };

const INLINE = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|\{(phone|email|shipping|store)\}/g;

function inline(text: string, vars: RichVars, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = `${keyBase}-${i++}`;
    if (m[1] !== undefined) {
      out.push(<strong key={key}>{inline(m[1], vars, key)}</strong>);
    } else if (m[2] !== undefined) {
      const href = m[3];
      if (!isPageHref(href)) out.push(m[2]);
      else if (href.startsWith("/")) out.push(<Link key={key} href={href}>{m[2]}</Link>);
      else out.push(<a key={key} href={href}>{m[2]}</a>);
    } else if (m[4] === "phone") {
      out.push(vars.phone ? <a key={key} href={vars.phoneHref}>{vars.phone}</a> : "us");
    } else if (m[4] === "email") {
      out.push(vars.email ? <a key={key} href={`mailto:${vars.email}`}>{vars.email}</a> : "us");
    } else {
      out.push(m[4] === "shipping" ? vars.shipping : vars.store);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function RichText({ text, vars }: { text: string; vars: RichVars }) {
  const blocks: ReactNode[] = [];
  let para: string[] = [];
  let items: string[] = [];
  const flush = () => {
    const k = `b${blocks.length}`;
    if (para.length) blocks.push(<p key={k}>{inline(para.join(" "), vars, k)}</p>);
    else if (items.length)
      blocks.push(
        <ul key={k}>
          {items.map((it, j) => (
            <li key={j}>{inline(it, vars, `${k}-${j}`)}</li>
          ))}
        </ul>,
      );
    para = [];
    items = [];
  };

  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) {
      flush();
    } else if (line.startsWith("## ")) {
      flush();
      const k = `b${blocks.length}`;
      blocks.push(<h2 key={k}>{inline(line.slice(3), vars, k)}</h2>);
    } else if (/^[-*] /.test(line)) {
      if (para.length) flush();
      items.push(line.slice(2));
    } else {
      if (items.length) flush();
      para.push(line);
    }
  }
  flush();
  return <>{blocks}</>;
}
