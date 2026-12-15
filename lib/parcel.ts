// A first guess at the parcel for an order of ghee jars, filled into the
// admin's Shiprocket form. The admin should correct it after packing: the
// courier charges on the real (or volumetric) weight.

export type Parcel = { length: number; breadth: number; height: number; weight: number }; // cm, kg

const litres = (size: string) => {
  const m = /(\d+(?:\.\d+)?)\s*(ml|l)\b/i.exec(size);
  if (!m) return 1;
  return m[2].toLowerCase() === "ml" ? Number(m[1]) / 1000 : Number(m[1]);
};

export function estimateParcel(items: { size: string; qty: number }[]): Parcel {
  let jars = 0;
  let kg = 0.2; // box and padding
  let biggest = 0;
  for (const it of items) {
    const l = litres(it.size);
    const qty = Math.max(1, it.qty);
    jars += qty;
    kg += qty * (l * 0.92 + 0.2 + 0.12 * l); // ghee + jar
    biggest = Math.max(biggest, l);
  }
  // one jar's box, then jars side by side, three to a row
  const [side, height] = biggest <= 0.5 ? [10, 14] : biggest <= 1 ? [12, 18] : [24, 28];
  const cols = Math.min(Math.max(jars, 1), 3);
  const rows = Math.ceil(Math.max(jars, 1) / 3);
  return { length: side * cols, breadth: side * rows, height, weight: Math.max(0.5, Math.ceil(kg * 10) / 10) };
}
