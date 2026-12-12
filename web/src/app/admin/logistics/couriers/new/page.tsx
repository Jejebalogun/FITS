import type { Metadata } from "next";

import AddCourier from "@/components/ops/logistics/AddCourier";

export const metadata: Metadata = { title: "Add a courier — FITS Ops", robots: { index: false } };

export default function Page() {
  return <AddCourier />;
}
