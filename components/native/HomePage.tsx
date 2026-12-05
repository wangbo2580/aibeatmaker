import type { PageContent, SiteConfig } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageBody } from "@/components/native/PageBody";
import BeatMaker from "@/components/native/BeatMaker";
import { uiStringsFor } from "@/lib/ui-strings";

export default function HomePage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language ?? "en");
  const updated = "2026-12-05";
  return (
    <>
      <a className="skip" href="#beat-maker-tool">
        {t.headerSkip}
      </a>
      <SiteHeader config={config} path="/" />
      <main id="main">
        <section className="hero" aria-labelledby="page-h1">
          <img className="hero-backdrop" src="/images/hero-studio.png" alt="" aria-hidden="true" />
          <div className="wrap stage">
            <div className="stage-copy">
              <h1 id="page-h1">{content.h1}</h1>
              <p className="lede">
                Pick a style, set the tempo, and download an original beat free — made in your
                browser, commercial licence included.
              </p>
            </div>
            <BeatMaker strings={t} />
            <p className="page-updated">
              <time dateTime={updated}>{t.updatedLabel} {updated}</time>
            </p>
          </div>
        </section>
        <PageBody content={content} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
