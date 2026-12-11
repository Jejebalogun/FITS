"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import OpsShell, { opsFlash, opsToast } from "@/components/ops/OpsShell";
import { OpsLogo } from "@/components/ops/OpsLogin";
import { auditStore, useAudit } from "@/components/ops/audit/useAudit";
import { NoAccess, roleLine } from "@/components/ops/team/TeamHome";
import { LeadReplies, useTeam, useTeamMe } from "@/components/ops/team/useTeam";
import { Head, Line, Missing, Modal, Side, Table, td, Tile } from "@/components/ops/logistics/parts";
import { Badge, btn, Callout, Initial, monoLabel, opsCard } from "@/components/ops/ui";
import { UNUSUAL } from "@/data/audit";
import { FINANCE } from "@/data/fees";
import {
  ABILITIES,
  AGENT_PAY,
  can,
  INVITE_ABILITIES,
  INVITE_HOURS,
  inviteCan,
  LEAD_ROLES,
  MEMBERS,
  PERSONAL_ROLES,
  ROLE_CHOICES,
  ROLE_JOB,
  ROLE_WORD,
  type TeamRole,
} from "@/data/team";

const TEAM = { label: "Team and access", href: "/admin/team" };
const box = "mt-1.5 w-full rounded-xl border bg-white px-4 py-3 font-semibold text-forest-deep";
const edge = (bad: boolean) => (bad ? "border-clay" : "border-forest/15");
const clock = (at: number) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/** Leads only; the shell checks sign-in. */
function Frame({ children }: { children: ReactNode }) {
  const who = useTeamMe();
  return (
    <OpsShell>
      <LeadReplies />
      <div className="mx-auto max-w-[73rem]">{!who.ready ? null : who.lead ? children : <NoAccess />}</div>
    </OpsShell>
  );
}

function Loading() {
  return (
    <div className={`${opsCard} space-y-3 p-4`} aria-hidden>
      {[0, 1, 2, 3].map((row) => (
        <span key={row} className="block h-9 animate-pulse rounded-lg bg-sand" />
      ))}
    </div>
  );
}

