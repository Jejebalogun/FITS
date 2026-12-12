"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import OpsShell, { opsFlash, opsToast } from "@/components/ops/OpsShell";
import { hoursLeft, LeadReplies, useTeam, useTeamMe } from "@/components/ops/team/useTeam";
import { Line, Modal, Side, Table, td } from "@/components/ops/logistics/parts";
import { Badge, btn, Callout, Initial, monoLabel, opsCard, Switch, useLoading } from "@/components/ops/ui";
import { UNUSUAL } from "@/data/audit";
import {
  ABILITIES,
  GAP,
  MATRIX,
  MATRIX_COLUMNS,
  ROLE_WORD,
  SHIFT_PEOPLE,
  SIGNIN_MONTH,
  SIGNIN_RULES,
  SIGNIN_WARNINGS,
  SWAP,
  WEEK,
  type Day,
  type SigninRule,
  type TeamRole,
} from "@/data/team";

const TABS = [
  { id: "people", label: "People" },
  { id: "roles", label: "Roles" },
  { id: "shifts", label: "Shifts" },
  { id: "agents", label: "Field agents" },
  { id: "signin", label: "Sign-in rules" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export const roleLine = (roles: TeamRole[]) => roles.join(" · ");
const dayLabel = (day: Day) => WEEK.find((one) => one.key === day)!.label;
const dayLong = (day: Day) => `${dayLabel(day).split(" ")[0]} ${dayLabel(day).split(" ")[1]} Dec`;

/** Team and access is for leads; everyone else gets this. */
export function NoAccess() {
  const who = useTeamMe();
  const [asked, setAsked] = useState(false);
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <section className={`${opsCard} w-full max-w-[33rem] p-8 text-center`}>
        <span aria-hidden className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-clay-wash font-display text-2xl text-clay-deep">
          !
        </span>
        <h1 className="mt-4 font-display text-2xl text-forest-deep">You don&apos;t have access to this</h1>
        <p className="mt-2 text-forest/70">
          Team and access is for ops leads. You&apos;re signed in as {who.first} ({who.roles.join(", ")}).
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link href="/admin/dashboard" className={btn.dark}>
            Back to my queue
          </Link>
          <button
            type="button"
            className={btn.ghost}
            disabled={asked}
            onClick={() => {
              setAsked(true);
              opsToast("Asked Tunde B. — the answer comes to your bell");
            }}
          >
            {asked ? "Asked" : "Ask a lead"}
          </button>
        </div>
      </section>
    </div>
  );
}

export default function TeamHome() {
  const params = useSearchParams();
  const tab: Tab = TABS.find((one) => one.id === params.get("tab"))?.id ?? "people";
  const loading = useLoading(params.get("demo"));
  const team = useTeam();
  const who = useTeamMe();
  const ready = team.ready && who.ready && !loading;

  if (who.ready && !who.lead)
    return (
      <OpsShell>
        <NoAccess />
      </OpsShell>
    );

  const onShift = team.active.filter((one) => one.onShift).length;
  const waiting = team.pending.length;
  return (
    <OpsShell>
      <LeadReplies />
      <div className="mx-auto max-w-[73rem]">
        {ready && tab === "people" && team.paused && <PausedBanner />}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep">Team and access</h1>
            <p className="text-forest/70">{ready ? `${team.active.length} people · ${onShift} on shift now · 2-step sign-in on for everyone${waiting ? ` · ${waiting} invite${waiting === 1 ? "" : "s"} waiting` : ""}` : "Loading…"}</p>
          </div>
          <Link href="/admin/team/invite" className={btn.clay}>
            + Invite someone
          </Link>
        </div>

        <nav aria-label="Team sections" className="mt-5 overflow-x-auto border-b border-forest/15">
          <ul className="flex min-w-max gap-6">
            {TABS.map((one, index) => (
              <li key={one.id}>
                <Link
                  href={index === 0 ? "/admin/team" : `/admin/team?tab=${one.id}`}
                  replace
                  aria-current={tab === one.id ? "page" : undefined}
                  className={`-mb-px block border-b-2 pb-2.5 font-semibold ${tab === one.id ? "border-clay text-forest-deep" : "border-transparent text-forest/60 hover:text-forest-deep"}`}
                >
                  {one.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-4">
          {!ready ? (
            <div className={`${opsCard} overflow-hidden`} aria-hidden data-testid="team-loading">
              <div className="hidden grid-cols-[2fr_1fr_0.8fr_0.7fr_0.6fr] gap-4 bg-[#EFE9E1] px-4 py-3 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55 sm:grid">
                {["Person", "Role", "Last active", "2-step", "Status"].map((head) => (
                  <span key={head}>{head}</span>
                ))}
              </div>
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <span key={row} className="grid grid-cols-[2fr_1fr] items-center gap-4 border-t border-forest/10 px-4 py-4 first:border-0 sm:grid-cols-[2fr_1fr_0.8fr_0.7fr_0.6fr]">
                  <span className="flex items-center gap-3">
                    <span className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-sand" />
                    <span className="h-3 w-full max-w-[15rem] animate-pulse rounded-full bg-sand" />
                  </span>
                  <span className="h-3 w-28 animate-pulse rounded-full bg-sand" />
                  <span className="hidden h-3 w-24 animate-pulse rounded-full bg-sand sm:block" />
                  <span className="hidden h-3 w-14 animate-pulse rounded-full bg-sand sm:block" />
                  <span className="hidden h-5 w-16 animate-pulse rounded-md bg-sand sm:block" />
                </span>
              ))}
            </div>
          ) : tab === "people" ? (
            <People show={params.get("show")} removed={params.get("removed")} />
          ) : tab === "roles" ? (
            <Roles />
          ) : tab === "shifts" ? (
            <Shifts />
          ) : tab === "agents" ? (
            <Agents />
          ) : (
            <SigninRules />
          )}
        </div>
      </div>
    </OpsShell>
  );
}

// ——— People ———

function PausedBanner() {
  const team = useTeam();
  const person = team.member(UNUSUAL.who)!;
  if (!team.paused) return null;
  const at = new Date(team.paused.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const by = team.paused!.by === "tunde" ? "Tunde B." : team.paused!.by === "amaka" ? "Amaka E." : "Chidinma O.";
  return (
    <div role="alert" className="mb-5 rounded-2xl border border-clay/40 bg-clay-wash/60 px-4 py-3 text-sm text-forest/80">
      <strong className="text-clay-deep">
        {person.first}&apos;s access was paused at {at} by {by}
      </strong>{" "}
      after 64 ID documents were opened in 40 minutes from a new device. {person.first} can&apos;t sign in until a lead clears it.
    </div>
  );
}

function Status({ status }: { status: string }) {
  if (status === "active") return <Badge>Active</Badge>;
  if (status === "paused") return <Badge tone="clay">Paused</Badge>;
  if (status === "removed") return <Badge tone="plain">Removed</Badge>;
  if (status === "bounced") return <Badge tone="clay">Bounced</Badge>;
  if (status === "expired") return <Badge tone="clay">Expired</Badge>;
  return <Badge tone="clay">Invited</Badge>;
}

function People({ show, removed }: { show: string | null; removed: string | null }) {
  const team = useTeam();
  const who = useTeamMe();
  const view = show === "invites" || show === "paused" || show === "removed" ? show : "everyone";
  const pausedPeople = team.members.filter((one) => one.status === "paused");
  const gone = removed ? team.member(removed) : undefined;
  const chips = [
    { id: "everyone", label: "Everyone", count: team.active.length + pausedPeople.length },
    { id: "invites", label: "Pending invites", count: team.pending.length },
    { id: "paused", label: "Paused", count: pausedPeople.length },
    { id: "removed", label: "Removed", count: team.removed.length },
  ];
  const bounced = team.pending.filter((one) => one.status === "bounced");

  return (
    <div className="space-y-4">
      {gone && gone.status === "removed" && <Handover id={gone.id} />}
      {bounced.map((invite) => (
        <Bounced key={invite.id} id={invite.id} />
      ))}
      {team.paused && view === "everyone" && (
        <div className="flex flex-wrap gap-2">
          <Link href={`/admin/team/${UNUSUAL.who}/restore`} className={btn.dark}>
            Clear and restore {team.member(UNUSUAL.who)!.first}&apos;s access
          </Link>
          <Link href={`/admin/team/${UNUSUAL.who}?remove=1`} className={btn.danger}>
            Remove {team.member(UNUSUAL.who)!.first}
          </Link>
          <Link href={`/admin/audit/flags/${UNUSUAL.slug}`} className={btn.ghost}>
            See what happened
          </Link>
        </div>
      )}
      <div role="tablist" aria-label="Show" className="flex flex-wrap gap-2">
        {chips.map((chip) => (
          <Link
            key={chip.id}
            role="tab"
            aria-selected={view === chip.id}
            href={chip.id === "everyone" ? "/admin/team" : `/admin/team?show=${chip.id}`}
            replace
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${view === chip.id ? "bg-forest-deep text-cream" : "border border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}
          >
            {chip.label} {chip.count}
          </Link>
        ))}
      </div>

      {view === "everyone" && (
        <>
          <Table label="Ops team" head={["Person", "Role", "Last active", "2-step", "Status"]}>
            {team.members
              .filter((one) => one.status !== "removed")
              .map((one) => (
                <tr key={one.id} className="border-t border-forest/10">
                  <td className={td}>
                    <Link href={`/admin/team/${one.id}`} className="flex items-center gap-3 hover:underline">
                      <Initial name={one.name} tone={one.tone} />
                      <span>
                        <span className="block font-semibold">
                          {one.name}
                          {one.id === who.id ? " (you)" : ""}
                        </span>
                        <span className="block text-sm text-forest/60">{one.email}</span>
                      </span>
                    </Link>
                  </td>
                  <td className={td}>
                    {roleLine(one.roles)}
                    {one.leadAsk && <span className="block text-sm text-clay-deep">Ops lead · waiting for approval</span>}
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{one.last}</td>
                  <td className={`${td} whitespace-nowrap`}>✓ On</td>
                  <td className={td}>
                    <Status status={one.status} />
                  </td>
                </tr>
              ))}
            {team.pending.map((invite) => (
              <tr key={invite.id} className="border-t border-forest/10">
                <td className={td}>
                  <span className="flex items-center gap-3">
                    <Initial name={invite.name} tone="bg-clay-soft" />
                    <span>
                      <span className="block font-semibold">{invite.name}</span>
                      <span className="block text-sm text-forest/60">{invite.email}</span>
                    </span>
                  </span>
                </td>
                <td className={td}>{invite.area ?? roleLine(invite.roles)}</td>
                <td className={td}>—</td>
                <td className={td}>—</td>
                <td className={td}>
                  <Status status={invite.status === "sent" ? "invited" : invite.status} />
                </td>
              </tr>
            ))}
          </Table>
          <Callout tone="green">Everyone signs in with 2-step. Removing someone signs them out everywhere within a minute.</Callout>
        </>
      )}
      {view === "invites" && <Invites />}
      {view === "paused" &&
        (pausedPeople.length ? (
          <Table label="Paused" head={["Person", "Role", "Paused", <span key="a" className="sr-only">Action</span>]}>
            {pausedPeople.map((one) => (
              <tr key={one.id} className="border-t border-forest/10">
                <td className={`${td} font-semibold`}>{one.name}</td>
                <td className={td}>{roleLine(one.roles)}</td>
                <td className={td}>After the unusual-activity alert</td>
                <td className={`${td} text-right`}>
                  <Link href={`/admin/team/${one.id}/restore`} className="font-semibold text-clay-deep hover:underline">
                    Review
                  </Link>
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Callout tone="green">Nobody is paused.</Callout>
        ))}
      {view === "removed" && (
        <Table label="Removed" head={["Person", "Had", "Removed", "Reason"]}>
          {team.removed.map((one) => (
            <tr key={one.id} className="border-t border-forest/10">
              <td className={td}>
                <span className="block font-semibold">{one.name}</span>
                <span className="block text-sm text-forest/60">{one.email}</span>
              </td>
              <td className={td}>{roleLine(one.roles)}</td>
              <td className={`${td} whitespace-nowrap`}>
                {one.when} · {one.by}
              </td>
              <td className={td}>{one.reason}</td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}

function Handover({ id }: { id: string }) {
  const team = useTeam();
  const person = team.member(id)!;
  const done = team.state.removed[id];
  if (!done || !person) return null;
  const at = new Date(done.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return (
    <>
      <section className={`${opsCard} flex items-center gap-4 p-4`}>
        <Initial name={person.name} size={44} tone="bg-sand" />
        <div>
          <h2 className="font-display text-xl text-forest-deep">{person.name} has been removed</h2>
          <p className="text-sm text-forest/70">
            Signed out everywhere at {at} · can&apos;t sign in again · {person.actions.toLocaleString("en-NG")} past actions stay in the audit log
          </p>
        </div>
      </section>
      {person.open.length > 0 && (
        <section className={`${opsCard} relative min-w-0 overflow-x-auto`}>
          <h2 className="px-4 py-3 font-display text-lg text-forest-deep">
            {person.open.length} open item{person.open.length === 1 ? "" : "s"} handed over
          </h2>
          <table className="w-full min-w-[34rem] text-[15px]">
            <thead className="bg-[#EFE9E1]">
              <tr>
                {["Item", "What", "Now with"].map((cell) => (
                  <th key={cell} scope="col" className="px-4 py-3 text-left font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-forest-deep">
              {person.open.map((item) => (
                <tr key={item.item} className="border-t border-forest/10">
                  <td className={`${td} font-mono text-sm font-bold`}>{item.item}</td>
                  <td className={td}>{item.what}</td>
                  <td className={td}>
                    <span className="flex items-center gap-2">
                      {!item.to.startsWith("the ") && <Initial name={item.to} size={24} />}
                      {item.to}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <Callout tone="green">Each person was told what they picked up. Change any of them from the item itself.</Callout>
    </>
  );
}

function Bounced({ id }: { id: string }) {
  const team = useTeam();
  const invite = team.invites.find((one) => one.id === id)!;
  const [email, setEmail] = useState(invite.email);
  const [error, setError] = useState("");
  const send = () => {
    const value = email.trim().toLowerCase();
    if (!/^[^@\s]+@fits\.ng$/.test(value)) return setError("Only @fits.ng emails can have ops access.");
    if (value === invite.email) return setError("That's the address that bounced.");
    team.set((now) => ({ ...now, inviteChanges: { ...now.inviteChanges, [id]: { ...now.inviteChanges[id], email: value, fixed: true, sentAt: Date.now() } } }));
    team.log("Resent an invite", invite.name, `To ${value} · the email to ${invite.email} bounced`);
    opsToast(`Invite sent to ${value} — expires in 72 hours`);
  };
  const cancel = () => {
    team.set((now) => ({ ...now, inviteChanges: { ...now.inviteChanges, [id]: { ...now.inviteChanges[id], cancelled: { at: Date.now(), by: "" } } } }));
    team.log("Cancelled an invite", invite.name, invite.email);
    opsToast(`Invite to ${invite.name} cancelled`);
  };
  return (
    <section className="flex gap-4 rounded-2xl border border-clay/40 bg-white p-4 sm:max-w-[38rem]">
      <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay-wash font-bold text-clay-deep">
        !
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="break-words font-display text-lg text-forest-deep">The email to {invite.email} bounced</h2>
        <p className="text-sm text-forest/70">Our mail server says the address doesn&apos;t exist. It may be misspelt.</p>
        <label className="mt-3 block">
          <span className={monoLabel}>Email</span>
          <input value={email} onChange={(event) => (setEmail(event.target.value), setError(""))} aria-invalid={Boolean(error)} className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-forest-deep ${error ? "border-clay" : "border-forest/15"}`} />
        </label>
        {error && <p className="mt-1 text-sm text-clay-deep">{error}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={btn.clay} onClick={send}>
            Send to this address
          </button>
          <button type="button" className={btn.ghost} onClick={cancel}>
            Cancel invite
          </button>
        </div>
      </div>
    </section>
  );
}

function Invites() {
  const team = useTeam();
  const resend = (id: string) => {
    const invite = team.invites.find((one) => one.id === id)!;
    team.set((now) => ({ ...now, inviteChanges: { ...now.inviteChanges, [id]: { ...now.inviteChanges[id], sentAt: Date.now() } } }));
    team.log("Resent an invite", invite.name, `${invite.email} · old link cancelled`);
    opsToast(`New invite sent to ${invite.name.split(" ")[0]} — the old link no longer works`);
  };
  const cancel = (id: string, word: string) => {
    const invite = team.invites.find((one) => one.id === id)!;
    team.set((now) => ({ ...now, inviteChanges: { ...now.inviteChanges, [id]: { ...now.inviteChanges[id], cancelled: { at: Date.now(), by: "" } } } }));
    team.log(word === "Remove" ? "Removed an expired invite" : "Cancelled an invite", invite.name, invite.email);
    opsToast(`Invite to ${invite.name} ${word === "Remove" ? "removed" : "cancelled"}`);
  };
  const copy = async (id: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/admin/team/invites/${id}/setup`);
    } catch {
      // Clipboard blocked; the toast still says where it is.
    }
    opsToast("Link copied — it works once");
  };
  if (!team.pending.length) return <Callout tone="green">No invites waiting.</Callout>;
  return (
    <>
      <Table label="Pending invites" head={["Invited", "Role", "By", "Status", <span key="a" className="sr-only">Actions</span>]}>
        {team.pending.map((invite) => {
          const left = hoursLeft(invite.sentAt);
          return (
            <tr key={invite.id} className={`border-t border-forest/10 ${invite.resent && invite.status === "sent" ? "bg-sage/30" : ""}`}>
              <td className={td}>
                <span className="flex items-center gap-3">
                  <Initial name={invite.name} tone="bg-sand" />
                  <span>
                    <span className="block font-semibold">{invite.name}</span>
                    <span className="block text-sm text-forest/60">{invite.email}</span>
                    <Link href={`/admin/team/invites/${invite.id}/email`} className="text-sm font-semibold text-clay-deep hover:underline">
                      See the email
                    </Link>
                  </span>
                </span>
              </td>
              <td className={td}>{invite.area ?? invite.roles.map((role) => ROLE_WORD[role]).join(" · ")}</td>
              <td className={`${td} whitespace-nowrap`}>{invite.by}</td>
              <td className={td}>
                {invite.status === "expired" ? (
                  <Badge tone="clay">Expired</Badge>
                ) : invite.status === "bounced" ? (
                  <Badge tone="clay">Bounced</Badge>
                ) : invite.resent ? (
                  <Badge>Resent · {left}h left</Badge>
                ) : left <= 12 ? (
                  <Badge tone="clay">Expires in {left}h</Badge>
                ) : (
                  <Badge>{left}h left</Badge>
                )}
              </td>
              <td className={td}>
                <span className="flex flex-wrap justify-end gap-2">
                  {invite.status === "expired" ? (
                    <>
                      <button type="button" className={`${btn.clay} py-2 text-sm`} onClick={() => resend(invite.id)}>
                        Resend
                      </button>
                      <button type="button" className={`${btn.ghost} py-2 text-sm`} onClick={() => cancel(invite.id, "Remove")}>
                        Remove
                      </button>
                    </>
                  ) : (
                    <>
                      {invite.resent || invite.status === "bounced" ? (
                        invite.status === "sent" && (
                          <button type="button" className={`${btn.ghost} py-2 text-sm`} onClick={() => copy(invite.id)}>
                            Copy link
                          </button>
                        )
                      ) : (
                        <button type="button" className={`${btn.ghost} py-2 text-sm`} onClick={() => resend(invite.id)}>
                          Resend
                        </button>
                      )}
                      <button type="button" className={`${btn.ghost} py-2 text-sm`} onClick={() => cancel(invite.id, "Cancel")} aria-label={`Cancel the invite to ${invite.name}`}>
                        Cancel
                      </button>
                    </>
                  )}
                </span>
              </td>
            </tr>
          );
        })}
      </Table>
      <Callout>Resending cancels the old link straight away, so only the newest email works.</Callout>
    </>
  );
}

// ——— Roles ———

function Roles() {
  return (
    <>
      <div className={`${opsCard} relative min-w-0 overflow-x-auto`}>
        <table className="w-full min-w-[52rem] text-[15px]">
          <caption className="sr-only">What each role can do</caption>
          <thead className="bg-[#EFE9E1]">
            <tr>
              <th scope="col" className="px-4 py-3">
                <span className="sr-only">Ability</span>
              </th>
              {MATRIX_COLUMNS.map((column) => (
                <th key={column.role} scope="col" className="px-4 py-3 text-left font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-forest-deep">
            {ABILITIES.map((ability) => (
              <tr key={ability.key} className="border-t border-forest/10">
                <th scope="row" className={`${td} text-left font-semibold`}>
                  {ability.label}
                </th>
                {MATRIX_COLUMNS.map((column) => {
                  const cell = MATRIX[ability.key][column.role];
                  return (
                    <td key={column.role} className={`${td} ${cell && cell !== "✓" ? "text-clay-deep" : ""}`}>
                      {cell ?? <span className="text-forest/30">—</span>}
                      {!cell && <span className="sr-only">No</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4">
        <Callout>Roles add up — someone can be Verification and Moderation. Nobody can approve their own request. Admin can do everything an ops lead can.</Callout>
      </div>
    </>
  );
}

// ——— Shifts ———

function hoursOf(text: string) {
  const [from, to] = text.split("-").map(Number);
  return { from, to };
}

function Shifts() {
  const team = useTeam();
  const who = useTeamMe();
  const [adding, setAdding] = useState(false);
  const people = SHIFT_PEOPLE.map((id) => team.member(id)!).filter((one) => one && one.status !== "removed");
  const kofi = team.member("kofi")!;
  const covered = team.shifts.some((shift) => {
    const person = team.member(shift.person);
    const { from, to } = hoursOf(shift.hours);
    return shift.day === GAP.day && from <= 16 && to >= 24 && person?.status === "active" && person.roles.some((role) => role === "Verification" || role === "Ops lead" || role === "Admin");
  });
  const swap = team.state.swap;
  const amaka = team.member(SWAP.to)!;
  const chidinma = team.member(SWAP.from)!;

  const decide = (decision: "approved" | "declined") => {
    team.set((now) => {
      const shifts = (now.shifts ?? team.shifts).map((shift) => {
        if (decision !== "approved") return shift;
        if (shift.person === SWAP.from && shift.day === SWAP.gives.day) return { ...shift, person: SWAP.to };
        if (shift.person === SWAP.to && shift.day === SWAP.gets.day) return { ...shift, person: SWAP.from };
        return shift;
      });
      return { ...now, shifts, swap: { at: Date.now(), by: who.me, decision } };
    });
    team.log(decision === "approved" ? "Approved a shift swap" : "Declined a shift swap", `${chidinma.short} ↔ ${amaka.short}`, `${dayLong(SWAP.gives.day)} ${SWAP.gives.hours} for ${dayLong(SWAP.gets.day)} ${SWAP.gets.hours}`);
    opsToast(decision === "approved" ? `Swap approved — ${chidinma.first} and ${amaka.first} have been told` : `Swap declined — ${chidinma.first} has been told`);
  };
  const giveKofi = () => {
    team.set((now) => ({ ...now, roles: { ...now.roles, kofi: { at: Date.now(), by: who.me, roles: [...kofi.roles, "Verification"], was: kofi.roles } } }));
    team.log("Changed roles", kofi.name, `${kofi.roles.join(", ")} → ${[...kofi.roles, "Verification"].join(", ")} · to cover ${GAP.label}`);
    opsToast(`Kofi can cover verification from the next sign-in — ${GAP.label.split(",")[0]} evening is covered`);
  };
  const ask = (id: string) => {
    const person = team.member(id)!;
    team.set((now) => ({ ...now, asked: { ...now.asked, [id]: Date.now() } }));
    opsToast(`Asked ${person.first} — the answer comes to your bell`);
  };
  const candidates = ["chidinma", "amaka"].map((id) => {
    const person = team.member(id)!;
    const sunday = team.shifts.find((shift) => shift.person === id && shift.day === GAP.day);
    const count = team.shifts.filter((shift) => shift.person === id).length;
    return { person, line: person.status !== "active" ? "Access paused" : sunday ? `Already on ${sunday.hours} Sunday · would be a double shift` : `Off Sunday · ${count} shifts this week` };
  });

  return (
    <div className="space-y-4">
      {!swap && (
        <section className={`${opsCard} max-w-[40rem] p-5`} aria-label="Shift swap request">
          <h2 className="font-display text-xl text-forest-deep">Swap a shift</h2>
          <p className="text-forest/70">
            {chidinma.first} asked to swap {dayLong(SWAP.gives.day)} with {amaka.first}.
          </p>
          <div className="mt-3 grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
            <div className="rounded-xl bg-[#F6EFE5] px-4 py-3">
              <p className={monoLabel}>{chidinma.first} gives</p>
              <p className="font-semibold text-forest-deep">
                {dayLong(SWAP.gives.day)} · {SWAP.gives.hours.replace("-", "–")}
              </p>
            </div>
            <span aria-hidden className="text-center text-forest/60">
              ⇄
            </span>
            <div className="rounded-xl bg-[#F6EFE5] px-4 py-3">
              <p className={monoLabel}>{amaka.first} gives</p>
              <p className="font-semibold text-forest-deep">
                {dayLong(SWAP.gets.day)} · {SWAP.gets.hours.replace("-", "–")}
              </p>
            </div>
          </div>
          <div className="mt-3">
            {amaka.status === "active" ? (
              <Callout tone="green">Both still cover verification and moderation. {amaka.first} has agreed.</Callout>
            ) : (
              <Callout>{amaka.first}&apos;s access is paused — approving would leave Saturday uncovered.</Callout>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={btn.dark} disabled={amaka.status !== "active"} onClick={() => decide("approved")}>
              Approve swap
            </button>
            <button type="button" className={btn.ghost} onClick={() => decide("declined")}>
              Decline
            </button>
          </div>
        </section>
      )}

      {!covered && (
        <>
          <section className="flex gap-4 rounded-2xl border border-clay/40 bg-white p-4" aria-label="Coverage gap">
            <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay-wash font-bold text-clay-deep">
              !
            </span>
            <div>
              <h2 className="font-display text-lg text-forest-deep">Nobody covers verification on {GAP.label}</h2>
              <p className="text-forest/70">Sunday evening is when most new creators apply — about {GAP.applied} last week. They&apos;d wait until Monday 08:00, past the 24-hour target for some.</p>
            </div>
          </section>
          <section className={`${opsCard} p-4`}>
            <h2 className={monoLabel}>Who could cover it</h2>
            <ul className="mt-2 divide-y divide-forest/10">
              <li className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="flex items-center gap-3">
                  <Initial name={kofi.name} tone={kofi.tone} />
                  <span>
                    <span className="flex items-center gap-2 font-semibold text-forest-deep">
                      {kofi.short} <Badge>Best fit</Badge>
                    </span>
                    <span className="block text-sm text-forest/70">On shift 16–24 · {kofi.roles.join(" and ").toLowerCase()} only — can add verification</span>
                  </span>
                </span>
                <button type="button" className={btn.dark} onClick={giveKofi}>
                  Give Kofi verification too
                </button>
              </li>
              {candidates.map(({ person, line }) => (
                <li key={person.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span className="flex items-center gap-3">
                    <Initial name={person.name} tone={person.tone} />
                    <span>
                      <span className="block font-semibold text-forest-deep">{person.short}</span>
                      <span className="block text-sm text-forest/70">{line}</span>
                    </span>
                  </span>
                  <button type="button" className={btn.ghost} disabled={Boolean(team.state.asked[person.id]) || person.status !== "active"} onClick={() => ask(person.id)}>
                    {team.state.asked[person.id] ? "Asked" : "Ask"}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <div className={`${opsCard} relative min-w-0 overflow-x-auto`}>
        <table className="w-full min-w-[56rem] text-sm">
          <caption className="sr-only">Shifts this week</caption>
          <thead>
            <tr>
              <th scope="col" className="px-4 py-3 text-left font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55">
                This week · 7–13 Dec
              </th>
              {WEEK.map((day) => (
                <th key={day.key} scope="col" className={`px-1.5 py-3 text-left font-mono text-[11px] font-bold uppercase tracking-[0.1em] ${day.key === "fri" ? "text-clay-deep" : "text-forest/55"}`}>
                  {day.label}
                  {day.key === "fri" && <span className="sr-only"> (today)</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id} className="border-t border-forest/10">
                <th scope="row" className="px-4 py-2 text-left">
                  <span className="flex items-center gap-2 font-semibold text-forest-deep">
                    <Initial name={person.name} size={26} tone={person.tone} />
                    {person.short}
                  </span>
                </th>
                {WEEK.map((day) => {
                  const shift = team.shifts.find((one) => one.person === person.id && one.day === day.key);
                  return (
                    <td key={day.key} className="px-1.5 py-2">
                      {shift ? (
                        <span className={`block rounded-lg px-2 py-2 font-mono text-[12px] font-bold ${shift.lead ? "bg-clay-wash text-clay-deep" : person.status === "active" ? "bg-sage/70 text-forest-deep" : "bg-forest/[0.06] text-forest/50 line-through"}`}>
                          {shift.hours}
                          <span className="sr-only">{shift.lead ? " · lead on call" : ""}</span>
                        </span>
                      ) : (
                        <span aria-label="Off" className="block h-8 rounded-lg bg-forest/[0.03]" />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-forest/10 px-4 py-3 text-sm text-forest/70">
          <span className="flex gap-4">
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="h-3 w-3 rounded-sm bg-sage" /> Queues
            </span>
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="h-3 w-3 rounded-sm bg-clay-wash" /> Lead on call
            </span>
          </span>
          <button type="button" className="font-semibold text-clay-deep hover:underline" onClick={() => setAdding(true)}>
            + Add a shift
          </button>
        </div>
      </div>
      {swap && (
        <p className="text-sm text-forest/70">
          Swap {swap.decision} by {swap.by}.
        </p>
      )}
      {adding && <AddShift onClose={() => setAdding(false)} />}
    </div>
  );
}

function AddShift({ onClose }: { onClose: () => void }) {
  const team = useTeam();
  const people = SHIFT_PEOPLE.map((id) => team.member(id)!).filter((one) => one.status === "active");
  const [person, setPerson] = useState(people[0]?.id ?? "");
  const [day, setDay] = useState<Day>("sun");
  const [hours, setHours] = useState("16-24");
  const clash = team.shifts.find((shift) => shift.person === person && shift.day === day);
  const add = () => {
    if (clash) return;
    team.set((now) => ({ ...now, shifts: [...(now.shifts ?? team.shifts), { person, day, hours }] }));
    const name = team.member(person)!;
    team.log("Added a shift", name.name, `${dayLong(day)} ${hours}`);
    opsToast(`${name.first} is on ${dayLong(day)}, ${hours.replace("-", "–")}`);
    onClose();
  };
  const field = "mt-1.5 w-full rounded-xl border border-forest/15 bg-white px-4 py-3 font-semibold text-forest-deep";
  return (
    <Modal title="Add a shift" id="add-shift" onClose={onClose}>
      <div className="mt-4 space-y-3">
        <label className="block">
          <span className={monoLabel}>Who</span>
          <select value={person} onChange={(event) => setPerson(event.target.value)} className={field}>
            {people.map((one) => (
              <option key={one.id} value={one.id}>
                {one.name} · {one.roles.join(", ")}
              </option>
            ))}
          </select>
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={monoLabel}>Day</span>
            <select value={day} onChange={(event) => setDay(event.target.value as Day)} className={field}>
              {WEEK.map((one) => (
                <option key={one.key} value={one.key}>
                  {one.label} Dec
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={monoLabel}>Hours</span>
            <select value={hours} onChange={(event) => setHours(event.target.value)} className={field}>
              {["08-16", "09-17", "12-20", "16-24"].map((one) => (
                <option key={one} value={one}>
                  {one.replace("-", "–")}
                </option>
              ))}
            </select>
          </label>
        </div>
        {clash && <p className="text-sm text-clay-deep">Already on {clash.hours.replace("-", "–")} that day.</p>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={btn.clay} onClick={add} disabled={Boolean(clash)}>
          Add the shift
        </button>
        <button type="button" className={btn.ghost} onClick={onClose}>
          Cancel
        </button>
      </div>
    </Modal>
  );
}

// ——— Field agents ———

function Agents() {
  const team = useTeam();
  const low = team.agents.find((one) => one.status === "Low approval");
  return (
    <>
      <Table label="Field agents" head={["Agent", "Area", "Creators", "Approved", "Status"]}>
        {team.agents.map((one) => (
          <tr key={one.id} className="border-t border-forest/10">
            <td className={`${td} font-semibold`}>
              <Link href={`/admin/team/agents/${one.id}`} className="hover:underline">
                {one.name}
              </Link>
            </td>
            <td className={td}>{one.area}</td>
            <td className={td}>{one.brought}</td>
            <td className={td}>{one.approved ?? "—"}</td>
            <td className={td}>{one.paused ? <Badge tone="plain">Paused</Badge> : one.status === "Active" ? <Badge>Active</Badge> : one.status === "Low approval" ? <Badge tone="clay">Low approval</Badge> : <Badge tone="plain">Invited</Badge>}</td>
          </tr>
        ))}
      </Table>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <section className={`${opsCard} p-4`}>
          <h2 className={monoLabel}>Agents can</h2>
          <p className="mt-1 text-forest/80">Start a creator&apos;s application on their phone and take photos. The creator confirms with a code on their own phone — the agent never sees the creator&apos;s bank details.</p>
        </section>
        {low && (
          <section className={`${opsCard} p-4`}>
            <h2 className={monoLabel}>
              {low.first} · {Math.round(((low.approved ?? 0) / low.brought) * 100)}% approved
            </h2>
            <p className="mt-1 text-forest/80">{low.note}</p>
          </section>
        )}
      </div>
    </>
  );
}

// ——— Sign-in rules ———

function SigninRules() {
  const team = useTeam();
  const who = useTeamMe();
  const [edits, setEdits] = useState<Partial<Record<SigninRule, boolean>>>({});
  const draft = { ...team.signin, ...edits };
  const changed = SIGNIN_RULES.filter((rule) => draft[rule.key] !== team.signin[rule.key]);
  const warnings = changed.map((rule) => (draft[rule.key] ? SIGNIN_WARNINGS[rule.key]?.on : SIGNIN_WARNINGS[rule.key]?.off)).filter(Boolean) as string[];
  const saved = team.state.signinSaved;
  const [confirming, setConfirming] = useState(false);
  const everyone = team.active.map((one) => one.id);
  const save = () => {
    const at = Date.now();
    team.log("Changed sign-in rules", "Sign-in rules", `${changed.map((rule) => `${rule.label}: ${draft[rule.key] ? "on" : "off"}`).join(" · ")} · ${everyone.length} people signed out`);
    opsFlash("Sign-in rules saved — sign in again under the new rules");
    team.set((now) => ({
      ...now,
      signin: { ...now.signin, ...Object.fromEntries(changed.map((rule) => [rule.key, draft[rule.key]])) },
      signinSaved: { at, by: who.me },
      signedOut: { ...now.signedOut, ...Object.fromEntries(everyone.map((id) => [id, at])) },
    }));
    setEdits({});
    setConfirming(false);
  };
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_21rem]">
      <div className="min-w-0 space-y-3">
        <section className={`${opsCard} p-4 sm:p-5`}>
          <ul>
            {SIGNIN_RULES.map((rule) => (
              <li key={rule.key} className="flex items-center justify-between gap-3 border-b border-forest/10 py-3 last:border-0">
                <Switch
                  on={draft[rule.key]}
                  disabled={"locked" in rule && rule.locked}
                  onChange={(on) => setEdits((now) => ({ ...now, [rule.key as SigninRule]: on }))}
                  label={
                    <span>
                      <span className="block font-semibold">{rule.label}</span>
                      {rule.sub && <span className="block text-sm text-forest/70">{rule.key === "nigeriaOnly" && draft.nigeriaOnly ? "On — only Nigerian connections can sign in" : rule.sub}</span>}
                    </span>
                  }
                />
                {"locked" in rule && rule.locked && <Badge tone="plain">Always on</Badge>}
              </li>
            ))}
          </ul>
        </section>
        {changed.length > 0 && (
          <section className="rounded-2xl border border-clay/40 bg-white p-4" aria-label="Unsaved changes">
            <h2 className="font-display text-lg text-forest-deep">
              {changed.length} change{changed.length === 1 ? "" : "s"} not saved yet
            </h2>
            <ul className="mt-1 text-forest/80">
              {changed.map((rule) => (
                <li key={rule.key}>
                  {draft[rule.key] ? "Turn on" : "Turn off"}: {rule.label.charAt(0).toLowerCase()}
                  {rule.label.slice(1)}
                </li>
              ))}
            </ul>
            {warnings.map((warning) => (
              <p key={warning} className="mt-2 rounded-xl bg-clay-wash/60 px-3 py-2 text-sm text-clay-deep">
                {warning}
              </p>
            ))}
            <p className="mt-2 text-sm text-forest/70">Saving signs everyone out, so they sign in again under the new rules. It goes in the audit log.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btn.clay} onClick={() => setConfirming(true)}>
                Save sign-in rules
              </button>
              <button type="button" className={btn.ghost} onClick={() => setEdits({})}>
                Undo changes
              </button>
            </div>
          </section>
        )}
        {confirming && (
          <Modal title="Save the new sign-in rules?" id="save-signin" onClose={() => setConfirming(false)} wide>
            <p className="mt-1 text-forest/70">Everyone on the team will be signed out and must sign in again under the new rules.</p>
            <dl className="mt-4 space-y-2">
              {changed.map((rule) => (
                <Line key={rule.key} label={rule.label} value={`${team.signin[rule.key] ? "On" : "Off"} → ${draft[rule.key] ? "On" : "Off"}`} />
              ))}
              <Line label="People signed out now" value={`${everyone.length}, including you`} />
            </dl>
            <div className="mt-4">
              <Callout tone="green">Anyone mid-ruling or mid-review keeps their work — drafts are saved before they&apos;re signed out.</Callout>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={btn.clay} onClick={save}>
                Save and sign everyone out
              </button>
              <button type="button" className={btn.ghost} onClick={() => setConfirming(false)}>
                Cancel
              </button>
            </div>
          </Modal>
        )}
        {saved && !changed.length && (
          <p className="text-sm text-forest/70">
            Last changed by {saved.by} at {new Date(saved.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}.
          </p>
        )}
      </div>
      <Side title="This month">
        <dl className="space-y-2">
          <Line label="Sign-ins" value={SIGNIN_MONTH.signins.toLocaleString("en-NG")} />
          <Line label="Failed" value={String(SIGNIN_MONTH.failed)} />
          <Line label="Locked after 5 tries" value={SIGNIN_MONTH.locked} />
        </dl>
      </Side>
    </div>
  );
}

