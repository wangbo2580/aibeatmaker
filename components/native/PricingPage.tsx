import { Section } from "@/components/Layout";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageBody, Table } from "./PageBody";
import { RichBody } from "./RichBody";
import PricingTiers from "./PricingTiers";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "@/lib/content";

// The tier card feature lists, from the approved pricing copy: the free
// card spells out the license promise line by line (commercial use, release
// to streaming platforms, no per-track fees), Pro and Studio state what the
// extra money buys.
const FREE_FEATURES = [
  "Generate and preview beats in your browser — no sign-up",
  "Download up to 60 seconds as MP3",
  "Commercial license: release on Spotify, TikTok, YouTube and every DSP",
  "No per-track fees, ever",
  "Regenerate freely — no stated cap on renders",
  "No saved projects",
];
const PRO_FEATURES = [
  "Everything in Free, plus:",
  "WAV and separate stem tracks",
  "Beats up to 3 minutes",
  "5 style variants per render",
  "20 saved projects",
  "Same commercial streaming license",
];
const STUDIO_FEATURES = [
  "Everything in Pro, plus:",
  "Beats up to 5 minutes",
  "10 style variants per render",
  "Clean and drum-heavy mixdowns of the same beat",
  "100 saved projects",
];

function renderSection(s: PageSection, faqNodes: React.ReactNode, t: ReturnType<typeof uiStringsFor>) {
  if (s.id === "faq") {
    return (
      <Section key={s.id} id={s.id} title={s.title} lead={s.body ? <RichBody text={s.body} /> : undefined} band>
        {faqNodes}
      </Section>
    );
  }
  if (s.id === "plans") {
    // The cards themselves are the section's proof; their feature lists carry
    // the same facts the copy states, so the bullets are not printed twice.
    return (
      <Section key={s.id} id={s.id} title={s.title}>
        <p><RichBody text={s.body} /></p>
        <PricingTiers
          strings={t}
          freeFeatures={FREE_FEATURES}
          proFeatures={PRO_FEATURES}
          studioFeatures={STUDIO_FEATURES}
        />
      </Section>
    );
  }
  return (
    <Section key={s.id} id={s.id} title={s.title} band={s.id === "trust"}>
      {s.body ? <p><RichBody text={s.body} /></p> : null}
      {s.table ? <Table table={s.table} /> : null}
    </Section>
  );
}

export default function PricingPage({ content, config, route }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const faqNodes = content.faq?.length ? (
    <dl className="ss-faq">
      {content.faq.map((f) => (
        <div key={f.question} className="ss-faq-item">
          <dt>{f.question}</dt>
          <dd><RichBody text={f.answer} /></dd>
        </div>
      ))}
    </dl>
  ) : null;
  return (
    <>
      <a className="skip" href="#main">
        {t.headerSkip}
      </a>
      <SiteHeader config={config} path={route.path} />
      <main id="main">
        <Section level={1} title={content.h1} lead={<RichBody text={content.heroText} />} className="ss-hero" />
        {content.sections.map((s) => renderSection(s, faqNodes, t))}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
