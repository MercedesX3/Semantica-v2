"use client";

import { useSyncExternalStore } from "react";

/**
 * How much of the world this device and this reader want.
 *
 * - `full`: WebGL, moving.
 * - `calm`: WebGL, but nothing moves by itself and scrolling doesn't travel.
 * - `print`: no WebGL; the SVG stills stand in.
 */
export type RenderMode = "pending" | "full" | "calm" | "print";

const KEY = "semantica:motion";
const listeners = new Set<() => void>();
let slow = false;
let capable: boolean | null = null;

function canRender() {
  if (capable !== null) return capable;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return (capable = false);
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    capable = gl !== null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    capable = false;
  }
  return capable;
}

const query = () => window.matchMedia("(prefers-reduced-motion: reduce)");

function stored(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function snapshot(): RenderMode {
  if (slow || !canRender()) return "print";
  const choice = stored();
  if (choice === "paused") return "calm";
  if (choice === "playing") return "full";
  return query().matches ? "calm" : "full";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const mq = query();
  mq.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    mq.removeEventListener("change", listener);
  };
}

const emit = () => listeners.forEach((l) => l());

export const useRenderMode = () => useSyncExternalStore<RenderMode>(subscribe, snapshot, () => "pending");

/** The reader's own switch; it outranks the system setting. */
export function setMotion(playing: boolean) {
  try {
    localStorage.setItem(KEY, playing ? "playing" : "paused");
  } catch {
    // Private browsing: the choice lasts as long as nothing asks again.
  }
  emit();
}

/** Called when frames stay slow even at the lowest resolution. */
export function giveUpOnWebGL() {
  slow = true;
  emit();
}
