import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import StudioShell from "@/components/studio/StudioShell";

// Studio pages linked from setup and the dashboard whose designs haven't arrived
// yet. Each says what it will hold, so the links lead somewhere honest meanwhile.
const SECTIONS: Record<string, { title: string; about: string; setup?: boolean }> = {
  register: { title: "Shop profile", about: "Your shop name, craft and where you work.", setup: true },
  verification: { title: "Verification", about: "Your NIN, a selfie and the one-time verification fee.", setup: true },
  reviews: { title: "Reviews", about: "What buyers said, and replying to them." },
};

export function generateStaticParams() {
  return Object.keys(SECTIONS).map((section) => ({ section }));
}

export function generateMetadata({ params }: { params: { section: string } }): Metadata {
  return { title: `${SECTIONS[params.section]?.title ?? "Studio"} — FITS Studio` };
}

export default function StudioSectionPage({ params }: { params: { section: string } }) {
  const section = SECTIONS[params.section];
  if (!section) notFound();

  return (
    <StudioShell>
      <div className="max-w-[50rem]">
        <Link
          href={section.setup ? "/studio" : "/studio/dashboard"}
          className="mb-6 inline-block text-sm font-medium text-forest/75 hover:text-forest"
        >
          <span aria-hidden>&larr;</span> {section.setup ? "Back to setup" : "Back to dashboard"}
        </Link>
        <h1 className="font-display text-4xl text-forest-deep">{section.title}</h1>
        <p className="mt-3 text-lg text-forest/70">{section.about}</p>
        <div className="mt-8 rounded-2xl border border-dashed border-forest/20 bg-white/60 p-6 text-forest/70">
          This page is waiting on its designs.
        </div>
      </div>
    </StudioShell>
  );
}
