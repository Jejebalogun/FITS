import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ComponentType } from "react";

import { QuietPage } from "@/components/studio/settings/Alerts";
import { BackOpenPage, ReopenPage } from "@/components/studio/settings/Close";
import { HolidayBackPage } from "@/components/studio/settings/Holiday";
import { ChangePayoutPage, PayoutStartedPage } from "@/components/studio/settings/Payouts";
import { EditPoliciesPage } from "@/components/studio/settings/Policies";
import { BannerPage, LinkPage, PhotoPage } from "@/components/studio/settings/Profile";
import { DevicesPage, PasswordPage, PhonePage, TwoStepOffPage, TwoStepPage } from "@/components/studio/settings/Security";
import { AddressPage, CountriesPage } from "@/components/studio/settings/Shipping";
import { UploadIdPage } from "@/components/studio/settings/Verification";

const STEPS: Record<string, Record<string, { title: string; Page: ComponentType }>> = {
  profile: {
    banner: { title: "Change your banner", Page: BannerPage },
    photo: { title: "Change your shop photo", Page: PhotoPage },
    link: { title: "Change your shop link", Page: LinkPage },
  },
  payouts: {
    change: { title: "Change payout account", Page: ChangePayoutPage },
    started: { title: "Your new payout account", Page: PayoutStartedPage },
  },
  shipping: {
    countries: { title: "Add countries you ship to", Page: CountriesPage },
    address: { title: "Change pickup address", Page: AddressPage },
  },
  policies: { edit: { title: "Edit shop policies", Page: EditPoliciesPage } },
  verification: { upload: { title: "Upload a new ID", Page: UploadIdPage } },
  notifications: { quiet: { title: "Quiet hours", Page: QuietPage } },
  holiday: { back: { title: "Welcome back", Page: HolidayBackPage } },
  security: {
    password: { title: "Change your password", Page: PasswordPage },
    phone: { title: "Change your phone number", Page: PhonePage },
    "two-step": { title: "Turn on 2-step sign-in", Page: TwoStepPage },
    "two-step-off": { title: "Turn off 2-step sign-in", Page: TwoStepOffPage },
    devices: { title: "Where you're signed in", Page: DevicesPage },
  },
  close: {
    reopen: { title: "Reopen your shop", Page: ReopenPage },
    back: { title: "Your shop is open again", Page: BackOpenPage },
  },
};

export function generateMetadata({ params }: { params: { section: string; step: string } }): Metadata {
  return { title: `${STEPS[params.section]?.[params.step]?.title ?? "Shop settings"} — FITS Studio` };
}

export default function Page({ params }: { params: { section: string; step: string } }) {
  const entry = STEPS[params.section]?.[params.step];
  if (!entry) notFound();
  const { Page: Step } = entry;
  return (
    <Suspense>
      <Step />
    </Suspense>
  );
}
