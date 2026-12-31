"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Loader2, Plus } from "lucide-react";
import AnalysisPanel, { BookArc, FeelingSummary, SectionTable } from "@/components/analysis/AnalysisPanel";
import BookFacts from "@/components/explore/BookFacts";
import BookSoundtrack from "@/components/explore/BookSoundtrack";
import BookVoices from "@/components/explore/BookVoices";
import WorldHeader from "@/components/WorldHeader";
import { initialSignals } from "@/components/world/signals";
import { toWater, type Levels } from "@/hooks/useSoundtrack";
import { useStoredAnalysis } from "@/hooks/useStoredAnalysis";
import { fetchBookMetadata, type BookMetadata } from "@/lib/bookMetadata";
import { BOOKS, type ShelfBook } from "@/lib/books";
import { isFullAnalysis } from "@/lib/emotions";
import { keepBook, releaseBook, useLibrary } from "@/lib/library";
import { worldFor } from "@/lib/worlds";

/**
 * A book's page: its world, then its facts, arc, soundtrack and voices.
 *
 * The arc and the soundtrack share one analysis and one selected section, so
 * picking a section on either moves both. The metadata lookup is made here
 * because the soundtrack needs the same response to know which archetype to play.
 */
export default function BookExperience({ book }: { book: ShelfBook }) {
  const { state } = useStoredAnalysis(book.bookId);
  const [active, setActive] = useState(0);
  const [metadata, setMetadata] = useState<BookMetadata | null>(null);
  const signals = useRef(initialSignals());
  const world = worldFor(book.slug);
  const kept = useLibrary()?.some((b) => b.bookId === book.bookId) ?? false;

  useEffect(() => {
    const controller = new AbortController();
    fetchBookMetadata(book.title, book.author, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setMetadata(result);
      })
      .catch(() => {
        // Missing metadata costs a blurb and the stems, not the page.
      });
    return () => controller.abort();
  }, [book.title, book.author]);

  // The bay moves to the music when this is the book being played.
  const onLevels = useCallback((levels: Levels | null) => {
    signals.current.levels = levels ? toWater(levels) : [0.25, 0, 0.12, 0];
  }, []);

  const rows = state.status === "complete" ? state.results : [];
  // A shorter book can leave the selection past the end; fall back to the first.
  const selected = active < rows.length ? active : 0;
  const next = BOOKS[(BOOKS.findIndex((b) => b.slug === book.slug) + 1) % BOOKS.length];

  return (
    <main id="main" className="paper flex-1">
      <WorldHeader world={world} signals={signals} className="min-h-[max(72svh,30rem)] pb-36 md:pb-48">
        {/* Long titles are set smaller, so the author stays clear of the cover. */}
        <h1 className={`leading-[0.92] ${book.title.length > 30 ? "max-w-[18ch] text-[clamp(2.4rem,5.6vw,5.5rem)]" : "max-w-[15ch] text-[clamp(2.75rem,8vw,7.5rem)]"}`}>{book.title}</h1>
        <p className="mt-3 text-lg sm:text-xl">{book.author}</p>
      </WorldHeader>

      <div className="mx-auto max-w-[92rem] px-5 pb-24 sm:px-10">
        <section className="grid gap-x-16 gap-y-8 md:grid-cols-[15rem_minmax(0,1fr)] lg:grid-cols-[19rem_minmax(0,1fr)]" aria-label="About the book">
          <div className="relative z-10 -mt-28 w-40 sm:w-48 md:-mt-40 md:w-full">
            {book.cover && (
              <Image
                src={book.cover} alt={`Cover of ${book.title}`} width={608} height={940} priority
                sizes="(min-width: 1024px) 19rem, 15rem"
                className="h-auto w-full rounded-[2px] shadow-[0_18px_40px_-12px_rgb(8_26_23/0.55)]"
              />
            )}
          </div>
          <div className="max-w-[62ch] md:pt-12">
            <BookFacts data={metadata} fallbackSummary={book.summary} />
            <button
              type="button" aria-pressed={kept} className={`btn mt-7 ${kept ? "btn-line" : ""}`}
              onClick={() =>
                kept
                  ? releaseBook(book.bookId)
                  : keepBook({ bookId: book.bookId, title: book.title, author: book.author, source: "shelf", slug: book.slug })
              }
            >
              {kept ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
              {kept ? "In your library" : "Keep in your library"}
            </button>
          </div>
        </section>

        <section className="mt-20 sm:mt-28" aria-labelledby="arc-title">
          {state.status === "running" ? (
            <p className="flex min-h-64 items-center justify-center gap-3 text-ink-soft" aria-live="polite">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Fetching this book&rsquo;s arc…
            </p>
          ) : rows.length === 0 ? (
            <div className="border-y-[1.5px] border-ink py-10">
              <h2 id="arc-title" className="sr-only">How it feels</h2>
              {state.status === "error" && !state.error.startsWith("No analysis found") ? (
                <AnalysisPanel state={state} fileName={book.title} />
              ) : (
                <>
                  <p className="max-w-[22ch] font-display text-[clamp(1.75rem,3vw,2.6rem)] leading-[1.08]">Nobody has charted this one yet.</p>
                  <p className="mt-3 max-w-[56ch] text-ink-soft">
                    Upload a PDF of it and its arc and soundtrack will appear here. The file is read in your browser and
                    never leaves your device.
                  </p>
                  <Link href="/upload" className="btn mt-6">Upload a copy</Link>
                </>
              )}
            </div>
          ) : (
            <>
              <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
              <h2 id="arc-title" className="max-w-[12ch] text-[clamp(2rem,4vw,3.25rem)]">How it feels, start to finish</h2>
              {isFullAnalysis(rows) ? (
                <FeelingSummary rows={rows} />
              ) : (
                <p className="max-w-[62ch] text-ink-soft">
                  This is a sketch. Only {rows.length} sample chapters are stored for this book so far.{" "}
                  <Link href="/upload" className="link text-ink">Upload a copy</Link> to chart all of it.
                </p>
              )}
              </div>
              <div className="mt-10">
                <BookArc rows={rows} active={selected} onSelect={setActive} />
              </div>
              <div className="mt-8">
                <BookSoundtrack
                  rows={rows} active={selected} onSelect={setActive} onLevels={onLevels}
                  // The shelf's own judgement wins: the lookup reads era before
                  // genre, so every classic here would otherwise be "historical".
                  archetype={book.soundArchetype ?? metadata?.soundArchetype ?? null}
                />
              </div>
              <SectionTable rows={rows} />
            </>
          )}
        </section>

        <div className="mt-20 sm:mt-28">
          <BookVoices slug={book.slug} signals={signals} />
        </div>

        <Link href={`/explore/${next.slug}`} className="group mt-24 flex items-end justify-between gap-6 border-t-[1.5px] border-ink pt-5">
          <span>
            <span className="block text-ink-soft">Next on the shelf</span>
            <span className="font-display text-[clamp(1.75rem,4vw,3.25rem)] leading-tight group-hover:italic">{next.title}</span>
          </span>
          <ArrowRight className="mb-3 h-7 w-7 flex-none transition-transform group-hover:translate-x-2" aria-hidden="true" />
        </Link>
      </div>
    </main>
  );
}
