"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { giveUpOnWebGL } from "./useRenderMode";

/**
 * Keeps the frame rate up by trading away resolution, and hands over to the SVG
 * stills if even that isn't enough.
 */
export default function Governor({ max }: { max: number }) {
  const setDpr = useThree((s) => s.setDpr);
  const state = useRef({ frames: 0, time: 0, dpr: max, warm: 0, strikes: 0, cap: max });
  useFrame((_, dt) => {
    const s = state.current;
    // Shader compilation and tab switches are not evidence of a slow device.
    s.warm += 1;
    if (s.warm < 40 || dt > 0.4 || document.hidden) return;
    s.frames += 1;
    s.time += dt;
    if (s.frames < 45) return;
    const ms = (s.time / s.frames) * 1000;
    s.frames = 0;
    s.time = 0;
    if (ms > 26) {
      if (s.dpr > 0.65) {
        s.dpr = Math.max(0.6, s.dpr * 0.8);
        // Don't climb back to a size that was already too slow.
        s.cap = s.dpr * 1.1;
        setDpr(s.dpr);
        s.strikes = 0;
      } else if (ms > 60 && (s.strikes += 1) >= 3) giveUpOnWebGL();
    } else if (ms < 17.5 && s.dpr < s.cap * 0.99 && s.strikes === 0) {
      s.dpr = Math.min(s.cap, s.dpr * 1.08);
      setDpr(s.dpr);
    }
  });
  return null;
}
