import type { RefObject } from "react";

/**
 * Live values the page feeds to the world every frame.
 *
 * Kept in a ref rather than state: scroll, audio levels and hover all change
 * many times a second and none of them should re-render React.
 */
export type Signals = {
  /** Six ridges of section scores, back to front, each scaled 0..1. */
  range: number[][];
  /** The section being read on the range. */
  focus: number;
  /** Which window is speaking, or -1. */
  speaker: number;
  /** neutral, joy, sadness, tension: 0..1. */
  levels: [number, number, number, number];
  /** How brightly the moor's feeling-words burn. */
  glow: number;
  /** Pointer, -1..1 on both axes. */
  pointer: { x: number; y: number };
  /** True when the reader has asked for no movement. */
  still: boolean;
};

export type SignalsRef = RefObject<Signals>;

export const initialSignals = (): Signals => ({
  range: [],
  focus: -10,
  speaker: -1,
  levels: [0.25, 0, 0.12, 0],
  glow: 0,
  pointer: { x: 0, y: 0 },
  still: false,
});
