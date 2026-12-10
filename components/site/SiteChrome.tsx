// The site's shared chrome: the header bar and the footer, styled by the
// design system in app/globals.css through the Layout primitives. Every word
// the chrome writes comes from lib/ui-strings.ts.
"use client";
import { usePathname } from "next/navigation";
import { Header, Footer } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import type { Route, SiteConfig } from "@/lib/content";

function brand(config: SiteConfig) {
  return (
    <a className="brand" href="/" aria-label={`${config.brandName} home`}>
      {config.brandLogo ? <img src={config.brandLogo} alt="" width={30} height={30} /> : null}
      <span className="brand-name">{config.brandName}</span>
    </a>
  );
}

export function SiteHeader({
  config,
  currentPath,
  path,
}: {
  config: SiteConfig;
  currentPath?: string;
  /** Kept for existing callers; currentPath wins when both are given. */
  path?: string;
}) {
  const pathname = usePathname();
  const here = currentPath ?? path ?? pathname ?? "/";
  const t = uiStringsFor(config.language ?? "en");
  const links = (config.nav ?? []).map((item) => (
    <a
      key={item.href}
      className="navlink"
      href={item.href}
      aria-current={here === item.href ? "page" : undefined}
    >
      {item.label}
    </a>
  ));
  return (
    <Header
      brand={brand(config)}
      links={links}
      menuLabel={t.menu}
      actions={
        <a className="btn btn-primary btn-header" href="/#beat-maker-tool">
          {t.headerCta}
        </a>
      }
    />
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  return (
    <Footer
      smallprint={
        <>
          <p>{config.footerNote}</p>
          <p>© {new Date().getFullYear()} {config.brandName}</p>
        </>
      }
    >
      {(config.footerGroups ?? []).map((group) => (
        <div key={group.title}>
          <h2 className="footer-title">{group.title}</h2>
          {group.links.map((link) => (
            <a key={link.href} className="navlink" href={link.href}>
              {link.label}
            </a>
          ))}
        </div>
      ))}
    </Footer>
  );
}

export type { Route };
