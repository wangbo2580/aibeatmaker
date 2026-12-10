"use client";

import { useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

// The pricing tiers with the monthly/annual toggle. One set of tiers is in
// the DOM; the toggle switches the prices and notes in place, so no sentence
// appears twice on the page. Paid tiers show a "Coming soon" note, never a
// checkout link — billing is not open yet, and the free tier needs no account.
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
  const annual = period === "annual";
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
        <div className="tier">
          <h2>Free</h2>
          <p className="tier-price">$0</p>
          <p className="tier-price-note">
            {annual ? "forever — no account needed" : strings.billingMonthly.toLowerCase() + " — no account needed"}
          </p>
          <ul className="tier-list">
            {freeFeatures.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <a className="tier-cta quiet" href="/#beat-maker-tool">
            {strings.ctaFree}
          </a>
        </div>

        <div className="tier featured">
          <p className="tier-badge">{strings.badgeRecommended}</p>
          <h2>Pro</h2>
          <p className="tier-price">{annual ? "$90" : "$9"}</p>
          <p className="tier-price-note">
            {annual ? strings.billingAnnualNote + " — $7.50 a month" : "per month — yearly billing saves 17%"}
          </p>
          <ul className="tier-list">
            {proFeatures.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <p className="tier-soon">{strings.comingSoon}</p>
          <p className="tier-terms">{strings.priceTermsLine}</p>
        </div>

        <div className="tier">
          <h2>Studio</h2>
          <p className="tier-price">{annual ? "$190" : "$19"}</p>
          <p className="tier-price-note">
            {annual ? strings.billingAnnualNote + " — $15.83 a month" : "per month"}
          </p>
          <ul className="tier-list">
            {studioFeatures.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <p className="tier-soon">{strings.comingSoon}</p>
          <p className="tier-terms">Prices in US dollars. Cancel anytime.</p>
        </div>
      </div>
    </div>
  );
}
