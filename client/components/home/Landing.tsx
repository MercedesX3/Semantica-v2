"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import MotionToggle from "@/components/world/MotionToggle";
import { initialSignals } from "@/components/world/signals";
import StillScene from "@/components/world/StillScene";
import { useNavInk } from "@/components/world/useNavInk";
import { useRenderMode } from "@/components/world/useRenderMode";
import { useSpeaker } from "@/hooks/useSpeaker";
import { CHAPTERS, inkVars, WORLDS, type Inks } from "@/lib/worlds";
import EmotionalJourney from "./EmotionalJourney";
import NextChapter from "./NextChapter";
import SoundOfAStory from "./SoundOfAStory";
import VoicesOnTheStreet from "./VoicesOnTheStreet";
import Link from "next/link";

const Journey = dynamic(() => import("@/components/world/Journey"), { ssr: false });

/**
 * The landing page: six chapters in one continuous landscape.
 *
 * The words are ordinary HTML in ordinary sections. Behind them one canvas
 * walks through six worlds; each section's scroll position drives the walk. A
 * section holds still while it is being read, then its last stretch of scroll
 * carries the reader to the next.
 */
export default function Landing() {
  const mode = useRenderMode();
  const root = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const signals = useRef(initialSignals());
  const redraw = useRef<(() => void) | null>(null);
  const [chapter, setChapter] = useState(0);
  const [ready, setReady] = useState(false);
  const [rangeBook, setRangeBook] = useState("pride-and-prejudice");
  const { supported, speaking, speak, hush } = useSpeaker();

  const inksOf = useCallback(
    (i: number) => WORLDS[CHAPTERS[i].kind === "range" ? rangeBook : CHAPTERS[i].book].inks,
    [rangeBook],
  );
  useNavInk(inksOf(chapter).text);

  const gl = mode === "full" || mode === "calm";
  const still = mode === "calm";
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    signals.current.still = still;
    redraw.current?.();
  }, [still]);

  // Scroll → walk. Each section maps to one unit of progress.
  useEffect(() => {
    if (mode === "pending") return undefined;
    gsap.registerPlugin(ScrollTrigger);
    const moving = mode === "full";

    let lenis: Lenis | null = null;
    const tick = (time: number) => lenis?.raf(time * 1000);
    if (moving) {
      lenis = new Lenis({ lerp: 0.11, anchors: true });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = gsap.context(() => {
      const last = CHAPTERS.length - 1;
      const seen = CHAPTERS.map(() => 0);
      const commit = () => {
        const p = seen.reduce((sum, v) => sum + v, 0);
        progress.current = p;
        const now = Math.min(last, Math.floor(p + (moving ? 0.33 : 0.5)));
        setChapter((was) => (was === now ? was : now));
      };

      gsap.utils.toArray<HTMLElement>("[data-chapter]").forEach((section, i) => {
        if (i < last) {
          ScrollTrigger.create({
            trigger: section,
            start: "top top",
            end: "bottom top",
            onUpdate: (self) => {
              // A slow drift while reading, then the walk.
              const s = self.progress;
              const drift = Math.min(1, s / 0.5) * 0.26;
              const walk = Math.max(0, (s - 0.5) / 0.5);
              seen[i] = moving ? drift + 0.74 * walk : s;
              if (i === 1) signals.current.glow = Math.min(1, Math.max(0, (s - 0.05) / 0.28));
              commit();
              if (!moving) redraw.current?.();
            },
            onRefresh: (self) => {
              const s = self.progress;
              seen[i] = moving ? Math.min(1, s / 0.5) * 0.26 + 0.74 * Math.max(0, (s - 0.5) / 0.5) : s;
              commit();
            },
          });
        }
        if (!moving) return;
        const words = section.querySelector("[data-words]");
        if (!words) return;
        if (i > 0) {
          gsap.fromTo(words, { autoAlpha: 0, y: 60 }, {
            autoAlpha: 1, y: 0, ease: "none",
            scrollTrigger: { trigger: section, start: "top 45%", end: "top 2%", scrub: true },
          });
        }
        if (i < last) {
          gsap.fromTo(words, { opacity: 1 }, {
            opacity: 0, ease: "none", immediateRender: false,
            scrollTrigger: { trigger: section, start: "bottom 88%", end: "bottom 52%", scrub: true },
          });
        }
      });
    }, root);

    if (!moving) signals.current.glow = 1;
    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis?.destroy();
    };
  }, [mode]);

  useEffect(() => {
    if (mode !== "full") return undefined;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      signals.current.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      signals.current.pointer.y = 1 - (e.clientY / window.innerHeight) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [mode]);

  const nudge = useCallback(() => redraw.current?.(), []);
  const rangeInks = useMemo(() => WORLDS[rangeBook].inks, [rangeBook]);
  const live = gl && ready;

  return (
    <div ref={root} className="relative" style={{ background: WORLDS.frankenstein.inks.skyTop }}>
      {gl && (
        <div className="fixed inset-0 h-lvh" aria-hidden="true">
          <Journey progress={progress} signals={signals} rangeInks={rangeInks} still={still} redraw={redraw} onReady={onReady} />
        </div>
      )}

      <main id="main" className="relative">
        <Chapter index={0} inks={inksOf(0)} live={live} moving={mode === "full"} align="end">
          <h1 className={live ? "sr-only" : "font-display text-[clamp(4rem,17vw,15rem)] leading-[0.8] tracking-[-0.03em]"}>
            Semantica
          </h1>
          <div className="mt-6 grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1fr_minmax(0,27rem)]">
            <p className="font-display text-[clamp(2rem,4.4vw,4rem)] leading-[1.02] tracking-[-0.015em]">
              Stories aren&rsquo;t just read.
              <br />
              <em>They&rsquo;re experienced.</em>
            </p>
            <div>
              <p>
                Semantica reads a book section by section, charts how it feels from the first page to the last, and
                scores a soundtrack to read it by.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/explore" className="btn">Explore the shelf</Link>
                <Link href="/upload" className="btn btn-line">Bring your own book</Link>
              </div>
            </div>
          </div>
        </Chapter>

        <Chapter index={1} inks={inksOf(1)} live={live} moving={mode === "full"} align="start">
          <div className="grid gap-x-16 gap-y-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <h2 className="text-[clamp(2.6rem,5.6vw,5.75rem)]">Between the lines</h2>
            <div className="max-w-md lg:pt-3">
            <p className="text-lg">
              Two books can share a plot and feel nothing alike. Semantica listens for what a passage carries underneath
              its events: joy, sadness, anger, fear, surprise or disgust.
            </p>
            <p className="mt-4 text-sm">
              These hills are a paragraph of <cite>The Thirty-Nine Steps</cite>. We lit the feeling words by hand to show
              the idea; the analysis itself scores whole passages.
            </p>
            </div>
          </div>
        </Chapter>

        <Chapter index={2} inks={inksOf(2)} live={live} moving={mode === "full"} align="fill">
          <EmotionalJourney slug={rangeBook} onBook={setRangeBook} signals={signals} onChange={nudge} live={live} />
        </Chapter>

        <Chapter index={3} inks={inksOf(3)} live={live} moving={mode === "full"} align="start">
          <SoundOfAStory signals={signals} active={chapter === 3} onChange={nudge} />
        </Chapter>

        <Chapter index={4} inks={inksOf(4)} live={live} moving={mode === "full"} align="start">
          <VoicesOnTheStreet
            signals={signals} supported={supported} speaking={speaking} speak={speak} hush={hush}
            active={chapter === 4} onChange={nudge}
          />
        </Chapter>

        <Chapter index={5} inks={inksOf(5)} live={live} moving={mode === "full"} align="fill">
          <NextChapter />
        </Chapter>
      </main>

      <ChapterRail current={chapter} ink={chapter === CHAPTERS.length - 1 ? inksOf(chapter).text : "#F4F1E4"} />
    </div>
  );
}

