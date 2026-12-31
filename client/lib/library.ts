"use client";

import { useSyncExternalStore } from "react";

/**
 * The reader's own shelf.
 *
 * The API has no accounts and no way to list books, so the library is kept on
 * this device: which books are theirs, and the id each analysis is saved under.
 * The analyses themselves stay in the API.
 */
export type LibraryBook = {
  bookId: string;
  title: string;
  author: string;
  addedAt: string;
  source: "upload" | "shelf";
  /** Set for shelf books, which have a full page at /explore/[slug]. */
  slug?: string;
};

const KEY = "semantica:library";
const EMPTY: LibraryBook[] = [];
const listeners = new Set<() => void>();
let raw: string | null = null;
let books: LibraryBook[] = EMPTY;

function read(): LibraryBook[] {
  let next: string | null = null;
  try {
    next = localStorage.getItem(KEY);
  } catch {
    return books;
  }
  if (next === raw) return books;
  raw = next;
  try {
    const parsed: unknown = next ? JSON.parse(next) : EMPTY;
    books = Array.isArray(parsed) ? (parsed as LibraryBook[]).filter((b) => b?.bookId && b.title) : EMPTY;
  } catch {
    books = EMPTY;
  }
  return books;
}

function write(next: LibraryBook[]) {
  books = next;
  raw = JSON.stringify(next);
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    // Storage full or blocked: the list still holds for this visit.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Null until the browser has been asked, so pages don't flash "empty". */
export const useLibrary = () => useSyncExternalStore<LibraryBook[] | null>(subscribe, read, () => null);

/** Adds a book, or updates it. `replaces` is the id it had before a retitle. */
export function keepBook(book: Omit<LibraryBook, "addedAt">, replaces?: string | null) {
  const all = read();
  const before = all.find((b) => b.bookId === book.bookId || b.bookId === replaces);
  write([
    { ...book, addedAt: before?.addedAt ?? new Date().toISOString() },
    ...all.filter((b) => b.bookId !== book.bookId && b.bookId !== replaces),
  ]);
}

export const releaseBook = (bookId: string) => write(read().filter((b) => b.bookId !== bookId));
