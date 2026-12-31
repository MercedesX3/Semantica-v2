"use client";

import Link from "next/link";
import AnalysisPanel from "@/components/analysis/AnalysisPanel";
import WorldHeader from "@/components/WorldHeader";
import { useStoredAnalysis } from "@/hooks/useStoredAnalysis";
import { BOOKS } from "@/lib/books";
import { HOUSE_WORLD, worldFor } from "@/lib/worlds";

/** "the-thirty-nine-steps" → "The thirty nine steps", until the real title loads. */
const fromId = (id: string) => {
  const words = id.replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export default function StoredAnalysisView({ bookId }: { bookId: string }) {
  const { state, title } = useStoredAnalysis(bookId);
  const shelf = BOOKS.find((b) => b.bookId === bookId);
  const name = shelf?.title || title || fromId(bookId);

  return (
    <main id="main" className="paper flex-1">
      <WorldHeader world={shelf ? worldFor(shelf.slug) : HOUSE_WORLD} className="h-[52svh] min-h-[23rem]">
        <h1 className="max-w-[16ch] text-[clamp(2.75rem,7vw,6.5rem)] leading-[0.94] break-words">{name}</h1>
      </WorldHeader>
      <div className="mx-auto max-w-[92rem] px-5 py-14 sm:px-10 sm:py-20">
        <AnalysisPanel state={state} fileName={name} />
        <p className="mt-14 flex flex-wrap gap-x-8 gap-y-2">
          {shelf && <Link href={`/explore/${shelf.slug}`} className="link">Open its full page, with the soundtrack</Link>}
          <Link href="/library" className="link">Your library</Link>
          <Link href="/upload" className="link">Upload a book</Link>
        </p>
      </div>
    </main>
  );
}
