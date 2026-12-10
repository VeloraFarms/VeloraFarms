export type Category = "cow" | "buffalo";

export type Product = {
  slug: string;
  name: string;
  /** shown under the name on cards, e.g. "500g (Trial Pack)" */
  size: string;
  /** short size for chips / cart, e.g. "500 g" */
  sizeLabel: string;
  category: Category;
  price: number;
  /** compare-at price (MRP), shown struck through. Must be the real MRP printed on the jar. */
  mrp?: number;
  image: string;
  short: string;
  description: string[];
  highlights: string[];
  ingredients: string;
};

export const CATEGORY_LABEL: Record<Category, string> = {
  cow: "A2 Desi Cow Ghee",
  buffalo: "Buffalo Ghee",
};

const COW_DESCRIPTION = [
  "Our A2 Desi Cow Ghee is made from the milk of indigenous cows raised on our family farm in Kemthal, Aligarh. The milk is set into curd, hand-churned with a wooden bilona to separate fresh makkhan, and then slowly heated on a low flame.",
  "The result is a golden, grainy ghee with a rich, nutty aroma, just like the ghee made in Indian homes for generations. Use it for tadka, rotis, parathas, dal, sweets or a spoonful with warm rice.",
];

const COW_HIGHLIGHTS = [
  "Made from A2 milk of indigenous desi cows",
  "Traditional Bilona method: curd, hand-churned, slow-cooked",
  "Golden colour, grainy texture and rich aroma",
  "No preservatives, colours or added flavours",
  "Lab tested for purity and quality",
];

export const PRODUCTS: Product[] = [
  {
    slug: "a2-desi-cow-ghee-500g",
    name: "A2 Desi Cow Ghee",
    size: "500g (Trial Pack)",
    sizeLabel: "500 g",
    category: "cow",
    price: 950,
    mrp: 1100, // TODO: provisional, replace with the real MRP printed on the jar
    image: "/images/product-cow-500g.png",
    short: "Hand-churned Bilona ghee from the A2 milk of our indigenous cows. A trial pack to taste the difference.",
    description: COW_DESCRIPTION,
    highlights: COW_HIGHLIGHTS,
    ingredients: "100% ghee made from A2 desi cow milk.",
  },
  {
    slug: "a2-desi-cow-ghee-1kg",
    name: "A2 Desi Cow Ghee",
    size: "1 kg",
    sizeLabel: "1 kg",
    category: "cow",
    price: 1800,
    mrp: 2100, // TODO: provisional, replace with the real MRP printed on the jar
    image: "/images/product-cow-1kg.png",
    short: "Hand-churned Bilona ghee from the A2 milk of our indigenous cows, for everyday family cooking.",
    description: COW_DESCRIPTION,
    highlights: COW_HIGHLIGHTS,
    ingredients: "100% ghee made from A2 desi cow milk.",
  },
  {
    slug: "pure-buffalo-ghee-1kg",
    name: "Pure Buffalo Ghee",
    size: "1 kg",
    sizeLabel: "1 kg",
    category: "buffalo",
    price: 1350,
    mrp: 1550, // TODO: provisional, replace with the real MRP printed on the jar
    image: "/images/product-buffalo-1kg.png",
    short: "Thick, creamy Bilona ghee from the milk of our buffaloes, rich in taste and aroma.",
    description: [
      "Our Pure Buffalo Ghee is made from the milk of buffaloes raised on our family farm in Kemthal, Aligarh, using the same Bilona method as our cow ghee: curd, hand-churned makkhan, and slow heating on a low flame.",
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
  },
  {
    slug: "a2-desi-cow-ghee-5kg",
    name: "A2 Desi Cow Ghee",
    size: "5 kg",
    sizeLabel: "5 kg",
    category: "cow",
    price: 7999,
    mrp: 9500, // TODO: provisional, replace with the real MRP printed on the jar
    image: "/images/product-cow-5kg.png",
    short: "Our A2 Bilona cow ghee in a large family jar, the best value for regular use.",
    description: COW_DESCRIPTION,
    highlights: COW_HIGHLIGHTS,
    ingredients: "100% ghee made from A2 desi cow milk.",
  },
];

export const getProduct = (slug: string) => PRODUCTS.find((p) => p.slug === slug);

/** other sizes of the same ghee (for the size selector) */
export const getSizes = (p: Product) => PRODUCTS.filter((x) => x.category === p.category);

/** % off the MRP, rounded down (never overstates the discount) */
export const discountPct = (p: Pick<Product, "price" | "mrp">) =>
  p.mrp && p.mrp > p.price ? Math.floor(((p.mrp - p.price) / p.mrp) * 100) : 0;

export const formatINR = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** lifestyle shots shown after the product photo in the gallery */
export const GALLERY_EXTRAS = [
  { src: "/images/ghee-pour.png", alt: "Golden ghee pouring from a wooden spoon into a bowl" },
  { src: "/images/bilona-churning.png", alt: "Curd being hand-churned in a clay pot with a wooden bilona" },
  { src: "/images/farm-cows.png", alt: "Indigenous cows and calves at the Velora Farms cattle shed" },
];
