"use client";

import { useEffect } from "react";

/** Colours the site nav to match whatever world is behind it. */
export function useNavInk(color: string | null) {
  useEffect(() => {
    if (!color) return undefined;
    const root = document.documentElement.style;
    root.setProperty("--nav", color);
    return () => {
      root.removeProperty("--nav");
    };
  }, [color]);
}
