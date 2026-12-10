import type { PageContent, SiteConfig } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section, Closing } from "@/components/Layout";
import { PageBody } from "./PageBody";
import { RichBody } from "./RichBody";
import { uiStringsFor } from "@/lib/ui-strings";

// Shared shell for the legal documents (privacy, terms, refund) and the
// license page: the document's title and its one-line gist on top, the
// approved sections in order, then the way back into the beat maker.
// No buy or checkout control lives here — the closing band links to the
// free tool only.
export default function LegalPage({
  content,
  config,
  route,
}: {
  content: PageContent;
  config: SiteConfig;
  route: { path: string };
}) {
  const t = uiStringsFor(config.language ?? "en");
  const path = route.path;
  return (
    <>
      <a className="skip" href="#main">
        {t.headerSkip}
      </a>
      <SiteHeader config={config} path={path} />
      <main id="main">
        <Section level={1} title={content.h1} lead={<RichBody text={content.heroText} />} />
        <PageBody sections={content.sections} faq={content.faq} />
        <Closing
          title={t.closingTitle}
          line={t.closingBody}
          action={
            <a className="btn btn-primary" href="/#beat-maker-tool">
              {t.closingCta}
            </a>
          }
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
