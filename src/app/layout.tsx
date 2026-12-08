import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import "@fontsource-variable/figtree";
import "@fontsource-variable/bricolage-grotesque";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import NavProgress from "@/components/NavProgress";
import { Suspense } from "react";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://iblox-studyhall.vercel.app";
const DESC = "Run your school's tests and exams on CBT, in the computer lab or on any phone. Instant marking, CA and exam totals with positions, and report cards ready to print.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Studyhall: CBT exams and report cards for schools", template: "%s · Studyhall" },
  description: DESC,
  applicationName: "Studyhall",
  authors: [{ name: "Abiola Oluyole (IBlox)" }],
  creator: "IBlox",
  keywords: ["CBT exams", "computer based test", "school result software", "report card generator", "online exams Nigeria", "gradebook", "exam hall", "CA scores", "WAEC JAMB practice", "school management"],
  openGraph: { type: "website", siteName: "Studyhall", url: SITE, title: "Studyhall: CBT exams and report cards for schools", description: DESC, locale: "en_NG" },
  twitter: { card: "summary_large_image", title: "Studyhall: CBT exams and report cards for schools", description: DESC },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#1b1c3d", width: "device-width", initialScale: 1 };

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
