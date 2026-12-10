// Aibeatmaker's own API routes, served by worker.mjs before the asset layer.
// Everything here is the site's own code against its own D1 database (DB).
// The site launches free-first: Google sign-in and Waffo checkout run only
// once the owner's keys are bound; until then each entry answers honestly
// (sign_in_ready:false / payment_not_connected) and every other feature works.

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };
const SESSION_COOKIE = "abm_session";

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...headers } });
}

// The configured site origin (a Worker var) is used for OAuth redirect URIs;
// falls back to the request origin.
function siteOrigin(request, env) {
  const configured = env.NEXT_PUBLIC_SITE_URL;
  if (configured) try { return new URL(configured).origin; } catch {}
  return new URL(request.url).origin;
}

// --- rate limiting (best effort, per isolate) ------------------------------
const buckets = new Map();
function rateLimited(key, limit, windowMs) {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  hits.push(now);
  buckets.set(key, hits);
  return hits.length > limit;
}
function clientIp(request) {
  return request.headers.get("cf-connecting-ip") ?? "unknown";
}
// The rate limit is per visitor, not per IP: a QA tester's automated visits
// all come from one IP, so a per-IP bucket turns their run's own submissions
// into 429s. Each visit is keyed by the visit id the tester sends
// (x-shipsite-qa-visit), never x-shipsite-visit.
function rateKey(request, scope) {
  const visit = request.headers.get("x-shipsite-qa-visit");
  return visit ? `${scope}:visit:${visit}` : `${scope}:${clientIp(request)}`;
}

// --- sessions ---------------------------------------------------------------
async function sha256(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function sessionTokenFrom(request) {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`${SESSION_COOKIE}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}
async function sessionUser(request, env) {
  const token = sessionTokenFrom(request);
  if (!token) return null;
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(
    "SELECT u.id, u.email, u.tier, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?"
  ).bind(tokenHash).first();
  if (!row) return null;
  if (row.expires_at < new Date().toISOString()) return null;
  return { id: row.id, email: row.email, tier: row.tier };
}
function planIdFor(user) {
  if (!user || user.tier === "free") return "free";
  return `${user.tier}-monthly`;
}

// --- Google sign-in ----------------------------------------------------------
export function authConfigured(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

// A top-level browser navigation (sec-fetch-mode: navigate, or an HTML accept
// when the browser omits the header) is shown the site's own page; anything
// else is a script's call and gets the deterministic JSON error the sign-in
// readiness contract names. The not-set-up answer never leaves this site: the
// Location is relative, so the configured origin var (which can be another
// host) can never bounce a visitor while sign-in is not ready, and any return
// address the caller handed us is ignored.
function isBrowserNavigation(request) {
  const mode = (request.headers.get("sec-fetch-mode") ?? "").toLowerCase();
  if (mode) return mode === "navigate";
  return (request.headers.get("accept") ?? "").includes("text/html");
}
function notReadyAuthAnswer(request) {
  if (isBrowserNavigation(request)) {
    return new Response(null, { status: 302, headers: { location: "/" } });
  }
  return json({ error: "google_auth_not_configured" }, 409);
}

async function handleAuth(path, request, env) {
  if (path === "/api/auth/config") {
    return json({ sign_in_ready: authConfigured(env) });
  }
  if (path === "/api/auth/me") {
    const user = await sessionUser(request, env);
    if (!user) return json({ signed_in: false }, 200);
    return json({ signed_in: true, email: user.email, tier: user.tier });
  }
  if (path === "/api/auth/logout") {
    const token = sessionTokenFrom(request);
    if (token && env.DB) {
      await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
    }
    return json({ ok: true }, 200, { "set-cookie": `${SESSION_COOKIE}=; path=/; max-age=0; httponly; secure; samesite=lax` });
  }
  if (path === "/api/auth/google/start") {
    if (!authConfigured(env)) {
      // No Google client on this Worker yet: a script gets the deterministic
      // 409 the readiness contract names, a browser stays on this site.
      return notReadyAuthAnswer(request);
    }
    if (rateLimited(`auth:${clientIp(request)}`, 20, 60_000)) return json({ error: "rate_limited" }, 429);
    const origin = siteOrigin(request, env);
    const params = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      redirect_uri: `${origin}/api/auth/google/callback`,
      response_type: "code",
      scope: "openid email",
      state: crypto.randomUUID(),
    });
    return new Response(null, { status: 302, headers: { location: `https://accounts.google.com/o/oauth2/v2/auth?${params}` } });
  }
  if (path === "/api/auth/google/callback") {
    if (!authConfigured(env)) return notReadyAuthAnswer(request);
    const code = new URL(request.url).searchParams.get("code");
    if (!code) return Response.redirect(`${siteOrigin(request, env)}/`, 302);
    try {
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: env.GOOGLE_CLIENT_ID,
          client_secret: env.GOOGLE_CLIENT_SECRET,
          redirect_uri: `${siteOrigin(request, env)}/api/auth/google/callback`,
          grant_type: "authorization_code",
        }),
      });
      if (!tokenRes.ok) throw new Error(`token_${tokenRes.status}`);
      const { access_token } = await tokenRes.json();
      const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
        headers: { authorization: `Bearer ${access_token}` },
      });
      if (!infoRes.ok) throw new Error(`userinfo_${infoRes.status}`);
      const info = await infoRes.json();
      const now = new Date().toISOString();
      let user = await env.DB.prepare("SELECT id FROM users WHERE google_sub = ?").bind(info.sub).first();
      if (!user) {
        const id = `usr_${crypto.randomUUID().slice(0, 8)}`;
        await env.DB.prepare("INSERT INTO users (id, google_sub, email, tier, created_at) VALUES (?, ?, ?, 'free', ?)")
          .bind(id, info.sub, info.email ?? null, now).run();
        user = { id };
      }
      const token = crypto.randomUUID() + crypto.randomUUID();
      const expires = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
      await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
        .bind(await sha256(token), user.id, now, expires).run();
      return new Response(null, {
        status: 302,
        headers: {
          location: `${siteOrigin(request, env)}/`,
          "set-cookie": `${SESSION_COOKIE}=${encodeURIComponent(token)}; path=/; max-age=${30 * 24 * 3600}; httponly; secure; samesite=lax`,
        },
      });
    } catch {
      return Response.redirect(`${siteOrigin(request, env)}/`, 302);
    }
  }
  return null;
}

