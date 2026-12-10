"use client";

import { useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

// The pricing tiers with the monthly/annual toggle. Both sets of tiers are in
// the page's HTML; the toggle only switches which set shows. The site launches
// free-first and sales are paused (pricing contract release_authority), so paid
// tiers carry no checkout link — their call to action goes to /contact/.
export default function PricingTiers({
  strings,
  freeFeatures,
  proFeatures,
  studioFeatures,
}: {
  strings: UiStrings;
  freeFeatures: string[];
  proFeatures: string[];
  studioFeatures: string[];
}) {
  const [period, setPeriod] = useState<"monthly" | "annual">("monthly");
  return (
    <div className="tiers-block" data-period={period}>
      <div
        className="billing-toggle"
        role="group"
        aria-label={strings.billingMonthly + " / " + strings.billingAnnual}
      >
        <button
          type="button"
          className="toggle-btn"
          aria-pressed={period === "monthly"}
          onClick={() => setPeriod("monthly")}
        >
          {strings.billingMonthly}
        </button>
        <button
          type="button"
          className="toggle-btn"
          aria-pressed={period === "annual"}
          onClick={() => setPeriod("annual")}
        >
          {strings.billingAnnual}
          <span className="toggle-badge">{strings.badgeSaveYearly}</span>
        </button>
      </div>

      <div className="tiers">
        <div className={`tier ${period === "monthly" ? "show" : "hide"}`}>
          <h2>Free</h2>
          <p className="tier-price">$0</p>
          <p className="tier-price-note">{strings.billingMonthly.toLowerCase()} — no account needed</p>
          <ul className="tier-list">
            {freeFeatures.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <a className="tier-cta quiet" href="/#beat-maker-tool">
            {strings.ctaFree}
          </a>
        </div>

        <div className={`tier featured ${period === "monthly" ? "show" : "hide"}`}>
          <p className="tier-badge">{strings.badgeRecommended}</p>
          <h2>Pro</h2>
          <p className="tier-price">$9</p>
          <p className="tier-price-note">per month</p>
          <ul className="tier-list">
            {proFeatures.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <a className="tier-cta" href="/contact/">{strings.ctaPro}</a>
          <p className="tier-terms">{strings.priceTermsLine}</p>
        </div>

        <div className={`tier ${period === "monthly" ? "show" : "hide"}`}>
          <h2>Studio</h2>
          <p className="tier-price">$19</p>
          <p className="tier-price-note">per month</p>
          <ul className="tier-list">
            {studioFeatures.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <a className="tier-cta" href="/contact/">{strings.ctaStudio}</a>
          <p className="tier-terms">{strings.priceTermsLine}</p>
        </div>

        <div className={`tier ${period === "annual" ? "show" : "hide"}`}>
          <h2>Free</h2>
          <p className="tier-price">$0</p>
          <p className="tier-price-note">forever — no account needed</p>
          <ul className="tier-list">
            {freeFeatures.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <a className="tier-cta quiet" href="/#beat-maker-tool">
            {strings.ctaFree}
          </a>
        </div>

        <div className={`tier featured ${period === "annual" ? "show" : "hide"}`}>
          <p className="tier-badge">{strings.badgeRecommended}</p>
          <h2>Pro</h2>
          <p className="tier-price">$90</p>
          <p className="tier-price-note">
            {strings.billingAnnualNote} — $7.50 a month
          </p>
          <ul className="tier-list">
            {proFeatures.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <a className="tier-cta" href="/contact/">{strings.ctaPro}</a>
          <p className="tier-terms">{strings.priceTermsLine}</p>
        </div>

        <div className={`tier ${period === "annual" ? "show" : "hide"}`}>
          <h2>Studio</h2>
          <p className="tier-price">$190</p>
          <p className="tier-price-note">
            {strings.billingAnnualNote} — $15.83 a month
          </p>
          <ul className="tier-list">
            {studioFeatures.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <a className="tier-cta" href="/contact/">{strings.ctaStudio}</a>
          <p className="tier-terms">{strings.priceTermsLine}</p>
        </div>
      </div>
    </div>
  );
}
