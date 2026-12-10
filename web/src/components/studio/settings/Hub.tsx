"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { SECTIONS, SettingsFrame, holderName, longDate, shortDate, useGate, type SectionId } from "@/components/studio/settings/parts";
import { countryOf } from "@/data/studio-settings";

const LEGACY: Record<string, SectionId> = { profile: "profile", shipping: "shipping", holiday: "holiday", policies: "policies" };

/** /studio/settings: every part of the shop's settings, and how each stands. */
export default function SettingsHub() {
  const router = useRouter();
  const params = useSearchParams();
  const data = useGate();
  const tab = params.get("tab");
  useEffect(() => {
    if (tab && LEGACY[tab]) router.replace(`/studio/settings/${LEGACY[tab]}`);
  }, [tab, router]);

  if (!data.ready || (tab && LEGACY[tab])) return <SettingsFrame>{null}</SettingsFrame>;
  const { shop, story, policies, shipsTo, address, account, pendingPayout, verified, idDaysLeft, idExpires, idUpload, alerts, holiday, stage, twoStep, signedOut, banner, photo } = {
    ...data,
    story: data.shop?.story,
  };
  const set = [policies.custom, policies.returns, policies.care].filter((text) => text.trim()).length;
  const profileDone = [shop?.name, story, banner, photo].filter(Boolean).length;
  const newOrder = alerts["new-order"];
  const ways = [newOrder.sms && "SMS", newOrder.push && "push", newOrder.email && "email"].filter(Boolean) as string[];
  const devices = 1 + 2 - signedOut.filter((id) => id === "laptop" || id === "iphone").length;
  const idSoon = verified && !idUpload && idDaysLeft <= 30;

  const cards: Record<SectionId, { status: string; tone?: "clay"; line: string }> = {
    profile: { status: profileDone === 4 ? "Complete" : `${profileDone} of 4`, tone: profileDone === 4 ? undefined : "clay", line: "Name, photo, banner, story and crafts" },
    payouts: account
      ? { status: pendingPayout ? "Changing" : "Active", tone: pendingPayout ? "clay" : undefined, line: `${account.bank} ••${account.number.slice(-2)} · ${holderName(account.holder)}` }
      : { status: "Not set", tone: "clay", line: "Add a bank or mobile money account" },
    shipping: { status: "Active", line: `${address.area}, ${address.state} · ships to ${shipsTo.length} ${shipsTo.length === 1 ? "country" : "countries"}` },
    policies: { status: set === 3 ? "Set" : `${set} of 3 set`, tone: set === 3 ? undefined : "clay", line: "Custom orders, returns, care" },
    verification: verified
      ? { status: idSoon ? "Action needed" : idUpload && !idUpload.checked ? "Being checked" : "Verified", tone: idSoon ? "clay" : undefined, line: `Verified · ID expires ${shortDate(idExpires).replace(/^\w+ /, "")}` }
      : { status: "Not yet", tone: "clay", line: "NIN and a selfie" },
    notifications: { status: ways.length ? "On" : "Off", line: `Orders by ${ways.length ? ways.join(", ").replace(/, ([^,]*)$/, " and $1") : "nothing"}` },
    holiday: holiday
      ? stage === "paused"
        ? { status: "On", tone: "clay", line: `Back on ${shortDate(new Date(`${holiday.until}T12:00`))}` }
        : { status: "Scheduled", line: `${shortDate(new Date(`${holiday.from}T12:00`))} – ${shortDate(new Date(`${holiday.until}T12:00`))}` }
      : { status: "Off", line: "Pause new orders for set dates" },
    security: { status: twoStep.on ? "On" : "Off", tone: twoStep.on ? undefined : "clay", line: `Two-step sign-in ${twoStep.on ? "on" : "off"} · ${devices} ${devices === 1 ? "device" : "devices"}` },
    close: data.closed ? { status: "Closed", tone: "clay", line: "Reopen with everything as it was" } : { status: "", line: "Stop selling on FITS" },
  };

  return (
    <SettingsFrame>
      <div>
        <h1 className="font-display text-3xl text-forest-deep sm:text-4xl">Shop settings</h1>
        <p className="mt-1 text-forest/70">Everything buyers see about your shop, and how you&rsquo;re paid.</p>
        {idSoon && (
          <p className="mt-4 rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
            <strong className="font-semibold text-clay-deep">
              Your NIN slip photo expires in {idDaysLeft} {idDaysLeft === 1 ? "day" : "days"}.
            </strong>{" "}
            Upload a new one to keep your verified badge.{" "}
            <Link href="/studio/settings/verification/upload" className="font-semibold text-clay hover:text-clay-deep">
              Update now <span aria-hidden>&rarr;</span>
            </Link>
          </p>
        )}
        <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {SECTIONS.map((section) => {
            const card = cards[section.id];
            return (
              <li key={section.id}>
                <Link href={`/studio/settings/${section.id}`} className="flex h-full flex-col rounded-2xl border border-forest/10 bg-white p-5 transition-shadow hover:shadow-md">
                  <span className="flex items-start justify-between gap-3">
                    <span className="text-lg font-semibold text-forest-deep">{section.label}</span>
                    {card.status && <span className={`font-mono text-[11px] font-bold uppercase tracking-[0.15em] ${card.tone === "clay" ? "text-clay" : "text-forest-deep"}`}>{card.status}</span>}
                  </span>
                  <span className="mt-1 text-sm text-forest/65">{card.line}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 text-sm text-forest/55">
          Verified since {data.seed.verifiedSince} · ships to {shipsTo.map((code) => countryOf(code)?.flag).join(" ")} · ID on file until {longDate(idExpires)}
        </p>
      </div>
    </SettingsFrame>
  );
}
