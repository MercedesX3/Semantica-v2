import type { Metadata } from "next";
import UploadDesk from "@/components/upload/UploadDesk";

export const metadata: Metadata = {
  title: "Upload",
  description: "Chart the emotional arc of any PDF. It is read in your browser and never leaves your device.",
};

export default function UploadPage() {
  return <UploadDesk />;
}
