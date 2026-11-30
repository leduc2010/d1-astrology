# Phases — Ortus Destiny, React Native port

Port of the Kotlin/Compose app (reference: `D:\DLAB\d1-astrology`, phases P0–P12 there, read-only).
Same features, flows and look. Status legend: `[ ]` todo · `[~]` in progress · `[x]` done (commit hash).

Rules for every phase: `npm run typecheck`, `npm run lint`, `npm test` green → local conventional commit
(never push) → review the diff (typescript/react reviewer), fix HIGH, log deferred items and parity gaps in `docs/BUGS.md`.

## P0 — Foundation
- [x] Separate git repo, Expo SDK 58 + TypeScript strict + Expo Router (`src/app/`), Jest (`jest-expo`), ESLint (`expo lint`)
- [x] Design system `src/designsystem/`: colors, type, spacing, shapes, motion tokens, gradients, icons, starfield, buttons, cards, chips, tab bar, sheets, inputs, wheel picker
- [x] Navigation: bottom bar (Today · Calendar · Charts · Ask AI · Me), child screens on the root stack, `src/navigation/routes.ts` helpers
- [x] Sound: cues ported from the Kotlin WAVs, one `SoundPlayer`, honours the Settings toggle, max one cue per action
- [x] i18n: i18next + converter from the Android `strings.xml` files, 14 locales (en default, vi, es, pt-BR, fr, de, ru, hi, id, ko, zh, ar, nl, bn)

## P1 — Engine (pure TS + tests)
- [x] Julian day, solar time, VN historical zones, lunar calendar (VN/CN meridian), Vietnam lunar switch years
- [x] Can chi, almanac (Trực, 28 tú, hoàng đạo hours, solar terms, festivals, moon phase, directions, life trigram)
- [x] Sun, planets, natal chart (angles, whole-sign houses, aspects)
- [x] BaZi pillars, details, luck pillars, strength; Tử Vi chart + brightness; match (BaZi, folk, synastry); yearly outlook
- [x] Every Kotlin engine test ported, incl. Swiss Ephemeris reference tolerances

## P2 — Splash, language, onboarding
- [x] Splash held until settings and profile load; language sheet (root layout, core/ui `LanguageSheet`)
- [x] Onboarding S01-01…08 (welcome, consent, solar/lunar date cross-check, time unknown allowed, place search + manual coords with optional UTC offset, name/gender, review with zone history, chart build)
- [x] Profile store (AsyncStorage), place catalog, true solar time, day turns at 23:00 true solar (core/data, bb14f24)

## P3 — Today + Calendar + Day detail
- [x] Today (date hero, pillars, hours grid, personal section, yearly outlook, day facts)
- [x] Calendar 1901–2099 month pager (6-week grid, legend, upcoming, week start setting)
- [x] Day detail (prev/next, pillars, hours, officer/mansion/moon/term, good/avoid, clash, disclaimer)

## P4 — Charts
- [x] Hub; Bát Tự (pillar table, ten gods, hidden stems, stages, nạp âm, balance, luck pillars, strength)
- [x] Tử Vi 4×4 grid, palace detail sheet, Tuần/Triệt/Thân, Tứ Hóa, star texts by brightness
- [x] Natal wheel (SVG), big three, planets with houses and texts, aspects, elements, unknown-time Moon

## P5 — Readings, Ask AI (mock), Match
- [x] Readings: lens switch, six topics with agreement counts, article, my trio, feedback, disclaimer
- [x] Ask AI mock: streamed sample answers, sources sheet, persisted daily quota + rewarded-ad stub, crisis notice (14 locales), investment decline, disclaimer
- [x] Match: saved pairs, add person (consent, on-device), result by system (synastry level bars, Bát Tự marks, folk bonds), ≤3 strengths / ≤3 cares, no total %

## P6 — Premium stub, Me, Profiles, Privacy
- [x] Billing interface + stub (Unknown/Free/Premium), paywall + My plan (hidden while `premiumEnabled=false`)
- [x] Me: language, sound, reduced motion, week start, personalised tips consent, usage consent; Profiles + edit birth details; Privacy erase-all; legal links hidden when blank; support lines

## P7 — Telemetry, ads stubs, translations check, RTL
- [x] Remote config defaults + clamps, analytics/crash no-ops behind usage consent (off by default); ad placements interface + stub (core/telemetry, wired in the root layout)
- [x] Locale key/placeholder check (`src/i18n/__tests__/locales.test.ts`, mirrors Kotlin `check_locales.py`), RTL for Arabic (`applyLayoutDirection` + one reload on switching direction)

