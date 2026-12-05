// The site's one analytics helper: posts events to the site's own Worker
// route (POST /api/_site/events), which stores them in D1. Never called with
// the four names ShipSite reserves for its own funnel events.

let attemptSeq = 0;

export function newAttempt(): string {
  attemptSeq += 1;
  return `att_${Date.now().toString(36)}_${attemptSeq}`;
}

export function track(name: string, props: Record<string, unknown> = {}): void {
  try {
    void fetch("/api/_site/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, path: window.location.pathname, props }),
      keepalive: true,
    });
  } catch {
    // Analytics never blocks the tool.
  }
}
