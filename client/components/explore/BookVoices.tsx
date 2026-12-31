"use client";

import { useEffect } from "react";
import { Square, Volume2 } from "lucide-react";
import type { SignalsRef } from "@/components/world/signals";
import { useSpeaker } from "@/hooks/useSpeaker";
import { VOICES, voicesFor } from "@/lib/voices";

/** The book's characters, read aloud by the device. */
export default function BookVoices({ slug, signals }: { slug: string; signals: SignalsRef }) {
  const { supported, speaking, speak, hush } = useSpeaker();
  const voices = voicesFor(slug);
  useEffect(() => {
    signals.current.speaker = speaking ? VOICES.findIndex((v) => v.id === speaking) : -1;
  }, [speaking, signals]);
  if (voices.length === 0) return null;

  return (
    <section aria-labelledby="voices-title">
      <h2 id="voices-title" className="text-[clamp(2rem,4vw,3.25rem)]">
        {voices.length > 1 ? "Hear them speak" : "Hear the opening"}
      </h2>
      <ul className="mt-6 grid gap-x-16 gap-y-10 lg:grid-cols-2">
        {voices.map((voice) => {
          const on = speaking === voice.id;
          return (
            <li key={voice.id}>
              <blockquote className="font-display text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.18]">&ldquo;{voice.line}&rdquo;</blockquote>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
                {supported && (
                  <button type="button" className={`btn ${on ? "" : "btn-line"}`} onClick={() => (on ? hush() : speak(voice))}>
                    {on ? <Square className="h-4 w-4 fill-current" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
                    {on ? "Stop" : `Hear ${voice.speaker.replace(/^The /, "the ")}`}
                  </button>
                )}
                <span className="text-ink-soft">{voice.speaker}, {voice.moment}</span>
              </div>
            </li>
          );
        })}
      </ul>
      {supported && <p className="mt-6 text-sm text-ink-soft">First readings, in your device&rsquo;s own voices.</p>}
    </section>
  );
}
