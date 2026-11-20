import type { Metadata } from "next";

import NotificationSettings from "@/components/studio/NotificationSettings";

export const metadata: Metadata = {
  title: "Notification settings — FITS Studio",
  description: "Choose how you hear about orders, problems, messages, payouts and reviews.",
};

export default function StudioNotificationSettingsPage() {
  return <NotificationSettings />;
}
