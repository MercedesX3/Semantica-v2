import type { Metadata } from "next";
import LibraryShelf from "@/components/library/LibraryShelf";

export const metadata: Metadata = { title: "Library", description: "The books you've kept and uploaded." };

export default function LibraryPage() {
  return <LibraryShelf />;
}
