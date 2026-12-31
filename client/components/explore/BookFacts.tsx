import type { BookMetadata } from "@/lib/bookMetadata";

/**
 * The book's description and publishing facts, with a New York Times line for
 * anything currently charting.
 *
 * The description comes from Google Books, the only source here that has one.
 * `fallbackSummary`, our own copy in lib/books.ts, shows until the lookup lands
 * and stays if the lookup has nothing better. The lookup itself belongs to
 * BookExperience, because the soundtrack needs the same response.
 */

/** Below this, a "description" is a stub like "A novel." and not worth showing. */
const MIN_USEFUL_DESCRIPTION = 120;

/** Google's blurbs run long and wander; a few sentences is the useful part. */
const MAX_DESCRIPTION = 420;

function toBlurb(text: string): string {
  if (text.length <= MAX_DESCRIPTION) return text;
  const cut = text.slice(0, MAX_DESCRIPTION);
  // Prefer ending on a sentence; fall back to a word so it never breaks mid-word.
  const sentenceEnd = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  if (sentenceEnd > MAX_DESCRIPTION * 0.5) return cut.slice(0, sentenceEnd + 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

export default function BookFacts({ data, fallbackSummary }: {
  /** Null until the lookup lands, or if it failed. */
  data: BookMetadata | null;
  fallbackSummary: string;
}) {
  const details = data?.details;
  const nyt = data?.nyt;
  // A response cached by the browser before this shape existed still arrives
  // here, so never assume a field is present.
  const sources = details?.sources ?? [];
  const description =
    details && details.description.length >= MIN_USEFUL_DESCRIPTION ? toBlurb(details.description) : fallbackSummary;

  const facts = [
    details?.firstPublishYear ? `First published ${details.firstPublishYear}` : null,
    details?.publisher || null,
    details?.pageCount ? `${details.pageCount} pages` : null,
  ].filter(Boolean) as string[];

  return (
    <div>
      <p className="text-[clamp(1.125rem,1.5vw,1.3rem)] leading-relaxed">{description}</p>
      {nyt && (
        <p className="mt-4 border-l-0 font-medium">
          New York Times bestseller: number {nyt.rank} in {nyt.listName}, {nyt.weeksOnList}{" "}
          {nyt.weeksOnList === 1 ? "week" : "weeks"} on the list
        </p>
      )}
      {facts.length > 0 && (
        <p className="mt-4 text-sm text-ink-soft">
          {facts.join(", ")}
          {sources.length > 0 && <>. From {sources.map((s) => (s === "google" ? "Google Books" : "Open Library")).join(" and ")}</>}.
        </p>
      )}
    </div>
  );
}
