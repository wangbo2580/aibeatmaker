import { Section, Closing } from "@/components/Layout";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageBody } from "./PageBody";
import ContactForm from "./ContactForm";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

// The contact page: the form is where the eye lands — address, message and
// send on the first screen — and the sections below say what to write and
// what this address does not handle. The page ends back at the tool.
export default function ContactPage({ content, config, route }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  return (
    <>
      <a className="skip" href="#main">
        {t.headerSkip}
      </a>
      <SiteHeader config={config} path={route.path} />
      <main id="main">
        <Section level={1} title={content.h1} lead={content.heroText} />
        <Section id="contact-form">
          <ContactForm strings={t} />
        </Section>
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
