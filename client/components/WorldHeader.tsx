"use client";

import type { ReactNode } from "react";
import WorldBackdrop from "@/components/world/WorldBackdrop";
import type { SignalsRef } from "@/components/world/signals";
import { useNavInk } from "@/components/world/useNavInk";
import { inkVars, type World } from "@/lib/worlds";

/** The top of a product page: a book's world, with the title in its sky. */
export default function WorldHeader({ world, signals, className = "", children }: {
  world: World; signals?: SignalsRef; className?: string; children: ReactNode;
}) {
  useNavInk(world.inks.text);
  return (
    <header className={`on-world relative ${className}`} style={inkVars(world.inks)}>
      <WorldBackdrop aside world={world} signals={signals} />
      <div className="relative mx-auto max-w-[92rem] px-5 pt-24 sm:px-10 sm:pt-28">{children}</div>
    </header>
  );
}
