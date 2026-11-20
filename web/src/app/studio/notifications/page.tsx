import type { Metadata } from "next";
import { Suspense } from "react";

import NotificationsPage from "@/components/studio/Notices";

export const metadata: Metadata = {
  title: "Notifications — FITS Studio",
  description: "New orders, problems, payouts, reviews and shop updates.",
};

export default function StudioNotificationsPage() {
  return (
    <Suspense>
      <NotificationsPage />
    </Suspense>
  );
}
