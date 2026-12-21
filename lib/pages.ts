// Words and pictures for every storefront page, edited in Admin > Pages.
// The defaults are the site's original copy, so an empty database shows the
// site exactly as designed. `cleanPage` turns whatever is stored (or sent by
// the admin form) into well-formed content: unknown keys are dropped, text is
// trimmed and capped, links and image URLs are checked.
import { shippingText } from "./products";
import { ICON_KEYS, phoneHref } from "./settings";
import type { HomeSectionKey, PageContent, PageKey, SiteSettings } from "./types";

/* ------------------------------------------------------------------ defaults */

export const HOME_SECTIONS: { key: HomeSectionKey; label: string }[] = [
  { key: "products", label: "Products" },
  { key: "trustbar", label: "Promise strip" },
  { key: "chooser", label: "Which ghee is for you" },
  { key: "journey", label: "Milk to ghee story" },
  { key: "bilona", label: "Art of Bilona" },
  { key: "process", label: "5-step process" },
  { key: "compare", label: "Bilona vs regular ghee" },
  { key: "benefits", label: "Benefits" },
  { key: "purity", label: "Proof of purity" },
  { key: "farm", label: "Our farm" },
  { key: "testimonials", label: "Testimonials" },
  { key: "faq", label: "FAQs" },
  { key: "cta", label: "Closing banner" },
];

