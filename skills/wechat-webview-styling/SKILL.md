---
name: wechat-webview-styling
description: >-
  Native WeChat Mini Program standard WebView styling, alignment debugging, and pre-upload verification.
  Use when building or styling WXML/WXSS pages and custom components, diagnosing real-device layout or
  alignment bugs, auditing custom nav-bar or custom-tab-bar geometry, or gating a Mini Program preview upload.
---

# WeChat Mini Program Standard WebView Styling

Tight loop for building, auditing, and visually verifying native WeChat Mini Program UI on standard WebView.

## Workflow

1. **Run the static auditor first** on the Mini Program root (the folder containing `app.json`):
   ```bash
   node <skill-dir>/scripts/audit_webview_style.mjs <miniprogram-dir>
   ```
   Fix every reported failure until the script exits `0` (green).
2. **Apply the WebView layout rules below** to every page and custom component you touch. Load [references/patterns.md](./references/patterns.md) when you need copy-paste boilerplate for `safeArea.js`, `style: "v2"` button resets, `:host` isolation, geometric chevrons, or Liquid Glass fallbacks.
3. **Visually verify in WeChat DevTools simulator** (via `wechat-devtools` MCP `open_project_window` / `simulator_open_page` / `simulator_set_darkmode` / `simulator_screenshot`, or DevTools CLI) across **every affected page in both light and dark themes**:
   - Inspect each screenshot directly: confirm custom nav bar aligns level with the native top-right capsule, no badge is double-height, no text collides with `<slider>` thumbs or Canvas rings, no tab-bar icon overflows onto labels, and bottom cards clear the floating tab bar.
   - If any misalignment appears, fix the root cause and re-screenshot until clean.
4. **Gate before preview upload**: run project tests + the static auditor + clean git check before invoking WeChat DevTools CLI `upload`.

**Completion criterion**: `audit_webview_style.mjs` exits `0`, project test suite passes, and every modified page has been visually confirmed clean in both light and dark simulator screenshots.

## Core Standard WebView Rules

- **Single-line `<text>` and `white-space: pre*` nodes**: keep inner content of `<text>` and any `white-space: pre` / `pre-wrap` element on one line with zero leading or trailing newlines. WeChat WebView renders literal `\n` inside `<text>` as extra blank lines, turning pills into tall blobs and pushing sibling text off-baseline.
- **Explicit `box-sizing: border-box` everywhere**: WXSS ignores `* { ... }`. List `page, view, text, scroll-view, swiper, input, textarea, button, image, navigator, label, picker, slider, canvas { box-sizing: border-box; }` in `app.wxss` **and** repeat `box-sizing: border-box` inside every custom component's `.wxss` (including `custom-tab-bar`).
- **Custom component isolation & `:host`**: declare `options: { styleIsolation: 'apply-shared' }` in every custom component's `index.js` so CSS custom properties and `.theme-dark` cascade in, and declare `:host { display: block; box-sizing: border-box; }` (plus `width: 100%` for full-width blocks or `flex-shrink: 0` for fixed-width widgets) in its `index.wxss`.
- **`app.json` `"style": "v2"` `<button>` reset**: override `button, button:not([size='mini'])` (specificity `(0,2,1)`) to reset WeChat's built-in `width: 184px` and `margin: 0 auto`, clear `button::after { border: none; }`, and give full-width buttons an explicit `button:not([size='mini']).btn-full { width: 100%; }`. Give pill buttons `flex-shrink: 0; white-space: nowrap;`.
- **Capsule-locked custom `nav-bar`**: position `.nav-fixed` with `padding-top: {{capsuleTop}}px` and set `.nav-inner` height to `{{capsuleHeight}}px`, with `navTotalHeight = capsuleTop + capsuleHeight + navBottomGap` and right clearance `>= 96px` (`windowWidth - menuButton.left + 8`). Match back buttons and segmented controls to `capsuleHeight` (`~64rpx`).
- **Cross-WebView CSS safety**:
  - Write explicit `top: 0; right: 0; bottom: 0; left: 0;` instead of `inset: 0`.
  - Use `<view>` (not `<text>`) for fixed-height grid labels (e.g., heatmap weekday/month headers) so empty cells keep exact height.
  - Use pure CSS rotated-border chevrons (`.css-chevron`) instead of mismatched Unicode glyphs (`›` vs `⌄`).
  - Give `<slider>` horizontal margin (`margin: 0 12rpx`) so the thumb never overlaps adjacent labels.
  - On nested surfaces (`--bg-nested`), style secondary buttons with `--bg-card` + hairline border so they stay distinct from their container.
  - Pair any `backdrop-filter` glass surface with `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))` solid high-contrast fallback, and keep active blurred layers `<= 3` per screen.
  - Keep standard WebView rendering (omit `renderer: "skyline"` and `componentFramework: "glass-easel"` unless the project explicitly opts in and tests Skyline).
