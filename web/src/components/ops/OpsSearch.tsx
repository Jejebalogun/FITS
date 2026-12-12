"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { relatedTo, SEARCH_GROUPS, searchOps, type SearchItem } from "@/data/ops";

const MARK: Record<SearchItem["kind"], string> = { creator: "", person: "", order: "FT", case: "D", log: "LOG", buyer: "" };

export function ResultRow({ item, active, onHover }: { item: SearchItem; active?: boolean; onHover?: () => void }) {
  const initial = item.kind === "person" || item.kind === "buyer";
  return (
    <Link
      href={item.href}
      onMouseEnter={onHover}
      aria-selected={active}
      role="option"
      className={`flex items-center gap-3 rounded-xl px-2.5 py-2 ${active ? "bg-forest/[0.06]" : "hover:bg-forest/[0.04]"}`}
    >
      {item.image ? (
        <span className="relative block h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-sand">
          <Image src={item.image} alt="" fill sizes="36px" className="object-cover" />
        </span>
      ) : (
        <span
          aria-hidden
          className={`flex h-9 w-9 shrink-0 items-center justify-center font-semibold ${initial ? "rounded-full bg-moss text-forest-deep" : "rounded-lg bg-forest/[0.06] font-mono text-[10px] font-bold text-forest-deep"}`}
        >
          {initial ? item.title.charAt(0) : MARK[item.kind] || item.title.charAt(0)}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-forest-deep">{item.title}</span>
        <span className="block truncate text-sm text-forest/65">{item.sub}</span>
      </span>
      {item.badge && (
        <span className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] ${item.badge.tone === "green" ? "bg-sage text-forest-deep" : "bg-clay-wash text-clay-deep"}`}>
          {item.badge.text}
        </span>
      )}
      {active && (
        <span aria-hidden className="text-xs text-forest/50">
          ↵
        </span>
      )}
    </Link>
  );
}

/** The search palette over the page: "/" or the header box opens it. */
export default function OpsSearch({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const { exact, results, suggestion } = useMemo(() => searchOps(query), [query]);

  // Grouped for the palette: up to 2 of each kind.
  const grouped = SEARCH_GROUPS.map((group) => ({ ...group, items: results.filter((item) => group.kinds.includes(item.kind)).slice(0, 2) })).filter((group) => group.items.length);
  const related = exact ? relatedTo(exact) : [];
  const flat = exact ? [exact, ...related] : grouped.flatMap((group) => group.items);

  useEffect(() => {
    input.current?.focus();
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, []);
  useEffect(() => setActive(0), [query]);

  function key(event: React.KeyboardEvent) {
    if (event.key === "Escape") onClose();
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(flat.length - 1, index + 1));
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(0, index - 1));
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const item = flat[active];
      if (item) {
        router.push(item.href);
        onClose();
      } else if (query.trim()) {
        router.push(`/admin/search?q=${encodeURIComponent(query.trim())}`);
        onClose();
      }
    }
  }

  let index = -1;
  return (
    <div className="fixed inset-0 z-50 bg-[#F2EDE7]/70 px-3 pt-14 backdrop-blur-[1px] sm:px-0" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search ops"
        onMouseDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) onClose();
        }}
        className="mx-auto w-full max-w-[41rem] rounded-2xl border border-forest/10 bg-white p-2.5 shadow-2xl sm:ml-[9.5rem]"
      >
        <label className="flex items-center gap-3 rounded-xl border-2 border-forest-deep px-3.5 py-3">
          <span aria-hidden className="h-3 w-3 shrink-0 rounded-full border-2 border-forest/50" />
          <input
            ref={input}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={key}
            role="combobox"
            aria-expanded={flat.length > 0}
            aria-controls="ops-search-results"
            aria-label="Search orders, creators, buyers, cases"
            placeholder="Search orders, creators, buyers, cases"
            className="min-w-0 flex-1 bg-transparent text-forest-deep outline-none placeholder:text-forest/40"
          />
          <button type="button" onClick={onClose} className="font-mono text-xs text-forest/55 hover:text-forest-deep">
            esc
          </button>
        </label>

        <div id="ops-search-results" role="listbox" aria-label="Results" className="max-h-[60vh] overflow-y-auto">
          {!query.trim() && <p className="px-3 py-6 text-center text-sm text-forest/60">Order numbers start FT- · cases start D- · use an email or phone to find a buyer</p>}

          {exact && (
            <div className="pt-2">
              <ResultRow item={exact} active={active === 0} onHover={() => setActive(0)} />
              <p className="px-2.5 pb-1 pt-3 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/50">Related</p>
              {related.map((item, offset) => (
                <ResultRow key={item.id} item={item} active={active === offset + 1} onHover={() => setActive(offset + 1)} />
              ))}
              <p className="mt-2 border-t border-forest/10 px-2.5 pt-3 text-sm text-forest/60">Press ↵ to open the {exact.kind === "case" ? "case" : exact.kind === "order" ? "order" : "page"}</p>
            </div>
          )}

          {!exact &&
            grouped.map((group) => (
              <div key={group.label} className="pt-2">
                <p className="px-2.5 pb-1 pt-1 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/50">{group.label}</p>
                {group.items.map((item) => {
                  index += 1;
                  const mine = index;
                  return <ResultRow key={item.id} item={item} active={active === mine} onHover={() => setActive(mine)} />;
                })}
              </div>
            ))}

          {!exact && results.length > 0 && (
            <div className="mt-2 flex items-center justify-between border-t border-forest/10 px-2.5 pt-3 text-sm">
              <Link href={`/admin/search?q=${encodeURIComponent(query.trim())}`} className="font-semibold text-clay hover:text-clay-deep">
                See all {results.length} {results.length === 1 ? "result" : "results"} →
              </Link>
              <span className="hidden text-forest/55 sm:block">↑ ↓ to move · ↵ to open</span>
            </div>
          )}

          {query.trim() && !results.length && (
            <div className="px-3 py-6 text-center">
              <p className="text-lg font-semibold text-forest-deep">Nothing for &ldquo;{query.trim()}&rdquo;</p>
              <p className="mt-1 text-sm text-forest/65">Searched creators, buyers, orders, cases and listings.</p>
              {suggestion && (
                <button type="button" onClick={() => setQuery(suggestion)} className="mt-4 rounded-xl bg-sand/70 px-4 py-2 text-sm text-forest-deep hover:bg-sand">
                  Did you mean <span className="font-semibold text-clay">{suggestion}</span>?
                </button>
              )}
              <p className="mt-4 text-sm text-forest/55">Order numbers start FT- · cases start D- · use an email or phone to find a buyer</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