export const DEFAULT_PAGES: PageContent = {
  home: {
    hero: {
      eyebrow: "Farm Fresh · Traditional · Nutritious",
      title: "Pure Ghee,\nThe Traditional Way",
      text: "Handcrafted A2 Bilona Cow & Buffalo Ghee from our own farm, made using age-old traditions for unmatched purity, aroma and nutrition.",
      primary: { label: "Shop Ghee", href: "/shop" },
      secondary: { label: "Our Farm", href: "#our-farm" },
      imageDesktop: "/images/hero-desktop.png",
      imageMobile: "/images/hero-mobile.png",
      imageAlt: "Jar of Farmly Farms ghee on a wooden stump with a bowl of white butter, cows grazing on a green farm at sunrise",
    },
    order: HOME_SECTIONS.map((s) => s.key),
    products: {
      show: true,
      eyebrow: "Our Collection",
      title: "Our Ghee Range",
      sub: "Pure, nutritious and traditionally made ghee for a healthier lifestyle.",
      button: { label: "View All Products", href: "/shop" },
      limit: 12,
    },
    trustbar: {
      show: true,
      items: [
        { icon: "churn", label: "Hand-Churned" },
        { icon: "cow", label: "Own Farm Milk" },
        { icon: "jar", label: "Glass Jar Packing" },
        { icon: "flask", label: "Lab Tested" },
        { icon: "ban", label: "No Preservatives" },
        { icon: "pin", label: "Made in Aligarh" },
      ],
    },
    chooser: {
      show: true,
      eyebrow: "Find Your Ghee",
      title: "Which Ghee Is Right for You?",
      sub: "Three ghee, three characters. Pick by taste, texture and what you love to cook.",
      items: [
        {
          short: "Gir Cow A2",
          title: "Gir Cow A2 Bilona Ghee",
          tagline: "Gir ki shaan, bilona ki pehchaan.",
          badge: "Most premium",
          colour: "Deep golden",
          texture: "Grainy (daanedaar)",
          taste: "Rich, sweet aroma",
          bestFor: "Hot rotis and rice, tadka and festive sweets",
          image: "/images/a2-gir-cow-ghee-1l.png",
          imageAlt: "Farmly Farms Gir Cow A2 Bilona Ghee in a glass jar",
          href: "/products/a2-gir-cow-bilona-ghee-500ml",
          buttonLabel: "Shop Gir Cow A2 Ghee",
        },
        {
          short: "Desi Cow A2",
          title: "Desi Cow A2 Bilona Ghee",
          tagline: "Ghar jaisa, desi swaad.",
          badge: "",
          colour: "Golden yellow",
          texture: "Naturally grainy",
          taste: "Light with a nutty aroma",
          bestFor: "Daily tadka, rotis and dal",
          image: "/images/a2-cow-ghee-1l.png",
          imageAlt: "Farmly Farms Desi Cow A2 Bilona Ghee in a glass jar",
          href: "/products/a2-cow-bilona-ghee-500ml",
          buttonLabel: "Shop Desi Cow A2 Ghee",
        },
        {
          short: "Buffalo",
          title: "Buffalo Bilona Ghee",
          tagline: "Gaadha. Malaidaar. Daanedaar.",
          badge: "",
          colour: "White to pale cream",
          texture: "Thick and creamy",
          taste: "Rich and full-bodied",
          bestFor: "Halwa, laddoos, parathas and deep-flavoured cooking",
          image: "/images/buffalo-ghee-1l.png",
          imageAlt: "Farmly Farms Buffalo Bilona Ghee in a glass jar",
          href: "/products/buffalo-bilona-ghee-500ml",
          buttonLabel: "Shop Buffalo Ghee",
        },
      ],
    },
    journey: {
      show: true,
      eyebrow: "Doodh se Ghee Tak",
      title: "From Our Milk to Your Jar",
      text: "Bilona ghee cannot be rushed. Follow one batch, step by step, from the morning milking on our farm to the jar on your table.",
      stats: [],
      steps: [
        {
          title: "Fresh milk from our own animals",
          text: "Every morning our desi cows and buffaloes are milked at the farm in Kemthal, Aligarh. No pooled or bought-in milk.",
          image: "/images/farm-cows.png",
          imageAlt: "Gir cow with her calf in front of the cattle shed at Farmly Farms",
        },
        {
          title: "Set into curd overnight",
          text: "The whole milk is boiled, cooled and set into curd the natural way, just like at home.",
          image: "/images/bilona-hand-churning.png",
          imageAlt: "Hands with glass bangles churning curd in a clay pot with a wooden bilona, a desi cow in the background",
        },
        {
          title: "Hand-churned with a wooden bilona",
          text: "The curd is churned slowly, back and forth, until fresh white makkhan rises to the top.",
          image: "/images/bilona-churning.png",
          imageAlt: "Hands pulling a rope to churn curd with a wooden bilona",
        },
        {
          title: "Slow-heated on a low flame",
          text: "The makkhan is heated gently and patiently. This is where the aroma, the golden colour and the grains come from.",
          image: "/images/ghee-pour.png",
          imageAlt: "Golden ghee pouring from a wooden spoon into a wooden bowl",
        },
        {
          title: "Filtered and packed in glass",
          text: "The ghee is filtered and filled into glass jars. Nothing is added: no preservatives, colours or flavours.",
          image: "/images/ghee-jar-spoon.png",
          imageAlt: "Open jar of grainy golden ghee with a wooden spoon",
        },
      ],
    },
    purity: {
      show: true,
      eyebrow: "Proof of Purity",
      title: "Pure, and We Can Show It",
      text: "Purity should not be a promise you take on trust. Our ghee is tested in a lab, made under an FSSAI licence and packed in glass, with nothing added.",
      checks: [
        { icon: "flask", title: "Lab tested", text: "Tested for purity and adulteration." },
        { icon: "ban", title: "Nothing added", text: "No preservatives, colours or flavours." },
        { icon: "jar", title: "Glass jar packing", text: "No plastic touching your ghee." },
        { icon: "shield", title: "FSSAI licensed", text: "Made and packed under a food safety licence." },
      ],
      fssai: "",
      report: { label: "View Lab Report", href: "" },
      image: "/images/a2-gir-cow-ghee-5l.png",
      imageAlt: "Farmly Farms Gir Cow A2 Bilona Ghee jar with its label and QR code",
    },
    compare: {
      show: true,
      eyebrow: "Bilona vs Regular",
      title: "Why Our Ghee Tastes Different",
      sub: "The difference begins long before the jar. It begins with how the ghee is made.",
      oursTitle: "Farmly Bilona Ghee",
      otherTitle: "Regular Market Ghee",
      rows: [
        { label: "Made from", ours: "Curd, churned into makkhan", other: "Cream or malai" },
        { label: "Churning", ours: "By hand, with a wooden bilona", other: "In large machines" },
        { label: "Milk", ours: "Our own desi cows and buffaloes", other: "Often pooled from many sources" },
        { label: "Texture", ours: "Naturally grainy (daanedaar)", other: "Smooth and uniform" },
        { label: "Cooking", ours: "Slow-heated on a low flame", other: "Quick, high-heat processing" },
        { label: "Packing", ours: "Glass jar", other: "Plastic tub or tin" },
      ],
      image: "/images/ghee-jar-spoon.png",
      imageAlt: "Open glass jar of golden, grainy Bilona ghee with a wooden spoon lifting a scoop, on a rustic wooden table",
      image2: "/images/bilona-hand-churning.png",
      image2Alt: "Hands with glass bangles churning curd in a clay pot with a wooden bilona, a desi cow in the background",
      button: { label: "Shop Bilona Ghee", href: "/shop" },
    },
    bilona: {
      show: true,
      eyebrow: "Our Tradition",
      title: "The Art of Bilona",
      text: "A time-honoured method passed down through generations. We culture fresh milk into curd, hand-churn it to extract butter, and then slowly heat it to make pure, aromatic ghee with its natural flavour and golden richness.",
      image: "/images/bilona-churning.png",
      imageAlt: "Hands with red bangles pulling a rope to churn curd in a clay pot with a wooden bilona",
      points: [
        { icon: "bowl", title: "Made from curd, not cream", text: "Whole milk is first set into curd, the traditional way." },
        { icon: "churn", title: "Hand-churned with a wooden bilona", text: "The curd is churned slowly to separate fresh makkhan." },
        { icon: "flame", title: "Slow-cooked on a low flame", text: "Butter is gently heated for a rich aroma and golden colour." },
      ],
    },
    process: {
      show: true,
      eyebrow: "The Bilona Process",
      title: "Our 5-Step Traditional Method",
      steps: [
        { icon: "milk", title: "Fresh A2 Milk", text: "Sourced from our indigenous cows and buffaloes." },
        { icon: "bowl", title: "Natural Curd", text: "Milk is set into curd using a natural process." },
        { icon: "churn", title: "Hand-Churning", text: "Curd is churned using the traditional Bilona method to extract butter." },
        { icon: "flame", title: "Slow Heating", text: "The butter is gently heated on a low flame." },
        { icon: "jar", title: "Pure Ghee", text: "Golden, aromatic and chemical-free ghee with a rich taste." },
      ],
    },
    benefits: {
      show: true,
      eyebrow: "Why Farmly Farms Ghee?",
      title: "More Than Just Ghee",
      items: [
        { icon: "shield", label: "Supports Digestion" },
        { icon: "heart", label: "Source of Healthy Fats" },
        { icon: "bolt", label: "Boosts Immunity" },
        { icon: "brain", label: "Good for Brain Health" },
        { icon: "sprout", label: "Everyday Cooking" },
        { icon: "lotus", label: "Traditional Nourishment" },
      ],
    },
    farm: {
      show: true,
      eyebrow: "Our Farm",
      title: "From Our Farm to Your Family",
      text: "Farmly Farms is a family-owned farm in Kemthal, Aligarh, where we raise indigenous cows and buffaloes with care, feed them naturally and follow traditional practices to bring you pure, authentic ghee.",
      image: "/images/farm-cows.png",
      imageAlt: "Indigenous Gir cow with her calf on green grass in front of the brick cattle shed at Farmly Farms",
      facts: [
        { icon: "cow", title: "Desi Cows & Buffaloes", text: "Indigenous breeds, raised with care" },
        { icon: "pin", title: "Kemthal, Aligarh", text: "Our own family-owned farm" },
        { icon: "sprout", title: "Natural Feed", text: "Fed naturally, the traditional way" },
      ],
      button: { label: "Know Our Farm", href: "/about" },
    },
    testimonials: { show: true, eyebrow: "Testimonials", title: "What Our Customers Say" },
    faq: {
      show: true,
      eyebrow: "FAQs",
      title: "Got Questions? We've Got Answers",
      sub: "Everything you need to know about our Bilona ghee, storage and delivery.",
      image: "/images/ghee-pour.png",
      imageAlt: "Wooden spoon pouring golden ghee into a wooden bowl",
    },
    cta: {
      show: true,
      eyebrow: "Bring Home",
      title: "The Goodness",
      text: "Experience the purity of traditionally made A2 Cow & Buffalo Ghee from Farmly Farms.",
      button: { label: "Shop Now", href: "/shop" },
      imageDesktop: "/images/cta-desktop.png",
      imageMobile: "/images/cta-mobile.png",
      imageAlt: "Jar of Farmly Farms ghee with a bowl of white butter on a wooden table, green farm in the background",
    },
  },

  about: {
    hero: {
      eyebrow: "Our Story",
      title: "From Our Farm to Your Family",
      text: "Farmly Farms is a family-owned farm in Kemthal, Aligarh. We raise indigenous cows and buffaloes with care, feed them naturally and make our ghee the way it has been made in Indian homes for generations: slowly, by hand, with nothing added.",
      location: "Kemthal, Aligarh, Uttar Pradesh",
      image: "/images/farm-cows.png",
      imageAlt: "Indigenous Gir cow with her calf on green grass in front of the brick cattle shed at Farmly Farms",
    },
    values: {
      show: true,
      eyebrow: "What We Stand For",
      title: "Pure Ghee Starts at the Farm",
      sub: "We look after every step ourselves, from the animals to the jar.",
      items: [
        { icon: "cow", title: "Our Own Animals", text: "Indigenous desi cows and buffaloes raised on our farm, so we know where every drop of milk comes from." },
        { icon: "sprout", title: "Natural Feed", text: "Our animals are fed naturally and cared for the traditional way, with plenty of space and attention." },
        { icon: "churn", title: "The Bilona Way", text: "Milk is set into curd and hand-churned to get makkhan, never made directly from cream." },
        { icon: "flask", title: "Lab Tested", text: "Every batch is tested for purity and quality before it is packed in glass jars." },
      ],
    },
    story: {
      show: true,
      eyebrow: "Our Tradition",
      title: "Why We Still Churn by Hand",
      text: "Most ghee in the market is made by heating cream or malai in big machines. It is quick, but it is not how our grandmothers made ghee.\n\nWe follow the Bilona method. Whole milk is first set into curd, the curd is churned with a wooden bilona to separate fresh makkhan, and the makkhan is slowly heated on a low flame. It takes more time and more milk, and it gives ghee its grainy texture, golden colour and rich aroma.",
      note: "Made in small batches, with care",
      image: "/images/bilona-churning.png",
      imageAlt: "Hands with red bangles pulling a rope to churn curd in a clay pot with a wooden bilona",
    },
    process: { show: true, eyebrow: "The Bilona Process", title: "Our 5-Step Traditional Method" },
    cta: {
      show: true,
      title: "Taste the Difference of Real Bilona Ghee",
      text: "Start with our 0.5 L trial pack. Free shipping and Cash on Delivery on every order.",
      primary: { label: "Shop Ghee", href: "/shop" },
      secondary: { label: "Contact Us", href: "/contact" },
    },
  },

  benefits: {
    hero: {
      eyebrow: "Why Bilona Ghee",
      title: "The Goodness of Pure Bilona Ghee",
      text: "For generations, Indian kitchens have trusted ghee for taste, strength and nourishment. Our hand-churned A2 Bilona ghee is made the slow, traditional way, so it keeps the natural aroma, grainy texture and goodness that made ghee a part of every home.",
      image: "/images/ghee-pour.png",
      imageAlt: "Wooden spoon pouring golden ghee into a wooden bowl, with green leaves on a jute cloth",
    },
    benefits: {
      show: true,
      eyebrow: "Benefits",
      title: "More Than Just Ghee",
      sub: "A spoonful of pure ghee in your daily meals brings flavour and nourishment together.",
      items: [
        { icon: "shield", title: "Supports Digestion", text: "Ghee is traditionally taken with meals to help digestion and keep the stomach light and comfortable." },
        { icon: "heart", title: "Source of Healthy Fats", text: "Rich in natural fats that give lasting energy and help the body absorb vitamins A, D, E and K." },
        { icon: "bolt", title: "Boosts Immunity", text: "Valued in Ayurveda for building strength and supporting the body's natural defences, especially in winter." },
        { icon: "brain", title: "Good for Brain Health", text: "Traditionally given to growing children and elders as nourishment for the mind and memory." },
        { icon: "flame", title: "Great for Everyday Cooking", text: "A high smoke point makes it ideal for tadka, frying and roasting without burning or breaking down." },
        { icon: "lotus", title: "Traditional Nourishment", text: "Used for centuries in Indian homes for strong bones, healthy skin and overall wellbeing." },
      ],
    },
    compare: {
      show: true,
      eyebrow: "The Difference",
      title: "Bilona Ghee vs Regular Ghee",
      sub: "Not all ghee is made the same way. Here is what makes Bilona ghee special.",
      bilona: {
        title: "Farmly Farms Bilona Ghee",
        points: [
          "Made from curd, hand-churned with a wooden bilona",
          "From the milk of our own desi cows and buffaloes",
          "Slow-cooked on a low flame in small batches",
          "Grainy texture, golden colour and rich aroma",
          "No preservatives, colours or added flavours",
        ],
      },
      regular: {
        title: "Regular Market Ghee",
        points: [
          "Usually made directly from cream or malai",
          "Milk collected from many unknown sources",
          "Made fast in large machines",
          "Smooth, flat texture and lighter aroma",
          "May be blended or processed for longer shelf life",
        ],
      },
    },
    uses: {
      show: true,
      eyebrow: "Everyday Use",
      title: "Simple Ways to Enjoy Ghee",
      sub: "A little goes a long way. Add a spoonful to the food you already love.",
      items: [
        { icon: "flame", title: "Tadka for Dal & Sabzi", text: "Temper jeera, hing and spices in ghee for a rich, homely flavour." },
        { icon: "sprout", title: "On Rotis & Parathas", text: "Spread a little ghee on hot rotis or cook parathas in it." },
        { icon: "bowl", title: "With Rice & Khichdi", text: "A spoon of ghee on warm rice or khichdi makes it wholesome." },
        { icon: "star", title: "Sweets & Halwa", text: "Laddoos, halwa and festive sweets taste best made in pure ghee." },
      ],
    },
    note: "The benefits above are based on traditional use and general nutrition information. They are not medical advice. If you have a health condition or follow a special diet, please speak to your doctor.",
    cta: {
      show: true,
      title: "Bring Home Pure Bilona Ghee",
      text: "Buffalo, A2 cow and A2 Gir cow ghee, hand-churned on our farm in Kemthal, Aligarh.",
      primary: { label: "Shop Ghee", href: "/shop" },
      secondary: { label: "Our Story", href: "/about" },
    },
  },

  shop: {
    header: {
      eyebrow: "Our Collection",
      title: "Shop Pure Bilona Ghee",
      sub: "Hand-churned buffalo, A2 cow and A2 Gir cow ghee from our own farm in Kemthal, Aligarh. Each in 0.5 L, 1 L and 5 L jars.",
    },
    showTrust: true,
    compare: {
      show: true,
      eyebrow: "Which One To Choose",
      title: "Which Ghee Is Right for You?",
      sub: "All three are made with the same Bilona method on our farm. Here is how they differ.",
      columns: [
        {
          title: "Gir Cow A2 Bilona Ghee",
          points: [
            "Only from the A2 milk of Gir cows",
            "Deep golden colour, grainy texture",
            "Rich, sweet aroma",
            "Our premium ghee for rotis, rice, tadka and festive sweets",
          ],
        },
        {
          title: "Desi Cow A2 Bilona Ghee",
          points: [
            "From the A2 milk of indigenous desi cows",
            "Golden-yellow colour, grainy texture",
            "Light, nutty aroma",
            "Great for daily cooking, rotis, dal and rice",
          ],
        },
        {
          title: "Buffalo Bilona Ghee",
          points: [
            "From the milk of our own buffaloes",
            "Whiter colour, thick and creamy",
            "Rich, full taste with higher fat content",
            "Loved for sweets, halwa, laddoos and parathas",
          ],
        },
      ],
    },
  },

  contact: {
    header: {
      eyebrow: "We're Here to Help",
      title: "Contact Us",
      sub: "Questions about our ghee, your order or bulk and gifting orders? Call, email or send us a message.",
    },
    phoneNote: "For orders and delivery questions",
    emailNote: "For questions, feedback and bulk orders",
    addressNote: "Farmly Farms",
    formTitle: "Send Us a Message",
    faq: { show: true, eyebrow: "FAQs", title: "Common Questions" },
  },

  policies: {
    updated: "10 December 2026",
    shipping: {
      title: "Shipping Policy",
      body: `We ship our ghee from our farm in Kemthal, Aligarh to customers across India. This page explains how shipping works.

## Shipping charges
{shipping}. Delivery charges, if any, are shown in your cart before you place the order.

## Dispatch and delivery time
- We call to confirm Cash on Delivery orders before dispatch.
- Orders are usually dispatched within 1 to 2 working days after confirmation.
- Delivery usually takes 3 to 7 working days, depending on your location.
- Remote areas, holidays and weather can sometimes cause delays.

## Packaging
Our ghee is packed in glass jars and wrapped with protective packing to keep it safe in transit. Ghee is naturally solid in cold weather and liquid in warm weather; this change does not affect its quality.

## Damaged or missing parcels
If your parcel arrives damaged, please take photos or an unboxing video and contact us within 48 hours of delivery. See our [Returns & Refunds policy](/refund-policy) for details.

## Contact
For any shipping question, call us at {phone} or email {email}.`,
    },
    refund: {
      title: "Returns & Refunds",
      body: `Ghee is a food product, so for hygiene and safety reasons we cannot accept returns of opened jars. We will always make it right if something goes wrong with your order.

## When we offer a replacement or refund
- The jar arrived broken, leaking or damaged.
- You received the wrong product or size.
- An item from your order is missing.
- The seal was broken when the parcel arrived.

## How to raise a request
- Contact us within 48 hours of delivery.
- Share your order ID and clear photos or an unboxing video of the parcel and the jar.
- Please keep the jar and packaging until your request is resolved.

## Refunds
Once your request is approved, we will send a replacement, or refund the amount you paid to your UPI ID or bank account. Refunds are usually processed within 5 to 7 working days of approval.

## Cancellations
You can cancel your order at any time before it is dispatched by calling or emailing us. Orders that have already been dispatched cannot be cancelled.

## Contact
Call {phone} or email {email}.`,
    },
    privacy: {
      title: "Privacy Policy",
      body: `Farmly Farms respects your privacy. This policy explains what information we collect when you use this website and how we use it.

## Information we collect
- **Order details:** your name, mobile number, email (if you give it), delivery address and the products you order.
- **Messages:** anything you send us by phone, email or the contact form.
- **Cart and wishlist:** saved only in your own browser so they are there when you come back. We do not see them unless you place an order.

## How we use it
- To confirm, pack and deliver your order and to contact you about it.
- To answer your questions and resolve any problem with an order.
- To meet legal, tax and accounting requirements.

We do not sell or rent your personal information to anyone.

## Who we share it with
We share your name, phone number and address with our courier partners only to deliver your order, and with service providers that help us run the business, only as needed.

## Your choices
You can ask us to see, correct or delete the personal information we hold about you by contacting us. You can clear your saved cart and wishlist at any time by clearing your browser data.

## Contact
For any privacy question, email {email} or call {phone}.`,
    },
    terms: {
      title: "Terms & Conditions",
      body: `These terms apply when you use this website or buy from Farmly Farms, Kemthal, Aligarh, Uttar Pradesh, India. By placing an order you agree to them.

## Products
Our ghee is a natural product made in small batches, so colour, texture and aroma can vary slightly between batches and seasons. Product photos are for illustration.

## Prices and payment
- All prices are in Indian Rupees (₹) and include all taxes.
- {shipping}.
- We currently accept Cash on Delivery. You can pay the delivery partner by cash or UPI.
- We may change prices at any time, but the price shown when you place your order is the price you pay.

## Orders
An order is confirmed once we call or message you to confirm it. We may cancel an order if the address is not serviceable, the product is out of stock, or we cannot reach you to confirm it.

## Shipping, returns and privacy
Please read our [Shipping Policy](/shipping-policy), [Returns & Refunds](/refund-policy) and [Privacy Policy](/privacy-policy), which are part of these terms.

## Health information
Information on this website is general and is not medical advice. If you have a health condition or dietary restriction, please speak to your doctor.

## Governing law
These terms are governed by the laws of India. Any dispute is subject to the courts of Aligarh, Uttar Pradesh.

## Contact
Call {phone} or email {email}.`,
    },
  },
};

