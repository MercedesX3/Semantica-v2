"use client";

import Link from "next/link";
import MotionToggle from "@/components/world/MotionToggle";
import { useLibrary } from "@/lib/library";

export default function NextChapter() {
  const kept = useLibrary()?.length ?? 0;
  const ways = [
    { href: "/explore", name: "Explore", note: "Seven classics on the shelf. Browse them, or say how you want to feel." },
    { href: "/upload", name: "Upload", note: "Bring a PDF. It is read in your browser and never leaves your device." },
    {
      href: "/library", name: "Library",
      note: kept ? `${kept} ${kept === 1 ? "book" : "books"} waiting where you left ${kept === 1 ? "it" : "them"}.` : "Where the books you keep will wait for you.",
    },
  ];
  return (
    <div className="flex flex-1 flex-col">
        <h2 className="text-[clamp(2.6rem,5.6vw,5.75rem)]">Your next chapter</h2>
        {/* On a phone the list sits on the water, so the sun and sails keep the sky. */}
        <ul className="grid gap-x-12 max-sm:band max-sm:-mx-5 max-sm:mt-auto max-sm:px-5 max-sm:pt-5 sm:mt-6 sm:grid-cols-3 lg:max-w-5xl">
          {ways.map((w) => (
            <li key={w.href}>
              <Link href={w.href} className="group block border-t-[1.5px] border-current py-3">
                <span className="font-display text-[clamp(1.9rem,3vw,2.75rem)] leading-none group-hover:italic">{w.name}</span>
                <span className="mt-2 block text-[0.95rem] leading-snug">{w.note}</span>
              </Link>
            </li>
          ))}
        </ul>
      <footer className="-mx-5 -mb-6 flex flex-wrap items-center justify-between gap-x-8 band px-5 py-3 text-sm sm:mt-auto sm:-mx-10 sm:px-10 lg:-mr-24">
        <p className="py-2">The books on the shelf are Project Gutenberg editions.</p>
        <MotionToggle className="lg:hidden" />
      </footer>
    </div>
  );
}
