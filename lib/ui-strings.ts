// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  styleLabel: "Style",
  moodLabel: "Mood",
  bpmLabel: "BPM",
  bpmHelp: "60 to 180",
  generate: "Generate beat",
  generateNotReady: "Choose a style, then generate",
  generateWorking: "Building your beat…",
  trustLine: "Runs in your browser · no sign-up · free 60-second MP3",
  bayInitial: "Your beat lands here. Set the three controls and press Generate.",
  paidLine: "Pro, $9 a month, adds 3-minute beats, WAV + stems, 5 variants and saved projects.",
  bayWorking: "Building your kick pattern…",
  bayReady: "Your beat is ready — press play.",
  downloadQueued: "Your MP3 downloads the moment the beat is ready.",
  playQueued: "Your beat starts playing the moment it is ready.",
  stageDrums: "Laying the drums",
  stageBass: "Wiring the bass",
  stageKeys: "Shading the keys",
  stageMix: "Balancing the mix",
  play: "Play",
  pause: "Pause",
  playAria: "Play the beat",
  pauseAria: "Pause the beat",
  seekLabel: "Seek through the beat",
  download: "Download MP3",
  encoding: "Encoding MP3…",
  encoded: "MP3 ready — saved to your downloads.",
  errorRender: "Something went wrong building this beat. Try again.",
  errorEncode: "The MP3 could not be encoded. Try again.",
  examplesLabel: "Hear a style in one click:",
  moreOptions: "More options",
  chipTrap: "Trap 140 dark",
  chipHouse: "House 124 energetic",
  chipLofi: "Lo-Fi 80 chill",
  chipDrill: "Drill 145 dark",
  gridLabel: "16-step sequencer, current step lit",
  waveLabel: "Waveform of your beat",
  headerSkip: "Skip to the beat maker",
  footerSkim: "Beats are generated on your own device and never uploaded.",
  footerAttribution: "Made with ShipSite.ai",
  contactStatusSending: "Sending…",
  contactStatusOk: "Thanks — your message is stored and we will reply by email.",
  contactStatusBad: "Fill in both fields: your email and a message.",
  contactStatusError: "The message could not be sent. Try again in a moment.",
  contactSubmit: "Send message",
  contactEmailLabel: "Your email",
  contactMessageLabel: "Your message",
  billingMonthly: "Monthly",
  billingAnnual: "Yearly",
  billingAnnualNote: "billed once a year",
  badgeRecommended: "Recommended",
  badgeSaveYearly: "Save 17%",
  ctaFree: "Start free",
  ctaPro: "Get Pro",
  ctaStudio: "Get Studio",
  priceTermsLine: "US dollars. Cancel anytime.",
  comingSoon: "Coming soon",
  closingTitle: "Ready to make a beat?",
  closingBody: "The beat maker is free, runs in your browser and needs no sign-up.",
  closingCta: "Open the beat maker",
  contactIntro: "Send us a message",
  updatedLabel: "Last updated",
  faqHeading: "Frequently asked questions",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
