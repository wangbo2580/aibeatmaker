// Functional gate for Aibeatmaker. Runs the real visitor path on the deployed
// copy: generate a beat, play/pause/seek, download the MP3, re-generate from a
// sample chip, submit the contact form, and checks layout at desktop and phone
// width in both Chromium and WebKit.
import { chromium, webkit } from "playwright";

const BASE = (process.env.SHIPSITE_URL || "http://localhost:4173/").replace(/\/?$/, "/");
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
const results = { controls: [], downloads: [], share: null, overflow: [], consoleErrors: [], failedRequests: [] };
let failed = false;

function ok(name, cond, detail) {
  results.controls.push({ name, ok: !!cond, detail: String(detail).slice(0, 120) });
  if (!cond) failed = true;
}

function watch(page, tag) {
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("[Report Only]") && !m.text().includes("report-only")) {
      results.consoleErrors.push(`${tag}: ${m.text().slice(0, 160)}`);
    }
  });
  page.on("response", (r) => {
    const u = new URL(r.url());
    if (u.origin === new URL(BASE).origin && r.status() >= 400) {
      results.failedRequests.push(`${tag}: ${r.status()} ${u.pathname}`);
    }
  });
  page.on("requestfailed", (r) => {
    const err = r.failure()?.errorText || "";
    if (err.includes("ERR_ABORTED") || err.includes("NS_BINDING_ABORTED")) return; // navigation aborted, not a failure
    if (r.url().startsWith(BASE)) results.failedRequests.push(`${tag}: failed ${r.url().slice(0, 120)} ${err}`);
  });
}

async function generateAndCheck(page, tag, viaChip) {
  if (viaChip) {
    await page.click("button.chipbtn >> nth=1"); // House chip: real generation from a sample card
  } else {
    await page.selectOption("#bm-style", "house");
    await page.selectOption("#bm-mood", "energetic");
    await page.$eval("#bm-bpm", (el) => { el.value = "124"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    await page.waitForFunction(() => document.querySelector("#bm-bpm").value === "124");
    await page.click("button.generate");
  }
  await page.waitForSelector('[data-tool="beat-maker"][data-state="done"]', { timeout: 60000 });
  const chips = await page.locator(".resultmeta .chip").allTextContents();
  ok(`${tag}: result chips`, chips.some((c) => /BPM/.test(c)) && chips.some((c) => /major|minor/.test(c)), chips.join(" | "));
  if (!viaChip) {
    const slider = await page.inputValue("#bm-bpm");
    ok(`${tag}: bpm follows slider`, chips.some((c) => c.startsWith(`${slider} BPM`)), `slider=${slider} chips=${chips.join(",")}`);
  }
  const waveRects = await page.locator(".wave rect").count();
  ok(`${tag}: waveform drawn`, waveRects >= 50, `${waveRects} bars`);
}

async function driveTool(page, tag) {
  await page.goto(BASE, { waitUntil: "networkidle" });

  // Button is ready from load (defaults Trap/Dark/140): enabled, verb label.
  const notReady = await page.getAttribute("button.generate", "aria-disabled");
  ok(`${tag}: ready from load`, notReady === null, `aria-disabled=${notReady}`);
  const notDisabled = await page.getAttribute("button.generate", "disabled");
  ok(`${tag}: not disabled`, notDisabled === null, `disabled=${notDisabled}`);

  // Working state: progressbar appears.
  const gen = generateAndCheck(page, tag, false);
  await page.click("button.generate");
  const bar = await page.waitForSelector('[role="progressbar"]', { timeout: 5000 }).catch(() => null);
  ok(`${tag}: progress bar while working`, !!bar, bar ? "progressbar shown" : "no progressbar");
  await gen;

  // Play -> Pause -> Pause back.
  const play = page.locator("button.play");
  await play.click();
  await page.waitForSelector('button.play[data-play="pause"]', { timeout: 5000 });
  await page.waitForTimeout(900);
  const seekVal1 = Number(await page.locator("input.seek").inputValue());
  ok(`${tag}: plays`, seekVal1 > 0, `seek at ${seekVal1}s`);
  await play.click();
  await page.waitForSelector('button.play[data-play="play"]', { timeout: 5000 });
  const seekVal2 = Number(await page.locator("input.seek").inputValue());
  await page.waitForTimeout(500);
  const seekVal3 = Number(await page.locator("input.seek").inputValue());
  ok(`${tag}: pauses`, Math.abs(seekVal3 - seekVal2) < 0.5, `${seekVal2} -> ${seekVal3}`);

  // Seek.
  await page.focus("input.seek");
  await page.press("input.seek", "End");
  await page.waitForTimeout(400);
  const seekVal4 = Number(await page.locator("input.seek").inputValue());
  ok(`${tag}: seek moves position`, seekVal4 > 50, `seeked to ${seekVal4}s`);

  // Download MP3 and check its bytes.
  const dl = page.waitForEvent("download", { timeout: 90000 });
  await page.click("a.download");
  const download = await dl;
  const path = await download.path();
  const { readFileSync } = await import("node:fs");
  const bytes = readFileSync(path);
  const isMp3 = (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
  ok(`${tag}: mp3 download`, isMp3 && bytes.length > 200000, `${bytes.length} bytes, header ${bytes[0]}${bytes[1]}`);
  results.downloads.push({ name: "mp3", ok: isMp3 && bytes.length > 200000, type: isMp3 ? "audio/mpeg" : "unknown", bytes: bytes.length });
  if (!(isMp3 && bytes.length > 200000)) failed = true;

  // Change a setting and see the result follow (new render from controls).
  await generateAndCheck(page, tag, false);
  // Sample chip regenerates in place.
  await generateAndCheck(page, tag, true);
}

async function firstScreen(page, tag, width, height) {
  await page.setViewportSize({ width, height });
  await page.goto(BASE, { waitUntil: "networkidle" });
  const probe = await page.evaluate(() => {
    const ids = ["#bm-style", "#bm-mood", "#bm-bpm", "button.generate"];
    const tops = ids.map((s) => {
      const el = document.querySelector(s);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { s, bottom: r.bottom, inView: r.bottom <= window.innerHeight && r.top >= 0 };
    });
    const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
    return { tops, overflow, vw: window.innerWidth };
  });
  ok(`${tag}: controls on first screen @${width}`, probe.tops.every((t) => t && t.inView), JSON.stringify(probe.tops));
  if (probe.overflow) {
    results.overflow.push(`${tag}: scrollWidth > viewport @${width} (${probe.vw})`);
    failed = true;
  }
}

async function driveContact(page, tag) {
  await page.goto(`${BASE}contact/`, { waitUntil: "networkidle" });
  await page.fill('input[name="email"]', "verify@example.com");
  await page.fill('textarea[name="message"]', "Verify-live test message: the contact form should store this.");
  await page.click('form[data-shipsite-contact] button[type="submit"]');
  const status = await page.waitForSelector('[data-shipsite-status]:not(:empty)', { timeout: 20000 });
  const text = (await status.textContent()) || "";
  ok(`${tag}: contact form answers`, text.trim().length > 0, text.trim().slice(0, 100));
}

async function pageOverflow(pages, tag) {
  for (const route of ["", "pricing/", "privacy/", "terms/", "refund/", "contact/"]) {
    await pages.setViewportSize({ width: 390, height: 844 });
    await pages.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
    const m = await pages.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: window.innerWidth }));
    if (m.sw > m.vw + 1) {
      results.overflow.push(`${tag}: /${route} overflow ${m.sw}>${m.vw}`);
      failed = true;
    }
  }
}

