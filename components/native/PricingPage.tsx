import Link from "next/link";

import type { PageContent, SiteConfig } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageBody, CopyText } from "@/components/native/PageBody";
import PricingTiers from "@/components/native/PricingTiers";
import { uiStringsFor } from "@/lib/ui-strings";

export default function PricingPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language ?? "en");
  const updated = "2026-12-05";
  // Feature lists come from the approved copy's plans section items: their
  // features arrays (short card bullets); a section written as a semicolon
  // list still works through the body split. Titles carry prices, so the
  // match is by name prefix, not the whole title.
  const plans = content.sections.find((s) => s.id === "plans");
  const pick = (title: string) => {
    const item = plans?.items?.find((i) => i.title.startsWith(title));
    if (!item) return [];
    return item.features?.length
      ? item.features
      : item.body.split("; ").map((s) => s.replace(/\.$/, ""));
  };
  const body = {
    ...content,
    sections: content.sections.filter((s) => s.id !== plans?.id),
  };
  return (
    <>
      <a className="skip" href="#main">
        {t.headerSkip}
      </a>
      <SiteHeader config={config} path="/pricing/" />
      <main id="main">
        <section className="doc-hero" aria-labelledby="page-h1">
          <div className="wrap">
            <h1 id="page-h1">{content.h1}</h1>
            <p className="lede">
              <CopyText text={content.heroText} />
            </p>
          </div>
        </section>
        <section className="ss-section" id={plans?.id} aria-labelledby="plans-h">
          <div className="wrap">
            <h2 id="plans-h">{plans?.title}</h2>
            <PricingTiers
              strings={t}
              freeFeatures={pick("Free")}
              proFeatures={pick("Pro")}
              studioFeatures={pick("Studio")}
            />
            <p className="page-updated">
              <time dateTime={updated}>{t.updatedLabel} {updated}</time>
            </p>
          </div>
        </section>
        <PageBody content={body} />
        <section className="ss-section" aria-label="Related pages">
          <div className="wrap">
            <p className="sec-body">
              Related pages:{" "}
              <Link href="/beat-styles/">Beat Styles for Songs — Trap, Drill, House and Lo-Fi</Link>.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