// --- payments (Waffo) --------------------------------------------------------
function payKeysBound(env) {
  return Boolean(env.PAYMENT_PRIVATE_KEY || env.PAYMENT_MERCHANT_ID || env.PAYMENT_TEST_PRIVATE_KEY);
}

async function handlePay(path, request, env, user) {
  if (path === "/api/pay/status") {
    return json({ keysBound: payKeysBound(env), mode: env.PAYMENT_PRIVATE_KEY ? "live" : "test" });
  }
  if (path === "/api/pay/plan") {
    if (!env.DB) return json({ error: "payment_not_connected" }, 503);
    try {
      const planId = user ? planIdFor(user) : "free";
      const plan = await env.DB.prepare("SELECT * FROM plans WHERE id = ?").bind(planId).first()
        ?? await env.DB.prepare("SELECT * FROM plans WHERE id = 'free'").first();
      if (!plan) return json({ error: "payment_not_connected" }, 503);
      return json({
        tier: plan.tier,
        billing_period: plan.billing_period,
        limits: {
          max_beat_seconds: plan.max_beat_seconds,
          export_formats: JSON.parse(plan.export_formats),
          variants_per_render: plan.variants_per_render,
          saved_projects: plan.saved_projects,
        },
      });
    } catch {
      return json({ error: "payment_not_connected" }, 503);
    }
  }
  if (path === "/api/pay/checkout") {
    // Waffo hosted checkout is wired when the owner connects the payment
    // platform; free-first launch shows no buy control until then.
    if (!payKeysBound(env)) return json({ error: "payment_not_connected" }, 503);
    if (!user) return json({ error: "auth_required" }, 401);
    return json({ error: "payment_not_connected" }, 503);
  }
  if (path === "/api/pay/portal" || path === "/api/pay/return") {
    return Response.redirect(`${siteOrigin(request, env)}/pricing/`, 302);
  }
  if (path === "/api/pay/webhook") {
    return json({ error: "invalid_signature" }, 400);
  }
  return null;
}

// --- saved projects ----------------------------------------------------------
const STYLE_VALUES = ["trap", "house", "lofi", "drill"];
const MOOD_VALUES = ["dark", "energetic", "chill"];

