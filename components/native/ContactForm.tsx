"use client";

import { useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

// The contact form: posts to the site's own Worker, which stores the message
// in D1 and answers whether it was kept.
export default function ContactForm({ strings }: { strings: UiStrings }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setStatus("…");
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(data.get("email") ?? ""),
          message: String(data.get("message") ?? ""),
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && body.ok) {
        setStatus("Your message was stored. We usually reply within a few working days.");
        form.reset();
      } else {
        setStatus(
          body.error === "invalid_body"
            ? "Please fill in both your email address and your message."
            : "The message could not be stored right now. Please try again in a moment.",
        );
      }
    } catch {
      setStatus("The message could not be sent right now. Please try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={submit}>
      <h2>{strings.contactIntro}</h2>
      <div className="field">
        <label htmlFor="contact-email">{strings.contactEmailLabel}</label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
        />
      </div>
      <div className="field">
        <label htmlFor="contact-message">{strings.contactMessageLabel}</label>
        <textarea id="contact-message" name="message" rows={6} required placeholder="What happened, and what did you expect instead?" />
      </div>
      <button type="submit" className="btn-primary" disabled={busy} aria-busy={busy}>
        {strings.contactSubmit}
      </button>
      <p data-shipsite-status role="status" aria-live="polite" className="contact-status">
        {status}
      </p>
    </form>
  );
}
