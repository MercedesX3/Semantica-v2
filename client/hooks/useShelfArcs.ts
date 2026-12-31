"use client";

import { useEffect, useState } from "react";
import { fetchAnalytics, toChapterEmotions } from "@/lib/api";
import { ARC_SNAPSHOT } from "@/lib/arcSnapshot";
import { BOOKS } from "@/lib/books";
import { isFullAnalysis } from "@/lib/emotions";
import type { ChapterEmotions } from "@/workers/bookML.types";

export type ShelfArcs = Record<string, ChapterEmotions[]>;

let cached: ShelfArcs | null = null;
let pending: Promise<ShelfArcs> | null = null;

/**
 * Asked once per visit, one book at a time: the API is throttled, and a burst
 * of seven requests per visitor would use it up. Books it can't answer for keep
 * their snapshot.
 */
async function load() {
  const found: ShelfArcs = { ...ARC_SNAPSHOT };
  for (const book of BOOKS) {
    try {
      const rows = (await fetchAnalytics(book.bookId)).chapters.map(toChapterEmotions);
      if (isFullAnalysis(rows)) found[book.slug] = rows;
    } catch {
      // Not analysed yet, or unreachable.
    }
  }
  cached = found;
  return found;
}
const refresh = () => (pending ??= load());

/** Section scores for every shelf book that has a full analysis, by slug. */
export function useShelfArcs(): ShelfArcs {
  const [arcs, setArcs] = useState<ShelfArcs>(() => cached ?? ARC_SNAPSHOT);
  useEffect(() => {
    let live = true;
    void refresh().then((next) => live && setArcs(next));
    return () => {
      live = false;
    };
  }, []);
  return arcs;
}
