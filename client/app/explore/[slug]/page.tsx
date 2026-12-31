import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BookExperience from "@/components/explore/BookExperience";
import { BOOKS, findBook } from "@/lib/books";

export function generateStaticParams() {
  return BOOKS.map((book) => ({ slug: book.slug }));
}

export async function generateMetadata({ params }: PageProps<"/explore/[slug]">): Promise<Metadata> {
  const book = findBook((await params).slug);
  return book ? { title: book.title, description: book.summary } : {};
}

export default async function BookPage({ params }: PageProps<"/explore/[slug]">) {
  const { slug } = await params;
  const book = findBook(slug);
  if (!book) notFound();

  // The whole layout is client-side: the metadata lookup, the analysis and the
  // selected section are shared across the page.
  return <BookExperience key={slug} book={book} />;
}
