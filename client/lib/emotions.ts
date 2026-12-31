import { EMOTIONS, type ChapterEmotions, type Emotion } from "@/workers/bookML.types";

/**
 * One ink per emotion, the same everywhere. Checked for colour-vision
 * separation on the paper stock; joy and neutral are light, so charts pair them
 * with labels and a table.
 */
export const EMOTION_COLOR: Record<Emotion, string> = {
  joy: "#BF7E00",
  sadness: "#2A6FB0",
  anger: "#C2272D",
  fear: "#7048A8",
  surprise: "#D0608F",
  disgust: "#4E8A2E",
  neutral: "#7C877F",
};

/** Everything but neutral, which is the largest score nearly everywhere. */
export const FELT = EMOTIONS.filter((e) => e !== "neutral") as Exclude<Emotion, "neutral">[];

export const capitalize = (word: string) => word[0].toUpperCase() + word.slice(1);

export const percent = (v: number) => `${Math.round(v * 100)}%`;

/** Each emotion's share of the whole book, weighted by section length. */
export function bookAverages(rows: ChapterEmotions[]) {
  const words = rows.reduce((sum, r) => sum + (r.wordCount || 1), 0) || 1;
  return Object.fromEntries(
    EMOTIONS.map((e) => [e, rows.reduce((sum, r) => sum + r[e] * (r.wordCount || 1), 0) / words]),
  ) as Record<Emotion, number>;
}

/** Strongest first, neutral left out. */
export const ranked = (scores: Record<Emotion, number>) =>
  FELT.map((emotion) => ({ emotion, value: scores[emotion] })).sort((a, b) => b.value - a.value);

/**
 * Real pipeline output scores all seven emotions as shares of one. Early
 * hand-entered records don't, and comparing books against them would mislead.
 */
export const isFullAnalysis = (rows: ChapterEmotions[]) =>
  rows.length > 2 && rows.every((r) => EMOTIONS.reduce((sum, e) => sum + r[e], 0) > 0.9);
