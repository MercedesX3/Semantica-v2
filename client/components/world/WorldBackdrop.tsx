"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { World } from "@/lib/worlds";
import { initialSignals, type SignalsRef } from "./signals";
import StillScene from "./StillScene";
import { useRenderMode } from "./useRenderMode";

const Vignette = dynamic(() => import("./Vignette"), { ssr: false });

/** Fills its (positioned) parent with a book's world. */
export default function WorldBackdrop({ world, signals, tilt = 4.5, aside = false, className = "" }: {
  world: World;
  /** How far the camera looks up, to clear sky for whatever is set over it. */
  tilt?: number;
  /** Put the sun or moon out to the right, clear of a wide title. */
  aside?: boolean;
  signals?: SignalsRef; className?: string;
}) {
  const mode = useRenderMode();
  const own = useRef(initialSignals());
  const live = signals ?? own;
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [near, setNear] = useState(true);
  const gl = mode === "full" || mode === "calm";

  useEffect(() => {
    live.current.still = mode === "calm";
  }, [mode, live]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      live.current.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      live.current.pointer.y = 1 - (e.clientY / window.innerHeight) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [live]);

  // Scrolled past, the world shouldn't keep the GPU busy.
  useEffect(() => {
    if (!box.current) return undefined;
    const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "120px" });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className={`absolute inset-0 overflow-hidden ${className}`} style={{ background: world.inks.skyLow }}>
      {!(gl && ready && near) && <StillScene world={world} className="absolute inset-0 h-full w-full" />}
      {gl && near && (
        <div className="absolute inset-0 transition-opacity duration-700" style={{ opacity: ready ? 1 : 0 }}>
          <Vignette world={world} tilt={tilt} aside={aside} signals={live} still={mode === "calm"} onReady={() => setReady(true)} />
        </div>
      )}
    </div>
  );
}
