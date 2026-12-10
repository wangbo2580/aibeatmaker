import { Section, Closing } from "@/components/Layout";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageBody } from "./PageBody";
import { RichBody } from "./RichBody";
import BeatMaker from "./BeatMaker";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

// The tool page: headline and one sentence, then the beat maker itself as the
// first screen's object. The long copy below answers the questions a first
// visitor asks, in order, and the page ends back at the tool.
export default function HomePage({ content, config, route }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  return (
    <>
      <a className="skip" href="#main">
        {t.headerSkip}
      </a>
      <SiteHeader config={config} path={route.path} />
      <main id="main">
        <Section level={1} title={content.h1} lead={<RichBody text={content.heroText} />} className="ss-hero" />
        <Section id="beat-maker-tool">
          <BeatMaker strings={t} />
        </Section>
        <PageBody sections={content.sections} faq={content.faq} />
        <Closing
          title={t.closingTitle}
          line={t.closingBody}
          action={
            <a className="btn btn-primary" href="#beat-maker-tool">
              {t.closingCta}
            </a>
          }
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
