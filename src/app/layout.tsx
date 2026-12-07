import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import NavProgress from "@/components/NavProgress";
import { Suspense } from "react";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://iblox-studyhall.vercel.app"),
  title: { default: "Studyhall: turn lesson notes into quizzes", template: "%s · Studyhall" },
  description: "Upload your lesson notes and Studyhall drafts quizzes, flashcards and summaries you approve. Students join with a code, and you see live results and the topics to re-teach.",
};

export const viewport: Viewport = { themeColor: "#0f1d4a", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${GeistMono.variable} antialiased min-h-screen flex flex-col`}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] btn btn-primary">Skip to content</a>
        <Suspense fallback={null}><NavProgress /></Suspense>
        <SiteHeader />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
