"use client";

import { Pause, Play } from "lucide-react";
import { setMotion, useRenderMode } from "./useRenderMode";

/** Lets anyone still the world, whatever their system setting says. */
export default function MotionToggle({ className = "", iconOnly = false }: { className?: string; iconOnly?: boolean }) {
  const mode = useRenderMode();
  if (mode === "pending" || mode === "print") return null;
  const moving = mode === "full";
  const Icon = moving ? Pause : Play;
  return (
    <button type="button" onClick={() => setMotion(!moving)} title={iconOnly ? (moving ? "Pause motion" : "Play motion") : undefined} className={`inline-flex min-h-11 min-w-9 items-center gap-2 text-sm ${className}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span className={iconOnly ? "sr-only" : undefined}>{moving ? "Pause motion" : "Play motion"}</span>
    </button>
  );
}
