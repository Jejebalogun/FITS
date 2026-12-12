import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import ProductEdit from "@/components/studio/products/ProductEdit";
import { PieceDelete, PiecePause, PiecePreview, PieceSoldOut, PieceStock } from "@/components/studio/products/ProductPages";

const TITLES: Record<string, string> = {
  edit: "Edit",
  preview: "Preview",
  stock: "Stock",
  "sold-out": "Sold out",
  pause: "Pause",
  delete: "Delete",
};

export function generateMetadata({ params }: { params: { step: string } }): Metadata {
  return { title: `${TITLES[params.step] ?? "Piece"} — FITS Studio` };
}

export default function Page({ params }: { params: { id: string; step: string } }) {
  const step = {
    edit: <ProductEdit id={params.id} />,
    preview: <PiecePreview id={params.id} />,
    stock: <PieceStock id={params.id} />,
    "sold-out": <PieceSoldOut id={params.id} />,
    pause: <PiecePause id={params.id} />,
    delete: <PieceDelete id={params.id} />,
  }[params.step];
  if (!step) notFound();
  return <Suspense>{step}</Suspense>;
}
