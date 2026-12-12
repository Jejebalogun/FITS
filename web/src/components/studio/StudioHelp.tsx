"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import StudioShell from "@/components/studio/StudioShell";
import { useStudio } from "@/components/studio/useStudio";
import { HELP_ANSWERS, HELP_TOPICS, searchHelp } from "@/data/studio-account";

/** /studio/help: search, topics, the best answer, and how to reach a person. */
export default function StudioHelp() {
  const router = useRouter();
  const { ready, user, studio } = useStudio();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const [contact, setContact] = useState<string | null>(null);

  useEffect(() => {
    if (ready && !user) router.replace("/studio/login?next=/studio/help");
  }, [ready, user, router]);

  const hits = query.trim() ? searchHelp(query) : topic ? HELP_ANSWERS.filter((answer) => answer.topic === topic) : [];
  const [top, ...more] = hits;
  // Demo shop with one open case; real cases come from the cases service.
  const openCase = studio?.email === "fatimabello@gmail.com" ? { id: "C-1190", piece: "Stacking cuffs", buyer: "Kemi", order: "FT-20355" } : null;

  return (
    <StudioShell>
      <div className="mx-auto max-w-[78rem]">
        <h1 className="font-display text-3xl text-forest-deep sm:text-4xl">Help</h1>
        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_22rem]">
          <div className="min-w-0">
            <label className="flex items-center gap-3 rounded-full border-2 border-forest/15 bg-white px-5 py-3.5 focus-within:border-forest-deep">
              <span aria-hidden className="h-4 w-4 shrink-0 rounded-full border-2 border-forest/50" />
              <span className="sr-only">Search help</span>
              <input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setTopic(null);
                }}
                placeholder="Ask anything — “when do I get paid”"
                className="w-full bg-transparent text-forest-deep caret-clay outline-none placeholder:text-forest/40"
              />
            </label>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {HELP_TOPICS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={topic === item.id}
                  onClick={() => {
                    setTopic(topic === item.id ? null : item.id);
                    setQuery("");
                  }}
                  className={`rounded-2xl border bg-white p-5 text-left transition-colors ${
                    topic === item.id ? "border-forest-deep" : "border-forest/10 hover:border-forest/30"
                  }`}
                >
                  <span aria-hidden className="text-xl">
                    {item.icon}
                  </span>
                  <span className="mt-2 block text-lg font-semibold text-forest-deep">{item.title}</span>
                  <span className="mt-1 block text-sm text-forest/70">{item.sub}</span>
                </button>
              ))}
            </div>

            <div aria-live="polite">
              {top ? (
                <section className="mt-5 rounded-2xl border border-forest/10 bg-white p-5 sm:p-6">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55">
                    {query.trim() ? <>Top answer for &ldquo;{query.trim()}&rdquo;</> : HELP_TOPICS.find((item) => item.id === topic)?.title}
                  </p>
                  <h2 className="mt-2 text-xl font-semibold text-forest-deep">{top.question}</h2>
                  <p className="mt-1.5 leading-relaxed text-forest/80">{top.answer}</p>
                  {more.length > 0 && (
                    <ul className="mt-4 space-y-3 border-t border-forest/10 pt-4">
                      {more.map((answer) => (
                        <li key={answer.question}>
                          <p className="font-semibold text-forest-deep">{answer.question}</p>
                          <p className="text-sm text-forest/75">{answer.answer}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ) : query.trim() ? (
                <p className="mt-5 rounded-2xl border border-forest/10 bg-white p-6 text-forest/75">
                  Nothing matches &ldquo;{query.trim()}&rdquo; yet. Try other words, or ask us — someone usually replies in 15 minutes.
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid content-start gap-5">
            <section className="rounded-2xl border border-forest/10 bg-white p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-forest-deep">Talk to us</h2>
              <p className="mt-1 text-sm text-forest/70">In English, Hausa, Yoruba or Igbo · 8am–8pm WAT</p>
              <div className="mt-4 grid gap-3">
                {["WhatsApp us", "Chat here", "Email support"].map((way, index) => (
                  <button
                    key={way}
                    type="button"
                    onClick={() => setContact(way)}
                    className={`rounded-full px-5 py-3 font-semibold ${
                      index === 0 ? "bg-clay text-cream hover:bg-clay-deep" : "border border-forest/20 text-forest-deep hover:border-forest/50"
                    }`}
                  >
                    {way}
                  </button>
                ))}
              </div>
              {contact && (
                <p role="status" className="mt-3 rounded-xl bg-forest/[0.05] px-4 py-3 text-sm text-forest/75">
                  {contact} opens once the support team&rsquo;s lines are connected. Your question will reach the same people.
                </p>
              )}
              <p className="mt-3 flex items-center gap-2 text-sm text-forest/70">
                <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-forest" /> Usually replies in 15 minutes
              </p>
            </section>
            {openCase && (
              <section className="rounded-2xl border border-forest/10 bg-white p-5">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55">Your open cases</p>
                <div className="mt-2 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-forest-deep">C-1190 · {openCase.piece}</p>
                    <p className="text-sm text-clay">Reply to {openCase.buyer} by Sat 8 Nov</p>
                  </div>
                  <Link href={`/studio/orders/${openCase.order}`} className="font-semibold text-clay hover:text-clay-deep">
                    Open
                  </Link>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </StudioShell>
  );
}
