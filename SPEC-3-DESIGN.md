# Phase 3 spec: apply Design System 10 «شامبين» (for Codex)

Phases 1–2 are approved. Restyle BOTH outputs (`dist/` and `ghl/`) to the official design system. Behaviour, routing, data and snippet structure stay the same.

## Source of truth (read these first, read-only, do not edit them)
DS = `E:/كـــــورس كتابــــة الرسائــل/Materials And Drafts/Design System/Brand Identities/official-ds-update`
- `DS/project/README.md`: the rules. Follow every rule that applies to a web page.
- `DS/project/tokens.json`: colour tokens (themes `paper` = Light default, `ink` = Navy), radii, type.
- `DS/project/components/bundle.css` + `DS/project/components/*/preview.html`: reference CSS for Lockup, Logo, IconTile, Callout, Checklist, Highlight, SectionHeader, StepTitle, Button, Pill, CoursePage. Reuse their look (you may copy the CSS you need; in the GHL build it must stay scoped under `.vx`).
- `DS/upload/Logos/cap-navy.svg`, `cap-cream.svg`, `cap-champagne.svg`: the vector logo.
- `DS/upload/Icons/*.svg`: 24 Phosphor duotone icons already in brand colours.
Copy the logo SVGs and the icons you use into `site/src/brand/` (keep file names) and from there into the outputs (`dist/assets/brand/`, `ghl/assets/brand/`). Never draw a substitute logo or icon.

## ENCODING RULE (hard, unchanged)
Non-ASCII in `src/**` only as `\u` escapes or read from `data/*.json`. Write files with Node fs utf8 only. Final grep for U+00D8 / U+00D9 in `src/`, `dist/`, `ghl/` must be 0.

## New data fields (already in `data/site.json`, use them)
`brand` (Dr Ahmed Abdou Academy), `brand_ar` (أكاديمية د. أحمد عبده), `brand_link` (academy.ahmedabdou.net), `brand_url`, `signature` (Dr Ahmed Abdou — Research Coach), `audience` (لطلاب الماجستير والدكتوراه والباحثين). `brand_sub` was removed: delete its usages.
`ghl.asset_base` is now the real GitHub Pages URL.

## Required changes
1. **Tokens as CSS custom properties** with the exact names from the README rule 13 (`--navy --navy2 --ground --surface --soft --line --ink --ink2 --light --acc --acc-text --tint --third --on-third --third-text --third-soft --primary --on-primary --on-dark --on-dark2`), Light values on the root (`:root` in dist, `.vx` in ghl) and Navy values under `[data-theme="ink"]`. All colours in the CSS come from these variables; no other hex values. Remove every old colour (#FAF7F0, #14213D, #1F4E8C, #F3E7C4, amber/green callout tints, etc.).
2. **Type:** IBM Plex Sans Arabic only, for Arabic AND English, including prompt boxes, file names, slugs and eyebrows. Remove IBM Plex Mono everywhere. Weights 400/500/600/700 only. Never letter-space Arabic. Body line-height 1.6, headings 1.15–1.25.
3. **Two-weight headlines** (class like `aa-two`): H1 on hub and extra pages: if the title contains «:», the part before it is 700 in `--ink`, the part after it is 400 in `--light` (on navy: `--acc`). Without «:», the whole title is 700.
4. **Numbers bare:** steps and numbered cards show 1, 2, 3, never 01/02. Number pills use `--tint` fill on light cards, `--acc` on navy.
5. **Corners:** small elements 8px, cards 14px, large panels 22px. Tags, chips, count badge and tabs are pills with 6–8px radius, NOT fully round. Circles only for true circles.
6. **Cards:** `--surface` fill, 2px `--line` border, flat. Hover may lift with a soft shadow (web only). Equal widths in a row.
7. **Header = Lockup:** `cap-navy.svg` | thin divider | «Dr Ahmed Abdou Academy» over «أكاديمية د. أحمد عبده», plus `academy.ahmedabdou.net` link (LTR island). Links to `brand_url`.
8. **Hero:** eyebrow in `--acc-text` (Latin eyebrows may stay uppercase with letter-spacing; Arabic never letter-spaced), two-weight H1, subtitle in `--ink2`, and the `audience` line as a small pill/label.
9. **Callouts:** `note` tone warn = `--third-soft` background, `--third` left/right accent bar and warning glyph, text `--ink`. tone ok = `--tint` background, check glyph in `--acc-text`. Use the DS Callout look.
10. **Prompt box:** `--surface` card, file name + tool label in `--light`, prompt text in IBM Plex Sans Arabic (LTR for English variants), active tab = `--navy` fill with `--on-primary` text, inactive = `--soft`. Primary button (copy) = `--primary` fill / `--on-primary` text, radius 8; secondary (.txt) = outline 2px `--line`.
11. **Icons:** use the brand duotone icons via IconTile (icon in a `--tint` rounded tile): tools block → `magnifying-glass` or `book-open`; downloads → `file-doc`; steps section heading → `list-checks`; prompt → `pen-nib`; FAQ → `question`; video button → none needed (text). Bare icons 40–64px or in tiles; no emoji anywhere except the status glyphs ⚠ ✓.
12. **Course CTA and footer:** CTA becomes a Navy section (`data-theme="ink"`, radius 22) with the faded champagne cap (5–8% opacity) as decoration kept clear of text, title in `--ink` (navy theme value), button `--primary` (champagne on navy) with `--on-primary`. Footer: lockup small + signature «Dr Ahmed Abdou — Research Coach» + «كل الملحقات» link.
13. **Background texture (optional, subtle):** on the hub hero only, faint navy rings at 6% and a small champagne dot grid, never under text. Skip if it risks clutter.
14. **No dead white space; equal siblings; no overlaps** (README layout rules). Mobile-first, check 375px and 1280px.
15. Update `ghl/preview/*` hostile-theme previews to the new design and make sure nothing leaks. Keep snippet sizes reasonable (flag > 60 KB). Logo/icon URLs in ghl snippets use `{asset_base}/brand/...`.

## Done when
- `node src/build.mjs` builds both outputs with no errors.
- No colour hex in CSS outside the token definitions; no `Plex Mono`; no `01`-style numbers in rendered steps; tags/chips radius ≤ 8px.
- Encoding grep = 0.
- Final message short: what changed + build output + the results of those checks.
