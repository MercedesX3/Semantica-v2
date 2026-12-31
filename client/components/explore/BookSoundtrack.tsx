"use client";

import { AlertCircle, ChevronDown, Loader2, Pause, Play } from "lucide-react";
import { STEM_KEYS, type StemKey } from "@/app/audio/score";
import { FADE, useSoundtrack, type Levels } from "@/hooks/useSoundtrack";
import type { SoundArchetype } from "@/lib/bookMetadata";
import { capitalize, EMOTION_COLOR } from "@/lib/emotions";
import { dominantEmotion, sectionHighlights } from "@/lib/soundtrack";
import type { ChapterEmotions } from "@/workers/bookML.types";

/** Each voice borrows the colour of the emotion it stands for. */
const VOICE_COLOR: Record<StemKey, string> = {
  neutral: EMOTION_COLOR.neutral,
  joy: EMOTION_COLOR.joy,
  sadness: EMOTION_COLOR.sadness,
  tension: EMOTION_COLOR.fear,
};

const PALETTE_NAME: Record<SoundArchetype, string> = {
  historical: "period",
  scifi: "science-fiction",
  contemporary: "contemporary",
  thriller: "thriller",
};

/** The player under the arc. Both read and set the same selected section. */
export default function BookSoundtrack({ rows, active, onSelect, archetype, onLevels }: {
  rows: ChapterEmotions[];
  /** Index into `rows`, matching the chart's selection. */
  active: number;
  onSelect: (index: number) => void;
  /** Which recorded stem set to play; null falls back to the generated score. */
  archetype: SoundArchetype | null;
  onLevels?: (levels: Levels | null) => void;
}) {
  const row = rows[active];
  const { playing, loading, error, source, levels, toggle } = useSoundtrack(row, archetype, onLevels);
  if (!row) return null;

  const highlights = sectionHighlights(rows);
  const badge = highlights.get(active);

  return (
    <div>
      <div className="grid items-center gap-x-10 gap-y-5 border-y-[1.5px] border-ink py-5 lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.1fr)]">
        <button
          type="button" onClick={toggle} disabled={loading}
          aria-label={playing ? "Pause the soundtrack" : "Play the soundtrack"}
          className="btn h-[4.5rem] w-[4.5rem] !rounded-full !p-0"
        >
          {loading ? <Loader2 className="h-7 w-7 animate-spin" /> : playing ? <Pause className="h-7 w-7" /> : <Play className="ml-1 h-7 w-7" />}
        </button>

        <div>
          <p className="font-display text-[1.75rem] leading-tight">
            {row.title}
            {badge && <span className="italic">, {badge.label.toLowerCase()}</span>}
          </p>
          <p className="text-ink-soft">
            {capitalize(dominantEmotion(row))} is strongest, over {row.wordCount.toLocaleString()} words.
          </p>
          <p className="text-sm text-ink-soft" aria-live="polite">
            {loading
              ? "Tuning the score…"
              : playing
                ? source === "stems" && archetype
                  ? `Playing the ${PALETTE_NAME[archetype]} recordings`
                  : "Playing a score generated in your browser"
                : "Stopped. The bars show how this section would be mixed."}
          </p>
        </div>

        <ul className="grid grid-cols-2 gap-x-8 gap-y-3" aria-label="Mix of the four voices">
          {STEM_KEYS.map((key) => (
            <li key={key}>
              <span className="flex justify-between text-sm">
                <span>{capitalize(key)}</span>
                <span className="tabular-nums text-ink-soft">{Math.round(levels[key] * 100)}%</span>
              </span>
              <span className="mt-1 block h-[5px] bg-rule/50" aria-hidden="true">
                <span
                  className={`block h-full origin-left ${playing ? "" : "transition-transform duration-700"}`}
                  style={{ transform: `scaleX(${levels[key]})`, background: VOICE_COLOR[key] }}
                />
              </span>
            </li>
          ))}
        </ul>
      </div>

      {error && (
        <p className="mt-3 flex items-start gap-2 text-alarm" role="alert">
          <AlertCircle className="mt-1 h-4 w-4 flex-none" aria-hidden="true" />
          {error}
        </p>
      )}

      {/* The section track, and the keyboard's way to change section. */}
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2" role="group" aria-label="Sections">
        <div className="flex flex-wrap gap-1">
          {rows.map((section, i) => {
            const mark = highlights.get(i);
            return (
              <button
                key={section.chapterIndex} type="button" onClick={() => onSelect(i)} aria-pressed={i === active}
                aria-label={`${section.title}${mark ? `, ${mark.label.toLowerCase()}` : ""}`}
                className={`h-11 min-w-11 rounded-[2px] px-2 tabular-nums transition-colors ${i === active ? "bg-ink text-paper" : "hover:bg-paper-deep"} ${mark ? "underline decoration-2 underline-offset-4" : ""}`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <p className="text-sm text-ink-soft">Underlined sections are where joy, sadness and tension each peak.</p>
      </div>

      <details className="group mt-2">
        <summary className="inline-flex min-h-11 list-none items-center gap-2 hover:underline [&::-webkit-details-marker]:hidden">
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
          How the music is made
        </summary>
        <div className="mt-2 max-w-[66ch] space-y-3">
          <p>
            Each kind of book has its own set of four recordings: a neutral bed, a joyful layer, a sad one and a tense
            one, composed with ElevenLabs in one key and tempo so they can sound together.
            {archetype && <> This book uses the {PALETTE_NAME[archetype]} set.</>}
          </p>
          <p>
            The scores read out of the text set how loud each layer is. Moving between sections crosses the mix over{" "}
            {FADE} seconds, so the music turns with the story. If the recordings can&rsquo;t be reached, your browser
            plays a generated score from the same numbers.
          </p>
        </div>
      </details>
    </div>
  );
}
