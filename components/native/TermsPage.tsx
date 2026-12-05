import type { PageContent, SiteConfig } from "@/lib/content";
import LegalPage from "@/components/native/LegalPage";

export default function TermsPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  return <LegalPage content={content} config={config} path="/terms/" />;
}
