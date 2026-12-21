// The shop's starting catalogue: 3 kinds of ghee, each in 3 jar sizes.
// Each size is its own row in `products` (own price, stock and photos); the
// sizes of one ghee share a category, which the shop shows as one card.
// Used by seed.mjs (empty database) and migrate-variants.mjs (existing one).

const BUFFALO = {
  category: "buffalo-bilona-ghee",
  name: "Buffalo Bilona Ghee",
  description: [
    "Our Buffalo Bilona Ghee is made from the milk of buffaloes raised on our family farm in Kemthal, Aligarh. The milk is set into curd, hand-churned with a wooden bilona to separate fresh makkhan, and then slowly heated on a low flame.",
    "Buffalo ghee is whiter, thicker and richer than cow ghee, with a higher fat content. It is loved for sweets, halwa, laddoos, parathas and deep-flavoured cooking.",
  ],
  highlights: [
    "Made from the milk of our own buffaloes",
    "Traditional Bilona method: curd, hand-churned, slow-cooked",
    "Thick, creamy texture with a rich taste",
    "No preservatives, colours or added flavours",
    "Lab tested for purity and quality",
  ],
  ingredients: "100% ghee made from buffalo milk.",
};

const A2_COW = {
  category: "a2-cow-bilona-ghee",
  name: "Desi Cow A2 Bilona Ghee",
  description: [
    "Our Desi Cow A2 Bilona Ghee is made from the A2 milk of indigenous desi cows raised on our family farm in Kemthal, Aligarh. The milk is set into curd, hand-churned with a wooden bilona to separate fresh makkhan, and then slowly heated on a low flame.",
    "The result is a golden, grainy ghee with a rich, nutty aroma, just like the ghee made in Indian homes for generations. Use it for tadka, rotis, parathas, dal, sweets or a spoonful with warm rice.",
  ],
  highlights: [
    "Made from A2 milk of indigenous desi cows",
    "Traditional Bilona method: curd, hand-churned, slow-cooked",
    "Golden colour, grainy texture and rich aroma",
    "No preservatives, colours or added flavours",
    "Lab tested for purity and quality",
  ],
  ingredients: "100% ghee made from A2 desi cow milk.",
};

const GIR_COW = {
  category: "a2-gir-cow-bilona-ghee",
  name: "Gir Cow A2 Bilona Ghee",
  description: [
    "Our Gir Cow A2 Bilona Ghee is made only from the A2 milk of Gir cows, one of India's most loved indigenous breeds, raised on our family farm in Kemthal, Aligarh. The milk is set into curd, hand-churned with a wooden bilona to separate fresh makkhan, and then slowly heated on a low flame.",
    "Gir cow ghee has a deep golden colour, a grainy texture and a rich, sweet aroma. It is our most premium ghee, perfect with hot rotis and rice, for tadka, or for festive sweets.",
  ],
  highlights: [
    "Made only from the A2 milk of Gir cows",
    "Traditional Bilona method: curd, hand-churned, slow-cooked",
    "Deep golden colour, grainy texture and rich aroma",
    "No preservatives, colours or added flavours",
    "Lab tested for purity and quality",
  ],
  ingredients: "100% ghee made from A2 Gir cow milk.",
};

export const CATEGORIES = [
  { slug: "a2-gir-cow-bilona-ghee", name: "Gir Cow A2 Bilona Ghee", sort_order: 1 },
  { slug: "a2-cow-bilona-ghee", name: "Desi Cow A2 Bilona Ghee", sort_order: 2 },
  { slug: "buffalo-bilona-ghee", name: "Buffalo Bilona Ghee", sort_order: 3 },
];

// Photos that stood in for the real ones before they were made; migrate-variants
// swaps a product still showing one of these for its own photo below.
export const PLACEHOLDER_PHOTOS = [
  "/images/product-buffalo-1kg.png",
  "/images/product-cow-500g.png",
  "/images/product-cow-1kg.png",
  "/images/product-cow-5kg.png",
  "/images/Golden Ghee Jar Still Life.png",
  "/images/Golden Ghee Jar Still Life (1).png",
  "/images/Rustic Gold-Lidded Ghee Jar.png",
];

// One entry per jar size. `stock` is the starting stock, `low_stock_at` when
// Admin shows the "low stock" warning.
const SIZES = {
  "500ml": { size: "0.5 L (Trial Pack)", size_label: "0.5 L", stock: 40, low_stock_at: 8 },
  "1l": { size: "1 L", size_label: "1 L", stock: 30, low_stock_at: 6 },
  "5l": { size: "5 L (Family Pack)", size_label: "5 L", stock: 10, low_stock_at: 3 },
};

const variant = (base, sizeKey, { price, mrp, image, short }) => ({
  ...base,
  ...SIZES[sizeKey],
  slug: `${base.category}-${sizeKey}`,
  price,
  mrp,
  images: [image],
  short,
});

export const PRODUCTS = [
  variant(GIR_COW, "500ml", {
    price: 1575,
    mrp: 1750,
    image: "/images/a2-gir-cow-ghee-500ml.png",
    short: "Premium Bilona ghee from the A2 milk of Gir cows. A trial pack to taste its rich, deep flavour.",
  }),
  variant(GIR_COW, "1l", {
    price: 2975,
    mrp: 3500,
    image: "/images/a2-gir-cow-ghee-1l.png",
    short: "Premium Bilona ghee from the A2 milk of Gir cows, deep golden and grainy with a rich aroma.",
  }),
  variant(GIR_COW, "5l", {
    price: 14000,
    mrp: 17500,
    image: "/images/a2-gir-cow-ghee-5l.png",
    short: "Our premium A2 Gir cow Bilona ghee in a large family jar, for families who use it every day.",
  }),

  variant(A2_COW, "500ml", {
    price: 990,
    mrp: 1100,
    image: "/images/a2-cow-ghee-500ml.png",
    short: "Hand-churned Bilona ghee from the A2 milk of our indigenous cows. A trial pack to taste the difference.",
  }),
  variant(A2_COW, "1l", {
    price: 1870,
    mrp: 2200,
    image: "/images/a2-cow-ghee-1l.png",
    short: "Hand-churned Bilona ghee from the A2 milk of our indigenous cows, for everyday family cooking.",
  }),
  variant(A2_COW, "5l", {
    price: 8800,
    mrp: 11000,
    image: "/images/a2-cow-ghee-5l.png",
    short: "Our A2 Bilona cow ghee in a large family jar, the best value for regular use.",
  }),

  variant(BUFFALO, "500ml", {
    price: 855,
    mrp: 950,
    image: "/images/buffalo-ghee-500ml.png",
    short: "Thick, creamy Bilona ghee from the milk of our buffaloes. A trial pack to taste the difference.",
  }),
  variant(BUFFALO, "1l", {
    price: 1615,
    mrp: 1900,
    image: "/images/buffalo-ghee-1l.png",
    short: "Thick, creamy Bilona ghee from the milk of our buffaloes, rich in taste and aroma.",
  }),
  variant(BUFFALO, "5l", {
    price: 7600,
    mrp: 9500,
    image: "/images/buffalo-ghee-5l.png",
    short: "Our buffalo Bilona ghee in a large family jar, the best value for sweets and daily cooking.",
  }),
];
