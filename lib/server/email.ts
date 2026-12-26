import "server-only";
import { after } from "next/server";
import { formatINR } from "../products";
import { cleanAlertEmail } from "../settings";
import { SITE_URL } from "../site";
import type { StoreSettings } from "../types";
import { getSettings } from "./catalog";
import { env } from "./env";
import { db } from "./supabase";

// Emails through Brevo's transactional API (https://developers.brevo.com/reference/sendtransacemail).
// Sent after the response with after(), so a slow or failing mail server
// never holds up signup or checkout. Each order email is claimed in the
// database first (claim_order_email), so it goes out once.

const API = "https://api.brevo.com/v3/smtp/email";

export const emailEnabled = () => Boolean(env.brevoApiKey && env.brevoSender);

function sender() {
  const raw = env.brevoSender;
  const m = /^\s*"?([^"<]*?)"?\s*<\s*([^>\s]+)\s*>\s*$/.exec(raw);
  return m ? { name: m[1].trim() || undefined, email: m[2] } : { email: raw.trim() };
}

type Mail = { to: { email: string; name?: string }; subject: string; html: string; text: string; replyTo?: string };

async function send(mail: Mail) {
  const res = await fetch(API, {
    method: "POST",
    headers: { "api-key": env.brevoApiKey, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: sender(),
      to: [mail.to],
      subject: mail.subject,
      htmlContent: mail.html,
      textContent: mail.text,
      ...(mail.replyTo ? { replyTo: { email: mail.replyTo } } : {}),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Brevo send failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
}

/** Runs fn after the response. Errors are logged, never thrown. */
function later(label: string, fn: () => Promise<void>) {
  if (!emailEnabled()) return;
  after(async () => {
    try {
      await fn();
    } catch (e) {
      console.error(`[email] ${label} failed`, e instanceof Error ? e.message : e);
    }
  });
}

/** Where shop alerts go: Settings > Order alert email, else the store email. Read fresh, never cached. */
async function alertEmail() {
  const { data, error } = await db().from("settings").select("value").eq("key", "store").maybeSingle();
  if (error) throw new Error(error.message);
  return cleanAlertEmail(data?.value);
}

// ---------------------------------------------------------------- layout

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const C = { forest: "#1e4a28", forestDark: "#0f2a17", cream: "#fdfaf3", creamLine: "#efe6d2", gold: "#ebb93a", ink: "#1f2937", muted: "#4b5563" };

function button(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px"><tr><td style="border-radius:10px;background:${C.forest}">
<a href="${esc(href)}" style="display:inline-block;padding:13px 26px;font:600 16px/1.2 Arial,Helvetica,sans-serif;color:#ffffff;text-decoration:none;border-radius:10px">${esc(label)}</a>
</td></tr></table>`;
}

function layout(store: StoreSettings, title: string, body: string) {
  const contact = [store.phone && `Call ${esc(store.phone)}`, store.email && `email ${esc(store.email)}`].filter(Boolean).join(" or ");
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:${C.cream}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.cream}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid ${C.creamLine};border-radius:16px;overflow:hidden">
<tr><td style="background:${C.forestDark};padding:22px 28px;font:700 22px/1.2 Georgia,'Times New Roman',serif;color:${C.cream};letter-spacing:.02em">${esc(store.name)}</td></tr>
<tr><td style="padding:28px;font:16px/1.65 Arial,Helvetica,sans-serif;color:${C.ink}">${body}</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid ${C.creamLine};font:14px/1.6 Arial,Helvetica,sans-serif;color:${C.muted}">
${contact ? `Questions? ${contact}.<br>` : ""}<a href="${esc(SITE_URL)}" style="color:${C.forest}">${esc(SITE_URL.replace(/^https?:\/\//, ""))}</a>
</td></tr></table></td></tr></table></body></html>`;
}

const h1 = (s: string) => `<h1 style="margin:0 0 12px;font:700 24px/1.3 Georgia,'Times New Roman',serif;color:${C.forestDark}">${s}</h1>`;
const p = (s: string) => `<p style="margin:0 0 14px">${s}</p>`;
const p_ = p;

// ---------------------------------------------------------------- welcome

/** Welcome email after signing up. */
export function sendWelcome(customer: { name: string; email: string }) {
  later("welcome", async () => {
    const { store } = await getSettings();
    const first = customer.name.split(" ")[0];
    const html = layout(
      store,
      `Welcome to ${store.name}`,
      h1(`Welcome, ${esc(first)}`) +
        p(`Thank you for creating your account with ${esc(store.name)}.`) +
        p("You can now order our traditional Bilona ghee, track your deliveries and see all your orders in one place.") +
        button(`${SITE_URL}/shop`, "Shop Ghee"),
    );
    const text = `Welcome, ${first}\n\nThank you for creating your account with ${store.name}. You can now order our ghee, track deliveries and see your orders.\n\nShop: ${SITE_URL}/shop`;
    await send({ to: { email: customer.email, name: customer.name }, subject: `Welcome to ${store.name}`, html, text, replyTo: store.email || undefined });
  });
}

// ---------------------------------------------------------------- password reset

/** "Forgot password" email with a link to /reset-password. */
export function sendPasswordReset(customer: { name: string; email: string }, link: string, minutes: number) {
  later("password reset", async () => {
    const { store } = await getSettings();
    const first = customer.name.split(" ")[0];
    const subject = `Reset your ${store.name} password`;
    const html = layout(
      store,
      subject,
      h1("Reset your password") +
        p(`Hi ${esc(first)}, we received a request to reset the password of your ${esc(store.name)} account.`) +
        p(`Click the button below to choose a new password. The link works once and expires in ${minutes} minutes.`) +
        button(link, "Reset Password") +
        p(`<span style="color:${C.muted};font-size:14px">If you did not ask for this, you can ignore this email. Your password will not change.</span>`),
    );
    const text = `Hi ${first},\n\nWe received a request to reset the password of your ${store.name} account.\n\nChoose a new password here (works once, expires in ${minutes} minutes):\n${link}\n\nIf you did not ask for this, ignore this email. Your password will not change.`;
    await send({ to: { email: customer.email, name: customer.name }, subject, html, text, replyTo: store.email || undefined });
  });
}

// ---------------------------------------------------------------- orders

export type OrderEmail = "placed" | "Shipped" | "Delivered" | "Cancelled";

type OrderRow = {
  id: string;
  order_number: string;
  customer_id: string | null;
  customer_name: string;
  phone: string;
  email: string;
  address: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  items: { slug: string; name: string; size: string; qty: number; price: number }[];
  subtotal: number;
  discount: number;
  coupon_code: string | null;
  delivery_fee: number;
  total: number;
  payment_method: "COD" | "Online";
  payment_status: string;
  status: string;
  courier_name: string | null;
  awb_code: string | null;
  tracking_url: string | null;
  razorpay_payment_id: string | null;
};

function itemsTable(o: OrderRow) {
  const row = (l: string, r: string, strong = false) =>
    `<tr><td style="padding:6px 0;${strong ? "font-weight:700;color:" + C.forestDark : ""}">${l}</td><td align="right" style="padding:6px 0;white-space:nowrap;${strong ? "font-weight:700;color:" + C.forestDark : ""}">${r}</td></tr>`;
  const lines = o.items.map((i) => row(`${esc(i.name)} ${esc(i.size)} &times; ${i.qty}`, formatINR(i.price * i.qty))).join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 18px;border-top:1px solid ${C.creamLine};border-bottom:1px solid ${C.creamLine};font:15px/1.5 Arial,Helvetica,sans-serif">
${lines}
${row("Subtotal", formatINR(o.subtotal))}
${o.discount > 0 ? row(`Coupon ${esc(o.coupon_code ?? "")}`, `-${formatINR(o.discount)}`) : ""}
${row("Shipping", o.delivery_fee ? formatINR(o.delivery_fee) : "Free")}
${row(`Total (${o.payment_method === "COD" ? "Cash on Delivery" : "Paid online"})`, formatINR(o.total), true)}
</table>`;
}

const addressHtml = (o: OrderRow) =>
  `<p style="margin:0 0 14px;padding:12px 14px;background:${C.cream};border-radius:10px"><strong>Delivering to</strong><br>${esc(o.customer_name)}, ${esc(o.phone)}<br>${esc(o.address)}${o.landmark ? `, ${esc(o.landmark)}` : ""}<br>${esc(o.city)}, ${esc(o.state)} ${esc(o.pincode)}</p>`;

const itemsText = (o: OrderRow) =>
  o.items.map((i) => `- ${i.name} ${i.size} x ${i.qty}: ${formatINR(i.price * i.qty)}`).join("\n") +
  `\nTotal (${o.payment_method === "COD" ? "Cash on Delivery" : "Paid online"}): ${formatINR(o.total)}`;

const reviewUrl = (o: OrderRow) => (o.items[0]?.slug ? `${SITE_URL}/products/${encodeURIComponent(o.items[0].slug)}#reviews-title` : `${SITE_URL}/shop`);

function customerMail(kind: OrderEmail, o: OrderRow, store: StoreSettings) {
  const first = esc(o.customer_name.split(" ")[0]);
  // guests have no account page to look the order up on
  const account = o.customer_id ? `${SITE_URL}/account` : null;
  const viewOrder = account ? button(account, "View Your Order") : "";
  const track = o.tracking_url
    ? `${p(`Courier: <strong>${esc(o.courier_name ?? "")}</strong>${o.awb_code ? `<br>AWB: <strong>${esc(o.awb_code)}</strong>` : ""}`)}${button(o.tracking_url, "Track Your Order")}`
    : viewOrder;
  switch (kind) {
    case "placed":
      return {
        subject: `Order ${o.order_number} confirmed`,
        html:
          h1("Thank you for your order") +
          p(`Hi ${first}, we have received your order <strong>${esc(o.order_number)}</strong> and will pack it fresh for you.`) +
          (o.payment_method === "Online" && o.razorpay_payment_id ? p(`Payment received. Payment ID: ${esc(o.razorpay_payment_id)}`) : "") +
          (o.payment_method === "COD" ? p(`Please keep ${formatINR(o.total)} ready (cash or UPI) when it arrives.`) : "") +
          itemsTable(o) +
          addressHtml(o) +
          p("We will email you again with tracking details as soon as it ships.") +
          viewOrder,
        text: `Hi ${o.customer_name},\n\nWe have received your order ${o.order_number}.\n\n${itemsText(o)}\n\nWe will email you tracking details when it ships.${account ? `\n${account}` : ""}`,
      };
    case "Shipped":
      return {
        subject: `Your order ${o.order_number} is on its way`,
        html:
          h1("Your ghee is on its way") +
          p(`Hi ${first}, your order <strong>${esc(o.order_number)}</strong> has been shipped.`) +
          track +
          (o.payment_method === "COD" ? p(`Amount to pay on delivery: <strong>${formatINR(o.total)}</strong>`) : ""),
        text:
          `Hi ${o.customer_name},\n\nYour order ${o.order_number} has been shipped.` +
          (o.courier_name ? `\nCourier: ${o.courier_name}` : "") +
          (o.awb_code ? `\nAWB: ${o.awb_code}` : "") +
          (o.tracking_url ? `\nTrack: ${o.tracking_url}` : account ? `\n${account}` : "") +
          (o.payment_method === "COD" ? `\nAmount to pay on delivery: ${formatINR(o.total)}` : ""),
      };
    case "Delivered":
      return {
        subject: `Order ${o.order_number} delivered`,
        html:
          h1("Delivered. Enjoy your ghee") +
          p(`Hi ${first}, your order <strong>${esc(o.order_number)}</strong> has been delivered. We hope you love it.`) +
          p("If you have a minute, a short review helps other families find pure ghee.") +
          button(reviewUrl(o), "Write a Review"),
        text: `Hi ${o.customer_name},\n\nYour order ${o.order_number} has been delivered. We hope you love it.\nWrite a review: ${reviewUrl(o)}`,
      };
    case "Cancelled": {
      const refund = o.payment_method === "Online" && (o.payment_status === "Paid" || o.payment_status === "Refunded");
      const refundLine = refund ? "Your online payment will be refunded to the same account within 5 to 7 working days." : "";
      return {
        subject: `Order ${o.order_number} cancelled`,
        html:
          h1("Your order was cancelled") +
          p(`Hi ${first}, your order <strong>${esc(o.order_number)}</strong> has been cancelled.`) +
          (refundLine ? p(refundLine) : "") +
          p(`If this is unexpected, please contact us${store.phone ? ` on ${esc(store.phone)}` : ""}.`) +
          button(`${SITE_URL}/shop`, "Shop Again"),
        text: `Hi ${o.customer_name},\n\nYour order ${o.order_number} has been cancelled.${refundLine ? `\n${refundLine}` : ""}`,
      };
    }
  }
}

function adminMail(o: OrderRow) {
  const link = `${SITE_URL}/admin/orders/${o.id}`;
  const pay = o.payment_method === "COD" ? "Cash on Delivery" : "Paid online";
  return {
    subject: `New order ${o.order_number}: ${formatINR(o.total)} (${o.payment_method === "COD" ? "COD" : "Paid"})`,
    html:
      h1(`New order ${esc(o.order_number)}`) +
      p(`<strong>${esc(o.customer_name)}</strong>, ${esc(o.phone)}${o.email ? `, ${esc(o.email)}` : ""}<br>${esc(o.city)}, ${esc(o.state)} ${esc(o.pincode)}`) +
      p(`${pay}: <strong>${formatINR(o.total)}</strong>`) +
      itemsTable(o) +
      button(link, "Open in Admin"),
    text: `New order ${o.order_number}\n${o.customer_name}, ${o.phone}\n${o.city}, ${o.state} ${o.pincode}\n${pay}: ${formatINR(o.total)}\n\n${itemsText(o)}\n\n${link}`,
  };
}

/** A real order: Cash on Delivery, or paid online. Unpaid online orders get no emails. */
const isPlaced = (o: OrderRow) => o.payment_method === "COD" || o.payment_status !== "Pending";

async function claim(orderId: string, kind: string) {
  const { data, error } = await db().rpc("claim_order_email", { p_order: orderId, p_kind: kind });
  if (error) throw new Error(error.message);
  return data === true;
}

const release = (orderId: string, kind: string) => db().rpc("release_order_email", { p_order: orderId, p_kind: kind });

/**
 * Emails the customer about their order (once per kind). "placed" also tells
 * the shop about the new order (Admin > Settings, Order alert email).
 */
export function sendOrderEmail(orderId: string, kind: OrderEmail) {
  later(`order ${kind}`, async () => {
    const { data } = await db().from("orders").select("*").eq("id", orderId).maybeSingle();
    const o = data as OrderRow | null;
    if (!o || !isPlaced(o)) return;
    if (kind !== "placed" && o.status !== kind) return; // the status changed again meanwhile

    let to = o.email;
    if (!to && o.customer_id) {
      const { data: c } = await db().from("customers").select("email").eq("id", o.customer_id).maybeSingle();
      to = c?.email ?? "";
    }
    const { store } = await getSettings();

    if (to && (await claim(o.id, kind))) {
      try {
        const m = customerMail(kind, o, store);
        await send({ to: { email: to, name: o.customer_name }, subject: m.subject, html: layout(store, m.subject, m.html), text: m.text, replyTo: store.email || undefined });
      } catch (e) {
        await release(o.id, kind);
        throw e;
      }
    }

    const alertTo = kind === "placed" ? await alertEmail() : "";
    if (alertTo && (await claim(o.id, "admin"))) {
      try {
        const m = adminMail(o);
        await send({ to: { email: alertTo, name: store.name }, subject: m.subject, html: layout(store, m.subject, m.html), text: m.text, replyTo: to || undefined });
      } catch (e) {
        await release(o.id, "admin");
        throw e;
      }
    }
  });
}

/** After a status change: emails the customer if the new status is one they hear about. */
export function sendStatusEmail(orderId: string, status: string) {
  if (status === "Shipped" || status === "Delivered" || status === "Cancelled") sendOrderEmail(orderId, status);
}

/**
 * Razorpay took a payment for a checkout that no longer exists (it was
 * closed or expired, and its order removed, before the money arrived). Tells
 * the shop, so they can refund it or place the order by hand.
 */
export function sendUnmatchedPaymentAlert(p: { paymentId: string; amountPaise: number; email?: string; contact?: string; orderNumber?: string }) {
  later("unmatched payment", async () => {
    const [{ store }, alertTo] = await Promise.all([getSettings(), alertEmail()]);
    if (!alertTo) return;
    const amount = formatINR(Math.round(p.amountPaise / 100));
    const subject = `Action needed: payment ${p.paymentId} (${amount}) has no order`;
    const who = [p.email, p.contact].filter(Boolean).map(esc).join(", ");
    const html =
      h1("A payment arrived without an order") +
      p_(`Razorpay received <strong>${amount}</strong> (payment <strong>${esc(p.paymentId)}</strong>) after the customer's checkout had already been closed, so no order exists for it.`) +
      (p.orderNumber ? p_(`It was for checkout ${esc(p.orderNumber)}.`) : "") +
      (who ? p_(`Customer: ${who}`) : "") +
      p_("Please refund it from the Razorpay dashboard, or contact the customer and place the order for them.") +
      button("https://dashboard.razorpay.com/app/payments", "Open Razorpay");
    const text = `Razorpay received ${amount} (payment ${p.paymentId}) after the checkout was closed, so no order exists for it.${p.orderNumber ? `\nCheckout: ${p.orderNumber}` : ""}${who ? `\nCustomer: ${[p.email, p.contact].filter(Boolean).join(", ")}` : ""}\nRefund it from the Razorpay dashboard, or place the order by hand.`;
    await send({ to: { email: alertTo, name: store.name }, subject, html: layout(store, subject, html), text });
  });
}
