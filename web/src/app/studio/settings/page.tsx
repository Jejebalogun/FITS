import type { Metadata } from "next";
import { Suspense } from "react";

import ShopSettings from "@/components/studio/ShopSettings";

export const metadata: Metadata = { title: "Shop settings — FITS Studio" };

export default function Page() {
  return (
    <Suspense>
      <ShopSettings />
    </Suspense>
  );
}
