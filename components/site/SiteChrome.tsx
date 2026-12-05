"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "@/lib/site-config";
import { normalizeRoutePath } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import Analytics from "@/components/site/Analytics";

// The site's own chrome. Every top-level page the site publishes must be
// reachable from this header or this footer; the platform adds no links of
// its own. The header keeps the links grouped close together with the main
// action at the far right; on a phone the nav is one short row.

export function SiteHeader({
  config,
  path,
  currentPath,
}: {
  config: SiteConfig;
  path?: string;
  currentPath?: string;
}) {
  const pathname = usePathname();
  const t = uiStringsFor(config.language);
  const current = normalizeRoutePath(path ?? currentPath ?? pathname ?? "/");
  return (
    <header className="site-header">
      <Analytics />
      <div className="wrap header-row">
        <Link href="/" className="mark" aria-label={`${config.brandName} home`}>
          <img src={config.brandLogo ?? "/brand/logo.svg"} alt="" width={28} height={28} />
          <span className="mark-word">{config.brandName}</span>
        </Link>
        <nav className="navlinks" aria-label="Main">
          {config.nav.map((item) => {
            const active = normalizeRoutePath(item.href) === current;
            return (
              <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={active ? "navlink navlink-on" : "navlink"}>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <Link href="/#beat-maker" className="header-cta">
          {t.generate}
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-groups">
          {(config.footerGroups ?? []).map((group) => (
            <div key={group.title} className="footer-group">
              <h2 className="footer-title">{group.title}</h2>
              <ul className="footer-links">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="footer-link">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="footer-note">{config.footerNote}</p>
        <p className="footer-small">{t.footerSkim}</p>
        <p className="footer-copy">
          © {new Date().getFullYear()} {config.brandName} ·{" "}
          {/* Free-plan attribution the platform's owner-accounts contract asks for. */}
          <a className="footer-link" href="https://shipsite.ai" rel="noopener">
            {t.footerAttribution}
          </a>
        </p>
      </div>
    </footer>
  );
}
