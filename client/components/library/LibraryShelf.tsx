"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import WorldHeader from "@/components/WorldHeader";
import { createBookId, fetchAnalytics } from "@/lib/api";
import { BOOKS } from "@/lib/books";
import { keepBook, releaseBook, useLibrary, type LibraryBook } from "@/lib/library";
import { HOUSE_WORLD, worldFor } from "@/lib/worlds";

const hrefOf = (b: LibraryBook) => (b.slug ? `/explore/${b.slug}` : `/analysis/${encodeURIComponent(b.bookId)}`);
const when = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

/** Brings an earlier upload back by title; the title is what its id is made from. */
function FindByTitle() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const find = async (event: React.FormEvent) => {
    event.preventDefault();
    const bookId = createBookId(title.trim());
    setBusy(true);
    setProblem(null);
    try {
      const { metadata } = await fetchAnalytics(bookId);
      const shelf = BOOKS.find((b) => b.bookId === bookId);
      const book = {
        bookId, title: shelf?.title ?? metadata!.title, author: shelf?.author ?? metadata!.author,
        source: shelf ? ("shelf" as const) : ("upload" as const), slug: shelf?.slug,
      };
      keepBook(book);
      router.push(shelf ? `/explore/${shelf.slug}` : `/analysis/${encodeURIComponent(bookId)}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setProblem(
        message.startsWith("No analysis found")
          ? `Nothing is saved under “${title.trim()}”. Titles have to match the one it was saved with.`
          : `Couldn’t look that up. ${message}`,
      );
      setBusy(false);
    }
  };

  return (
    <form onSubmit={find} className="max-w-xl">
      <label htmlFor="find-title" className="font-display text-2xl">Uploaded something before?</label>
      <p className="mt-1 text-ink-soft">Your library is kept on this device. To bring back a book from elsewhere, give its title.</p>
      <div className="mt-3 flex items-end gap-4">
        <input id="find-title" className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" maxLength={200} required aria-describedby={problem ? "find-problem" : undefined} />
        <button type="submit" className="btn" disabled={busy || !title.trim()}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Find it
        </button>
      </div>
      {problem && <p id="find-problem" role="alert" className="mt-3 text-alarm">{problem}</p>}
    </form>
  );
}

export default function LibraryShelf() {
  const books = useLibrary();
  const latest = books?.find((b) => b.slug);
  const world = latest?.slug ? worldFor(latest.slug) : HOUSE_WORLD;

  return (
    <main id="main" className="paper flex-1">
      <WorldHeader world={world} className="h-[46svh] min-h-[20rem]">
        <h1 className="text-[clamp(2.75rem,8vw,7rem)]">Your library</h1>
      </WorldHeader>

      <div className="mx-auto max-w-[92rem] px-5 py-12 sm:px-10 sm:py-16">
        {books === null ? (
          <div className="min-h-40" aria-busy="true" />
        ) : books.length === 0 ? (
          <div className="py-4">
            <p className="max-w-[24ch] font-display text-[clamp(1.75rem,3vw,2.6rem)] leading-[1.08]">The shelf is empty, for now.</p>
            <p className="mt-3 max-w-[56ch] text-ink-soft">Books you upload are kept here automatically. You can keep any book from the shelf, too.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/explore" className="btn">Explore the shelf</Link>
              <Link href="/upload" className="btn btn-line">Upload a book</Link>
            </div>
          </div>
        ) : (
          <ul className="border-t-[1.5px] border-ink">
            {books.map((b) => (
              <li key={b.bookId} className="group grid items-baseline gap-x-8 border-b border-rule py-5 sm:grid-cols-[minmax(0,1fr)_auto]">
                <Link href={hrefOf(b)} className="block min-w-0">
                  <span className="font-display text-[clamp(1.6rem,3.2vw,2.75rem)] leading-tight break-words group-hover:italic">{b.title}</span>
                  <span className="block text-ink-soft">{b.author === "Unknown" ? "Author not given" : b.author}</span>
                </Link>
                <p className="flex items-baseline gap-6 text-sm text-ink-soft">
                  <span>{b.source === "upload" ? "Uploaded" : "Kept"} {when(b.addedAt)}</span>
                  <button type="button" className="link min-h-11 text-ink" onClick={() => releaseBook(b.bookId)} aria-label={`Remove ${b.title} from your library`}>
                    Remove
                  </button>
                </p>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-16"><FindByTitle /></div>
      </div>
    </main>
  );
}
