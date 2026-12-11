import Link from "next/link";

import type { PageContent, SiteConfig } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageBody, CopyText } from "@/components/native/PageBody";
import { uiStringsFor } from "@/lib/ui-strings";

export default function BeatStylesPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language ?? "en");
  // The route's own lastModified (lib/site-config.json), never the build time.
  const updated = "2026-12-11";
  // The FAQ list hangs off the section whose id is "faq"; this page's copy
  // keeps it as the top-level faq array with no faq section, so it is appended
  // here — same words, rendered by the same PageBody as every other page.
  const hasFaqSection = content.sections.some((section) => section.id === "faq");
  const body = hasFaqSection || !content.faq?.length
    ? content
    : { ...content, sections: [...content.sections, { id: "faq", title: t.faqHeading, body: "" }] };
  return (
    <>
      <a className="skip" href="#main">
        {t.headerSkip}
      </a>
      <SiteHeader config={config} path="/beat-styles/" />
      <main id="main">
        <article aria-labelledby="page-h1">
          <section className="doc-hero" aria-labelledby="page-h1">
            <div className="wrap">
              <h1 id="page-h1">{content.h1}</h1>
              <p className="lede">
                <CopyText text={content.heroText} />
              </p>
              {content.ctas.length ? (
                <div className="hero-ctas">
                  {content.ctas.map((cta) =>
                    cta.primary ? (
                      <Link key={cta.href} href={cta.href} className="btn-primary">
                        {cta.label}
                      </Link>
                    ) : (
                      <Link key={cta.href} href={cta.href}>
                        {cta.label}
                      </Link>
                    ),
                  )}
                </div>
              ) : null}
            </div>
          </section>
          <PageBody content={body} />
          <section className="ss-section" aria-label={t.updatedLabel}>
            <div className="wrap">
              <p className="page-updated">
                <time dateTime={updated}>
                  {t.updatedLabel} {updated}
                </time>
              </p>
            </div>
          </section>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
