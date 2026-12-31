import type { Metadata, Viewport } from "next";
import { IM_Fell_Double_Pica, Literata } from "next/font/google";
import SiteNav from "@/components/SiteNav";
import "./globals.css";

const fell = IM_Fell_Double_Pica({
  variable: "--font-fell",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const literata = Literata({
  variable: "--font-literata",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: { default: "Semantica", template: "%s · Semantica" },
  description:
    "Stories aren't just read. They're experienced. Semantica charts how a book feels from first page to last, and scores a soundtrack to read it by.",
};

export const viewport: Viewport = { themeColor: "#0F2B27" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fell.variable} ${literata.variable} antialiased`}>
      <body className="flex min-h-svh flex-col">
        <a href="#main" className="skip">
          Skip to content
        </a>
        <SiteNav />
        {children}
      </body>
    </html>
  );
}
