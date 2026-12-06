"use client";

// The owner's analytics tags (lib/site-config.json → analyticsTags), loaded on
// the production build only — a preview never loads them. Shipsite keeps the
// ids in the config current, so a changed id needs no code change here: this
// component reads the config at run time. Every address this file names
// belongs to one of the five analytics vendors.
import { useEffect } from "react";
import { isPreviewDeployment, siteConfig } from "@/lib/site-config";

type VendorWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
};

export default function AnalyticsTags() {
  useEffect(() => {
    if (isPreviewDeployment()) return;
    const tags = siteConfig.analyticsTags;
    if (!tags) return;
    const head = document.head;
    const add = (src: string, attrs: Record<string, string> = {}) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      for (const [name, value] of Object.entries(attrs)) {
        script.setAttribute(name, value);
      }
      head.appendChild(script);
    };
    const w = window as VendorWindow;
    if (tags.ga4) {
      const dataLayer = (w.dataLayer = w.dataLayer || []);
      w.gtag = function () {
        dataLayer.push(arguments);
      };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      add(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }
    if (tags.clarity) {
      const clarity = function (...args: unknown[]) {
        const queue = (clarity as unknown as { q?: unknown[] }).q || [];
        queue.push(args);
        (clarity as unknown as { q?: unknown[] }).q = queue;
      };
      w.clarity = (w.clarity ?? (clarity as unknown as VendorWindow["clarity"]));
      add(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }
    if (tags.gtm) {
      const dataLayer = (w.dataLayer = w.dataLayer || []);
      dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      add(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }
    if (tags.cloudflare) {
      add("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }
    if (tags.plausible?.src) {
      add(
        tags.plausible.src,
        tags.plausible.domain ? { "data-domain": tags.plausible.domain } : {},
      );
    }
  }, []);
  return null;
}
