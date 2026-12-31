"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import WorldBackdrop from "@/components/world/WorldBackdrop";
import { useNavInk } from "@/components/world/useNavInk";
import { useShelfArcs } from "@/hooks/useShelfArcs";
import { BOOKS, findBook } from "@/lib/books";
import { bookAverages, ranked } from "@/lib/emotions";
import { matchMood, MOODS } from "@/lib/mood";
import { inkVars, worldFor } from "@/lib/worlds";

/**
 * The shelf. Whichever book is in hand decides the world behind it.
 *
 * Choosing a mood reorders the shelf by how well each book's scores fit and
 * takes the best match in hand, with the numbers that put it there.
 */
export default function Shelf() {
  const arcs = useShelfArcs();
  const [moodId, setMoodId] = useState<string | null>(null);
  const [slug, setSlug] = useState(BOOKS[0].slug);
  const row = useRef<HTMLUListElement>(null);

  const mood = MOODS.find((m) => m.id === moodId) ?? null;
  const matches = useMemo(() => (mood ? matchMood(mood, arcs) : []), [mood, arcs]);
  const order = useMemo(() => {
    if (!mood) return BOOKS;
    const placed = matches.map((m) => findBook(m.slug)!);
    return [...placed, ...BOOKS.filter((b) => !placed.includes(b))];
  }, [mood, matches]);

  const book = findBook(slug)!;
  const world = worldFor(slug);
  const match = matches.find((m) => m.slug === slug);
  const rows = arcs[slug];
  useNavInk(world.inks.text);

  const choose = (id: string | null) => {
    setMoodId(id);
    const next = MOODS.find((m) => m.id === id);
    if (next) setSlug(matchMood(next, arcs)[0].slug);
    row.current?.scrollTo({ left: 0, behavior: "smooth" });
  };

  // On a phone the shelf is swiped, and the book nearest the middle is in hand.
  useEffect(() => {
    const list = row.current;
    if (!list) return undefined;
    let frame = 0;
    const onScroll = () => {
      if (list.scrollWidth <= list.clientWidth + 4 || !window.matchMedia("(hover: none)").matches) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const middle = list.getBoundingClientRect().left + list.clientWidth / 2;
        let best: { slug: string; gap: number } | null = null;
        for (const item of list.querySelectorAll<HTMLElement>("[data-slug]")) {
          const box = item.getBoundingClientRect();
          const gap = Math.abs(box.left + box.width / 2 - middle);
          if (!best || gap < best.gap) best = { slug: item.dataset.slug!, gap };
        }
        if (best) setSlug(best.slug);
      });
    };
    list.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      list.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const note = match
    ? match.reason
    : rows
      ? `Mostly ${ranked(bookAverages(rows))[0].emotion}, across ${rows.length} sections.`
      : "Not fully charted yet.";

  return (
    <main id="main" className="on-world relative flex min-h-svh flex-1 flex-col overflow-hidden" style={inkVars(world.inks)}>
      <WorldBackdrop world={world} tilt={7.5} />
      <div className="relative flex flex-1 flex-col justify-between gap-8 pt-24 sm:pt-28">
        <div className="grid gap-x-16 gap-y-5 px-5 sm:px-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="lg:min-h-[17rem]">
            <h1 className="sr-only">Explore the shelf</h1>
            <h2 className="max-w-[16ch] text-[clamp(2.6rem,6vw,6rem)] leading-[0.94]">{book.title}</h2>
            <p className="mt-3 text-lg">{book.author}</p>
          </div>
          <div className="max-w-md lg:pt-3">
            <fieldset>
              <legend className="font-display text-2xl leading-tight">I want to read something</legend>
              <div className="mt-1 flex flex-wrap gap-x-5">
                {[{ id: null, label: "anything" }, ...MOODS].map((m) => (
                  <label key={m.label} className="cursor-pointer py-1.5">
                    <input type="radio" name="mood" className="peer sr-only" checked={moodId === m.id} onChange={() => choose(m.id)} />
                    <span className="border-b-[1.5px] border-transparent pb-0.5 text-lg italic peer-checked:border-current peer-hover:border-current peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4">
                      {m.label}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="mt-4 min-h-[3.2em]" aria-live="polite">
              {mood && match && <span className="sr-only">Best match: {book.title}. </span>}
              {note}
            </p>
            <Link href={`/explore/${slug}`} className="btn mt-3">Open the book</Link>
          </div>
        </div>

        <ul
          ref={row} aria-label="Books"
          className="flex snap-x snap-mandatory items-end gap-4 overflow-x-auto px-[calc(50%-4.5rem)] pt-8 pb-8 [scrollbar-width:none] sm:gap-6 sm:px-10 md:snap-none lg:justify-between lg:gap-5 lg:pb-10 [&::-webkit-scrollbar]:hidden"
        >
          {order.map((b) => {
            const inHand = b.slug === slug;
            const unplaced = mood !== null && !matches.some((m) => m.slug === b.slug);
            return (
              <li key={b.slug} data-slug={b.slug} className="w-36 flex-none snap-center lg:w-auto lg:max-w-[11.5rem] lg:flex-1">
                <Link
                  href={`/explore/${b.slug}`} onMouseEnter={() => setSlug(b.slug)} onFocus={() => setSlug(b.slug)}
                  aria-label={`${b.title}, ${b.author}`}
                  className={`block origin-bottom transition-transform duration-500 ease-out ${inHand ? "-translate-y-4 scale-[1.06]" : ""}`}
                >
                  <Image
                    src={b.cover!} alt="" width={368} height={552} priority sizes="(min-width: 1024px) 13vw, 9rem"
                    className={`aspect-[2/3] h-auto w-full rounded-[2px] object-cover shadow-[0_16px_30px_-10px_rgb(0_0_0/0.6)] transition-[filter] duration-500 ${unplaced ? "brightness-[0.45] saturate-50" : ""}`}
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