## P8 — Verification
- [x] Walk every tab on the Android emulator (Expo Go); fix what it shows; final review (025a44c, 314e4f7, b8fffd1, 93db914)

## P9 — Online Ask AI (RN-only)
- [~] Cloudflare Worker proxy `server/ai-proxy` (OpenAI-compatible provider, Gemini by default, house-rules prompt, streaming, per-IP limit); app client `core/data/ai/askAi.ts` (expo/fetch streaming), chart summary without birth details, consent sheet + Privacy switch, refunds when nothing comes back. Offline answers stay when the build has no proxy URL. Open items: R030–R031.

## P10 — Animated splash (RN-only)
- [x] `features/splash/AppSplash` from the design file `lich-viet-splash_2.html`: vector sky, compass dial and moon (react-native-svg + Reanimated), one UI-thread clock, timings from the file's CSS (`splashTimeline.ts`, tested per moment), reduced motion shows the settled frame. Leaves after 3.6 s once fonts, settings and profile are in; the app mounts beneath it. Native launch screen is plain `#1C1240`. Differences from the file: R034.

## P11 — Real ads (RN-only)
- [~] `rn-ads` (own repo `~/DLAB/rn-ads` → private GitHub `leduc2010/rn-ads`, installed as a git dependency on a version tag): placement-based `AdManager` modelled on the Leansoft Android SDK (remote keys `ads_enabled`/`hien_qc`, `ad_enable_placement`, `ad_unit_id_placement` with unit lists, timeouts, `inter_intervals`), UMP consent then `initialize()`, revenue to analytics, `NativeAdContainer`. App: native ads on Calendar and Day in the C13 card, rewarded ad for Ask AI, Premium removes ads, the Privacy switch asks for non-personalised ads, "Ad privacy choices" row where UMP requires it. Debug builds load Google test units only. Open items: R037.

## P12 — Vedic astrology (RN-only)
- [~] Plan `docs/plans/P12-vedic.md`. P12.1–P12.5 done (engine, yogas, UI, content, AI readings); next: P12.6 D7/D24 and review, P12.4 content, P12.5 AI readings with rewarded unlock, P12.6 D7/D24 and review.