function Chapter({ index, inks, live, moving, align, children }: {
  index: number; inks: Inks; live: boolean; moving: boolean; align: "start" | "end" | "fill"; children: ReactNode;
}) {
  const { id, title, kind, book } = CHAPTERS[index];
  const last = index === CHAPTERS.length - 1;
  const place = align === "end" ? "justify-end pb-8 sm:pb-12" : align === "fill" ? "" : "justify-start";
  return (
    <section
      id={id}
      data-chapter
      aria-label={title}
      className="on-world relative"
      style={{ ...inkVars(inks), height: moving && !last ? "260svh" : undefined, background: live ? undefined : inks.skyLow }}
    >
      {!live && (
        <div className="absolute inset-0 overflow-hidden">
          <StillScene world={WORLDS[book]} kind={kind} className="sticky top-0 h-svh w-full" />
        </div>
      )}
      <div
        data-words
        className={`${moving && !last ? "sticky top-0" : "relative"} flex min-h-svh flex-col px-5 pt-24 pb-6 sm:px-10 sm:pt-32 lg:pr-24 ${place}`}
      >
        {children}
      </div>
    </section>
  );
}

/** Where you are in the story, and a way to skip about in it. */
function ChapterRail({ current, ink }: { current: number; ink: string }) {
  return (
    <nav
      aria-label="Chapters"
      className="fixed right-5 bottom-3 z-30 hidden flex-col items-end transition-colors duration-500 lg:flex"
      style={{ color: ink }}
    >
      <ol className="flex flex-col items-end">
        {CHAPTERS.map((c, i) => (
          <li key={c.id}>
            <a
              href={`#${c.id}`}
              aria-current={current === i ? "step" : undefined}
              className="group flex h-8 items-center gap-3 text-sm"
            >
              <span
                className={`transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 ${current === i ? "sr-only" : "opacity-0"}`}
              >
                {c.title}
              </span>
              <span className={`h-[1.5px] bg-current transition-[width] duration-300 ${current === i ? "w-9" : "w-4 group-hover:w-6"}`} />
            </a>
          </li>
        ))}
      </ol>
      <MotionToggle iconOnly className="mt-1 justify-center" />
    </nav>
  );
}
