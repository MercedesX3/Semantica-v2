"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { rangeLayout } from "@/components/world/rangeRows";
import type { SignalsRef } from "@/components/world/signals";
import StillRange from "@/components/world/StillRange";
import { ARC_SNAPSHOT } from "@/lib/arcSnapshot";
import { BOOKS } from "@/lib/books";
import { WORLDS } from "@/lib/worlds";
import { capitalize, FELT, percent, ranked } from "@/lib/emotions";

/** Back of the range to the front. Fixed, so a ridge is always one emotion. */
const RIDGES = ["fear", "sadness", "joy", "disgust", "anger", "surprise"] as const satisfies readonly (typeof FELT)[number][];

const onResize = (listener: () => void) => {
  window.addEventListener("resize", listener);
  return () => window.removeEventListener("resize", listener);
};
const isTall = () => window.innerWidth < window.innerHeight;

/** The real scores of a whole book, as a mountain range you can walk. */
export default function EmotionalJourney({ slug, onBook, signals, onChange, live }: {
  slug: string; onBook: (slug: string) => void; signals: SignalsRef; onChange: () => void; live: boolean;
}) {
  const rows = ARC_SNAPSHOT[slug];
  const [section, setSection] = useState(0);
  const at = Math.min(section, Math.max(0, rows.length - 1));
  const row = rows[at];

  useEffect(() => {
    // One scale for all six ridges, so their heights can be compared.
    const peak = Math.max(0.01, ...rows.flatMap((r) => RIDGES.map((e) => r[e])));
    signals.current.range = RIDGES.map((e) => rows.map((r) => r[e] / peak));
    signals.current.focus = at;
    onChange();
  }, [rows, at, signals, onChange]);

  const books = BOOKS.filter((b) => ARC_SNAPSHOT[b.slug]);
  const book = BOOKS.find((b) => b.slug === slug)!;

  // Each label sits just under its own ridge's left end; where two would
  // collide, the lower one gives way.
  const peak = Math.max(0.01, ...rows.flatMap((r) => RIDGES.map((e) => r[e])));
  const tall = useSyncExternalStore(onResize, isTall, () => false);
  const layout = rangeLayout(tall ? 0.5 : 1.6);
  const labels = RIDGES.map((emotion, i) => ({
    emotion,
    y: (1 - layout.rows[i] - layout.amp * ((rows[0]?.[emotion] ?? 0) / peak)) * 50 + 0.7,
  })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < labels.length; i += 1) labels[i].y = Math.max(labels[i].y, labels[i - 1].y + 2.9);

  const top = row ? ranked(row).slice(0, 3) : [];

  return (
    <div className="flex flex-1 flex-col justify-between gap-8">
      {!live && <StillRange rows={RIDGES.map((e) => rows.map((r) => r[e] / peak))} focus={at} inks={WORLDS[slug].inks} tall={tall} />}
      <div className="relative grid gap-x-12 gap-y-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <h2 className="text-[clamp(2.6rem,5.6vw,5.75rem)]">The emotional journey</h2>
        <div className="max-w-md">
          <p>Every ridge is one emotion, raised by the real scores of a whole book. Choose a book, then walk its sections.</p>
          <div role="radiogroup" aria-label="Book" className="mt-3 grid grid-cols-[auto_auto] justify-start gap-x-6 lg:flex lg:flex-wrap lg:gap-x-5">
            {books.map((b) => (
              <label key={b.slug} className="relative cursor-pointer py-1.5">
                <input type="radio" name="range-book" className="peer sr-only" checked={b.slug === slug} onChange={() => onBook(b.slug)} />
                <span className="border-b-[1.5px] border-transparent pb-0.5 italic peer-checked:border-current peer-hover:border-current peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4">
                  {b.title}
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <ul className="pointer-events-none absolute inset-y-0 left-5 text-sm sm:left-10" style={{ color: "var(--on-band)", WebkitTextStroke: "5px var(--band)", paintOrder: "stroke fill" }} aria-hidden="true">
          {labels.map(({ emotion, y }) => (
            <li key={emotion} className="absolute whitespace-nowrap leading-tight" style={{ top: `${y}%` }}>
              {capitalize(emotion)}
            </li>
          ))}
      </ul>

      <div className="band relative px-5 py-3 sm:px-7 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_auto] lg:items-center lg:gap-10">
        <label className="block">
          <span className="flex justify-between text-sm">
            <span>Section {at + 1} of {rows.length || "…"}</span>
          </span>
          <input
            type="range" className="stylus" min={0} max={Math.max(0, rows.length - 1)} step={1} value={at}
            onChange={(e) => setSection(Number(e.target.value))}
            aria-label={`Section of ${book.title}`}
            aria-valuetext={row ? `Section ${at + 1}: ${top.map((t) => `${t.emotion} ${percent(t.value)}`).join(", ")}` : undefined}
          />
        </label>
        <p className="font-display text-[clamp(1.35rem,2.1vw,1.9rem)] leading-tight" aria-hidden="true">
          {top.map((t, i) => (
            <span key={t.emotion} className={i ? "opacity-80" : ""}>
              {i > 0 && ", "}
              {i ? t.emotion : capitalize(t.emotion)} <span className="tabular-nums">{percent(t.value)}</span>
            </span>
          ))}
        </p>
        <Link href={`/explore/${slug}`} className="btn mt-3 lg:mt-0">Open this book</Link>
      </div>
    </div>
  );
}
