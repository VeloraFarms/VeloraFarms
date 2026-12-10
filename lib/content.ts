import type { ComponentType, SVGProps } from "react";
import {
  BowlIcon,
  ChurnIcon,
  CowIcon,
  FlameIcon,
  FlaskIcon,
  GheeJarIcon,
  LeafIcon,
  MilkJarIcon,
  TruckIcon,
} from "@/components/icons";

export type Icon = ComponentType<SVGProps<SVGSVGElement>>;

export const CONTACT = {
  phone: "+91 7019241509",
  phoneHref: "tel:+917019241509",
  email: "authyfoods.dash@outlook.com",
  address: ["Kemthal, Aligarh,", "Uttar Pradesh, India"],
};

export const TRUST: { icon: Icon; title: string; sub: string }[] = [
  { icon: CowIcon, title: "A2 Desi Milk", sub: "From Indigenous Cows" },
  { icon: FlaskIcon, title: "Lab Tested", sub: "For Purity & Quality" },
  { icon: LeafIcon, title: "100% Natural", sub: "No Preservatives" },
  { icon: TruckIcon, title: "Free Pan-India Shipping", sub: "On All Orders" },
];

export const STEPS: { icon: Icon; title: string; text: string }[] = [
  { icon: MilkJarIcon, title: "Fresh A2 Milk", text: "Sourced from our indigenous cows and buffaloes." },
  { icon: BowlIcon, title: "Natural Curd", text: "Milk is set into curd using a natural process." },
  { icon: ChurnIcon, title: "Hand-Churning", text: "Curd is churned using the traditional Bilona method to extract butter." },
  { icon: FlameIcon, title: "Slow Heating", text: "The butter is gently heated on a low flame." },
  { icon: GheeJarIcon, title: "Pure Ghee", text: "Golden, aromatic and chemical-free ghee with a rich taste." },
];

export const FAQS = [
  {
    q: "What is Bilona ghee?",
    a: "Bilona ghee is made the traditional way. Whole milk is first set into curd, the curd is hand-churned with a wooden bilona to separate butter (makkhan), and that butter is slowly heated on a low flame until it turns into ghee. It is not made directly from cream or malai.",
  },
  {
    q: "What is the difference between A2 cow ghee and buffalo ghee?",
    a: "A2 cow ghee comes from the milk of our indigenous desi cows. It is golden-yellow, grainy and has a light, nutty aroma. Buffalo ghee is whiter, thicker and richer, with a higher fat content. Both are made with the same Bilona method.",
  },
  {
    q: "Is your ghee pure and free from additives?",
    a: "Yes. Our ghee is made only from milk from our own farm. We add no preservatives, colours, flavours or vegetable fats, and every batch is lab tested for purity and quality.",
  },
  {
    q: "How should I store the ghee?",
    a: "Keep the jar tightly closed in a cool, dry place away from direct sunlight. Always use a clean, dry spoon. Ghee does not need to be refrigerated. Please check the best-before date on the jar.",
  },
  {
    q: "Do you offer Cash on Delivery (COD)?",
    a: "Yes, Cash on Delivery is available on all orders. Shipping is free on all orders across India.",
  },
];

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh",
  "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
];
