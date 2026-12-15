# Cosmic Tetris

A browser falling-block puzzle game ("Cosmic Tetris") with classic marathon
mechanics, SRS rotation with wall kicks, HOLD and NEXT previews, scoring with
combos / back-to-back / T-spin bonuses, streamed CDN music plus synthesized
sound effects, a pannable deep-space canvas background, full keyboard / mouse /
touch control, installable PWA behaviour with offline play after the first
online visit, and a runtime-switchable English / Russian interface.

The game is a static single-page application. There is **no backend, no
database, no account system and no remote API implemented by this repository**.
All progress is stored in the browser on the player's device. Music files are
not bundled: the playlist is imported from a jsDelivr-hosted shared asset
library (see [Known limitations](#known-limitations)).

## Table of contents

- [Project overview](#project-overview)
- [Key features](#key-features)
- [Technology stack](#technology-stack)
- [Project structure](#project-structure)
- [Architecture](#architecture)
- [Game rules](#game-rules)
- [Controls](#controls)
- [Localization and internationalization](#localization-and-internationalization)
- [Prerequisites](#prerequisites)
- [Installation and setup](#installation-and-setup)
- [Environment variables](#environment-variables)
- [Development](#development)
- [Available scripts](#available-scripts)
- [API documentation](#api-documentation)
- [Testing](#testing)
- [Build and production](#build-and-production)
- [Deployment](#deployment)
- [Security](#security)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## Project overview

Cosmic Tetris is a single-player, marathon-style falling-block game played in
a desktop or mobile browser. The player moves, rotates and drops tetrominoes
on a 10×20 field, completes lines to score points and raise the level, and
tries to beat a persistent high score. A run in progress is autosaved on the
device and can be resumed after a reload or a tab hide.

Main use cases:

1. **Play in the browser** — open the deployed site (or `npm run dev`) and
   press Play. No account or download is required.
2. **Install as an app (PWA)** — install to the home screen / desktop where
   the browser supports it, then play offline. The service worker precaches
   the app shell; music is cached at runtime after it has been streamed once.
3. **Play in two languages** — open the `/en/` or `/ru/` URL copy, or switch
   language in the menu/settings at any time without reloading the game.
4. **Develop / modify the game** — plain ES modules plus Vite; game logic is
   DOM-free and unit-tested with Vitest.

Live deployment (from the repository configuration) is a GitHub Pages project
site, by default `https://ecomsys.github.io/cosmic-tetris/`, with localized
copies at `/en/` and `/ru/`. A "Go to Universe" link in the menu returns to
the sibling Cosmic Games site, always carrying the currently active language
segment (`/cosmic-games/en/` or `/cosmic-games/ru/`).

## Key features

- **Guideline-style mechanics** — 10×20 visible field (+2 hidden spawn rows),
  SRS rotation states for all seven pieces, SRS wall kicks (separate tables
  for `I`, for `J/L/S/T/Z`, and a no-op table for `O`), 7-bag randomizer,
  ghost piece, lock delay with a cap of 15 move/rotate resets, line-clear
  animation phase.
- **HOLD and NEXT** — one-piece hold (once per falling piece, `C` / `Shift`
  or an upward swipe) and a single NEXT preview. The engine's `SevenBag.peek`
  can look ahead, but the UI renders exactly one NEXT piece.
- **Scoring system** — classic line tables × level, combo bonus,
  back-to-back multiplier (×1.5) for difficult clears (Tetris or T-spin),
  3-corner T-spin detection (full/mini, zero-line T-spins included),
  perfect-clear bonuses, 2 points per hard-drop cell, 1 point per
  soft-drop cell. Levels rise every 10 lines; gravity speeds up from
  800 ms/row at level 1 to 70 ms/row at level 15 and keeps shrinking
  (floor 35 ms/row) beyond that.
- **Run persistence** — an in-progress run (board, queue, score, timers,
  hold state) is serialized (version 1) and autosaved about once per second,
  on pause, on level-up and on page hide. The menu offers Resume when a
  saved run exists, and a confirmation dialog before discarding it via
  New Game.
- **Three input methods at once** — keyboard (with DAS/ARR auto-shift),
  mouse drag gestures, and touch gestures on the board. Soft-drop can be
  requested by several devices simultaneously; it stays active until the
  last source releases.
- **Audio** — a shuffled, no-immediate-repeat music playlist streamed from
  jsDelivr with fade in/out and automatic skipping of broken tracks, plus
  fully synthesized Web Audio sound effects (oscillator/noise based, with a
  soft limiter and per-sound throttling). Music and SFX have independent
  toggles and volume sliders. Audio starts only after a user gesture, as
  required by browsers.
- **Rendering** — Canvas 2D everywhere: cached glossy block sprites with
  glow, ghost piece, animated line clears, and a pre-rendered animated
  nebula/starfield background that respects `prefers-reduced-motion`.
- **PWA / offline** — installable manifest, prompt-mode service-worker
  updates (the player confirms the update banner; the app never reloads
  silently), precache of all localized HTML shells, and runtime
  `CacheFirst` caching of streamed music under `/tracks/`.
- **Bilingual UI (EN/RU)** — runtime switching without reload, localized
  `<head>` metadata and visible text in static `/en/` and `/ru/` page
  copies generated at build time, locale-aware score formatting, and
  Back/Forward support for the language URL segment. See the
  [localization section](#localization-and-internationalization).
- **Fullscreen and install helpers** — guarded Fullscreen API wrapper with
  a once-per-tab offer dialog, and PWA install flows for Chromium
  (`beforeinstallprompt`), iOS Safari (manual "Add to Home Screen"
  instructions), and other browsers (manual instructions modal).

## Technology stack

| Area | Technology |
|---|---|
| Language | Plain JavaScript (ES modules, `"type": "module"`), HTML, CSS — no framework, no TypeScript |
| Build/dev tool | [Vite](https://vitejs.dev/) (`^7.2.2` in `package.json`; lockfile resolves 7.3.8) |
| PWA | `vite-plugin-pwa` (`^1.1.0`) generating the manifest and Workbox service worker (`docs/sw.js`, `docs/workbox-*.js`) |
| Testing | [Vitest](https://vitest.dev/) (`^4.0.8`) running in Node (no DOM environment; tests stub what they need) |
| Rendering | Canvas 2D API, `requestAnimationFrame` loop |
| Audio | HTML `Audio` element for streamed music; Web Audio API for synthesized SFX |
| External runtime dependency | Music playlist imported from jsDelivr: `https://cdn.jsdelivr.net/gh/ecomsys/cosmic-game-assets@v1.0.0/exports/cdn-tracks.js` (see limitations) |
| Persistence | Browser `localStorage` (settings + run) and `sessionStorage` (one fullscreen offer per tab) |
| CI/CD | GitHub Actions (`.github/workflows/deploy.yml`): Node 22, `npm ci`, tests, GitHub Pages deploy |
| Hosting | Static hosting of the `docs/` build output (GitHub Pages by default) |

There are no runtime npm dependencies; everything in `devDependencies` is
build/test tooling. `package.json` has no `engines` field — the only pinned
Node version in the repository is **22** in the GitHub Actions workflow.

## Project structure

```text
.
├── index.html                  # Page shell: menu, game screen, all modal dialogs, <head> SEO/i18n bootstrap
├── vite.config.js              # Vite + PWA + build-time SEO/localized-page generation (see below)
├── package.json                # Scripts and devDependencies (private package, version 1.0.0)
├── package-lock.json           # Locked dependency tree
├── serve-subpath.mjs           # Standalone static server for checking a subpath build (not an npm script)
├── scripts/
│   └── verify-seo-pwa.mjs      # Manual post-build SEO/PWA verification script (not an npm script)
├── assets/                     # Vite publicDir: copied to the build output as-is
│   ├── icons/                  # favicons, PWA icons (192/512, maskable, apple-touch)
│   ├── images/                 # og-image.png / og-image-ru.png (1200×630 social previews)
│   ├── robots.txt
│   └── sitemap.xml             # Lists /, /en/, /ru/ with hreflang alternates
├── src/
│   ├── main.js                 # Entry point: wires engine, UI, audio, input, loop, persistence, SW registration
│   ├── styles/main.css         # All styles
│   ├── config/gravity.js       # Gravity table (ms/row per level) and levelFromLines()
│   ├── game/
│   │   ├── constants.js        # Board size, piece types, colors, TIMING (DAS/ARR/lock delay/…)
│   │   ├── board.js            # Grid, collision, locking, row clearing
│   │   ├── pieces.js           # SRS shapes for all 7 pieces × 4 rotations, createPiece()
│   │   ├── rotation.js         # SRS wall-kick tables and tryRotate()
│   │   ├── randomizer.js       # SevenBag (7-bag randomizer)
│   │   ├── scoring.js          # Line/T-spin/perfect-clear scoring, T-spin detection
│   │   └── engine.js           # TetrisEngine: pure simulation, events, run serialize/restore
│   ├── render/
│   │   ├── renderer.js         # BoardRenderer (ghost, clear animation) and PreviewRenderer (NEXT/HOLD)
│   │   └── background.js       # SpaceBackground: nebula, twinkling/drifting stars, shooting stars
│   ├── input/
│   │   ├── keyboard.js         # KeyboardInput: key map, DAS/ARR, modal-dialog guards
│   │   ├── gesture.js          # GestureRecognizer: pure pointer-gesture → action translation
│   │   ├── mouse.js            # MouseControls (mouse/pen drags; hard drop disabled by design)
│   │   ├── touch.js            # TouchControls (touch/pen board gestures; hard drop disabled)
│   │   ├── mouseControls.js    # Re-export shim: `export * from './mouse.js'`
│   │   └── mouseInput.js       # Re-export shim: `export * from './mouse.js'`
│   ├── audio/
│   │   ├── audio.js            # MusicPlayer, SoundEffects (synthesized), AudioManager facade
│   │   └── musicTracks.js      # Re-exports CDN_TRACKS from jsDelivr; freezes MUSIC_TRACKS playlist
│   ├── i18n/i18n.js            # DICTIONARIES (ru/en), language resolution, t(), applyTranslations()
│   ├── storage/storage.js      # loadSettings/saveSettings (localStorage), formatScore()
│   └── ui/
│       ├── ui.js               # UI class: screens, HUD, settings, toasts, pause/game-over flows
│       ├── install.js          # beforeinstallprompt handling, standalone/iOS detection
│       └── fullscreen.js       # Guarded Fullscreen API wrapper
├── tests/
│   ├── game.test.js            # 7-bag, pieces, board, SRS kicks, scoring, engine, run restore
│   ├── gesture.test.js         # GestureRecognizer behaviour
│   ├── i18n-storage.test.js    # Language resolution, Universe URLs, storage guards, volume defaults
│   ├── sfx.test.js             # SoundEffects/AudioManager with a fake AudioContext (see Testing note)
│   └── fixtures/cdn-tracks.js  # Test stand-in for the jsDelivr playlist module
├── info/manual.txt             # Internal handover note — partly outdated, NOT authoritative (see limitations)
└── docs/                       # Build output (Vite outDir). Generated; do not edit by hand
    ├── index.html              # Root copy (x-default = English)
    ├── en/index.html, ru/index.html   # Localized copies generated at build time
    ├── build/                  # Hashed JS/CSS bundles (assetsDir)
    ├── sw.js, workbox-*.js     # Service worker
    ├── manifest.webmanifest
    └── icons/, images/, robots.txt, sitemap.xml
```

Entry points:

- **Dev / browser entry:** `index.html` loads `/src/main.js` as a module.
- **Build entry:** the same `index.html` through Vite; `vite.config.js`
  post-processes it into the root copy plus `en/` and `ru/` copies.
- **Test entry:** `vitest run` over `tests/*.test.js`, configured inline in
  `vite.config.js` (`test.alias`).

## Architecture

The app is layered so that the simulation never depends on the DOM:

```text
index.html ──► src/main.js (composition root / game loop)
                 │
                 ├── storage/storage.js ── localStorage (settings + saved run)
                 ├── i18n/i18n.js ──────── dictionaries, applyTranslations()
                 ├── game/engine.js ────── pure simulation (update(dt), events)
                 │      ├── board.js · pieces.js · rotation.js
                 │      ├── randomizer.js (SevenBag) · scoring.js
                 │      └── config/gravity.js
                 ├── input/ ── keyboard.js / mouse.js / touch.js
                 │      └── all translate into engine calls; softDrop is
                 │          reference-counted per source ('keyboard'|'mouse'|'touch')
                 ├── render/ ─ renderer.js (board + previews), background.js
                 ├── audio/ ── audio.js (MusicPlayer + SoundEffects), musicTracks.js (CDN)
                 └── ui/ ───── ui.js (+ install.js, fullscreen.js)
```

How it fits together:

1. **Boot (`src/main.js`).** Settings are loaded, the initial language is
   resolved (URL segment → saved preference → browser → English) *before*
   any text renders, the Chromium install prompt is captured, and the
   engine, audio, renderers, inputs and UI are constructed and wired.
2. **Game loop.** One `requestAnimationFrame` loop clamps `dt` to 100 ms,
   calls `engine.update(dt)` and `keyboard.update(dt)` (DAS/ARR),
   redraws the board and (only when changed) the NEXT/HOLD previews,
   syncs the HUD, draws the background, and autosaves progress about once
   per second while playing/paused. The loop pauses simulation work while
   the tab is hidden; `visibilitychange` also pauses the engine and
   persists progress.
3. **Engine events.** `TetrisEngine` emits typed events (`start`, `spawn`,
   `move`, `rotate`, `lock`, `harddrop`, `hold`, `lineclear`, `tspin`,
   `levelup`, `pause`, `resume`, `gameover`). `main.js` forwards them to
   the UI (toasts, sounds, overlays) and reacts to the persistence-relevant
   ones (game over → clear saved run; level-up/pause → save snapshot).
4. **Input.** Keyboard, mouse and touch are all attached simultaneously;
   each calls the same engine methods. Mouse/touch share the pure
   `GestureRecognizer` (tap = rotate, horizontal drag = move, downward
   drag = soft drop, upward swipe = hold). Both pointer adapters disable
   hard drop by design (`hardDropEnabled: false` and a no-op handler) —
   hard drop is keyboard-only (Space). Note the settings text mentions a
   fast downward swipe as hard drop for mouse; that string is
   `mouse.hardDrop` in the dictionary, but the mouse handler intentionally
   never hard-drops.
5. **Rendering.** `BoardRenderer` draws a cached offscreen board background
   (rebuilt on resize) and cached per-piece block sprites, the ghost
   piece, and the clear-row flash animation. Device pixel ratio is capped
   at 2. `SpaceBackground` pre-renders the nebula once and animates stars
   and occasional shooting stars each frame; with
   `prefers-reduced-motion` stars stop drifting and shooting stars are
   disabled.
6. **Persistence.** `storage.js` owns one `localStorage` key,
   `cosmic-tetris:v1`, holding settings plus the serialized run. Automatic
   saves are guarded: if the stored value changed externally (site data
   cleared, another tab wrote), the stale in-memory object is *not*
   written back. Explicit user actions (sliders, toggles, language switch)
   save with `{ force: true }`. See [Settings storage details](#settings-storage-details) below.
7. **Service worker.** `vite-plugin-pwa` is configured with
   `injectRegister: false`; `main.js` registers it manually via
   `registerSW` from `virtual:pwa-register`, with `immediate: true`.
   Updates are prompt-mode: a new worker waits until the player presses
   Update in the banner (`updateSW(true)`), so a game in progress is never
   force-reloaded.

Build-time page generation (`vite.config.js`, plugin
`cosmic-localized-pages`): during `generateBundle` (pre, before the PWA
plugin) and again in `closeBundle`, the built `index.html` is rewritten
into three copies — root (x-default English), `/en/`, `/ru/` — with
localized title/meta/canonical/hreflang/Open Graph/Twitter/JSON-LD heads
and translated visible text + `aria-label`/`title` attributes, all sourced
from the same `DICTIONARIES` the runtime UI uses. There is no second
translation source. The localized copies are one level deeper, so their
relative asset URLs (`./…`, `icons/…`, `images/…`) are rewritten to
absolute base-relative paths.

## Game rules

Constants live in `src/game/constants.js` (`COLS=10`, `VISIBLE_ROWS=20`,
`HIDDEN_ROWS=2`, `SPAWN_X=3`, `SPAWN_Y=2` — pieces spawn on the first
visible row), `src/config/gravity.js`, and `TIMING`
(`das: 140`, `arr: 30`, `softDropInterval: 35`, `lockDelay: 500`,
`maxLockResets: 15`, `clearAnimation: 170`, all ms).

- **Gravity / levels:** `level = floor(lines/10) + 1`. Fall interval per
  level (ms/row): L1 800, L2 720, L3 630, L4 550, L5 470, L6 380, L7 300,
  L8 220, L9 160, L10 120, L11 100, L12 90, L13 80, L14 75, L15 70; beyond
  L15 it decreases by 3 ms/level to a floor of 35 ms/row.
- **Lock delay:** a grounded piece locks after 500 ms; successful moves and
  rotations on the ground reset the timer, at most 15 times per piece.
- **Scoring** (`src/game/scoring.js`, multiplied by level): Single 100,
  Double 300, Triple 500, Tetris 800; full T-spin 400/800/1200/1600 for
  0–4 lines; T-spin mini 100/200/400/600. Combo bonus
  `(combo−1) × 50 × level`. Back-to-back ×1.5 on a difficult clear
  (Tetris or any T-spin with lines) when the previous clear was also
  difficult. Perfect-clear bonuses 800/1200/1800/2000 × level for
  1/2/3/4 lines.
- **T-spin detection:** classic 3-corner rule plus "last action was a
  rotation"; both front corners ⇒ full, otherwise mini. Zero-line T-spins
  are scored via a dedicated `tspin` event.
- **Game over:** block-out (spawn collides) or lock-out (piece locks fully
  above the visible field / above the board top).
- **Phases:** `falling` and `clearing` (170 ms animation before rows are
  removed and the next piece spawns).

### Settings storage details

`localStorage` key `cosmic-tetris:v1` (defaults in code):

| Field | Default | Meaning |
|---|---|---|
| `language` | `'en'` | Saved UI language (`'en'` / `'ru'`, normalized) |
| `musicEnabled` / `musicVolume` | `true` / `0.25` | Music toggle and volume (0–1, clamped) |
| `sfxEnabled` / `sfxVolume` | `true` / `0.5` | Sound-effects toggle and volume (0–1, clamped) |
| `highScore` | `0` | Best score on this device |
| `lastLevel` | `1` | Highest level reached |
| `bestLines` | `0` | Most lines in one run |
| `run` | `null` | Serialized in-progress run (engine version 1) or `null` |

Other storage keys: `cosmic-universe-lang` in `localStorage` (shared with
the Cosmic Universe site; written whenever the Universe link is bound,
refreshed or clicked) and `cosmic-tetris:fullscreen-offer:v1` in
`sessionStorage` (shows the fullscreen offer at most once per tab).

## Controls

Keyboard (`src/input/keyboard.js`, by `KeyboardEvent.code`):

| Key | Action |
|---|---|
| `←` / `→` | Move (with DAS 140 ms / ARR 30 ms auto-shift) |
| `↓` | Soft drop (1 point per cell) |
| `↑` or `X` | Rotate clockwise |
| `Z` or `Ctrl` | Rotate counter-clockwise |
| `Space` | Hard drop (2 points per cell) |
| `C` or `Shift` | Hold |
| `P` or `Esc` | Pause / resume |

Keyboard input is suppressed while the settings or new-game dialogs are
open, while typing in a text field, and Space/Enter on a focused button is
left to the button. Pause is ignored during the level-up overlay.

Pointer gestures on the board (mouse and touch adapters over
`GestureRecognizer`):

| Gesture | Action |
|---|---|
| Tap / click (no drag) | Rotate clockwise |
| Drag left/right | Move one cell per step (~board-width/16–18 px, clamped) |
| Drag down | Soft drop while held |
| Flick down fast | Hard drop — **only if the recognizer is built with hard drop enabled; both shipped adapters disable it** (keyboard Space remains the hard-drop path) |
| Swipe up | Hold |

## Localization and internationalization

Localization is fully implemented for two languages and is a first-class
part of the architecture (runtime dictionaries + build-time localized page
copies). There is no i18n library.

### Languages, default and fallback

| Item | Value |
|---|---|
| Supported languages | `en` (English), `ru` (Russian) |
| Default language | `en` — `DEFAULT_LANGUAGE` in `src/i18n/i18n.js`; also the manifest `lang` and the root (x-default) page copy |
| Fallback locale/rule | English everywhere: unknown language codes normalize to `en` (`normalizeLanguage`), a missing translation key falls back to the English dictionary, then to the key itself (`t()`), and the BCP-47 locale (`getLocale()`) falls back to `en-US` |
| BCP-47 locales | `en` → `en-US`, `ru` → `ru-RU` (the `LOCALES` map in `i18n.js`) |

### Where translations live

All user-facing strings are in two flat dictionaries, `DICTIONARIES.ru`
and `DICTIONARIES.en`, in **`src/i18n/i18n.js`** — there are no per-language
JSON files. Keys are dot-namespaced by area (`menu.*`, `hud.*`, `settings.*`,
`install.*`, `pause.*`, `gameover.*`, `result.*`, `aria.*`, `hints.*`,
`mouse.*`, `touch.*`, `clear.*`, `levelup.*`, `combo`, `toast.level`,
`seo.title`, `seo.description`, `nav.universe`, …). Templates use simple
`{name}` placeholders replaced by `t(key, vars)`
(e.g. `'toast.level': 'LEVEL {level}'`, `'combo': '×{n} COMBO'`).
Composite labels (line-clear names, T-spin/perfect/B2B parts) are assembled
by `clearLabelText()` from small keys rather than stored as whole sentences.

### How the current language is determined

Priority order (implemented identically in the pre-paint inline script in
`index.html` and in `resolveInitialLanguage()` / `main.js`):

1. **URL path segment** — the first `/ru/` or `/en/` segment anywhere in the
   pathname (`languageFromPath`). This always wins.
2. **Saved preference** — `language` field of `cosmic-tetris:v1` in
   `localStorage`.
3. **Browser language** — first entry of `navigator.languages` whose primary
   subtag is `ru` or `en` (`languageFromBrowser`).
4. **English** (`en`).

`?lang=` query parameters are **not** used anywhere and are actively
stripped from the Universe return URL.

### Switching languages

- UI: RU/EN buttons exist in the main menu and in Settings
  (`#lang-switch-menu`, `#lang-switch-settings`). `UI` calls
  `setLanguage(next, { push: true })`, which updates the URL with
  `history.pushState` to `pathForLanguage()` (replaces an existing
  `/en/`/`/ru/` segment or appends one after the base path, keeping the
  trailing slash), repaints all `[data-i18n]` / `[data-i18n-aria]` /
  `[data-i18n-title]` elements, sets `<html lang>` and `document.title`,
  and notifies listeners (Universe link, UI sync).
- Back/Forward: a `popstate` listener in `main.js` switches language when
  the URL segment changes.
- No reload happens on switch; the game state is untouched.
- Before first paint, `<html class="i18n-pending">` hides the body until
  `applyTranslations()` removes the class (with a `<noscript>` override),
  while the inline script sets the correct `lang` early to avoid flashing
  the wrong language.

### Build-time localized copies and SEO

`vite.config.js` generates `docs/index.html` (English, `hreflang=x-default`),
`docs/en/index.html` and `docs/ru/index.html` from the UI dictionaries:
localized `<title>`, meta description, canonical, `hreflang` alternates,
Open Graph and Twitter cards (with per-language OG images), JSON-LD, and
translated visible text/ARIA attributes — so crawlers and no-JS visitors
see fully localized static pages. `assets/sitemap.xml` and
`assets/robots.txt` point at the production GitHub Pages URLs.

### Date, time, number and currency formatting

- **Dates/times:** the app displays no dates or times, and implements **no**
  `Intl.DateTimeFormat` usage.
- **Numbers:** scores and point popups are formatted with
  `formatScore(value, locale)` in `src/storage/storage.js`, which uses
  `Number.prototype.toLocaleString(locale)` with the active BCP-47 locale
  from `getLocale()` (`ru-RU` groups thousands with a narrow space,
  `en-US` with a comma). Note the function's own default parameter is
  `'ru-RU'`, but every UI call site passes `getLocale()`. Levels and line
  counts are rendered as plain integers.
- **Currency:** not applicable — the game has no prices or payments.

### Adding a new language

The dictionaries are keyed dynamically (`LANGUAGES =
Object.keys(DICTIONARIES)`), but several places hardcode `en`/`ru`. To add,
say, `de`, you must touch all of these — missing one produces a partially
localized app:

1. `src/i18n/i18n.js` — add a `DICTIONARIES.de` object with every key
   (English is the per-key fallback, so missing keys degrade to English);
   add `de: 'de-DE'` to the `LOCALES` map.
2. `index.html` — add a `DE` button to both language switches; extend the
   inline pre-paint script's segment/browser checks (`s === 'de'`,
   `primary === 'de'`).
3. `vite.config.js` — extend the localized-copies loop (`['en', 'ru']`),
   `seoBlock()` locale tag/image selection, and hreflang links. The
   root copy currently hardcodes English as x-default.
4. `assets/sitemap.xml` / `assets/robots.txt` — add the new URL and
   alternate; `robots.txt` currently names the production origin.
5. Anything matching on literal `'ru'`/`'en'` pairs by hand (search for
   `=== 'ru'` across `src/`).
6. Tests — `tests/i18n-storage.test.js` asserts specific en/ru values; add
   equivalent coverage and, ideally, a dictionary key-parity test (none
   exists today; parity is currently maintained by hand).

### Known i18n limitations

- Exactly two languages; the places listed above are hardcoded lists, not
  configuration.
- No pluralization rules, gender handling, or RTL support; templates are
  plain `{name}` substitution, and word order is fixed by the dictionary
  strings.
- The manifest description in `vite.config.js` is a hardcoded Russian
  string while `lang` is `'en'` — install dialogs may show Russian text
  regardless of UI language.
- Some in-code log/console messages are in Russian (e.g. storage warnings)
  and are not localized; they are developer-facing only.
- `index.html` ships with Russian placeholder text in `data-i18n` elements
  that is always replaced at runtime (or by the build transform for the
  static copies); with JavaScript disabled on the root dev page, the
  placeholders are what you see.

## Prerequisites

- **Node.js 22 LTS** (the version pinned in CI) and npm. `package.json`
  declares no `engines` range, so other recent Node versions may work, but
  22 is the only verified one. Vite 7 itself requires a modern Node
  (20.19+ / 22.12+).
- A modern evergreen browser for playing (Chrome/Edge/Firefox/Safari).
  The build targets `es2020`. PWA install prompts are Chromium-only;
  iOS Safari gets manual instructions.
- Network access for `npm install`, and at runtime for the jsDelivr music
  playlist on first play (the app shell works offline after precaching,
  but uncached music needs the network).

No database, server runtime, environment files, or system packages are
required.

## Installation and setup

```bash
git clone <repository-url> cosmic-tetris
cd cosmic-tetris
npm ci            # or: npm install
```

Then run the dev server (see [Development](#development)) or build for
production (see [Build and production](#build-and-production)).

There is no `.env` file and no required configuration step: defaults work
out of the box. The deployed origin in generated SEO metadata defaults to
`https://ecomsys.github.io/cosmic-tetris/` unless overridden (see
[Environment variables](#environment-variables)).

## Environment variables

No `.env` files exist in the repository. The following environment
variables are read by the build config and helper scripts:

| Variable | Description | Required | Example |
|---|---|---|---|
| `BASE_PATH` | Vite base path for the build. Defaults to `/<repo>/` when `GITHUB_REPOSITORY` is set (GitHub Actions), otherwise `/`. Use it for subpath hosting such as GitHub Pages project sites. | No | `BASE_PATH=/cosmic-tetris/` |
| `SITE_ORIGIN` | Overrides the production origin used in SEO URLs (canonical, OG, sitemap-style absolute links). When set, `siteRoot` becomes `SITE_ORIGIN + BASE_PATH`. | No | `SITE_ORIGIN=https://example.com` |
| `GITHUB_REPOSITORY` | Set automatically by GitHub Actions (`owner/repo`). Used to derive `base` (`/<repo>/`) and the default origin (`https://<owner>.github.io`) when `BASE_PATH`/`SITE_ORIGIN` are absent. | No (CI-provided) | `ecomsys/cosmic-tetris` |
| `PORT` | Port for `serve-subpath.mjs` only (default `5180`). Not used by Vite. | No | `PORT=4173` |
| `SUBPATH` | Path prefix printed by `serve-subpath.mjs` (default `/cosmic-tetris`). Cosmetic — the server serves the docs root as-is. | No | `SUBPATH=/cosmic-tetris` |
| `DOCS_ROOT` | Directory served by `serve-subpath.mjs` (default `./docs`). | No | `DOCS_ROOT=./docs` |

Build-only note: the Vite config also reads `process.env` directly for the
above; there are no runtime (browser) environment variables — the shipped
app reads nothing from the environment.

## Development

```bash
npm run dev        # Vite dev server; default http://localhost:5173/ with base '/'
npm run test:watch # Vitest in watch mode
```

- Hot reload is provided by Vite for JS/CSS/HTML edits.
- The PWA service worker is **disabled in dev**
  (`devOptions.enabled: false`), so dev does not cache anything; the app
  behaves like a plain web page.
- Always open the game over `http://localhost…`, never via `file://` —
  ES modules, the service worker and relative URLs break from disk.
- To preview a subpath (GitHub Pages-style) build locally, use
  `node serve-subpath.mjs` after a `BASE_PATH=… npm run build` (it serves
  `docs/`; note it maps URLs onto the docs root, so request paths should
  match how you built — see Troubleshooting).

Debugging: game logic (`src/game/`, `src/input/gesture.js`,
`src/i18n/i18n.js`, `src/storage/storage.js`) is framework-free and runs
under Vitest in Node, which is the fastest way to reproduce logic issues.
Browser-only code (rendering, audio contexts, pointer capture) needs a real
browser; the SFX code accepts an injected context factory, which the tests
use.

## Available scripts

From `package.json`:

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite dev server (base `/`, port 5173 by default) |
| `npm run build` | Production build into `docs/` with base from `BASE_PATH` / `GITHUB_REPOSITORY` / `/` |
| `npm run build:gh` | `BASE_PATH=/cosmic-tetris/ vite build` — GitHub Pages project-site build |
| `npm run preview` | Serve the built `docs/` output locally (Vite preview) for a production-like check |
| `npm test` | Run the Vitest suite once (`vitest run`) |
| `npm run test:watch` | Run Vitest in watch mode |

Not npm scripts, but part of the repo:

| Command | Description |
|---|---|
| `node scripts/verify-seo-pwa.mjs` | Post-build check: serves `docs/` on port 4202 under `/cosmic-tetris`, verifies localized heads/OG images exist, and that `sw.js` precaches `index.html`, `en/index.html`, `ru/index.html` and the manifest. Requires a prior build (`docs/index.html` must exist). Static checks only — it does not drive a browser. |
| `node serve-subpath.mjs` | Minimal static file server for build output (env: `PORT`, `SUBPATH`, `DOCS_ROOT`) |

## API documentation

**Not applicable.** This repository implements no HTTP API of its own: no
endpoints, no request/response formats, no authentication. The only
network resources at runtime are static files (the built app) and the
music MP3s streamed from jsDelivr (`cdn.jsdelivr.net/gh/ecomsys/…`),
played through an `<audio>` element; broken tracks are skipped
automatically. The engine's internal event interface is documented by the
code in `src/game/engine.js` (`TetrisEngine` emits `start`, `spawn`,
`move`, `rotate`, `harddrop`, `lock`, `lineclear`, `tspin`, `levelup`,
`hold`, `pause`, `resume`, `gameover`).

## Testing

- **Framework:** Vitest (`npm test` = `vitest run`; `npm run test:watch`
  for watch mode), running in the default Node environment — no jsdom,
  no browser automation, no coverage configuration in the repo.
- **Suites** (in `tests/`):
  - `game.test.js` (24 tests) — 7-bag invariants, piece shapes, board
    collision/clearing, SRS wall kicks (incl. the dedicated I table),
    scoring tables, T-spin detection, engine behaviour (hard drop, hold,
    soft-drop scoring, level-up, pause, game over) and run
    serialize/restore (incl. menu-Resume `startActive` semantics).
  - `gesture.test.js` (9 tests) — tap-to-rotate, horizontal stepping,
    hold-on-swipe-up, soft/hard-drop flicks in the pure recognizer,
    second-pointer rejection.
  - `i18n-storage.test.js` (18 tests) — language resolution priority,
    path building, Universe URL building/binding, dictionary presence,
    volume defaults/clamping, and the "cleared storage is not resurrected
    by a stale in-memory object" guard.
  - `sfx.test.js` (6 tests) — `SoundEffects`/`AudioManager` against a fake
    `AudioContext` (node creation, soft limiter, throttling, volume wiring).
- **CDN alias for tests:** Node cannot import `https:` modules, so
  `vite.config.js` aliases the jsDelivr playlist import to
  `tests/fixtures/cdn-tracks.js` under `test.alias`. Production builds
  keep the https import external and unaffected.
- **Current status:** all 57 tests pass (4 suites). This was not always so:
  `tests/sfx.test.js` once failed to load because the test alias mapped the
  `@v2.0.0` CDN export URL while `src/audio/musicTracks.js` imports the
  `@v1.0.0` URL, so Vitest tried to load the real `https:` module and
  Node's loader rejected it. The alias now matches the `@v1.0.0` import.
  Keep the import URL, the alias, and the fixture in sync when you change
  the CDN tag, or `npm test` (and therefore CI) breaks again.
- **Post-build checks:** `node scripts/verify-seo-pwa.mjs` (above) covers
  built-output SEO/PWA invariants. Browser-behaviour checks (standalone
  visibility, Back/Forward, real install prompt) are not automated.

## Build and production

```bash
npm ci
npm run build        # root hosting (base '/')  →  docs/
# or, for a GitHub Pages project site at /cosmic-tetris/:
npm run build:gh     # BASE_PATH=/cosmic-tetris/  →  docs/
npm run preview      # serve docs/ for a final check
```

Build facts (from `vite.config.js`):

- `outDir: 'docs'`, `emptyOutDir: true`, `assetsDir: 'build'`,
  `target: 'es2020'`, `publicDir: 'assets'` (icons/images/robots/sitemap
  copied byte-for-byte).
- Output includes the root + `/en/` + `/ru/` HTML shells, hashed JS/CSS in
  `docs/build/`, `manifest.webmanifest`, and the Workbox service worker.
- Every localized shell is precached; offline navigation to `/en/` or
  `/ru/` serves that language's shell, other in-scope navigations fall
  back to the root shell (`navigateFallback: 'index.html'`), which then
  resolves the stored/browser language.
- Music is **not** part of the build; it is streamed from jsDelivr and
  runtime-cached (`CacheFirst`, cache `cosmic-music`, up to 16 entries /
  30 days, range requests supported) after first playback.
- Before publishing any build, serve `docs/` over HTTP (never `file://`)
  and confirm the page loads its CSS/JS/icons/manifest and that the
  service worker registers with the correct scope under the chosen base.

## Deployment

**GitHub Pages (the configured path).** `.github/workflows/deploy.yml`
triggers on pushes to `main` and on manual dispatch. The `build` job
(checkout → setup Node 22 with npm cache → `npm ci` → `npm test` →
`npm run build:gh` → configure Pages → upload `docs/` as the Pages
artifact) feeds the `deploy` job (`actions/deploy-pages`). Because the
workflow runs `npm test` before building, a failing test suite blocks the
whole deploy — this is what happened when the Vitest CDN alias pointed at
`@v2.0.0` while the code imported `@v1.0.0` (see [Testing](#testing)).
The alias, the import, and the fixture must use the same CDN tag.

**Any other static hosting.** Build with the appropriate base and serve
`docs/` as the site root (or under the matching subpath):

```bash
BASE_PATH=/ npm run build                       # domain root
BASE_PATH=/some/subpath/ npm run build          # subpath hosting
```

Requirements for the host: serve `sw.js` and `manifest.webmanifest` from
the scope's root with correct MIME types, and let HTML navigations to
`/en/` and `/ru/` resolve to the generated copies (plain static file
serving of `docs/` is sufficient). For a custom domain, set `SITE_ORIGIN`
(and usually `BASE_PATH=/`) at build time so canonical/OG URLs are correct.

Pushing, releasing and Pages settings themselves are performed outside
this repository's code; no deployment credentials are stored in the repo
(the workflow uses the platform `GITHUB_TOKEN` via `pages: write` /
`id-token: write` permissions).

## Security

- **No secrets, accounts or passwords** exist in this project; there is no
  server side to attack. Never commit tokens or credentials — none are
  needed, and no `.env` mechanism is wired up.
- **Client-side data only:** settings/high score/saved run live in
  `localStorage` on the player's device. Treat them as convenience data,
  not as trustworthy records; anyone with device access can edit them.
- **External dependency risk:** the music playlist is code (a JS module
  exporting URLs) loaded from jsDelivr at runtime. Its integrity depends
  on the `ecomsys/cosmic-game-assets` repository/tag and on jsDelivr. The
  import is currently unpinned to a commit hash (a mutable tag); review
  `src/audio/musicTracks.js` whenever the shared library changes. There is
  no Subresource Integrity mechanism available for module imports here.
- **No Content Security Policy** header/meta is defined by the app; if you
  deploy behind your own headers, allow `https://cdn.jsdelivr.net` for
  scripts/audio or the music import will be blocked.
- The service worker only caches this app's own assets and jsDelivr
  `/tracks/` audio; it does not proxy or modify other requests.

## Troubleshooting

- **`npm test` fails in `tests/sfx.test.js` with an `https:` loader error.**
  This was a past bug, now fixed: the Vitest alias pointed at the
  `@v2.0.0` CDN export while the code imports `@v1.0.0`, so Node tried to
  load a real https module. The alias now matches the import. If you change
  the CDN tag in `src/audio/musicTracks.js`, change the alias and the
  fixture in the same commit. All 57 tests currently pass.
- **Music does not play / tracks are skipped.** Music is streamed from
  jsDelivr; without network (and without a warm `cosmic-music` cache) there
  is silence — gameplay and SFX are unaffected. `MusicPlayer` skips tracks
  whose URLs error (the header comment in `musicTracks.js` documents past
  404s in specific library tags, including one track in the v2.0.0 export).
  Also confirm audio was unlocked by a user gesture (browser autoplay
  policy): tap/click anywhere once, or press Play.
- **Blank page or missing CSS/JS after deploying to a subpath.** The build
  base must match the hosting path: rebuild with
  `BASE_PATH=/<subpath>/ npm run build` (or `npm run build:gh` for
  `/cosmic-tetris/`). Assets are referenced relative to that base.
- **Opening `docs/index.html` as a file shows a broken page.** Expected:
  `file://` breaks ES modules and the service worker. Serve `docs/` over
  HTTP (`npm run preview`, `node serve-subpath.mjs`, or any static server).
- **Settings/high score "came back" after clearing site data — or did not.**
  Automatic saves intentionally refuse to resurrect externally cleared
  storage (see `saveSettings` guard); changing a slider/toggle/language
  saves immediately with force. A fresh reload after clearing restores
  defaults (music 0.25 / SFX 0.5).
- **Saved run did not resume.** Runs are saved only while playing/paused
  (autosave ~1 s, on pause/level-up/page hide) and cleared on game over or
  New Game. A run saved mid-`clearing` phase restores through the same
  snapshot validation; corrupt snapshots are rejected and the menu falls
  back to a fresh game.
- **PWA update banner never appears / app looks stale.** Updates are
  prompt-mode by design: the new service worker waits until the player
  accepts the banner. Hard-refresh or clear site data/SW to force a clean
  fetch. Note the manifest `id`/`start_url`/`scope` are intentionally
  `./` — changing them would look like a new app to installed users.
- **Install button shows instructions instead of a prompt.** Expected on
  iOS Safari (no `beforeinstallprompt`) and in browsers that have not
  offered a prompt yet; the modal's manual steps apply. In an already
  installed/standalone window the install block is hidden entirely.
- **`node scripts/verify-seo-pwa.mjs` exits immediately.** It requires a
  built `docs/index.html`; run `npm run build` (or `build:gh`) first.
- **Dev server port already in use.** Vite will offer/choose another port;
  set an explicit one with `npm run dev -- --port <n>` if needed.

## Known limitations

Documented honestly from the code as found:

1. **Music CDN tag must stay in sync.** `src/audio/musicTracks.js` imports
   the playlist from `…/cosmic-game-assets@v1.0.0/exports/cdn-tracks.js`.
   The Vitest alias in `vite.config.js` and `tests/fixtures/cdn-tracks.js`
   must use that exact URL; a mismatch makes `sfx.test.js` fail to load and
   blocks CI (this already happened with a stale `@v2.0.0` alias). Which
   library tags actually serve files changes over time, so verify the live
   jsDelivr URLs before relying on music, and always change import, alias,
   and fixture together. The `AudioManager` skips broken tracks, so a bad
   URL degrades playback instead of breaking the game.
2. **Pointer hard drop is disabled** in both mouse and touch adapters,
   despite the (localized) mouse-instructions text describing a fast
   downward swipe as hard drop. Hard drop is keyboard-only (Space).
3. **Single NEXT preview.** Only one upcoming piece is shown, although the
   bag supports peeking further ahead.
4. **`info/manual.txt` is outdated.** It describes an earlier iteration
   (local `assets/ogg/*.ogg` music via a `virtual:music-playlist` module,
   different visuals) that no longer exists in the code. This README and
   the source code supersede it; do not use it as a specification.
5. **PWA manifest description** is a hardcoded Russian string with
   `lang: 'en'` (see localization limitations).
6. **No dictionary key-parity test** between `en` and `ru`; missing keys
   silently fall back to English.
7. `src/input/mouseControls.js` and `src/input/mouseInput.js` are one-line
   re-export shims of `mouse.js`; `mouse.js` is the implementation (it also
   aliases `MouseControls` as `MouseInput`/`MouseGestures`/etc.).

## Contributing

- Run `npm run dev` for development and `npm test` before submitting; the
  logic suites are fast and DOM-free by design — keep new game logic in
  `src/game/` (pure, `update(dt)`-driven) and add tests next to the
  existing suites in `tests/`.
- Keep every user-facing string in `src/i18n/i18n.js` under both `en` and
  `ru` (including `data-i18n*` attributes in `index.html`); do not copy
  strings into the build config — localized pages are generated from the
  dictionaries.
- Do not edit `docs/` by hand; it is regenerated by every build.
- Do not change the manifest `id`/`start_url`/`scope` (`./`) or the
  `localStorage` key (`cosmic-tetris:v1`) without a migration plan —
  installed PWAs and saved runs depend on their stability.
- If you change the music CDN import in `src/audio/musicTracks.js`, update
  the Vitest alias and `tests/fixtures/cdn-tracks.js` in the same change.

## License

No license file (`LICENSE`, `COPYING`, or similar) exists in this
repository, and `package.json` is marked `"private": true` with no license
field. Consequently, **no usage/distribution license is established by this
repository** — all rights are reserved by the copyright holder unless
stated elsewhere. Verify the applicable terms with the project owner before
reusing or redistributing this code.
# cosmic-tetris