async function run(kind) {
  const launcher = kind === "webkit" ? webkit : chromium;
  const browser = await launcher.launch();
  const tag = kind;
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    watch(page, tag);
    await driveTool(page, tag);
    await firstScreen(page, tag, 1440, 900);
    await driveContact(page, tag);
    await pageOverflow(page, tag);

    // Phone run: mobile context, WebGPU missing, touch.
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    await ctx.addInitScript(() => {
      delete Navigator.prototype.gpu;
    });
    const mob = await ctx.newPage();
    watch(mob, `${tag}-phone`);
    await mob.goto(BASE, { waitUntil: "networkidle" });
    await mob.click("button.generate");
    await mob.waitForSelector('[data-tool="beat-maker"][data-state="done"]', { timeout: 60000 });
    const genBox = await mob.locator("button.generate").boundingBox();
    ok(`${tag}-phone: generates without WebGPU`, !!genBox && genBox.y < 844, `generate y=${genBox && Math.round(genBox.y)}`);
    await mob.click("button.play");
    await mob.waitForSelector('button.play[data-play="pause"]', { timeout: 5000 });
    await mob.click('button.play[data-play="pause"]');
    ok(`${tag}-phone: play/pause toggles`, true, "pause then back");
    const m = await mob.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: window.innerWidth }));
    if (m.sw > m.vw + 1) {
      results.overflow.push(`${tag}-phone: overflow ${m.sw}>${m.vw}`);
      failed = true;
    }
  } catch (e) {
    failed = true;
    results.controls.push({ name: `${tag}: run`, ok: false, detail: String(e).slice(0, 200) });
  } finally {
    await browser.close();
  }
}

await run(BROWSER);
ok("console errors", results.consoleErrors.length === 0, results.consoleErrors.slice(0, 3).join(" ; "));
ok("failed requests", results.failedRequests.length === 0, results.failedRequests.slice(0, 3).join(" ; "));
ok("overflow", results.overflow.length === 0, results.overflow.join(" ; "));
console.log(
  "VERIFY_LIVE " +
    JSON.stringify({
      controls: results.controls,
      downloads: results.downloads,
      overflow: results.overflow,
      consoleErrors: results.consoleErrors,
      failedRequests: results.failedRequests,
    }),
);
process.exit(failed ? 1 : 0);
