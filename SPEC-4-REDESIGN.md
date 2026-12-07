# Phase 4 spec: contrast redesign + logo LEFT (for Codex)

The client rejected the phase-3 look: "no colour, no contrast, fonts not comfortable", and the logo sits on the RIGHT although he asked many times for LEFT. Restyle `dist/` and `ghl/` (same data, routing, behaviour, snippet structure, JS features). Stay inside the DS tokens already defined in `src/styles.css` (navy, navy2, ground, surface, soft, line, ink, ink2, acc, acc-text, tint, third, third-soft…). No new hex values except those tokens.

## ENCODING RULE (hard, unchanged)
Non-ASCII in `src/**` only as `\u` escapes or read from `data/*.json`. Write files with Node fs utf8 only. Final grep for U+00D8 / U+00D9 in `src/`, `dist/`, `ghl/` = 0.

## 0. LOGO TOP-LEFT (highest priority, check it first)
- Header bar: the lockup (cap | divider | names) is pinned to the physical LEFT edge of the header on every page, desktop and mobile. Implement with `direction: ltr` on the header row (`justify-content: flex-start`), not by relying on RTL flow. If anything else is in the header (e.g. a «كل الملحقات» link), it goes on the RIGHT.
- The GHL snippets (hub AND every extra) must also start with the same header bar with the lockup top-left (logo via `{asset_base}/brand/cap-navy.svg` or cream on navy).
- Footer: lockup on the left, «كل الملحقات» link on the right, signature in between or below.

## The 10 changes
1. **Navy hero.** The hero of the hub and of every extra page is a full-width `--navy` band (`data-theme="ink"` values): title 700 in `--on-dark` (cream/white), part after «:» 400 in `--acc` (champagne), subtitle in `--on-dark2`, eyebrow in `--acc`, tags/audience pill = translucent light pills with light text. Header bar itself may be white/surface with a 1px line, or also navy (then use cap-cream). Choose white header + navy hero.
2. **Colour per extra type.** Derive a type from `eyebrow`/blocks: prompt (has a prompt block) = `--third` (burgundy); PDF guide (has downloads, no prompt) = `--acc` (champagne, text in `--acc-text`); tool/other = `--navy`. Show it as a 4–5px top border strip on the card and a filled type badge (prompt: `--third` bg + `--on-third` text; guide: `--acc` bg + `--navy` text; tool: `--navy` bg + `--on-dark` text). Same badge in the extra-page hero.
3. **Alternating section grounds.** Hub: navy hero → intro on `--surface` (white) → cards area on `--ground` → FAQ on `--surface` → navy CTA. Extra page: navy hero → content on `--ground` with white cards → navy CTA. Full-width bands, content in the max-width container.
4. **Icon tile on each card** (top, 48px tile, 12px radius) using the brand icons already copied (pen-nib for prompts, file-doc for guides, magnifying-glass for tools), tile colour tinted by type (third-soft / tint / soft).
5. **Dark text.** Body and card descriptions in `--ink` (not ink2/light). `--light` only for small meta labels (file name, "used in"). Minimum contrast 7:1 for body text on its ground.
6. **Solid buttons.** «افتح الملحق» = filled `--navy` with `--on-dark` text, 8px radius, 44px min height, full width at the card bottom. Hover = `--navy2`. Download buttons solid too.
7. **Clear filter chips.** 40px min height, 15px text 600. Active = `--navy` fill + white text; inactive = `--surface` + 2px `--line` border + `--ink` text; hover border `--navy`. Search input 52px high, 2px border, 17px text.
8. **Dark prompt box.** Prompt text area = `--navy` background, `--on-dark` text, 16px, line-height 1.9, inner padding 22px, radius 14; the fade-out of the collapsed state fades to navy. Tabs above it: active `--acc` fill + `--navy` text, inactive transparent with light border. Copy button = `--acc` fill + `--navy` text (strong); .txt = outline light.
9. **Bigger, heavier type.** IBM Plex Sans Arabic only. Body 18px desktop / 17px mobile, weight 500, line-height 1.85. Card title 22px 700, line-height 1.4. H1 hero 48px desktop / 32px mobile, line-height 1.3. Section H2 30px / 24px. Never below 14px for anything a user reads. Steps text 17px.
10. **Less clutter + strong steps.** Remove the grey slug line under each hub card (`/pdf24-guide/`). Steps: number in a 40px `--navy` square (8px radius) with `--acc` digit 700 20px; step title 19px 700. Callouts keep the DS look but with 17px text.

## Also
- Cards equal height in a row (grid, `align-items: stretch`, button pinned to bottom).
- Mobile 375px: no horizontal scroll, hero padding 28px 18px, cards one column, lockup still left.
- Update `ghl/preview/*` (hostile theme) and keep everything scoped under `.vx` in ghl; no leaks.
- `files/` now holds the 4 PDFs; downloads must link them (already handled by the build).

## Done when
- `node src/build.mjs` builds both outputs, "Missing files: none".
- Lockup is at the top-left in dist pages and GHL previews (state the CSS you used).
- No hex outside token definitions; no Plex Mono; encoding grep = 0; snippets < 60 KB.
- Final message short: what changed + build output + the checks.
