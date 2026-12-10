import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ComponentType } from "react";

import { AlertsPage } from "@/components/studio/settings/Alerts";
import { ClosePage } from "@/components/studio/settings/Close";
import { HolidayPage } from "@/components/studio/settings/Holiday";
import { PayoutsPage } from "@/components/studio/settings/Payouts";
import { PoliciesPage } from "@/components/studio/settings/Policies";
import { ProfilePage } from "@/components/studio/settings/Profile";
import { SecurityPage } from "@/components/studio/settings/Security";
import { ShippingPage } from "@/components/studio/settings/Shipping";
import { VerificationPage } from "@/components/studio/settings/Verification";

const PAGES: Record<string, { title: string; Page: ComponentType }> = {
  profile: { title: "Shop profile", Page: ProfilePage },
  payouts: { title: "Payouts", Page: PayoutsPage },
  shipping: { title: "Pickup and shipping", Page: ShippingPage },
  policies: { title: "Shop policies", Page: PoliciesPage },
  verification: { title: "Verification", Page: VerificationPage },
  notifications: { title: "Notifications", Page: AlertsPage },
  holiday: { title: "Holiday mode", Page: HolidayPage },
  security: { title: "Account and security", Page: SecurityPage },
  close: { title: "Close shop", Page: ClosePage },
};

export function generateMetadata({ params }: { params: { section: string } }): Metadata {
  return { title: `${PAGES[params.section]?.title ?? "Shop settings"} — FITS Studio` };
}

export default function Page({ params }: { params: { section: string } }) {
  const entry = PAGES[params.section];
  if (!entry) notFound();
  const { Page: Section } = entry;
  return (
    <Suspense>
      <Section />
    </Suspense>
  );
}
