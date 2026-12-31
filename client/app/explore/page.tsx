import type { Metadata } from "next";
import Shelf from "@/components/explore/Shelf";

export const metadata: Metadata = {
  title: "Explore",
  description: "Seven classics, and a way to choose between them by how they feel.",
};

export default function ExplorePage() {
  return <Shelf />;
}
