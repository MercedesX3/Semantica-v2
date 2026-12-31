"use client";

import { AlertCircle, ChevronDown, Download } from "lucide-react";
import EmotionArc from "@/components/EmotionArc";
import type { BookAnalysisState } from "@/hooks/useBookAnalysis";
import { dominantEmotion } from "@/lib/soundtrack";
import { bookAverages, capitalize, EMOTION_COLOR, percent, ranked } from "@/lib/emotions";
import { EMOTIONS, type ChapterEmotions } from "@/workers/bookML.types";

function download(filename: string, contents: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function saveResults(results: ChapterEmotions[], fileName: string, format: "json" | "csv") {
  const base = `${fileName.replace(/\.pdf$/i, "")}-emotions`;

  if (format === "json") {
    const payload = {
      source: fileName,
      analyzedAt: new Date().toISOString(),
      emotions: EMOTIONS,
      sections: results,
    };
    download(`${base}.json`, JSON.stringify(payload, null, 2), "application/json");
    return;
  }

  const header = ["chapterIndex", "title", "wordCount", "dominant", ...EMOTIONS];
  const escape = (value: string | number) => {
    const text = String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const rows = results.map((row) =>
    [row.chapterIndex, row.title, row.wordCount, dominantEmotion(row), ...EMOTIONS.map((e) => row[e])]
      .map(escape)
      .join(","),
  );
  download(`${base}.csv`, [header.join(","), ...rows].join("\n"), "text/csv");
}

/** "Mostly fear, with sadness close behind", and the six shares. */
export function FeelingSummary({ rows, className = "" }: { rows: ChapterEmotions[]; className?: string }) {
  const order = ranked(bookAverages(rows));
  const [first, second] = order;
  const peak = first.value || 1;
  return (
    <div className={className}>
      <p className="font-display text-[clamp(1.75rem,3vw,2.6rem)] leading-[1.08]">
        Mostly {first.emotion}
        {first.value - second.value < 0.06 ? `, with ${second.emotion} close behind.` : `, well ahead of ${second.emotion}.`}
      </p>
      <ul className="mt-5 grid gap-x-10 gap-y-2.5 sm:grid-cols-2">
        {order.map(({ emotion, value }) => (
          <li key={emotion} className="grid grid-cols-[5rem_1fr_2.75rem] items-center gap-3">
            <span>{capitalize(emotion)}</span>
            <span className="h-[5px]" aria-hidden="true">
              <span className="block h-full" style={{ width: `${(value / peak) * 100}%`, background: EMOTION_COLOR[emotion] }} />
            </span>
            <span className="text-right tabular-nums text-ink-soft">{percent(value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The arc of a whole book, all seven emotions, on one chart. */
export function BookArc({ rows, active, onSelect }: { rows: ChapterEmotions[]; active?: number; onSelect?: (i: number) => void }) {
  return (
    <EmotionArc
      xLabel="Section"
      series={EMOTIONS.map((e) => ({ name: capitalize(e), color: EMOTION_COLOR[e], values: rows.map((row) => row[e]) }))}
      labels={rows.map((row) => row.title)}
      scale="auto"
      toggleable
      initiallyHidden={["Neutral"]}
      selected={active ?? null}
      onSelect={onSelect}
    />
  );
}

/** Every number behind the arc. */
export function SectionTable({ rows }: { rows: ChapterEmotions[] }) {
  return (
    <details className="group">
      <summary className="inline-flex min-h-11 list-none items-center gap-2 hover:underline [&::-webkit-details-marker]:hidden">
        <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
        Every section, in numbers
      </summary>
      <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Section scores">
        <table className="w-full min-w-[46rem] border-collapse text-left tabular-nums">
          <thead>
            <tr className="border-b-[1.5px] border-ink text-sm">
              <th scope="col" className="py-2 pr-4 font-medium">Section</th>
              <th scope="col" className="py-2 pr-4 font-medium">Strongest</th>
              {EMOTIONS.map((e) => (
                <th key={e} scope="col" className="py-2 pr-4 text-right font-medium">{capitalize(e)}</th>
              ))}
              <th scope="col" className="py-2 text-right font-medium">Words</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const top = dominantEmotion(row);
              return (
                <tr key={row.chapterIndex} className="border-b border-rule">
                  <th scope="row" className="py-2 pr-4 font-normal">{row.title}</th>
                  <td className="py-2 pr-4">{capitalize(top)}</td>
                  {EMOTIONS.map((e) => (
                    <td key={e} className={`py-2 pr-4 text-right ${e === top ? "font-semibold" : "text-ink-soft"}`}>{percent(row[e])}</td>
                  ))}
                  <td className="py-2 text-right text-ink-soft">{row.wordCount.toLocaleString()}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}

const STAGE_LABEL = {
  EXTRACTING_TEXT: "Turning the pages",
  INFERENCE: "Reading for feeling",
} as const;

/** Lines on a blank page, written in as the book is read. */
function ReadingProgress({ state }: { state: Extract<BookAnalysisState, { status: "running" }> }) {
  const LINES = 14;
  // Every page is turned but nothing is scored yet: the model is still loading,
  // and a full bar would say the work was over.
  const waiting = state.stage === "EXTRACTING_TEXT" && state.progress >= 100;
  const counting = state.stage !== null && !waiting;
  const done = waiting ? 0 : (state.progress / 100) * LINES;
  return (
    <div>
      <p className="font-display text-3xl leading-tight" aria-live="polite">
        {waiting ? "Getting ready to read" : state.stage ? STAGE_LABEL[state.stage] : "Opening the book"}
      </p>
      <p className="mt-1 text-sm text-ink-soft">{state.message}</p>
      <div
        className="mt-6 space-y-[0.7rem]" role="progressbar" aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={counting ? state.progress : undefined} aria-label="Analysis progress"
      >
        {Array.from({ length: LINES }, (_, i) => (
          <div key={i} className="h-[3px] bg-rule/60" style={{ width: i % 5 === 4 ? "62%" : "100%" }}>
            <div className="h-full origin-left bg-ink transition-transform duration-500" style={{ transform: `scaleX(${Math.min(1, Math.max(0, done - i))})` }} />
          </div>
        ))}
      </div>
      <p className="mt-5 flex justify-between text-sm text-ink-soft">
        <span>You can keep this page open and do something else.</span>
        {counting && <span className="tabular-nums">{state.progress}%</span>}
      </p>
    </div>
  );
}

/** Whatever state an analysis is in: being read, failed, or finished. */
export default function AnalysisPanel({ state, fileName }: { state: BookAnalysisState; fileName: string }) {
  if (state.status === "idle") return null;
  if (state.status === "running") return <ReadingProgress state={state} />;

  if (state.status === "error") {
    const missing = state.error.startsWith("No analysis found");
    return (
      <div className="flex items-start gap-3" role="alert">
        <AlertCircle className={`mt-1 h-5 w-5 flex-none ${missing ? "" : "text-alarm"}`} aria-hidden="true" />
        <div>
          <p className="font-display text-2xl leading-tight">{missing ? "No arc saved under this title." : "The analysis didn’t finish."}</p>
          <p className="mt-1 text-ink-soft">{missing ? "Upload the book to chart it." : state.error}</p>
        </div>
      </div>
    );
  }

  const rows = state.results;
  if (rows.length === 0) return <p>This analysis has no sections in it. Upload the book again to replace it.</p>;
  return (
    <div className="space-y-10">
      <FeelingSummary rows={rows} className="max-w-3xl" />
      <BookArc rows={rows} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <SectionTable rows={rows} />
        <div className="flex flex-wrap gap-3">
          {(["json", "csv"] as const).map((format) => (
            <button key={format} type="button" className="btn btn-line" onClick={() => saveResults(rows, fileName, format)}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Save {format.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
