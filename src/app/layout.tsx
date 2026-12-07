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
  title: { default: "Studyhall: CBT exams and AI revision for schools", template: "%s · Studyhall" },
  description: "Run term exams and tests on CBT, in the computer lab or on any phone. Upload your own questions or let AI draft them from lesson notes. Instant marking, result sheets with positions, and the topics to re-teach.",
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
