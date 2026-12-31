import type { Metadata } from "next";
import StoredAnalysisView from "@/components/analysis/StoredAnalysisView";

export const metadata: Metadata = { title: "Emotional arc" };

export default async function AnalysisPage({ params }: PageProps<"/analysis/[bookId]">) {
  const { bookId } = await params;
  return <StoredAnalysisView bookId={decodeURIComponent(bookId)} />;
}
