import { notFound } from "next/navigation";

// Any unknown URL: show the shop's 404 page inside the shop layout.
export default function Missing() {
  notFound();
}
