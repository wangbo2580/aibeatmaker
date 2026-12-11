import Link from "next/link";

import type { PageContent, SiteConfig } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageBody, CopyText } from "@/components/native/PageBody";
import { uiStringsFor } from "@/lib/ui-strings";

export default function LicensePage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language ?? "en");
  // The route's own lastModified (lib/site-config.json), never the build time.
  const updated = "2026-12-09";
  return (
    <>
      <a className="skip" href="#main">
        {t.headerSkip}
      </a>
      <SiteHeader config={config} path="/license/" />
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
          <PageBody content={content} />
          <section className="ss-section" aria-label="Related pages">
            <div className="wrap">
              <p className="sec-body">
                Related pages:{" "}
                <Link href="/beat-styles/">Beat Styles for Songs — Trap, Drill, House and Lo-Fi</Link>.
              </p>
            </div>
          </section>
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
