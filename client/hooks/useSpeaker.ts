"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { Voice } from "@/lib/voices";

const LOW = /daniel|arthur|george|ryan|thomas|oliver|guy|david|mark|alex|fred|aaron|male/i;
const HIGH = /kate|serena|martha|stephanie|samantha|hazel|susan|sonia|libby|zira|karen|moira|female/i;

/** The closest voice the device has: accent first, then register. */
function cast(voice: Voice) {
  const english = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
  const wanted = voice.register === "low" ? LOW : HIGH;
  const unwanted = voice.register === "low" ? HIGH : LOW;
  const score = (v: SpeechSynthesisVoice) =>
    (v.lang.replace("_", "-") === voice.accent ? 4 : 0) +
    (wanted.test(v.name) && !(voice.register === "low" && /female/i.test(v.name)) ? 3 : 0) -
    (unwanted.test(v.name) ? 2 : 0) +
    (/enhanced|premium|natural|neural/i.test(v.name) ? 1 : 0);
  return english.sort((a, b) => score(b) - score(a))[0] ?? null;
}

const never = () => () => {};
const has = () => "speechSynthesis" in window;

/**
 * Speaks a character's line with the device's own voices.
 *
 * Nothing is generated or downloaded. When Semantica has recorded voices, this
 * hook is the only thing that needs to change.
 */
export function useSpeaker() {
  const supported = useSyncExternalStore(never, has, () => true);
  const [speaking, setSpeaking] = useState<string | null>(null);

  useEffect(() => {
    if (!has()) return undefined;
    // Chrome loads its voice list on first request; ask early.
    window.speechSynthesis.getVoices();
    return () => window.speechSynthesis.cancel();
  }, []);

  const speak = useCallback((voice: Voice) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(voice.line);
    const actor = cast(voice);
    if (actor) utterance.voice = actor;
    utterance.lang = actor?.lang ?? voice.accent;
    utterance.pitch = voice.pitch;
    utterance.rate = voice.rate;
    const done = () => setSpeaking((now) => (now === voice.id ? null : now));
    utterance.onend = done;
    utterance.onerror = done;
    setSpeaking(voice.id);
    window.speechSynthesis.speak(utterance);
  }, []);

  const hush = useCallback(() => {
    window.speechSynthesis.cancel();
    setSpeaking(null);
  }, []);

  return { supported, speaking, speak, hush };
}