function Err({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <span className="mt-1 block text-sm text-clay-deep">{children}</span>;
}

function RoleChips({ picked, onToggle, locked = [] }: { picked: TeamRole[]; onToggle: (role: TeamRole) => void; locked?: TeamRole[] }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Roles">
      {[...locked, ...ROLE_CHOICES].map((role) => {
        const on = picked.includes(role);
        const fixed = locked.includes(role);
        return (
          <button
            key={role}
            type="button"
            aria-pressed={on}
            disabled={fixed}
            title={fixed ? "Set by engineering" : undefined}
            onClick={() => onToggle(role)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${on ? "bg-forest-deep text-cream" : "border border-forest/20 bg-white text-forest-deep hover:border-forest/50"} disabled:cursor-not-allowed disabled:opacity-80`}
          >
            {on && <span aria-hidden>✓ </span>}
            {role}
          </button>
        );
      })}
    </div>
  );
}

// ——— Invite someone ———

export function InvitePage() {
  const team = useTeam();
  const who = useTeamMe();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [roles, setRoles] = useState<TeamRole[]>(["Support"]);
  const [tried, setTried] = useState(false);

  const value = email.trim().toLowerCase();
  const local = value.split("@")[0] ?? "";
  const clash = team.members.find((one) => one.status !== "removed" && (one.email === value || one.name.toLowerCase() === name.trim().toLowerCase() || (local.length > 3 && one.email.split("@")[0] === local)));
  const invited = team.pending.find((one) => one.email === value);
  const errors = {
    name: name.trim() ? "" : "Enter their name.",
    email: !value ? "Enter their work email." : !/^[^@\s]+@fits\.ng$/.test(value) ? "Only @fits.ng emails can have ops access." : invited ? "Already invited — resend it from pending invites." : "",
    roles: !roles.length ? "Pick at least one role." : roles.includes("Ops lead") ? "Invite them with another role first. Making someone an Ops lead needs a second lead to approve." : "",
  };
  const count = Object.values(errors).filter(Boolean).length + (clash ? 1 : 0);
  const toggle = (role: TeamRole) => setRoles((now) => (now.includes(role) ? now.filter((one) => one !== role) : [...now, role]));
  const label = roles.length === 1 ? roles[0] : "These roles";

  const send = () => {
    setTried(true);
    if (count) return;
    const id = `inv-${Date.now().toString(36)}`;
    team.set((now) => ({ ...now, invites: [{ id, name: name.trim(), email: value, roles, by: who.me, byFirst: who.first, at: Date.now() }, ...now.invites] }));
    team.log("Invited someone to ops", name.trim(), `${value} · ${roles.join(", ")}`);
    opsFlash(`Invite sent to ${value} — expires in ${INVITE_HOURS} hours`);
    router.push("/admin/team");
  };

  return (
    <Frame>
      <Head trail={[TEAM]} title="Invite someone to ops">
        <Link href="/admin/team" className={btn.ghost}>
          Cancel
        </Link>
      </Head>
      <div className="mt-4 grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={monoLabel}>Name</span>
              <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" aria-invalid={tried && Boolean(errors.name)} className={`${box} ${edge(tried && Boolean(errors.name))}`} />
              <Err>{tried && errors.name}</Err>
            </label>
            <label className="block">
              <span className={monoLabel}>Work email</span>
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="off" aria-invalid={tried && Boolean(errors.email)} className={`${box} ${edge(tried && Boolean(errors.email))}`} />
              <Err>{tried && errors.email}</Err>
            </label>
          </div>
          {tried && clash && (
            <div className="space-y-3">
              <div role="alert" className="rounded-2xl border border-clay/40 bg-clay-wash/60 px-4 py-3 text-sm text-forest/80">
                <strong className="text-clay-deep">{clash.name} is already on the team</strong> as {clash.email}, with {clash.roles.join(" and ")}. Did you mean to change {clash.first}&apos;s roles instead?
              </div>
              <Link href={`/admin/team/${clash.id}/roles`} className={btn.dark}>
                Edit {clash.first}&apos;s roles
              </Link>
            </div>
          )}
          <div>
            <p className={monoLabel}>Roles</p>
            <div className="mt-1.5">
              <RoleChips picked={roles} onToggle={toggle} />
            </div>
            <Err>{tried && errors.roles}</Err>
          </div>
          <section className={`${opsCard} p-4`}>
            <h2 className={monoLabel}>{label} can</h2>
            <ul className="mt-2 divide-y divide-forest/10">
              {INVITE_ABILITIES.map((ability) => {
                const on = inviteCan(roles, ability.key);
                return (
                  <li key={ability.key} className="flex items-start gap-3 py-2.5">
                    <span aria-hidden className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-xs ${on ? "bg-forest-deep text-cream" : "border border-forest/25"}`}>
                      {on ? "✓" : ""}
                    </span>
                    <span>
                      <span className={`block ${on ? "font-semibold text-forest-deep" : "text-forest/50"}`}>
                        {ability.label}
                        <span className="sr-only">{on ? " — yes" : " — no"}</span>
                      </span>
                      {!on && ability.needs && <span className="block text-sm text-forest/45">{ability.needs}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
        <div className="space-y-3">
          <Callout>The invite link works once and expires in {INVITE_HOURS} hours. They must set up 2-step before they can see anything.</Callout>
          <button type="button" onClick={send} className={`${btn.clay} w-full py-3`}>
            Send invite
          </button>
        </div>
      </div>
    </Frame>
  );
}

// ——— One person ———

export function PersonPage({ id }: { id: string }) {
  const team = useTeam();
  const who = useTeamMe();
  const params = useSearchParams();
  const person = team.member(id);
  const [removing, setRemoving] = useState(false);
  useEffect(() => {
    if (params.get("remove") === "1") setRemoving(true);
  }, [params]);

  if (!team.ready)
    return (
      <Frame>
        <Loading />
      </Frame>
    );
  if (!person)
    return (
      <Frame>
        <Missing what="person" back="/admin/team" backLabel="Back to the team" />
      </Frame>
    );

  const self = person.id === who.id;
  const auditHref = ["tunde", "chidinma", "amaka"].includes(person.id) ? `/admin/audit?person=${person.id}` : `/admin/audit?q=${encodeURIComponent(person.short)}`;
  const signOut = () => {
    team.set((now) => ({ ...now, signedOut: { ...now.signedOut, [person.id]: Date.now() } }));
    team.log("Signed someone out everywhere", person.name, `${person.devices.length} device${person.devices.length === 1 ? "" : "s"}`);
    opsToast(`${person.first} is signed out everywhere — 2-step is needed to get back in`);
  };

  return (
    <Frame>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <Initial name={person.name} size={52} tone={person.tone} />
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
              <Link href="/admin/team" className="hover:underline">
                Team and access
              </Link>{" "}
              /
            </nav>
            <h1 className="flex flex-wrap items-center gap-3 font-display text-3xl text-forest-deep">
              {person.name}
              {person.status === "paused" && <Badge tone="clay">Paused</Badge>}
              {person.status === "removed" && <Badge tone="plain">Removed</Badge>}
            </h1>
            <p className="break-words text-forest/70">
              {person.email} · joined {person.joined} · {roleLine(person.roles)}
            </p>
          </div>
        </div>
        {person.status !== "removed" && (
          <div className="flex flex-wrap gap-2">
            <Link href={`/admin/team/${person.id}/roles`} className={btn.ghost}>
              Edit roles
            </Link>
            {person.status === "paused" ? (
              <Link href={`/admin/team/${person.id}/restore`} className={btn.dark}>
                Review and restore
              </Link>
            ) : (
              !self && (
                <button type="button" className={btn.ghost} onClick={signOut}>
                  Sign out everywhere
                </button>
              )
            )}
            {!self && (
              <button type="button" className={btn.danger} onClick={() => setRemoving(true)}>
                Remove
              </button>
            )}
          </div>
        )}
      </div>
      {person.status === "removed" && (
        <div className="mt-4">
          <Callout>
            Removed on {new Date(team.state.removed[person.id].at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} by {team.state.removed[person.id].by}: {team.state.removed[person.id].reason}
          </Callout>
        </div>
      )}
      {person.leadAsk && (
        <div className="mt-4">
          <Callout>Becoming an Ops lead · waiting for {FINANCE.name} to approve.</Callout>
        </div>
      )}
      {team.state.signedOut[person.id] && (
        <p className="mt-3 text-sm text-forest/70">Signed out everywhere at {clock(team.state.signedOut[person.id])}.</p>
      )}
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1fr_21rem]">
        <div className="min-w-0 space-y-3">
          <Side title="Signed in on">
            <dl className="space-y-2">
              {person.devices.map((device) => (
                <Line key={device.name} label={device.name} value={device.when} flag={device.fresh} />
              ))}
            </dl>
          </Side>
          <Side title="This month">
            <dl className="space-y-2">
              {person.month.map((row) => (
                <Line key={row.label} label={row.label} value={row.value} />
              ))}
            </dl>
          </Side>
        </div>
        <div className="space-y-3">
          <Side title="Roles">
            <div className="flex flex-wrap gap-2">
              {person.roles.map((role) => (
                <Badge key={role}>{role}</Badge>
              ))}
            </div>
            {team.state.roles[person.id] && <p className="mt-2 text-sm text-forest/70">Changed by {team.state.roles[person.id].by} · live from the next sign-in</p>}
          </Side>
          <Link href={auditHref} className={`${btn.ghost} w-full py-3`}>
            See {person.first}&apos;s actions in the audit log
          </Link>
        </div>
      </div>
      {removing && <RemoveModal id={person.id} onClose={() => setRemoving(false)} />}
    </Frame>
  );
}

function LastLead({ id, onCancel, verb }: { id: string; onCancel: () => void; verb: string }) {
  const team = useTeam();
  const person = team.member(id);
  if (!team.ready || !person) return null;
  const others = team.members.filter((one) => one.id !== id && one.roles.some((role) => LEAD_ROLES.includes(role)) && one.status !== "removed");
  const pausedLead = others.find((one) => one.status === "paused");
  const promote = team.active.find((one) => one.id !== id && !one.roles.some((role) => LEAD_ROLES.includes(role)));
  return (
    <section role="alert" className="flex gap-4 rounded-2xl border border-clay/40 bg-white p-5">
      <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay-wash font-bold text-clay-deep">
        !
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-xl text-forest-deep">
          {person.first} can&apos;t {verb} yet
        </h2>
        <p className="mt-1 text-forest/80">
          {person.first} is the only active Ops lead. Without one, nobody could rule on disputes, approve exports or change fees. Make someone else a lead first — then you can change {person.first}.
        </p>
        <dl className="mt-3 max-w-[32rem] space-y-2">
          <Line label="Ops leads now" value={`${person.short}${pausedLead ? ` (${pausedLead.short} is paused)` : ""}`} />
          <Line label="Needs at least" value="1 active Ops lead" />
        </dl>
        <div className="mt-4 flex flex-wrap gap-2">
          {promote && (
            <Link href={`/admin/team/${promote.id}/roles`} className={btn.dark}>
              Make someone else a lead
            </Link>
          )}
          {pausedLead && (
            <Link href={`/admin/team/${pausedLead.id}/restore`} className={btn.ghost}>
              Unpause {pausedLead.first}
            </Link>
          )}
          <button type="button" className={btn.ghost} onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </section>
  );
}

function RemoveModal({ id, onClose }: { id: string; onClose: () => void }) {
  const team = useTeam();
  const who = useTeamMe();
  const router = useRouter();
  const person = team.member(id);
  const [reason, setReason] = useState("");
  const [error, setError] = useState(false);
  if (!team.ready || !person) return null;
  const lastLead = person.roles.some((role) => LEAD_ROLES.includes(role)) && team.leads.filter((one) => one.id !== id).length === 0;

  const remove = () => {
    if (!reason.trim()) return setError(true);
    team.set((now) => ({ ...now, removed: { ...now.removed, [id]: { at: Date.now(), by: who.me, reason: reason.trim() } } }));
    team.log("Removed someone from ops", person.name, `${reason.trim()} · ${person.open.length} open item${person.open.length === 1 ? "" : "s"} handed over`);
    opsFlash(`${person.first} removed — ${person.open.length} open item${person.open.length === 1 ? "" : "s"} handed over`);
    router.push(`/admin/team?removed=${id}`);
  };

  if (lastLead)
    return (
      <Modal title={`Remove ${person.name}?`} id="remove-person" onClose={onClose} wide>
        <div className="mt-3">
          <LastLead id={id} onCancel={onClose} verb="be removed" />
        </div>
      </Modal>
    );

  return (
    <Modal title={`Remove ${person.name} from ops?`} id="remove-person" onClose={onClose} wide>
      <p className="mt-1 text-forest/70">{person.first} is signed out everywhere within a minute and can&apos;t sign back in.</p>
      <ul className="mt-3 space-y-1 text-forest/80">
        {person.open.map((item) => (
          <li key={item.item}>
            · {item.item} ({item.what.toLowerCase()}) goes to {item.to}
          </li>
        ))}
        <li>· Past decisions and log entries stay, under {person.first}&apos;s name</li>
        <li>· The @fits.ng email isn&apos;t affected — that&apos;s IT</li>
      </ul>
      <label className="mt-4 block">
        <span className={monoLabel}>Reason · goes in the log</span>
        <input value={reason} onChange={(event) => (setReason(event.target.value), setError(false))} aria-invalid={error} className={`${box} ${edge(error)}`} />
      </label>
      {error && <p className="mt-1 text-sm text-clay-deep">Say why — it goes in the log.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={btn.danger} onClick={remove}>
          Remove {person.first}&apos;s access
        </button>
        <button type="button" className={btn.ghost} onClick={onClose}>
          Go back
        </button>
      </div>
    </Modal>
  );
}

// ——— Change roles ———

export function RolesPage({ id }: { id: string }) {
  const team = useTeam();
  const person = team.member(id);
  if (!team.ready)
    return (
      <Frame>
        <Loading />
      </Frame>
    );
  if (!person || person.status === "removed")
    return (
      <Frame>
        <Missing what="person" back="/admin/team" backLabel="Back to the team" />
      </Frame>
    );
  return <RolesForm id={id} start={person.roles} />;
}

function RolesForm({ id, start }: { id: string; start: TeamRole[] }) {
  const team = useTeam();
  const who = useTeamMe();
  const router = useRouter();
  const [roles, setRoles] = useState<TeamRole[]>(start);
  const [tried, setTried] = useState(false);
  const [asking, setAsking] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const person = team.member(id);
  if (!team.ready || !person) return null;
  const locked = person.roles.filter((role) => role === "Admin");
  const toggle = (role: TeamRole) => setRoles((now) => (now.includes(role) ? now.filter((one) => one !== role) : [...now, role]));

  const gains = ABILITIES.filter((ability) => can(roles, ability.key) && !can(person.roles, ability.key));
  const loses = ABILITIES.filter((ability) => !can(roles, ability.key) && can(person.roles, ability.key));
  const personal = roles.some((role) => PERSONAL_ROLES.includes(role)) && !person.roles.some((role) => PERSONAL_ROLES.includes(role));
  const becomesLead = roles.includes("Ops lead") && !person.roles.includes("Ops lead");
  const wasLead = person.roles.some((role) => LEAD_ROLES.includes(role));
  const stillLead = roles.some((role) => LEAD_ROLES.includes(role));
  const lastLead = wasLead && !stillLead && team.leads.filter((one) => one.id !== id).length === 0;
  const same = roles.length === person.roles.length && roles.every((role) => person.roles.includes(role));
  const error = !roles.length ? "Keep at least one role — or remove them instead." : same ? "Nothing has changed yet." : "";

  const save = () => {
    setTried(true);
    if (error) return;
    if (lastLead) return setBlocked(true);
    if (becomesLead) return setAsking(true);
    team.set((now) => ({ ...now, roles: { ...now.roles, [id]: { at: Date.now(), by: who.me, roles, was: person.roles } } }));
    team.log("Changed roles", person.name, `${person.roles.join(", ")} → ${roles.join(", ")}`);
    opsFlash(`${person.first}'s roles saved — live from the next sign-in`);
    router.push(`/admin/team/${id}`);
  };
  const ask = () => {
    team.set((now) => ({ ...now, leadAsks: { ...now.leadAsks, [id]: { at: Date.now(), by: who.me, roles, was: person.roles } } }));
    team.log("Asked to make someone an Ops lead", person.name, `${person.roles.join(", ")} → ${roles.join(", ")} · ${FINANCE.name} asked to approve`);
    opsFlash(`Sent to ${FINANCE.name} to approve`);
    router.push(`/admin/team/${id}`);
  };

  return (
    <Frame>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <Initial name={person.name} size={48} tone={person.tone} />
          <div>
            <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
              <Link href="/admin/team" className="hover:underline">
                Team and access
              </Link>{" "}
              /{" "}
              <Link href={`/admin/team/${id}`} className="hover:underline">
                {person.name}
              </Link>{" "}
              /
            </nav>
            <h1 className="font-display text-3xl text-forest-deep">Change roles</h1>
          </div>
        </div>
        <Link href={`/admin/team/${id}`} className={btn.ghost}>
          Cancel
        </Link>
      </div>
      {blocked ? (
        <div className="mt-5">
          <LastLead id={id} onCancel={() => setBlocked(false)} verb={`stop being an Ops lead`} />
        </div>
      ) : (
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
          <div className="min-w-0 space-y-4">
            <RoleChips picked={roles} onToggle={toggle} locked={locked} />
            {locked.length > 0 && <p className="text-sm text-forest/60">Admin is set up by engineering and can&apos;t be changed here.</p>}
            <Err>{tried && error}</Err>
            {(gains.length > 0 || loses.length > 0) && (
              <section className={`${opsCard} grid gap-4 p-4 sm:grid-cols-2`}>
                {gains.length > 0 && (
                  <div>
                    <h2 className={monoLabel}>{person.first} will also be able to</h2>
                    <ul className="mt-2 space-y-1 text-forest-deep">
                      {gains.map((ability) => (
                        <li key={ability.key}>+ {ability.label}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {loses.length > 0 && (
                  <div>
                    <h2 className={monoLabel}>{person.first} will no longer</h2>
                    <ul className="mt-2 space-y-1 text-clay-deep">
                      {loses.map((ability) => (
                        <li key={ability.key}>− {ability.label}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}
          </div>
          <div className="space-y-3">
            <Callout>{personal ? `Adding access to personal data is logged and ${person.first} is emailed. A short NDPR refresher comes before the first case.` : becomesLead ? `Ops leads can move money, so this needs a second lead to approve.` : `Changes take effect the next time ${person.first} signs in.`}</Callout>
            <button type="button" onClick={save} className={`${btn.clay} w-full py-3`}>
              Save roles
            </button>
          </div>
        </div>
      )}
      {asking && (
        <Modal title={`Make ${person.first} an Ops lead?`} id="make-lead" onClose={() => setAsking(false)} wide>
          <p className="mt-1 text-forest/70">
            From {person.roles.join(" and ")}. Takes effect when {person.first} next signs in.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className={monoLabel}>{person.first} gains</h3>
              <ul className="mt-2 space-y-1.5 text-forest-deep">
                {gains.map((ability) => (
                  <li key={ability.key}>+ {ability.label}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className={monoLabel}>{person.first} keeps</h3>
              <ul className="mt-2 space-y-1.5 text-forest-deep">
                {person.roles.map((role) => (
                  <li key={role}>+ {role}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-4">
            <Callout>Ops leads can move money, so this needs a second lead to approve. {FINANCE.name} will be asked.</Callout>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={btn.clay} onClick={ask}>
              Ask {FINANCE.first} to approve
            </button>
            <button type="button" className={btn.ghost} onClick={() => setAsking(false)}>
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </Frame>
  );
}

// ——— Restore paused access ———

export function RestorePage({ id }: { id: string }) {
  const team = useTeam();
  const who = useTeamMe();
  const audit = useAudit();
  const router = useRouter();
  const person = team.member(id);
  const [why, setWhy] = useState("");
  const [same, setSame] = useState(true);
  const [newTwoStep, setNewTwoStep] = useState(true);
  const [signOut, setSignOut] = useState(true);
  const [error, setError] = useState(false);

  if (!team.ready)
    return (
      <Frame>
        <Loading />
      </Frame>
    );
  if (!person)
    return (
      <Frame>
        <Missing what="person" back="/admin/team" backLabel="Back to the team" />
      </Frame>
    );
  if (person.status !== "paused" || !team.paused)
    return (
      <Frame>
        <Head trail={[TEAM, { label: person.name, href: `/admin/team/${id}` }]} title={`${person.first}'s access isn't paused`} />
        <div className="mt-4 max-w-[40rem]">
          <Callout tone="green">{team.state.restored && id === UNUSUAL.who ? `Restored by ${team.state.restored.by} at ${clock(team.state.restored.at)}.` : "Nothing to restore."}</Callout>
        </div>
      </Frame>
    );

  const pausedBy = team.paused.by === "tunde" ? "Tunde B." : team.paused.by === "amaka" ? "Amaka E." : "Chidinma O.";
  const since = `${new Date(team.paused.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} ${clock(team.paused.at)}`;
  const restore = () => {
    if (!why.trim() || !who.person) return setError(true);
    const at = Date.now();
    auditStore.update((now) => ({ ...now, paused: null, explained: { at, by: who.person!, why: why.trim() } }));
    team.set((now) => ({
      ...now,
      restored: { at, by: who.me, why: why.trim(), newTwoStep, signOut },
      signedOut: signOut ? { ...now.signedOut, [id]: at } : now.signedOut,
      roles: same ? now.roles : { ...now.roles, [id]: { at, by: who.me, roles: ["Moderation"], was: person.roles } },
    }));
    audit.log(who.person, "Turned access back on", person.name, `${why.trim()}${newTwoStep ? " · new 2-step setup" : ""}${signOut ? " · other devices signed out" : ""}`, "settings");
    opsFlash(`${person.first}'s access is back${newTwoStep ? " — 2-step is set up again at the next sign-in" : ""}`);
    router.push("/admin/team");
  };
  const check = (on: boolean, set: (on: boolean) => void, label: string) => (
    <label className="flex cursor-pointer items-center gap-3 text-forest-deep">
      <input type="checkbox" checked={on} onChange={(event) => set(event.target.checked)} className="h-5 w-5 accent-[#1E3A2F]" />
      {label}
    </label>
  );

  return (
    <Frame>
      <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
        <Link href="/admin/team" className="hover:underline">
          Team and access
        </Link>{" "}
        /
      </nav>
      <div className="mt-3 grid items-start gap-5 lg:grid-cols-[1fr_21rem]">
        <section className={`${opsCard} min-w-0 p-5`}>
          <div className="flex items-center gap-4">
            <Initial name={person.name} size={48} tone={person.tone} />
            <div>
              <h1 className="flex flex-wrap items-center gap-3 font-display text-2xl text-forest-deep">
                {person.name} <Badge tone="clay">Paused since {since}</Badge>
              </h1>
              <p className="text-forest/70">
                {roleLine(person.roles)} · paused by {pausedBy} after the unusual-activity alert
              </p>
            </div>
          </div>
          <label className="mt-5 block">
            <span className={monoLabel}>What you found · goes in the audit log</span>
            <textarea rows={3} value={why} onChange={(event) => (setWhy(event.target.value), setError(false))} aria-invalid={error} placeholder={`${person.first} was helping Chidinma clear a backlog of resubmissions from home. No data left FITS — confirmed, and the laptop was checked.`} className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-forest-deep ${edge(error)}`} />
          </label>
          {error && <p className="mt-1 text-sm text-clay-deep">Say what you found — the next lead to look will need it.</p>}
          <fieldset className="mt-4">
            <legend className={monoLabel}>When {person.first} comes back</legend>
            <div className="mt-2 space-y-2">
              {check(same, setSame, `Same role — ${roleLine(person.roles)}`)}
              {check(newTwoStep, setNewTwoStep, "Require a new 2-step setup")}
              {check(signOut, setSignOut, "Sign out the other devices")}
            </div>
            {!same && <p className="mt-2 text-sm text-forest/70">{person.first} comes back as Moderation only. Change it later from Edit roles.</p>}
          </fieldset>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className={btn.dark} onClick={restore}>
              Restore access
            </button>
            <button
              type="button"
              className={btn.ghost}
              onClick={() => {
                opsFlash(`${person.first} stays paused`);
                router.push("/admin/team");
              }}
            >
              Keep paused
            </button>
            <Link href={`/admin/team/${id}?remove=1`} className={btn.danger}>
              Remove {person.first} instead
            </Link>
          </div>
        </section>
        <Side title="The alert">
          <dl className="space-y-2">
            <Line label="Flagged" value="Yesterday 21:54" />
            <Line label="IDs opened" value="64 in 40 min" />
            <Line label="Reports exported" value="2" />
            <Line label="New device" value="Abuja · Windows" />
          </dl>
          <Link href={`/admin/audit/flags/${UNUSUAL.slug}`} className="mt-3 inline-block text-sm font-semibold text-clay-deep hover:underline">
            See the flag in the audit log
          </Link>
        </Side>
      </div>
    </Frame>
  );
}

// ——— A field agent ———

export function AgentPage({ id }: { id: string }) {
  const team = useTeam();
  const who = useTeamMe();
  const agent = team.agents.find((one) => one.id === id);
  const [modal, setModal] = useState<"message" | "pause" | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState(false);
  if (!team.ready)
    return (
      <Frame>
        <Loading />
      </Frame>
    );
  if (!agent)
    return (
      <Frame>
        <Missing what="agent" back="/admin/team?tab=agents" backLabel="Back to field agents" />
      </Frame>
    );

  const close = () => (setModal(null), setText(""), setError(false));
  const submit = () => {
    if (!text.trim()) return setError(true);
    if (modal === "message") {
      team.set((now) => ({ ...now, agents: { ...now.agents, [id]: { ...now.agents[id], messaged: Date.now() } } }));
      team.log("Messaged a field agent", agent.name, text.trim());
      opsToast(`Sent to ${agent.first} by SMS and in the agent app`);
    } else {
      team.set((now) => ({ ...now, agents: { ...now.agents, [id]: { ...now.agents[id], paused: { at: Date.now(), by: who.me, reason: text.trim() } } } }));
      team.log("Paused a field agent", agent.name, text.trim());
      opsToast(`${agent.first} is paused — no new applications until a lead turns it back on`);
    }
    close();
  };
  const unpause = () => {
    team.set((now) => ({ ...now, agents: { ...now.agents, [id]: { ...now.agents[id], paused: undefined } } }));
    team.log("Unpaused a field agent", agent.name, "");
    opsToast(`${agent.first} can bring in creators again`);
  };
  const resend = () => {
    team.set((now) => ({ ...now, agents: { ...now.agents, [id]: { ...now.agents[id], resent: Date.now() } } }));
    team.log("Resent a field agent invite", agent.name, "");
    opsToast(`New invite sent to ${agent.first}`);
  };
  const tone = (status: string) => (status === "Verified" ? <Badge>{status}</Badge> : status === "In verification" ? <Badge tone="clay">{status}</Badge> : <Badge tone="plain">{status}</Badge>);

  return (
    <Frame>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <Initial name={agent.name} size={52} tone="bg-clay-soft" />
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
              <Link href="/admin/team" className="hover:underline">
                Team and access
              </Link>{" "}
              /{" "}
              <Link href="/admin/team?tab=agents" className="hover:underline">
                Field agents
              </Link>{" "}
              /
            </nav>
            <h1 className="flex flex-wrap items-center gap-3 font-display text-3xl text-forest-deep">
              {agent.name} {agent.paused ? <Badge tone="plain">Paused</Badge> : agent.status === "Active" ? <Badge>Active</Badge> : agent.status === "Low approval" ? <Badge tone="clay">Low approval</Badge> : <Badge tone="plain">Invited</Badge>}
            </h1>
            <p className="text-forest/70">
              {agent.area} · agent since {agent.since} · paid ₦{AGENT_PAY.toLocaleString("en-NG")} per creator verified
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn.ghost} onClick={() => setModal("message")}>
            Message
          </button>
          {agent.status === "Invited" ? (
            <button type="button" className={btn.ghost} onClick={resend} disabled={Boolean(agent.resent)}>
              {agent.resent ? "Invite resent" : "Resend invite"}
            </button>
          ) : agent.paused ? (
            <button type="button" className={btn.dark} onClick={unpause}>
              Unpause agent
            </button>
          ) : (
            <button type="button" className={btn.danger} onClick={() => setModal("pause")}>
              Pause agent
            </button>
          )}
        </div>
      </div>
      {agent.paused && (
        <div className="mt-4">
          <Callout>
            Paused by {agent.paused.by} at {clock(agent.paused.at)}: {agent.paused.reason}
          </Callout>
        </div>
      )}
      {agent.note && !agent.paused && (
        <div className="mt-4">
          <Callout>{agent.note}</Callout>
        </div>
      )}
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-5">
        <Tile label="Creators brought in" value={agent.brought} />
        <Tile label="Verified" value={agent.approved ?? "—"} />
        <Tile label="Still selling" value={agent.selling} />
        <Tile label="Their GMV · Nov" value={agent.gmv} />
        <Tile label="Consent disputes" value={agent.disputes} />
      </div>
      <div className="mt-4">
        {agent.creators.length ? (
          <Table label={`Creators ${agent.first} brought in`} head={["Creator", "Onboarded", "Status", "Nov GMV"]}>
            {agent.creators.map((creator) => (
              <tr key={creator.name} className="border-t border-forest/10">
                <td className={td}>
                  <span className="flex items-center gap-3 font-semibold">
                    <Initial name={creator.name} size={32} tone="bg-sand" />
                    {creator.name}
                  </span>
                </td>
                <td className={td}>{creator.onboarded}</td>
                <td className={td}>{tone(creator.status)}</td>
                <td className={`${td} font-semibold`}>{creator.gmv}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <Callout>{agent.first} hasn&apos;t accepted the invite yet, so no creators so far.</Callout>
        )}
        {agent.brought > agent.creators.length && agent.creators.length > 0 && <p className="mt-2 text-sm text-forest/60">Latest {agent.creators.length} of {agent.brought}.</p>}
      </div>
      <div className="mt-4">
        <Callout tone="green">Agents can capture photos and details, but nothing goes live and no money moves until the creator confirms on their own phone.</Callout>
      </div>
      {modal && (
        <Modal title={modal === "message" ? `Message ${agent.first}` : `Pause ${agent.first}?`} id="agent-modal" onClose={close}>
          <p className="mt-1 text-forest/70">{modal === "message" ? "Goes by SMS and to the agent app." : `${agent.first} can't start new applications. Creators already in verification carry on.`}</p>
          <label className="mt-3 block">
            <span className={monoLabel}>{modal === "message" ? "Message" : "Reason · goes in the log"}</span>
            <textarea rows={3} value={text} onChange={(event) => (setText(event.target.value), setError(false))} aria-invalid={error} className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-forest-deep ${edge(error)}`} />
          </label>
          {error && <p className="mt-1 text-sm text-clay-deep">{modal === "message" ? "Write something first." : "Say why — it goes in the log."}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={modal === "message" ? btn.dark : btn.danger} onClick={submit}>
              {modal === "message" ? "Send" : `Pause ${agent.first}`}
            </button>
            <button type="button" className={btn.ghost} onClick={close}>
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </Frame>
  );
}

// ——— What the invitee sees ———

function useInvite(id: string) {
  const team = useTeam();
  const invite = team.invites.find((one) => one.id === id);
  const inviter = MEMBERS.find((one) => one.short === invite?.by);
  return { team, invite, inviter };
}

function expiry(sentAt: number) {
  const at = new Date(sentAt + INVITE_HOURS * 3_600_000);
  return `${at.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "")} at ${clock(at.getTime())}`;
}

function PublicFrame({ children, bare = false }: { children: ReactNode; bare?: boolean }) {
  return (
    <div className={`min-h-screen ${bare ? "bg-[#E8E3DC]" : "bg-[#F2EDE7]"}`}>
      {!bare && (
        <header className="flex h-[3.75rem] items-center bg-[#13251F] px-6 text-cream">
          <OpsLogo />
        </header>
      )}
      <main className="flex justify-center px-4 py-10">{children}</main>
    </div>
  );
}

export function InviteEmail({ id }: { id: string }) {
  const { team, invite, inviter } = useInvite(id);
  if (!team.ready) return <PublicFrame bare>{null}</PublicFrame>;
  if (!invite)
    return (
      <PublicFrame bare>
        <p className="text-forest/70">No such invite.</p>
      </PublicFrame>
    );
  const role = invite.roles[0];
  const personal = invite.roles.some((one) => PERSONAL_ROLES.includes(one));
  return (
    <PublicFrame bare>
      <div className="w-full max-w-[39rem]">
        <Link href="/admin/team?show=invites" className="text-sm font-semibold text-forest/70 hover:underline">
          ← Back to pending invites
        </Link>
        <article className="mt-3 overflow-hidden rounded-2xl bg-white" aria-label="Invite email">
          <dl className="space-y-0.5 border-b border-forest/10 px-5 py-4 text-sm text-forest/80">
            <div>
              <dt className="inline font-semibold text-forest-deep">From:</dt> <dd className="inline">FITS Ops &lt;team@fits.ng&gt;</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-forest-deep">To:</dt> <dd className="inline break-all">{invite.email}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-forest-deep">Subject:</dt> <dd className="inline">{invite.byFirst} invited you to FITS Ops</dd>
            </div>
          </dl>
          <div className="bg-[#F6EFE5] px-6 py-7 sm:px-10">
            <div className="w-fit rounded-lg bg-[#13251F] px-3 py-2">
              <OpsLogo />
            </div>
            <h1 className="mt-6 font-display text-3xl leading-tight text-forest-deep">You&apos;ve been added to the FITS ops team</h1>
            <p className="mt-3 text-forest/80">
              {inviter?.name ?? invite.by} invited you as {/^[AEIOU]/.test(ROLE_WORD[role]) ? "an" : "a"} <strong className="text-forest-deep">{ROLE_WORD[role]}</strong>
              {invite.roles.length > 1 ? ` (and ${invite.roles.slice(1).join(", ")})` : ""}. {ROLE_JOB[role]} {personal ? "You'll see creators' ID documents, so everything you open is logged." : "You won't be able to move money or see buyers' personal details."}
            </p>
            {invite.status === "expired" ? (
              <p className="mt-5 rounded-xl bg-clay-wash/60 px-4 py-3 text-sm text-clay-deep">This link has expired.</p>
            ) : invite.status === "cancelled" ? (
              <p className="mt-5 rounded-xl bg-clay-wash/60 px-4 py-3 text-sm text-clay-deep">This invite was cancelled.</p>
            ) : null}
            <Link href={`/admin/team/invites/${invite.id}/setup`} className={`${btn.clay} mt-5`}>
              Set up my account
            </Link>
            <p className="mt-5 text-sm text-forest/70">
              The link works once and expires in {INVITE_HOURS} hours — {expiry(invite.sentAt)}. You&apos;ll need your phone to set up 2-step sign-in.
            </p>
            <p className="mt-5 border-t border-forest/10 pt-4 text-xs text-forest/60">Weren&apos;t expecting this? Ignore it, or reply and we&apos;ll check.</p>
          </div>
        </article>
      </div>
    </PublicFrame>
  );
}

export function InviteSetup({ id }: { id: string }) {
  const { team, invite } = useInvite(id);
  const audit = useAudit();
  const [step, setStep] = useState<"password" | "code" | "done">("password");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [tried, setTried] = useState(false);
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [codeError, setCodeError] = useState("");
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  if (!team.ready) return <PublicFrame>{null}</PublicFrame>;
  if (!invite || invite.status === "cancelled")
    return (
      <PublicFrame>
        <section className={`${opsCard} w-full max-w-[36rem] p-8 text-center`}>
          <h1 className="font-display text-2xl text-forest-deep">This invite isn&apos;t valid</h1>
          <p className="mt-2 text-forest/70">It was cancelled or replaced by a newer one. Check your email for the latest link.</p>
        </section>
      </PublicFrame>
    );
  if (invite.status === "expired") return <Expired id={id} invite={invite} />;
  if (invite.status === "accepted" && step !== "done")
    return (
      <PublicFrame>
        <section className={`${opsCard} w-full max-w-[36rem] p-8 text-center`}>
          <h1 className="font-display text-2xl text-forest-deep">Already set up</h1>
          <p className="mt-2 text-forest/70">This link has been used. Sign in with {invite.email}.</p>
          <Link href="/admin/login" className={`${btn.dark} mt-4`}>
            Go to sign in
          </Link>
        </section>
      </PublicFrame>
    );

  const first = invite.name.split(" ")[0];
  const passwordError = password.length < 12 ? "At least 12 characters." : password.toLowerCase().includes(first.toLowerCase()) ? "Don't use your name in it." : "";
  const againError = again !== password ? "The two don't match." : "";
  const code = digits.join("");
  const steps = ["Password", "2-step sign-in", "Done"];
  const at = step === "password" ? 0 : step === "code" ? 1 : 2;

  const setDigit = (index: number, value: string) => {
    const clean = value.replace(/\D/g, "");
    if (clean.length > 1) {
      const next = clean.slice(0, 6).split("");
      setDigits([...next, ...Array(6 - next.length).fill("")]);
      refs.current[Math.min(5, next.length)]?.focus();
      return;
    }
    setDigits((now) => now.map((digit, i) => (i === index ? clean : digit)));
    setCodeError("");
    if (clean && index < 5) refs.current[index + 1]?.focus();
  };
  const finish = () => {
    if (code.length < 6) return;
    if (code === "000000") return setCodeError("That code didn't match — codes change every 30 seconds. Try the newest one.");
    team.set((now) => ({ ...now, inviteChanges: { ...now.inviteChanges, [id]: { ...now.inviteChanges[id], accepted: Date.now() } } }));
    audit.log("system", "Joined the ops team", invite.name, `${invite.email} · ${invite.roles.join(", ")} · 2-step on`, "signin");
    setStep("done");
  };

  return (
    <PublicFrame>
      <section className={`${opsCard} w-full max-w-[37rem] p-6 sm:p-8`}>
        <ol className="grid grid-cols-3 gap-2" aria-label="Setup steps">
          {steps.map((label, index) => (
            <li key={label} aria-current={index === at ? "step" : undefined}>
              <span className={`block h-1.5 rounded-full ${index < at ? "bg-forest-deep" : index === at ? "bg-clay-soft" : "bg-forest/10"}`} />
              <span className={`mt-2 block text-xs ${index <= at ? "text-forest-deep" : "text-forest/50"}`}>{label}</span>
            </li>
          ))}
        </ol>
        {step === "password" && (
          <>
            <h1 className="mt-6 font-display text-2xl text-forest-deep">Welcome, {first}. Choose a password</h1>
            <p className="mt-1 text-forest/70">For {invite.email}. Use something you don&apos;t use anywhere else.</p>
            <label className="mt-4 block">
              <span className={monoLabel}>Password</span>
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" aria-invalid={tried && Boolean(passwordError)} className={`${box} ${edge(tried && Boolean(passwordError))}`} />
              <Err>{tried && passwordError}</Err>
            </label>
            <label className="mt-3 block">
              <span className={monoLabel}>Again</span>
              <input type="password" value={again} onChange={(event) => setAgain(event.target.value)} autoComplete="new-password" aria-invalid={tried && Boolean(againError)} className={`${box} ${edge(tried && Boolean(againError))}`} />
              <Err>{tried && againError}</Err>
            </label>
            <button
              type="button"
              className={`${btn.clay} mt-5 w-full py-3`}
              onClick={() => {
                setTried(true);
                if (!passwordError && !againError) setStep("code");
              }}
            >
              Next
            </button>
          </>
        )}
        {step === "code" && (
          <>
            <h1 className="mt-6 font-display text-2xl text-forest-deep">Turn on 2-step sign-in</h1>
            <p className="mt-1 text-forest/70">Ops accounts can see personal details, so every sign-in needs a code from your phone.</p>
            <div className="mt-5 flex flex-wrap items-center gap-6">
              <div aria-label="QR code to scan" role="img" className="grid h-32 w-32 shrink-0 grid-cols-8 gap-0.5 rounded-lg bg-white p-2 ring-1 ring-forest/15">
                {Array.from({ length: 64 }, (_, index) => (
                  <span key={index} className={(index * 37 + (index % 7) * 11) % 3 === 0 || [0, 1, 8, 9, 6, 7, 14, 15, 48, 49, 56, 57].includes(index) ? "bg-[#13251F]" : ""} />
                ))}
              </div>
              <ol className="list-decimal space-y-1 pl-5 text-forest-deep">
                <li>Open Google Authenticator or Authy</li>
                <li>Scan this code</li>
                <li>Type the 6 numbers it shows</li>
                <li className="list-none text-sm text-forest/70">
                  Can&apos;t scan? Key: <span className="font-mono">K7QP 2WXD 9MLA</span>
                </li>
              </ol>
            </div>
            <fieldset className="mt-5">
              <legend className={monoLabel}>6-digit code</legend>
              <div className="mt-2 grid grid-cols-6 gap-2">
                {digits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(node) => {
                      refs.current[index] = node;
                    }}
                    value={digit}
                    onChange={(event) => setDigit(index, event.target.value)}
                    onKeyDown={(event) => event.key === "Backspace" && !digit && index > 0 && refs.current[index - 1]?.focus()}
                    inputMode="numeric"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    aria-label={`Digit ${index + 1}`}
                    maxLength={6}
                    className={`h-14 w-full rounded-xl border bg-white text-center font-display text-2xl text-forest-deep ${codeError ? "border-clay" : "border-forest/15"}`}
                  />
                ))}
              </div>
              {codeError && <p className="mt-2 text-sm text-clay-deep">{codeError}</p>}
            </fieldset>
            <button type="button" className={`${btn.clay} mt-5 w-full py-3`} disabled={code.length < 6} onClick={finish}>
              Finish setup
            </button>
          </>
        )}
        {step === "done" && (
          <>
            <h1 className="mt-6 font-display text-2xl text-forest-deep">You&apos;re in, {first}</h1>
            <p className="mt-1 text-forest/70">
              Sign in with {invite.email} and a code from your phone. You&apos;ll start as {invite.roles.join(" and ")}.
            </p>
            <Link href="/admin/login" className={`${btn.dark} mt-5 w-full py-3`}>
              Go to sign in
            </Link>
          </>
        )}
      </section>
    </PublicFrame>
  );
}

function Expired({ id, invite }: { id: string; invite: { byFirst: string; sentAt: number; asked?: number } }) {
  const team = useTeam();
  const asked = invite.asked;
  const ended = new Date(invite.sentAt + INVITE_HOURS * 3_600_000);
  const ask = () => {
    team.set((now) => ({ ...now, inviteChanges: { ...now.inviteChanges, [id]: { ...now.inviteChanges[id], asked: Date.now() } } }));
  };
  return (
    <PublicFrame>
      <section className={`${opsCard} w-full max-w-[36rem] p-8 text-center`}>
        <span aria-hidden className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-clay-wash text-2xl">
          ⌛
        </span>
        <h1 className="mt-4 font-display text-2xl text-forest-deep">This invite has expired</h1>
        <p className="mt-2 text-forest/70">
          Invites last {INVITE_HOURS} hours. Yours ended on {ended.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "")} at {clock(ended.getTime())}. We&apos;ve let {invite.byFirst} know — {invite.byFirst} can send you a new one.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button type="button" className={btn.clay} onClick={ask} disabled={Boolean(asked)}>
            {asked ? `Asked ${invite.byFirst}` : `Ask ${invite.byFirst} for a new link`}
          </button>
          <a href="mailto:team@fits.ng" className={btn.ghost}>
            Contact ops support
          </a>
        </div>
        {asked && <p className="mt-3 text-sm text-forest/70" role="status">{invite.byFirst} will see it in the bell. The new link comes by email.</p>}
      </section>
    </PublicFrame>
  );
}

