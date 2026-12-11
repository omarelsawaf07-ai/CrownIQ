import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CrownIQ — Pro Clash Royale Analytics & AI Match Coach",
  description:
    "Live Clash Royale player stats, top-ladder meta deck database, and pro-level AI match & video replay coaching."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0b0e14] text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