/** Where each policy lives on the site. */
export const POLICY_PATHS = {
  shipping: "/shipping-policy",
  refund: "/refund-policy",
  privacy: "/privacy-policy",
  terms: "/terms",
} as const;

/* ------------------------------------------------------------------ cleaning */

type Spec =
  | { t: "str"; max: number }
  | { t: "bool" }
  | { t: "int"; min: number; max: number }
  | { t: "img" }
  | { t: "href" }
  | { t: "icon" }
  | { t: "order" }
  | { t: "list"; of: Spec; max: number }
  | { t: "obj"; of: Record<string, Spec> };

const str = (max: number): Spec => ({ t: "str", max });
const bool: Spec = { t: "bool" };
const img: Spec = { t: "img" };
const href: Spec = { t: "href" };
const icon: Spec = { t: "icon" };
const obj = (of: Record<string, Spec>): Spec => ({ t: "obj", of });
const list = (of: Spec, max: number): Spec => ({ t: "list", of, max });

const cta = obj({ label: str(40), href });
const iconItem = obj({ icon, title: str(80), text: str(300) });
const T = str(120); // titles
const E = str(60); // eyebrows
const P = str(800); // paragraphs
const ALT = str(200);

const SPECS: Record<PageKey, Spec> = {
  home: obj({
    hero: obj({ eyebrow: E, title: T, text: P, primary: cta, secondary: cta, imageDesktop: img, imageMobile: img, imageAlt: ALT }),
    order: { t: "order" },
    products: obj({ show: bool, eyebrow: E, title: T, sub: P, button: cta, limit: { t: "int", min: 1, max: 12 } }),
    trustbar: obj({ show: bool, items: list(obj({ icon, label: str(40) }), 6) }),
    compare: obj({
      show: bool,
      eyebrow: E,
      title: T,
      sub: P,
      oursTitle: str(60),
      otherTitle: str(60),
      rows: list(obj({ label: str(40), ours: str(120), other: str(120) }), 8),
      image: img,
      imageAlt: ALT,
      image2: img,
      image2Alt: ALT,
      button: cta,
    }),
    chooser: obj({
      show: bool,
      eyebrow: E,
      title: T,
      sub: P,
      items: list(
        obj({
          short: str(24),
          title: T,
          tagline: str(80),
          badge: str(30),
          colour: str(60),
          texture: str(60),
          taste: str(60),
          bestFor: str(160),
          image: img,
          imageAlt: ALT,
          href,
          buttonLabel: str(40),
        }),
        4,
      ),
    }),
    journey: obj({
      show: bool,
      eyebrow: E,
      title: T,
      text: P,
      stats: list(obj({ value: str(20), label: str(60) }), 4),
      steps: list(obj({ title: T, text: str(400), image: img, imageAlt: ALT }), 8),
    }),
    purity: obj({
      show: bool,
      eyebrow: E,
      title: T,
      text: P,
      checks: list(iconItem, 6),
      fssai: str(20),
      report: cta,
      image: img,
      imageAlt: ALT,
    }),
    bilona: obj({ show: bool, eyebrow: E, title: T, text: P, image: img, imageAlt: ALT, points: list(iconItem, 6) }),
    process: obj({ show: bool, eyebrow: E, title: T, steps: list(iconItem, 6) }),
    benefits: obj({ show: bool, eyebrow: E, title: T, items: list(obj({ icon, label: str(60) }), 12) }),
    farm: obj({ show: bool, eyebrow: E, title: T, text: P, image: img, imageAlt: ALT, facts: list(iconItem, 6), button: cta }),
    testimonials: obj({ show: bool, eyebrow: E, title: T }),
    faq: obj({ show: bool, eyebrow: E, title: T, sub: P, image: img, imageAlt: ALT }),
    cta: obj({ show: bool, eyebrow: E, title: T, text: P, button: cta, imageDesktop: img, imageMobile: img, imageAlt: ALT }),
  }),
  about: obj({
    hero: obj({ eyebrow: E, title: T, text: str(1200), location: str(120), image: img, imageAlt: ALT }),
    values: obj({ show: bool, eyebrow: E, title: T, sub: P, items: list(iconItem, 8) }),
    story: obj({ show: bool, eyebrow: E, title: T, text: str(3000), note: str(120), image: img, imageAlt: ALT }),
    process: obj({ show: bool, eyebrow: E, title: T }),
    cta: obj({ show: bool, title: T, text: P, primary: cta, secondary: cta }),
  }),
  benefits: obj({
    hero: obj({ eyebrow: E, title: T, text: str(1200), image: img, imageAlt: ALT }),
    benefits: obj({ show: bool, eyebrow: E, title: T, sub: P, items: list(iconItem, 12) }),
    compare: obj({
      show: bool,
      eyebrow: E,
      title: T,
      sub: P,
      bilona: obj({ title: T, points: list(str(160), 10) }),
      regular: obj({ title: T, points: list(str(160), 10) }),
    }),
    uses: obj({ show: bool, eyebrow: E, title: T, sub: P, items: list(iconItem, 8) }),
    note: P,
    cta: obj({ show: bool, title: T, text: P, primary: cta, secondary: cta }),
  }),
  shop: obj({
    header: obj({ eyebrow: E, title: T, sub: P }),
    showTrust: bool,
    compare: obj({ show: bool, eyebrow: E, title: T, sub: P, columns: list(obj({ title: T, points: list(str(160), 10) }), 3) }),
  }),
  contact: obj({
    header: obj({ eyebrow: E, title: T, sub: P }),
    phoneNote: str(120),
    emailNote: str(120),
    addressNote: str(120),
    formTitle: T,
    faq: obj({ show: bool, eyebrow: E, title: T }),
  }),
  policies: obj({
    updated: str(40),
    shipping: obj({ title: T, body: str(20000) }),
    refund: obj({ title: T, body: str(20000) }),
    privacy: obj({ title: T, body: str(20000) }),
    terms: obj({ title: T, body: str(20000) }),
  }),
};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Images: our own /images files or photos uploaded to ImageKit. */
export const isPageImage = (s: string) =>
  /^\/images\/[\w\-./]+$/.test(s) || /^https:\/\/ik\.imagekit\.io\/[^\s"'<>]+$/.test(s);
/** Links: a page on the site, a section (#id), a phone or email, or an https address. */
export const isPageHref = (s: string) =>
  /^\/[^\s]*$/.test(s) || /^#[\w-]+$/.test(s) || /^https:\/\/[^\s]+$/.test(s) || /^(tel|mailto):[^\s]+$/.test(s);

/** An empty value of a spec, used for list items with missing fields. */
function blank(spec: Spec): unknown {
  switch (spec.t) {
    case "str":
    case "img":
    case "href":
      return "";
    case "bool":
      return false;
    case "int":
      return spec.min;
    case "icon":
      return "leaf";
    case "order":
      return HOME_SECTIONS.map((s) => s.key);
    case "list":
      return [];
    case "obj":
      return Object.fromEntries(Object.entries(spec.of).map(([k, s]) => [k, blank(s)]));
  }
}

function clean(spec: Spec, v: unknown, d: unknown): unknown {
  switch (spec.t) {
    case "str":
      return typeof v === "string" ? v.replace(/\r\n/g, "\n").trim().slice(0, spec.max) : d;
    case "bool":
      return typeof v === "boolean" ? v : d;
    case "int": {
      const n = Math.round(Number(v));
      return Number.isFinite(n) ? Math.min(spec.max, Math.max(spec.min, n)) : d;
    }
    case "img":
      // an empty or unknown image falls back to the original picture
      return typeof v === "string" && isPageImage(v.trim()) ? v.trim() : d;
    case "href":
      return typeof v === "string" && isPageHref(v.trim()) ? v.trim() : d;
    case "icon":
      return ICON_KEYS.some((k) => k.key === v) ? v : d;
    case "order": {
      const keys = HOME_SECTIONS.map((s) => s.key);
      const given = Array.isArray(v) ? v.filter((k, i): k is HomeSectionKey => keys.includes(k) && v.indexOf(k) === i) : [];
      // a section the saved order does not know yet (added to the site later) goes
      // in its default place, after the section it follows by default
      const order = [...given];
      keys.forEach((k, i) => {
        if (order.includes(k)) return;
        const prev = keys.slice(0, i).reverse().find((p) => order.includes(p));
        order.splice(prev ? order.indexOf(prev) + 1 : 0, 0, k);
      });
      return order;
    }
    case "list": {
      if (!Array.isArray(v)) return d;
      const empty = blank(spec.of);
      return v
        .slice(0, spec.max)
        .map((x) => clean(spec.of, x, empty))
        .filter((x) => (typeof x === "string" ? x : isObj(x) && Object.entries(x).some(([k, y]) => k !== "icon" && typeof y === "string" && y)));
    }
    case "obj": {
      const o = isObj(v) ? v : {};
      const dd = isObj(d) ? d : {};
      // a field the stored value does not have keeps its default
      return Object.fromEntries(Object.entries(spec.of).map(([k, s]) => [k, k in o ? clean(s, o[k], dd[k]) : dd[k]]));
    }
  }
}

export function cleanPage<K extends PageKey>(key: K, value: unknown): PageContent[K] {
  return clean(SPECS[key], value, DEFAULT_PAGES[key]) as PageContent[K];
}

export const PAGE_KEYS = Object.keys(SPECS) as PageKey[];

/** Values for the {phone} {email} {shipping} {store} placeholders in policy text. */
export const richVars = ({ store, delivery }: Pick<SiteSettings, "store" | "delivery">) => ({
  phone: store.phone,
  phoneHref: phoneHref(store.phone),
  email: store.email,
  shipping: shippingText(delivery),
  store: store.name,
});
