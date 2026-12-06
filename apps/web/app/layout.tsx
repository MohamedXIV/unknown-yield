import type { Metadata } from "next";
import "./globals.css";
import "./ui-tokens-and-frame.css";
import "./ui-hud-and-chrome.css";
import "./ui-panels-and-menu.css";

export const metadata: Metadata = {
  title: "Unknown Yield — The First Assignment",
  description:
    "A state-operated industrial discovery expedition. Experiment with unknown materials, build physical production lines, and turn evidence into exports.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
