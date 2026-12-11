# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-05 · Maker chose build: The [data-play] playback control is always present in the beat-maker result area in every tool state (idle "Your beat lands here", generating, done), disabled u — why: QA blocked again on the same acceptance finding after the previous build added data-play to the play button. A live-browser check on ver_60bf2f57-b6e shows the attribute exists once a beat is ready, but the control is unmounted in the idle (from run_60bf2f57-b6e-infra-qa)
- 2026-12-05 · Maker chose build: /pricing/ sells exactly the approved pricing contract: the Pro card and every price mention on the page show $9 per month (what checkout charges), never $16.99 — why: QA blocked on 5 findings; three are defects in built pages/spec files: the /pricing/ page displays $16.99 while the approved pricing contract and checkout both charge $9 (a copy defect against the contract, not a repricing question), the pr (from run_964dfcd8-8fe-infra-qa)
- 2026-12-05 · Pro 的价格以 Monetization Contract 为准：$9/月（checkout 也收 $9）。页面文案（如 $16.99、或"比 SOUNDRAW $16.99 便宜"的表述）若与 $9 冲突，一律按 $9 改页面，绝不反过来改合同或价格。/pricing/ 还必须逐条写明免费层许可：可商用、可上流媒体/DSP 发布（Spotify、TikTok、YouTube）、无按曲目收费 —— 这是 diff-2 的差异化承诺。 — why: run_964dfcd8-8fe-infra-qa 的 honest-selling:price-shown-not-charged 与 diff-2/beat-T8 检查：页面显示 $16.99 与合同矛盾；DSP 条款竞品全部不写，本站承诺写清。 (from run_964dfcd8-8fe-infra-qa)

## Open issues
- 2026-12-10 · lib/site-config.json vision entries reference /images/scenes/scene-*.png files that were never committed to public/ (no deletion in history); scripts/optimize-images.mjs prunes them from lib/image-manifest.json at build  — why: Found while reviewing the run_80f7ef93 repair diff: image-manifest.json lost 216 lines of scene entries; git ls-tree bd121ab shows public/images/scenes/ absent at the version the findings were filed on. (from run_9067a0b4-18c)
- 2026-12-10 · QA keeps finding: honest-selling:price-shown-not-charged: /pricing/: "Pro costs less than comparable plans from Suno ($10 a month, read 2026-12-05) and SOUNDRAW ($16.99 a month, read 2026-12-05)," shows Pro at $16.99 a m — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_4c6cc4fb-665-infra-qa)
- 2026-12-05 · Closed: route-1 jtbd-e2e trap-140-generate-and-hear ("click [data-play]: nothing on the page matches it") — fixed in BeatMaker.tsx: the player row (play button data-play, seek, Download MP3) is mounted in the result bay  — why: Root cause was conditional mounting: generation takes ~10 s on-device while the acceptance sample clicks at 2 s, so the selector matched nothing. recheck_item B1 (QA's own tools check on the deployed copy) and run_build_check both pass on this fix — do not re- (from run_f2c56c4c-363)
- 2026-12-05 · QA keeps finding: route-1 jtbd-e2e trap-140-generate-and-hear click "[data-play]" — cause identified 2026-12-05: the play control is conditionally mounted (plain-text result area while idle/generating), so the attribute  — why: Live browser on ver_60bf2f57-b6e: [data-play] exists as BUTTON "Play" only after data-state="done"; idle result area is text "Your beat lands here…", so the acceptance sample's click during the ~10 s render matches nothing. (from run_60bf2f57-b6e-infra-qa)

## Lessons
- 2026-12-10 · frozen_copy_cut on content/*.json: restore the removed sections with `git checkout HEAD -- content/<page>.json` — the committed version holds the full approved copy; never rebuild "approved" text from an old build output — why: run_be1b4185: a repair had dropped "Cancelling a plan" (refund.json) and "A beat or a result looks wrong" (contact.json); restoring both files from HEAD made the copy gate pass (build check 5ee457d PASSED), while the previous run's plan to regenerate from the  (from run_be1b4185-530)
- 2026-12-10 · 设计契约的 Components 章节检查按英文关键词判读，须用英文标题+英文条目名（Primary button / Text input…）写在 prose 里；控件边线禁用 #3a4250（对地仅 1.8:1），统一用 #596373；全站禁 1px 发丝分隔线（header/footer 用 surface 色块分隔）；Play→Pause 标签由 data-state CSS 切换（双 span），不能靠重渲染文字。 — why: 首页唯一一次渲染（run 首页 render 1）实测出这四类 blocker：controls:contrast、design-tell:hairline、tool-states:play-pause；修复已写入契约「首屏裁定」节，工程师照改、QA 复测。 (from run_04d2af6b-4c1-design)
- 2026-12-09 · PricingTiers.tsx keeps ONE set of tier cards in the DOM; the monthly/annual toggle switches prices/notes in place (const annual) — never render both period sets hidden/shown, that duplicated every feature sentence on /pr — why: run_42006fa5-dde found each intro sentence twice ("No account — runs in your browser" ×2 etc.); root cause was the old both-sets-plus-.tier.hide markup, removed in run_25c95504-5bb-bc23 (from run_25c95504-5bb)
- 2026-12-05 · Free-plan sites must keep a visible footer link to https://shipsite.ai ("Made with ShipSite.ai") — QA's commerce check (site-outcome:attribution) blocks every page without it; ours lives in SiteChrome.tsx SiteFooter + ui (from run_60bf2f57-b6e)
- 2026-12-05 · On-device generation takes ~9.6–10.9 s: any acceptance sample or script that clicks [data-play] or "Download MP3" must wait for data-state="done" — a fixed sleep (e.g. 2000 ms) fails against the real duration and is neve — why: run_964dfcd8-8fe-infra-qa: all three samples (trap-140-generate-and-hear, play-toggle, download-mp3) failed at a fixed 2 s wait; the same flows passed when waiting for data-state="done"; duration measured twice in a real browser. (from run_964dfcd8-8fe-infra-qa)
- 2026-12-05 · Aibeatmaker 设计已定稿为「Amber console」：深青 #0e2a2c 地 + 琥珀 #f4a83c、Anton/Atkinson、音序器步进格签名；首屏即工具（三控件 + Generate），永无登录模态与 token 计数。 — why: 五家竞品全部在生成处挡匿名访客（teardown T1/T9），这是本站唯一必赢点；后续设计与文案不得再给工具加控件或加墙。 (from run_624d3ab4-ab0-design)
