import type { Metadata } from "next";

import StudioHome from "@/components/studio/StudioHome";

export const metadata: Metadata = {
  title: "Studio — FITS",
  description: "Your FITS studio: shop setup, listings, orders and payouts.",
};

export default function StudioPage() {
  return <StudioHome />;
}
