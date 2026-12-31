import { bookAverages, ranked, percent } from "@/lib/emotions";
import type { Emotion } from "@/workers/bookML.types";
import type { ShelfArcs } from "@/hooks/useShelfArcs";

/**
 * Mood-based recommendations.
 *
 * A mood is a set of weights over the emotions a book was scored for. A book's
 * match is its weighted average, so the ranking can always be explained with
 * the numbers it came from.
 */
export type Mood = {
  id: string;
  /** Completes "I want something ..." */
  label: string;
  weights: Partial<Record<Emotion, number>>;
};

export const MOODS: Mood[] = [
  { id: "warm", label: "warm", weights: { joy: 1, surprise: 0.3, fear: -0.3, sadness: -0.3 } },
  { id: "tense", label: "tense", weights: { fear: 1, anger: 0.4, joy: -0.2 } },
  { id: "sad", label: "aching", weights: { sadness: 1, joy: -0.1 } },
  { id: "strange", label: "unsettling", weights: { disgust: 1, fear: 0.5, joy: -0.4 } },
  { id: "surprising", label: "surprising", weights: { surprise: 1 } },
  { id: "fierce", label: "fierce", weights: { anger: 1, disgust: 0.2 } },
  { id: "calm", label: "even-tempered", weights: { neutral: 1, fear: -0.3, sadness: -0.3 } },
];

export type Match = { slug: string; score: number; reason: string };

/** Best match first. Books without a full analysis can't be placed. */
export function matchMood(mood: Mood, arcs: ShelfArcs): Match[] {
  const lead = (Object.entries(mood.weights) as [Emotion, number][]).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  const books = Object.entries(arcs).map(([slug, rows]) => ({ slug, averages: bookAverages(rows) }));
  const byLead = [...books].sort((a, b) => b.averages[lead] - a.averages[lead]);

  return books
    .map(({ slug, averages }) => {
      const score = (Object.entries(mood.weights) as [Emotion, number][]).reduce(
        (sum, [emotion, weight]) => sum + averages[emotion] * weight,
        0,
      );
      const place = byLead.findIndex((b) => b.slug === slug);
      const share = percent(averages[lead]);
      const name = lead === "neutral" ? "Neutral passages make" : `${lead[0].toUpperCase()}${lead.slice(1)} makes`;
      const reason =
        place === 0
          ? `${name} up ${share} of it, the most of any book here.`
          : `${name} up ${share} of it. Its strongest feeling is ${ranked(averages)[0].emotion}.`;
      return { slug, score, reason };
    })
    .sort((a, b) => b.score - a.score);
}
