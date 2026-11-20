import type { Metadata } from "next";

import { PieceDetail } from "@/components/studio/products/ProductPages";

export const metadata: Metadata = { title: "Piece — FITS Studio" };

export default function Page({ params }: { params: { id: string } }) {
  return <PieceDetail id={params.id} />;
}
