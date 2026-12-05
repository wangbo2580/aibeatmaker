import type { PageContent, SiteConfig } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageBody, CopyText } from "@/components/native/PageBody";
import { uiStringsFor } from "@/lib/ui-strings";

// Shared shell for the legal documents (privacy, terms, refund): a reading
// column under the header, the approved sections in order, then the way back
// into the tool. Payment rules noted: no buy or checkout control lives here,
// the closing band links to the free beat maker only.
export default function LegalPage({
  content,
  config,
  path,
}: {
  content: PageContent;
  config: SiteConfig;
  path: string;
}) {
  const t = uiStringsFor(config.language ?? "en");
  return (
    <>
      <a className="skip" href="#main">
        {t.headerSkip}
      </a>
      <SiteHeader config={config} path={path} />
      <main id="main">
        <article aria-labelledby="page-h1">
        <section className="doc-hero" aria-labelledby="page-h1">
          <div className="wrap narrow">
            <h1 id="page-h1">{content.h1}</h1>
            <p className="lede">
              <CopyText text={content.heroText} />
            </p>
          </div>
        </section>
        <PageBody content={content} />
        <section className="ss-section closing" aria-labelledby="closing-h">
          <div className="wrap narrow">
            <h2 id="closing-h">{t.closingTitle}</h2>
            <p className="sec-body">{t.closingBody}</p>
            <a className="closing-cta" href="/#beat-maker-tool">
              {t.closingCta}
            </a>
          </div>
        </section>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
