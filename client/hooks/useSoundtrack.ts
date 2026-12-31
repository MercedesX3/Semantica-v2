"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { NarrativeScoreEngine } from "@/app/audio/NarrativeScoreEngine";
import { StemAudioEngine } from "@/app/audio/StemAudioEngine";
import { STEM_KEYS, voiceLevels, type StemKey } from "@/app/audio/score";
import type { SoundArchetype } from "@/lib/bookMetadata";
import type { ChapterEmotions } from "@/workers/bookML.types";

/** How long a section change takes to cross over, in seconds. */
export const FADE = 2.5;

export type Levels = Record<StemKey, number>;
const ZERO: Levels = { neutral: 0, joy: 0, sadness: 0, tension: 0 };

/** Either engine drives the meters and the crossfade the same way. */
type Engine = StemAudioEngine | NarrativeScoreEngine;

/**
 * Plays the score for one section and crossfades when the section changes.
 *
 * `onLevels` gets the live gains every frame while playing (and once, zeroed,
 * on stop), for visuals that shouldn't re-render React.
 */
export function useSoundtrack(
  row: ChapterEmotions | undefined,
  /** Which recorded stem set to play; null falls back to the generated score. */
  archetype: SoundArchetype | null,
  onLevels?: (levels: Levels | null) => void,
) {
  const engineRef = useRef<Engine | null>(null);
  const [source, setSource] = useState<"stems" | "generated" | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState<Levels>(ZERO);
  const report = useRef(onLevels);
  useEffect(() => {
    report.current = onLevels;
  }, [onLevels]);

  // Follow the section the reader picks. Stopped, there's nothing to cross-fade.
  useEffect(() => {
    if (playing && row) engineRef.current?.updateEmotions(row, FADE);
  }, [playing, row]);

  // Read the real gain values back while playing, so the meters show the
  // cross-fade as it happens rather than snapping to the new target.
  useEffect(() => {
    if (!playing) return undefined;
    let frame = 0;
    const tick = () => {
      const engine = engineRef.current;
      if (engine) {
        const levels = engine.getStemLevels();
        setLive(levels);
        report.current?.(levels);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      report.current?.(null);
    };
  }, [playing]);

  // Leaving the page shouldn't leave an AudioContext running, including one
  // still loading its stems when the reader left.
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      void engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const stop = useCallback(() => {
    engineRef.current?.stop();
    setPlaying(false);
  }, []);

  const toggle = async () => {
    if (!row) return;
    if (playing) {
      stop();
      return;
    }

    setError(null);
    setLoading(true);

    try {
      // Built inside the click so the browser counts it as a gesture and lets
      // the AudioContext start.
      let engine = engineRef.current;
      let kind = source;

      if (!engine) {
        // Recorded stems when this book has an archetype and the CDN has it;
        // the generated score whenever that cannot be had, so a missing or
        // unreachable stem set never leaves the reader in silence.
        if (archetype) {
          const stems = new StemAudioEngine();
          try {
            await stems.init();
            await stems.loadArchetype(archetype);
            engine = stems;
            kind = "stems";
          } catch (err) {
            console.warn(`[soundtrack] no "${archetype}" stems, using the generated score:`, err);
            await stems.dispose();
          }
        }

        if (!engine) {
          const generated = new NarrativeScoreEngine();
          await generated.init();
          engine = generated;
          kind = "generated";
        }

        if (gone.current) {
          await engine.dispose();
          return;
        }
        engineRef.current = engine;
        setSource(kind);
      }

      engine.start(row);
      setPlaying(true);

      // A browser that refuses to start the context makes no sound and raises
      // nothing, which reads as a broken player. Say what it is instead.
      if (!engine.getStatus().audible) {
        setError(
          "Your browser is holding audio muted. On iPhone check the ring/silent switch on the side, then press play again.",
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "The score wouldn't start.");
    } finally {
      setLoading(false);
    }
  };

  // While stopped the meters preview where the mix would sit for this section.
  const levels = playing ? live : row ? voiceLevels(row) : ZERO;
  return { playing, loading, error, source, levels, toggle, stop };
}

/** For the water: the four voices in the order its shader wants them. */
export const toWater = (levels: Levels) =>
  STEM_KEYS.map((k) => levels[k]) as [number, number, number, number];
