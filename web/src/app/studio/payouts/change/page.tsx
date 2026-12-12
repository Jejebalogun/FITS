import { redirect } from "next/navigation";

// Moved into Shop settings.
export default function Page() {
  redirect("/studio/settings/payouts/change");
}
