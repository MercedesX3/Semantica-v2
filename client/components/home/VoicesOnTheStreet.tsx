"use client";

import { useEffect, useState } from "react";
import { Square, Volume2 } from "lucide-react";
import type { SignalsRef } from "@/components/world/signals";
import { BOOKS } from "@/lib/books";
import { VOICES, type Voice } from "@/lib/voices";

/** Six windows across the street. Choose a speaker and theirs lights up. */
export default function VoicesOnTheStreet({ signals, supported, speaking, speak, hush, active, onChange }: {
  signals: SignalsRef; supported: boolean; speaking: string | null;
  speak: (voice: Voice) => void; hush: () => void; active: boolean; onChange: () => void;
}) {
  const [chosen, setChosen] = useState(0);
  const voice = VOICES[chosen];

  useEffect(() => {
    signals.current.speaker = chosen;
    onChange();
  }, [chosen, signals, onChange]);
  useEffect(() => {
    if (!active && speaking) hush();
  }, [active, speaking, hush]);

  return (
    <div className="flex max-w-[34rem] flex-1 flex-col lg:max-w-[min(34rem,42vw)]">
      <h2 className="text-[clamp(2.6rem,5.6vw,5.75rem)]">Beyond the page</h2>
      <p className="mt-3 lg:text-lg">Behind every window, someone is talking. Knock on one.</p>
      <ul className="mt-4 flex flex-wrap gap-x-6">
        {VOICES.map((v, i) => (
          <li key={v.id}>
            <button
              type="button" aria-pressed={i === chosen}
              onClick={() => {
                setChosen(i);
                if (supported) speak(v);
              }}
              className={`min-h-10 border-b-[1.5px] hover:border-current ${i === chosen ? "border-current" : "border-transparent"}`}
            >
              {v.speaker}
            </button>
          </li>
        ))}
      </ul>
      <div className="max-lg:band max-lg:-mx-1 max-lg:mt-auto max-lg:px-4 max-lg:py-4 lg:mt-5">
      <figure>
        <blockquote className="font-display text-[clamp(1.5rem,2.5vw,2.25rem)] leading-[1.15]">&ldquo;{voice.line}&rdquo;</blockquote>
        <figcaption className="mt-3 text-sm">
          {voice.speaker}, {voice.moment}. <cite>{BOOKS.find((b) => b.slug === voice.slug)?.title}</cite>
        </figcaption>
      </figure>
      {supported ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          <button type="button" className="btn" onClick={() => (speaking ? hush() : speak(voice))}>
            {speaking ? <Square className="h-4 w-4 fill-current" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
            {speaking ? "Stop" : "Hear the line"}
          </button>
          <span className="max-w-60 text-sm leading-snug">A first reading, in your device&rsquo;s own voices.</span>
        </div>
      ) : (
        <p className="mt-4 text-sm">This browser can&rsquo;t speak aloud, but the lines are here to read.</p>
      )}
      </div>
    </div>
  );
}
