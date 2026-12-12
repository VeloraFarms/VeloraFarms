import { formatINR } from "@/lib/products";
import type { Order, StoreSettings } from "@/lib/types";

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

const labelBase = "text-[0.75em] font-bold uppercase tracking-[0.14em]";
const label = `${labelBase} text-gold-600`;
const box = "rounded-[2mm] border border-[#e8dfc9] bg-[#fbf8f1] p-[4mm]";

/**
 * An order's invoice, for the admin (printed as a packing slip) and for the customer
 * (My Orders). Text is sized in em from one base size: readable on a phone screen,
 * 10pt on paper. On paper it is A4 with its own margins (see .invoice in globals.css),
 * so it looks the same whatever margin the print dialog is set to.
 */
export function OrderInvoice({
  order: o,
  store,
  audience,
  printOnly = false,
}: {
  order: Order;
  store: StoreSettings;
  audience: "admin" | "customer";
  /** hidden on screen, shown only when printing (the admin order page) */
  printOnly?: boolean;
}) {
  const jars = o.items.reduce((a, i) => a + i.qty, 0);
  const mrpTotal = o.items.reduce((a, i) => a + Math.max(i.mrp, i.price) * i.qty, 0);
  const saved = mrpTotal - o.subtotal + o.discount;
  const cod = o.paymentMethod === "COD";
  const toPay = cod && o.paymentStatus === "Pending" && o.status !== "Cancelled";
  const storeAddress = [store.addressLine1, store.addressLine2].filter(Boolean);
  const contact = [store.phone, store.email].filter(Boolean);

  return (
    <article
      className={`invoice text-[15px] leading-[1.5] text-[#1f2937] sm:text-base print:text-[10pt] print:leading-[1.45] ${
        printOnly ? "hidden print:block" : ""
      }`}
    >
      {/* brand on the left, invoice details on the right */}
      <header className="flex flex-col gap-[5mm] border-b-[1.5pt] border-forest-800 pb-[5mm] sm:flex-row sm:items-start sm:justify-between sm:gap-[8mm]">
        <div>
          <div className="inline-flex flex-col items-center leading-none text-forest-800">
            <svg viewBox="2 4 20 10.5" fill="currentColor" aria-hidden="true" className="mb-[0.1em] h-[0.9em] w-auto text-gold-600">
              <path d="M11.2 22V12.8C11.2 8 8 4.6 2.6 4.6 2.6 9.4 5.8 12.8 11.2 12.8Z" />
              <path d="M12.8 22V12.8C12.8 8 16 4.6 21.4 4.6 21.4 9.4 18.2 12.8 12.8 12.8Z" />
            </svg>
            <span className="font-serif text-[2.4em] font-extrabold leading-[0.95] tracking-[0.05em]">FARMLY</span>
            <span className="mr-[-0.55em] mt-[0.2em] text-[0.7em] font-bold tracking-[0.55em] text-gold-600">FARMS</span>
          </div>
          <div className="mt-[3mm] text-[0.85em] leading-normal text-[#4b5563]">
            <p className="font-semibold text-forest-900">{store.name}</p>
            {storeAddress.map((l) => (
              <p key={l}>{l}</p>
            ))}
            {store.phone && <p>Phone {store.phone}</p>}
            {store.email && <p className="break-all">{store.email}</p>}
          </div>
        </div>

        <div className="sm:text-right">
          <p className="font-serif text-[2.2em] font-bold leading-none tracking-[0.02em] text-forest-900">Invoice</p>
          <dl className="mt-[3mm] grid grid-cols-[auto_1fr] gap-x-[4mm] gap-y-[0.15em] text-[0.9em] sm:grid-cols-[auto_auto] sm:justify-end">
            <dt className="text-[#6b7280]">Order no.</dt>
            <dd className="font-bold text-forest-900">{o.orderNumber}</dd>
            <dt className="text-[#6b7280]">Order date</dt>
            <dd>
              {date(o.createdAt)}, {time(o.createdAt)}
            </dd>
            <dt className="text-[#6b7280]">Payment</dt>
            <dd>{cod ? "Cash on Delivery" : "Paid online"}</dd>
            <dt className="text-[#6b7280]">Status</dt>
            <dd>{o.status}</dd>
          </dl>
        </div>
      </header>

      {/* who it goes to */}
      <section className="mt-[5mm] grid gap-[4mm] sm:grid-cols-2 sm:gap-[6mm]">
        <div className={box}>
          <h2 className={label}>Deliver to</h2>
          <p className="mt-[1.5mm] text-[1.1em] font-bold text-forest-900">{o.customerName}</p>
          <address className="not-italic">
            {o.address}
            {o.landmark && <span className="block">Near {o.landmark}</span>}
            <span className="block">
              {o.city}, {o.state} <b className="font-semibold">{o.pincode}</b>
            </span>
          </address>
        </div>
        <div className={box}>
          <h2 className={label}>Contact</h2>
          <p className="mt-[1.5mm] text-[1.1em] font-bold text-forest-900">+91 {o.phone}</p>
          {o.email && <p className="break-all">{o.email}</p>}
          <p className="mt-[1.5mm] text-[0.85em] text-[#6b7280]">
            {jars} {jars === 1 ? "jar" : "jars"}
            {audience === "admin" && ` · ${o.customerId ? "Registered customer" : "Guest checkout"}`}
          </p>
        </div>
      </section>

      {/* items */}
      <table className="mt-[6mm] w-full border-collapse text-left">
        <thead>
          <tr className="bg-forest-800 text-[0.8em] uppercase tracking-[0.08em] text-cream-50">
            <th className="w-[8mm] px-[3mm] py-[2.2mm] font-semibold">#</th>
            <th className="px-[3mm] py-[2.2mm] font-semibold">Item</th>
            <th className="hidden px-[3mm] py-[2.2mm] text-right font-semibold sm:table-cell">Price</th>
            <th className="px-[3mm] py-[2.2mm] text-center font-semibold">Qty</th>
            <th className="px-[3mm] py-[2.2mm] text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody>
          {o.items.map((it, i) => (
            <tr key={it.productId} className="break-inside-avoid border-b border-[#ece5d3]">
              <td className="px-[3mm] py-[2.6mm] align-top text-[#6b7280]">{i + 1}</td>
              <td className="px-[3mm] py-[2.6mm] align-top">
                <span className="block font-semibold text-forest-900">{it.name}</span>
                <span className="block text-[0.85em] text-[#6b7280]">
                  Jar size {it.size}
                  <span className="sm:hidden"> · {formatINR(it.price)} each</span>
                </span>
              </td>
              <td className="hidden whitespace-nowrap px-[3mm] py-[2.6mm] text-right align-top tabular-nums sm:table-cell">
                {formatINR(it.price)}
                {it.mrp > it.price && <span className="block text-[0.8em] text-[#9ca3af] line-through">{formatINR(it.mrp)}</span>}
              </td>
              <td className="px-[3mm] py-[2.6mm] text-center align-top tabular-nums">{it.qty}</td>
              <td className="whitespace-nowrap px-[3mm] py-[2.6mm] text-right align-top font-semibold tabular-nums">{formatINR(it.price * it.qty)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* totals, and what is left to pay */}
      <section className="mt-[5mm] flex break-inside-avoid flex-col-reverse gap-[5mm] sm:flex-row sm:items-start sm:justify-between sm:gap-[8mm]">
        <div className="sm:max-w-[85mm] sm:flex-1">
          {toPay ? (
            <div className="rounded-[2mm] border-[1.5pt] border-dashed border-gold-600 p-[4mm]">
              <p className={label}>Cash on Delivery</p>
              <p className="mt-[1mm] text-[0.9em]">
                {audience === "admin" ? "Amount to collect from the customer" : "Pay in cash or UPI when your ghee arrives"}
              </p>
              <p className="font-serif text-[2em] font-bold leading-tight text-forest-900">{formatINR(o.total)}</p>
            </div>
          ) : (
            <div className="rounded-[2mm] border-[1.5pt] border-forest-700 p-[4mm]">
              <p className={`${labelBase} text-forest-700`}>Payment</p>
              <p className="mt-[1mm] font-serif text-[1.6em] font-bold leading-tight text-forest-900">
                {o.status === "Cancelled" ? "Order cancelled" : o.paymentStatus === "Refunded" ? "Refunded" : "Paid"}
              </p>
              <p className="text-[0.9em]">
                {o.status === "Cancelled" ? "Nothing to pay." : audience === "admin" ? "Nothing to collect on delivery." : "Thank you, nothing more to pay."}
              </p>
            </div>
          )}
          {saved > 0 && (
            <p className="mt-[3mm] text-[0.9em] font-semibold text-forest-700">
              {audience === "admin" ? "The customer saved" : "You saved"} {formatINR(saved)} on this order.
            </p>
          )}
        </div>

        <dl className="w-full text-[0.95em] sm:w-[72mm]">
          <div className="flex justify-between py-[1.2mm]">
            <dt className="text-[#4b5563]">Subtotal</dt>
            <dd className="tabular-nums">{formatINR(o.subtotal)}</dd>
          </div>
          {o.discount > 0 && (
            <div className="flex justify-between py-[1.2mm]">
              <dt className="text-[#4b5563]">Coupon {o.couponCode}</dt>
              <dd className="tabular-nums text-forest-700">-{formatINR(o.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between py-[1.2mm]">
            <dt className="text-[#4b5563]">Delivery</dt>
            <dd className="tabular-nums">{o.deliveryFee ? formatINR(o.deliveryFee) : "Free"}</dd>
          </div>
          <div className="mt-[1.5mm] flex items-baseline justify-between rounded-[1.5mm] bg-forest-800 px-[3mm] py-[2.5mm] text-cream-50">
            <dt className="font-semibold">Total</dt>
            <dd className="font-serif text-[1.5em] font-bold tabular-nums">{formatINR(o.total)}</dd>
          </div>
        </dl>
      </section>

      {o.notes && (
        <section className="mt-[6mm] break-inside-avoid rounded-[2mm] bg-[#fdf3d7] px-[4mm] py-[3mm]">
          <h2 className={label}>{audience === "admin" ? "Customer note" : "Your note"}</h2>
          <p className="mt-[1mm]">{o.notes}</p>
        </section>
      )}

      <footer className="mt-[10mm] break-inside-avoid border-t border-[#e8dfc9] pt-[4mm] text-center">
        <p className="font-serif text-[1.3em] font-bold text-forest-900">Thank you for choosing {store.name}</p>
        {store.tagline && <p className="mx-auto mt-[1mm] max-w-[60ch] text-[0.85em] text-[#4b5563]">{store.tagline}</p>}
        {contact.length > 0 && <p className="mt-[0.5mm] break-words text-[0.85em] text-[#4b5563]">Questions? {contact.join(" · ")}</p>}
        <p className="mt-[2mm] text-[0.75em] text-[#6b7280]">This is a computer-generated invoice and does not need a signature.</p>
      </footer>
    </article>
  );
}
