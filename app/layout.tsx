// Importing globals.css is what pulls the Tailwind theme into Next's CSS
// pipeline (compiled, hashed, and linked into the document head). PageRenderer
// owns <html>/<head>, but Next 16 hoists imported stylesheets into the
// rendered head via React's stylesheet precedence, so the link lands beside
// the site's recipe sheet. The root layout must not render its own <html> or
// <body>: a second document inside PageRenderer's breaks hydration on every
// page (React #418, 2026-12-06).
import "./globals.css";

import type { Metadata } from "next";
import Analytics from "@/components/site/Analytics";
import AnalyticsTags from "@/components/site/AnalyticsTags";
import { siteConfig, isPreviewDeployment } from "@/lib/site-config";

export const metadata: Metadata = {
  title: {
    default: siteConfig.title,
    template: "%s",
  },
  description: siteConfig.description,
  ...(isPreviewDeployment() ? { robots: { index: false, follow: false } } : {}),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AnalyticsTags />
      <Analytics />
      {children}
    </>
  );
}
