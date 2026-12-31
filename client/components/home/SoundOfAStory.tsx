"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Loader2, Pause, Play } from "lucide-react";
import type { SignalsRef } from "@/components/world/signals";
import { STEM_KEYS } from "@/app/audio/score";
import { toWater, useSoundtrack, type Levels } from "@/hooks/useSoundtrack";
import { ARC_SNAPSHOT } from "@/lib/arcSnapshot";
import { capitalize } from "@/lib/emotions";

/** Four real sections, chosen because their scores sit furthest apart. */
const MOMENTS = [
  { label: "A light hour", from: "Pride and Prejudice, section 3", row: ARC_SNAPSHOT["pride-and-prejudice"][2] },
  { label: "A heavy one", from: "Frankenstein, section 4", row: ARC_SNAPSHOT.frankenstein[3] },
  { label: "Something coming", from: "The War of the Worlds, section 4", row: ARC_SNAPSHOT["the-war-of-the-worlds"][3] },
  { label: "Quiet water", from: "The Thirty-Nine Steps, section 10", row: ARC_SNAPSHOT["the-thirty-nine-steps"][9] },
];

/** Asleep, the bay still moves a little. */
const RESTING: [number, number, number, number] = [0.25, 0, 0.12, 0];

/** The soundtrack, played on the bay. The water's motion is the live mix. */
export default function SoundOfAStory({ signals, active, onChange }: {
  signals: SignalsRef; active: boolean; onChange: () => void;
}) {
  const [moment, setMoment] = useState(0);
  const onLevels = useCallback(
    (levels: Levels | null) => {
      signals.current.levels = levels ? toWater(levels) : RESTING;
    },
    [signals],
  );
  const { playing, loading, error, levels, toggle, stop } = useSoundtrack(MOMENTS[moment].row, "contemporary", onLevels);

  // Walking on to the next chapter shouldn't leave this one playing.
  useEffect(() => {
    if (!active && playing) stop();
  }, [active, playing, stop]);
  useEffect(onChange, [moment, onChange]);

  return (
    <div className="grid flex-1 content-between gap-x-16 gap-y-6 lg:flex-none lg:content-start lg:gap-y-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="max-w-xl">
        <h2 className="text-[clamp(2.6rem,5.6vw,5.75rem)]">The sound of a story</h2>
        <p className="mt-4 lg:mt-5 lg:text-lg">
          Four recorded voices share one key: neutral, joy, sadness, tension. The scores of the section you&rsquo;re
          reading set how loud each one is, so the music turns when the book does.
        </p>
      </div>
      <div className="max-w-md max-lg:band max-lg:-mx-1 max-lg:px-4 max-lg:py-4 lg:pt-4">
        <div className="flex items-center gap-5">
          <button
            type="button" onClick={toggle} disabled={loading} className="btn h-16 w-16 flex-none !rounded-full !p-0"
            aria-label={playing ? "Pause the music" : "Play the music"}
          >
            {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : playing ? <Pause className="h-6 w-6" /> : <Play className="ml-1 h-6 w-6" />}
          </button>
          <p aria-live="polite">
            <span className="font-display text-2xl leading-tight">
              {loading ? "Tuning…" : playing ? "The water is moving to it" : "Play, and watch the water"}
            </span>
            <span className="block text-sm italic">{MOMENTS[moment].from}</span>
          </p>
        </div>
        {error && (
          <p role="alert" className="mt-3 flex gap-2 text-sm">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-none" aria-hidden="true" /> {error}
          </p>
        )}
        <div role="radiogroup" aria-label="Passage to score" className="mt-4 flex flex-wrap gap-x-6 lg:mt-5">
          {MOMENTS.map((m, i) => (
            <label key={m.label} className="cursor-pointer py-1.5">
              <input type="radio" name="moment" className="peer sr-only" checked={i === moment} onChange={() => setMoment(i)} />
              <span className="border-b-[1.5px] border-transparent pb-0.5 peer-checked:border-current peer-hover:border-current peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4">
                {m.label}
              </span>
            </label>
          ))}
        </div>
        <ul className="mt-4 grid grid-cols-4 gap-4 text-sm" aria-label="Mix">
          {STEM_KEYS.map((k) => (
            <li key={k}>
              <span className="block h-[3px] origin-left bg-current" style={{ transform: `scaleX(${Math.max(0.02, levels[k])})`, opacity: playing ? 1 : 0.6 }} />
              <span className="mt-1.5 block">{capitalize(k)}</span>
              <span className="sr-only">{Math.round(levels[k] * 100)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
