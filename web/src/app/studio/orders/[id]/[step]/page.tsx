import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { JobSheets, OrderThread, Receipt } from "@/components/studio/orders/Extras";
import { ChangeRequest, Decline, NewDate, ProgressPhoto } from "@/components/studio/orders/OrderSteps";
import { Pickup, Ship } from "@/components/studio/orders/Shipping";

const TITLES: Record<string, string> = {
  decline: "Decline",
  photo: "Progress photo",
  "new-date": "New date",
  ship: "Ship",
  pickup: "Change pickup",
  messages: "Messages",
  question: "Question",
  change: "Change request",
  receipt: "Receipt",
  "job-sheet": "Job sheet",
};

export function generateMetadata({ params }: { params: { id: string; step: string } }): Metadata {
  return { title: `${TITLES[params.step] ?? "Order"} · ${params.id} — FITS Studio` };
}

export default function Page({ params }: { params: { id: string; step: string } }) {
  const id = params.id.toUpperCase();
  const step = {
    decline: <Decline id={id} />,
    photo: <ProgressPhoto id={id} />,
    "new-date": <NewDate id={id} />,
    ship: <Ship id={id} />,
    pickup: <Pickup id={id} />,
    messages: <OrderThread id={id} mode="messages" />,
    question: <OrderThread id={id} mode="question" />,
    change: <ChangeRequest id={id} />,
    receipt: <Receipt id={id} />,
    "job-sheet": <JobSheets id={id} />,
  }[params.step];
  if (!step) notFound();
  return <Suspense>{step}</Suspense>;
}
