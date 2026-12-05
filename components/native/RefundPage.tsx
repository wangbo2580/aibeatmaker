import type { PageContent, SiteConfig } from "@/lib/content";
import LegalPage from "@/components/native/LegalPage";

export default function RefundPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  return <LegalPage content={content} config={config} path="/refund/" />;
}
