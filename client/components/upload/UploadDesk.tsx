"use client";

import { useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import AnalysisPanel from "@/components/analysis/AnalysisPanel";
import AnalysisSaveStatus from "@/components/upload/AnalysisSaveStatus";
import WorldBackdrop from "@/components/world/WorldBackdrop";
import { useNavInk } from "@/components/world/useNavInk";
import { useBookAnalysis } from "@/hooks/useBookAnalysis";
import { HOUSE_WORLD, inkVars } from "@/lib/worlds";

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return "0 bytes";
  const units = ["bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${Math.round((bytes / 1024 ** i) * 10) / 10} ${units[i]}`;
};

const isPdf = (file: File) => file.type === "application/pdf" || (!file.type && /\.pdf$/i.test(file.name));

/**
 * An open book on the hillside. The left page explains; the right page is blank
 * until a PDF lands on it, then fills with lines as the book is read.
 */
export default function UploadDesk() {
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const { state, start, reset } = useBookAnalysis();
  const running = state.status === "running";
  const complete = state.status === "complete";
  useNavInk(HOUSE_WORLD.inks.text);

  const take = (next: File | undefined) => {
    if (!next || running) return;
    if (!isPdf(next)) {
      setProblem(`“${next.name}” isn’t a PDF. Export or print the book to PDF and try again.`);
      return;
    }
    setProblem(null);
    reset();
    setFile(next);
  };

  return (
    <main id="main" className="paper flex-1">
      <div className="relative pb-16 sm:pb-24" style={inkVars(HOUSE_WORLD.inks)}>
        <div className="absolute inset-x-0 top-0 h-[78svh] min-h-[36rem]">
          <WorldBackdrop world={HOUSE_WORLD} />
        </div>
        <div className="relative px-5 pt-24 sm:px-10 sm:pt-28">
          <h1 className="text-[clamp(2.6rem,6vw,6rem)]">Bring your own book</h1>

          <div className="mx-auto mt-8 grid max-w-[76rem] rounded-[3px] bg-paper-lift shadow-[0_30px_60px_-20px_rgb(8_26_23/0.6)] sm:mt-12 lg:grid-cols-2">
            {/* Left page */}
            <section className="px-6 py-8 sm:px-12 sm:py-12 lg:bg-[linear-gradient(to_left,rgb(16_35_31/0.16),transparent_9%)]">
              <p className="font-display text-[clamp(1.5rem,2.2vw,2rem)] leading-[1.2]">
                Any PDF you own can have an arc. Semantica splits it into sections, reads each one for feeling, and charts
                the whole.
              </p>
              <h2 className="mt-8 text-2xl">Your copy stays yours</h2>
              <p className="mt-2">
                The PDF is read here, in your browser. It is never uploaded, and no text from it is sent or stored.
                When the reading is done, only the title and the emotion scores are saved to Semantica.
              </p>
              <p className="mt-4 text-ink-soft">
                The first book takes longer, while your browser fetches the reading model. After that it is kept.
              </p>
            </section>

            {/* Right page */}
            <section
              aria-label="Your book"
              className={`flex min-h-[20rem] flex-col justify-center border-b border-rule px-6 max-lg:order-first py-8 transition-colors duration-200 sm:px-12 sm:py-12 lg:min-h-[26rem] lg:border-b-0 lg:bg-[linear-gradient(to_right,rgb(16_35_31/0.16),transparent_9%)] ${over ? "bg-paper-deep" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                if (!running) setOver(true);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setOver(false);
                take(e.dataTransfer.files[0]);
              }}
            >
              <input
                ref={picker} id="file-input" type="file" accept=".pdf,application/pdf" className="sr-only" tabIndex={-1}
                aria-label="Choose a PDF"
                onChange={(e) => {
                  take(e.target.files?.[0]);
                  // So picking the same file twice still counts as a change.
                  e.target.value = "";
                }}
              />

              {running ? (
                <AnalysisPanel state={state} fileName={file?.name ?? "book.pdf"} />
              ) : complete ? (
                <div>
                  <p className="font-display text-3xl leading-tight">Finished. Here is how it feels.</p>
                  <p className="mt-2 text-ink-soft break-words">{file?.name}</p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <a href="#arc" className="btn">See the arc</a>
                    <button type="button" className="btn btn-line" onClick={() => picker.current?.click()}>Read another</button>
                  </div>
                </div>
              ) : file ? (
                <div>
                  <p className="font-display text-[clamp(1.75rem,2.6vw,2.4rem)] leading-tight break-words">{file.name.replace(/\.pdf$/i, "")}</p>
                  <p className="mt-2 text-ink-soft">
                    {formatFileSize(file.size)}, last changed{" "}
                    {new Date(file.lastModified).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                  </p>
                  {state.status === "error" && (
                    <div className="mt-5"><AnalysisPanel state={state} fileName={file.name} /></div>
                  )}
                  <div className="mt-7 flex flex-wrap gap-3">
                    <button type="button" className="btn" onClick={() => void start(file)}>
                      {state.status === "error" ? "Try again" : "Start reading"}
                    </button>
                    <button type="button" className="btn btn-line" onClick={() => picker.current?.click()}>Choose another</button>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="font-display text-[clamp(1.9rem,3vw,2.75rem)] leading-[1.05]">
                    {over ? "Let go." : <>This page is blank.<br />Drop a PDF on it.</>}
                  </p>
                  <button type="button" className="btn mt-6" onClick={() => picker.current?.click()}>Choose a PDF</button>
                </div>
              )}

              {problem && (
                <p className="mt-5 flex items-start gap-2 text-alarm" role="alert">
                  <AlertCircle className="mt-1 h-4 w-4 flex-none" aria-hidden="true" /> {problem}
                </p>
              )}
            </section>
          </div>
        </div>
      </div>

      {complete && (
        <section id="arc" className="mx-auto max-w-[92rem] scroll-mt-8 px-5 pb-24 sm:px-10" aria-label="The arc">
          <AnalysisSaveStatus results={state.results} fileName={file?.name ?? "book.pdf"} />
          <div className="mt-12">
            <AnalysisPanel state={state} fileName={file?.name ?? "book.pdf"} />
          </div>
        </section>
      )}
    </main>
  );
}