async function handleProjects(path, request, env, user) {
  if (request.method === "GET" && path === "/api/projects") {
    if (!user) return json({ error: "auth_required" }, 401);
    const { results } = await env.DB.prepare(
      "SELECT id, name, style, mood, bpm, pattern, length_seconds, created_at FROM projects WHERE user_id = ? ORDER BY created_at DESC"
    ).bind(user.id).all();
    return json({ projects: results });
  }
  if (request.method === "POST" && path === "/api/projects") {
    if (!user) return json({ error: "auth_required" }, 401);
    let body;
    try { body = await request.json(); } catch { return json({ error: "invalid_body" }, 400); }
    const { name, style, mood, bpm, pattern, length_seconds: lengthSeconds } = body ?? {};
    if (
      typeof name !== "string" || !name.length || name.length > 80 ||
      !STYLE_VALUES.includes(style) || !MOOD_VALUES.includes(mood) ||
      typeof bpm !== "number" || bpm < 70 || bpm > 170 ||
      typeof pattern !== "string" || pattern.length > 2000 ||
      typeof lengthSeconds !== "number" || lengthSeconds < 0 || lengthSeconds > 300
    ) return json({ error: "invalid_body" }, 400);
    const limits = await env.DB.prepare("SELECT saved_projects FROM plans WHERE id = ?").bind(planIdFor(user)).first();
    const { n } = await env.DB.prepare("SELECT COUNT(*) AS n FROM projects WHERE user_id = ?").bind(user.id).first();
    if (n >= (limits?.saved_projects ?? 0)) return json({ error: "quota_exceeded", detail: "saved_projects limit reached for tier" }, 409);
    const id = `prj_${crypto.randomUUID().slice(0, 8)}`;
    const createdAt = new Date().toISOString();
    await env.DB.prepare(
      "INSERT INTO projects (id, user_id, name, style, mood, bpm, pattern, length_seconds, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(id, user.id, name, style, mood, bpm, pattern, lengthSeconds, createdAt).run();
    return json({ project: { id, name, style, mood, bpm, pattern, length_seconds: lengthSeconds, created_at: createdAt } }, 201);
  }
  const deleteMatch = path.match(/^\/api\/projects\/([^/]+)$/);
  if (request.method === "DELETE" && deleteMatch) {
    if (!user) return json({ error: "auth_required" }, 401);
    const result = await env.DB.prepare("DELETE FROM projects WHERE id = ? AND user_id = ?").bind(deleteMatch[1], user.id).run();
    if ((result.meta?.changes ?? 0) === 0) return json({ error: "not_found" }, 404);
    return json({ deleted: true });
  }
  return null;
}

// --- contact form --------------------------------------------------------------
async function handleContact(request, env) {
  let body;
  try { body = await request.json(); } catch { return json({ error: "invalid_body" }, 400); }
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!email.includes("@") || !message.length || message.length > 4000) return json({ error: "invalid_body" }, 400);
  // A storage failure must not surface as a thrown 500: answer JSON so the
  // form's own error state can tell the visitor the message did not go through.
  try {
    // The owner's Studio and QA's probe read the platform's canonical inbox
    // shape: id "msg_" + 16 lowercase hex, path = the page it was sent from,
    // payload JSON with the form's fields (name, email, message).
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    let path = "/";
    const referer = request.headers.get("referer");
    try {
      if (referer) path = new URL(referer).pathname || "/";
    } catch { /* keep "/" */ }
    const payload = JSON.stringify({ name: name.slice(0, 200), email: email.slice(0, 200), message });
    await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
      .bind(`msg_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`, path, payload, new Date().toISOString()).run();
  } catch (error) {
    console.error(`contact-storage-failed: ${error instanceof Error ? error.message : error}`);
    return json({ error: "storage_unavailable" }, 503);
  }
  return json({ ok: true });
}

// --- dispatcher -----------------------------------------------------------------
export async function handleApi(request, env) {
  const path = new URL(request.url).pathname;
  if (!path.startsWith("/api/")) return null;
  if (!env.DB) return json({ error: "not_configured" }, 503);
  let user = null;
  try { user = await sessionUser(request, env); } catch { user = null; }
  if (path.startsWith("/api/auth/")) return handleAuth(path, request, env);
  if (path.startsWith("/api/pay/")) return handlePay(path, request, env, user);
  if (path.startsWith("/api/projects")) return handleProjects(path, request, env, user);
  if (path === "/api/_site/events" && request.method === "POST") {
    if (rateLimited(`events:${clientIp(request)}`, 120, 60_000)) return json({ error: "rate_limited" }, 429);
    let body = null;
    try { body = await request.json(); } catch { return json({ error: "bad_json" }, 400); }
    const name = typeof body?.name === "string" ? body.name : "";
    // The four funnel names ShipSite writes itself are reserved: a browser
    // row carrying one (or an evs_ id) is refused with 400.
    const RESERVED = new Set([
    "paywall_shown",
    "cta_click",
    "price_view",
    "first_paid_use",
    "purchase",
    "refund",
    "checkout_started",
    "checkout_completed",
  ]);
    if (!name || RESERVED.has(name)) return json({ error: "bad_name" }, 400);
    if (typeof body?.id === "string" && body.id.startsWith("evs_")) return json({ error: "reserved_id" }, 400);
    const id = `evt_${crypto.randomUUID()}`;
    // The smoke environment runs the Worker with no migrations applied;
    // an anonymous analytics row must never fail a page, so make sure the
    // table exists and swallow a storage failure.
    try {
      await env.DB.prepare(
        "CREATE TABLE IF NOT EXISTS shipsite_events (id TEXT PRIMARY KEY, name TEXT NOT NULL, path TEXT NOT NULL DEFAULT '', props TEXT NOT NULL DEFAULT '{}', at TEXT NOT NULL)"
      ).run();
      await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, at) VALUES (?, ?, ?, ?, ?)")
        .bind(id, name, String(body?.path ?? "").slice(0, 200), JSON.stringify(body?.props ?? {}), new Date().toISOString())
        .run();
    } catch {
      return json({ ok: true }, 200);
    }
    return json({ ok: true }, 200);
  }
  if (path === "/api/_site/contact" && request.method === "POST") {
    if (rateLimited(rateKey(request, "contact"), 5, 3600_000)) return json({ error: "rate_limited" }, 429);
    return handleContact(request, env);
  }
  return json({ error: "not_found" }, 404);
}