## Log
- 2026-11-02 — Repo created at `D:\DLAB\ortus-destiny-rn` (own git repo, per user request; not inside d1-astrology). Expo SDK 58, RN 0.88, React 19.3, TS 6.
- 2026-11-03 — P1 engine ported to `src/engine/` (pure TS, 25 modules, barrel `index.ts`); all 11 Kotlin engine test classes ported (93 tests) incl. Swiss Ephemeris tolerances. Rename: natal `elementBalance` → `zodiacElementBalance` (clashed with BaZi `elementBalance` in the barrel).
- 2026-11-03 — P0: design system (tokens checked against Kotlin `Dimens.kt`/`Color.kt` fixture, starfield via ported Kotlin `Random(seed)`), sound (`SoundPlayer`, 6 WAV cues), i18n (14 locales converted from `strings.xml`), route helpers. Flat route graph like Kotlin: tabs under `(tabs)`, child screens on the root stack.
- 2026-11-03 — Core: `src/core/model`, `core/data` (repositories, resolved birth, places, billing/ads stubs, eraser; 41 Kotlin tests ported), `core/reading`, `core/telemetry`, `core/ui` (text helpers, birth wheels, shared bits). App shell: splash hold, language, onboarding gate, consent, screen views by route name, ad placements (Free only), Premium offered (`EXPO_PUBLIC_PREMIUM_ENABLED`, off by default).
- 2026-11-03 — Features P2–P6 ported by parallel agents, each with every Kotlin feature test (onboarding 17, today/calendar 23, charts 8, AI, readings/match 31, me/premium 35); full suite 66 suites / 568 tests green. Shared bits moved into core/ui (date text, screen model, app links); `FadingScrollView` forwards its ref. Parity gaps R009–R016 in `docs/BUGS.md`. Next: review pass, then P8 emulator walk.
- 2026-11-03 — P8: walked every tab and child screen on the Android emulator in Expo Go with made-up birth data (onboarding, Today, Day detail, Calendar, Charts hub, Tử Vi, Bát Tự, Natal, Ask AI, Readings, My trio, Match add/result/remove, Me, Profiles, edit birth, Privacy + erase sheet, language sheet with 14 locales, Vietnamese and Arabic strings). Fixed: sheets under the status bar and tall sheet scrolling, `withAlpha` crash on rgba tokens (Natal), palace grid uneven widths and stale borders, link buttons stretching. Full suite 68 suites / 576 tests green. Remaining gaps R018–R025 in `docs/BUGS.md`. All phases done.
- 2026-11-16 — P10 animated splash; checked on the Pixel 8 emulator (dev build) against the design file frozen at 1.5 s, 2.5 s and 4.6 s in the browser. Full suite 73 suites / 638 tests green.
- 2026-11-16 — Scroll stutter on a real phone: starfield and halo moved off react-native-svg onto GPU-composited views, Reanimated direct UI prop updates on (R035); scroll fade cost still to measure on a device (R036). Release APKs are now built for ARM only (`-PreactNativeArchitectures=armeabi-v7a,arm64-v8a`, about 68 MB instead of 115 MB).
- 2026-11-16 — P11 rn-ads package and real ad wiring (react-native-google-mobile-ads 17.4); 76 suites / 664 tests green.
- 2026-11-16 — Firebase Remote Config + Analytics (React Native Firebase 27.1.1) behind the existing telemetry seams; new remote keys for ad timing and the `ai_online_enabled` kill switch; Remote Config template in `firebase/` (R038). 77 suites / 672 tests green.
- 2026-11-16 — Ads expanded to 12 Leansoft-style placements with native preloading, stale-ad expiry, ready-only interstitials, resume app-open ad, collapsible native overlay; Android navigation bar hidden in the app (expo-navigation-bar). 78 suites / 684 tests green.
- 2026-11-17 — rn-ads 0.2.0 packaged as an SDK: entry points `rn-ads`, `rn-ads/google`, `rn-ads/firebase`; `AdTheme` and network-free layouts; Google templates (`PlacementNativeAd`, `CollapsibleNativeAd`); `AdLoadingOverlay` with a minimum `loadingMs` before every full-screen ad; `useInterThen` / `useAppOpenAfterSplash`; tsc build to `lib/`, `npm pack` → `rn-ads-0.2.0.tgz`; README, CHANGELOG and a type-checked example. The app now uses thin wrappers around the SDK templates. 82 suites / 705 tests green; not re-walked on the emulator yet.
- 2026-11-17 — rn-ads moved to its own repository `~/DLAB/rn-ads` (own typecheck, lint, 52 tests). The app installs it from `vendor/rn-ads-0.2.1.tgz` (`file:` dependency) and the old path aliases are gone. To update: `npm pack --pack-destination ../d1-astrology.git/vendor` in the SDK, then `npm install ./vendor/rn-ads-<version>.tgz` here. 0.2.1: lint fixes surfaced by the standalone lint (`useNativeAd` resets during render, skeleton pulse in state). App 76 suites / 654 tests green; checked on the emulator after a Metro `--clear` restart.
- 2026-11-17 — rn-ads pushed to the private GitHub repo `leduc2010/rn-ads` (tag `v0.2.1`). The app depends on `git+https://github.com/leduc2010/rn-ads.git#v0.2.1`, and `vendor/` is gone. npm installs it source-only (no `lib/`); Metro, tsc and jest read `src/` through the `react-native` condition. EAS builds will need a read-only GitHub token (R039).
- 2026-11-17 — Native ad clicks fixed on Android (R040): rn-ads 0.2.2 registers leaf Text/Image assets, and a patch-package patch keeps react-native-google-mobile-ads 17.4.0 asset views clickable. App 76 suites / 654 tests green; checked by tapping every ad part on the emulator.
- 2026-11-27 — P12.1 Vedic engine (`src/engine/vedic/`): Lahiri ayanamsa (Swiss Ephemeris definition plus IAU 2006 precession, within 0.13″ of SE from 1900 to 2100), mean Rahu/Ketu, sidereal grahas with speed, retrograde, combustion and dignity, 27 nakshatras with pada, gana and yoni, vargas D1/D9/D10/D7/D24/D60, vargottama, 7 chara karakas, arudha and upapada, and Vimshottari maha- and antardashas. Checked against SE reference numbers for 5 made-up charts. 77 suites / 670 tests green. Plan: `docs/plans/P12-vedic.md`.
- 2026-11-27 — P12.2 Vedic yogas (`src/engine/vedic/yoga.ts`): the brief's 19 rules (Pancha Mahapurusha, Kendra–Trikona/Neecha Bhanga/Vipareeta Raja, Dhana, Lakshmi, Gajakesari, Sunapha/Anapha/Durudhara/Kemadruma, Budhaditya, Kala Sarpa, Manglik, Pitru) with Vedic drishti and sambandha; `topYogas` keeps at most three, one per kind, ranked by strength, lagna lord, Moon and D9 confirmation, deterministic. Content rule loosened at the owner's request: traditional wording (nợ nghiệp, tai ương, hạn) is allowed; still no death/illness/accident predictions or medical/investment advice (CLAUDE.md, Ask AI prompt). 78 suites / 687 tests green.
- 2026-11-27 — P12.3 Vedic UI: `/chart/vedic` (`VedicScreen`) with a North/South Indian SVG chart (`VedicChartDiagram`, geometry in `vedicChartLayout.ts`) and a D1/D9/D10 switch, special marks (lagna, AK, DK, UL, top three yogas with their basis), birth nakshatra (ruler, gana, yoni, edge/no-time notes), Vimshottari dashas with the running sub-period, a graha table (sign, degree, nakshatra-pada, house, dignity, retrograde, combust, vargottama), a glossary sheet and the ayanamsa footnote. Fourth Charts hub card. New setting `vedicChartStyle` (North by default). 145 RN strings in all 14 locales (non-en/vi by a translation pass; zh Jyotish terms worth a native review). Walked on the Pixel 8 emulator. 80 suites / 695 tests green.
- 2026-11-27 — P12.4 Vedic content: original portrait (2–3 sentences) and symbol for each of the 27 nakshatras, one-line meanings for the 19 yogas/doshas and karaka meanings for the seven grahas (shown under AK/DK), 81 strings in all 14 locales (non-en/vi by a translation pass; zh/ko symbol wording worth a native check). 80 suites / 696 tests green.
- 2026-11-30 — P12.5 Vedic AI readings: Worker route `POST /v1/vedic {kind, language, chart}` (`server/ai-proxy/src/vedic.ts`: Jyotish system prompt from the content brief, the five tasks overview/nakshatra/love/career/karma, 3000-token budget; 15 proxy tests). App: `vedicChartFacts` (English facts: D1/D9/D10 placements, house lords, karakas, UL, nakshatra, dasha years, yogas and doshas; no name, place, date or time), `HttpAskAi.readVedic`, `VedicReadingRepository` (readings kept per chart/kind/language/prompt version, unlocks per chart/kind; cleared by erase-all), readings card on the Vedic page (overview and nakshatra free; love, career and karma unlocked once per chart by the new `reward_vedic` rewarded ad, or free when rewarded ads are off or for Premium), reading screen `/chart/vedic-reading/[kind]` that streams, keeps and re-opens readings, AI consent reused. 22 strings in 14 locales. Lint now ignores `rn-ads` for import/no-unresolved (git dependency without lib/). 82 suites / 707 tests green. Needs `wrangler deploy` of the Worker and the Remote Config template (reward_vedic) before release.
- 2026-11-30 — Ask AI answers shorter and on point: the prompt treats chart facts as background (no recap of placements or earlier analysis unless asked, at most one placement named, direct first sentence, ≤120 words by default), and the app's chart summary now carries data only (topic facts, no written readings or headlines). Needs `wrangler deploy`. 82 suites / 708 tests green; proxy 15 tests.
- 2026-11-30 — Release crash fixed: R8 stripped WorkManager's Room database (`Failed to create an instance of androidx.work.impl.WorkDatabase` at launch). `plugins/withReleaseShrinking.js` keeps minify on and adds Room/WorkManager keep rules so `expo prebuild` keeps both. Release builds read `.env.production.local` (git-ignored: the deployed Worker URL and a new 32-char app key; the Worker's `APP_KEY` secret must match), while dev keeps `.env.local` (local `wrangler dev` at 10.0.2.2). APK 1.0.1 checked on the emulator.
- 2026-11-30 — Production Worker fixed: requests from Vietnam ran in Cloudflare's Hong Kong colo, where Gemini refuses calls (400); `wrangler.toml` now sets `[placement] region = "gcp:us-east4"` (runs in IAD). Worker `AI_API_KEY` and `APP_KEY` secrets reset to match. Chat checked end to end (short, direct answers; follow-ups do not recap). Vedic section titles now follow the reading language (prompt fix, needs another `wrangler deploy`).
