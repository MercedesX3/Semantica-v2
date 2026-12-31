"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/explore", label: "Explore" },
  { href: "/upload", label: "Upload" },
  { href: "/library", label: "Library" },
];

/**
 * Semantica on the left, three ways in on the right.
 *
 * It takes its colour from --nav, which a page with a world behind the nav sets
 * on <html>; on plain paper it falls back to ink. On the landing page it stays
 * put while the worlds change underneath.
 */
export default function SiteNav() {
  const pathname = usePathname();
  const home = pathname === "/";
  return (
    <header
      className={`${home ? "fixed" : "absolute"} inset-x-0 top-0 z-40 transition-colors duration-500`}
      style={{ color: "var(--nav, var(--ink))" }}
    >
      <nav aria-label="Main" className="flex items-baseline justify-between gap-4 px-5 pt-4 sm:px-10 sm:pt-7">
        <Link href="/" className="font-display text-[1.6rem] leading-none tracking-tight sm:text-3xl" aria-label="Semantica, home">
          Semantica
        </Link>
        <ul className="flex items-baseline gap-4 text-[0.95rem] sm:gap-9 sm:text-base">
          {LINKS.map(({ href, label }) => {
            const here = pathname === href || pathname.startsWith(`${href}/`) || (href === "/library" && pathname.startsWith("/analysis"));
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={pathname === href ? "page" : undefined}
                  className={`inline-block border-b-[1.5px] py-2 transition-colors ${here ? "border-current" : "border-transparent hover:border-current"}`}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
