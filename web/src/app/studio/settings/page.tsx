import type { Metadata } from "next";
import { Suspense } from "react";

import SettingsHub from "@/components/studio/settings/Hub";

export const metadata: Metadata = { title: "Shop settings — FITS Studio" };

export default function Page() {
  return (
    <Suspense>
      <SettingsHub />
    </Suspense>
  );
}
