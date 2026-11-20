import type { Metadata } from "next";

import { ReviewPage } from "@/components/orders/pages/Arrival";

type Props = { params: { id: string; parcel: string }; searchParams: { stars?: string } };

export function generateMetadata({ params }: Props): Metadata {
  return { title: `Review · ${params.id} — FITS` };
}

export default function Page({ params, searchParams }: Props) {
  const stars = Number(searchParams.stars);
  return (
    <ReviewPage
      orderId={params.id}
      slug={params.parcel}
      stars={Number.isInteger(stars) && stars >= 1 && stars <= 5 ? stars : undefined}
    />
  );
}
