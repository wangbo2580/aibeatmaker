import type { PageContent, SiteConfig } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageBody, CopyText } from "@/components/native/PageBody";
import ContactForm from "@/components/native/ContactForm";
import { uiStringsFor } from "@/lib/ui-strings";

export default function ContactPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language ?? "en");
  return (
    <>
      <a className="skip" href="#main">
        {t.headerSkip}
      </a>
      <SiteHeader config={config} path="/contact/" />
      <main id="main">
        <article aria-labelledby="page-h1">
        <section className="doc-hero" aria-labelledby="page-h1">
          <div className="wrap">
            <h1 id="page-h1">{content.h1}</h1>
            <p className="lede">
              <CopyText text={content.heroText} />
            </p>
          </div>
        </section>
        <section className="ss-section" aria-label={t.contactIntro}>
          <div className="wrap narrow">
            <h2>{t.contactIntro}</h2>
            <ContactForm strings={t} />
          </div>
        </section>
        <PageBody content={content} />
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
