# Build spec: Video Extras static site (for Codex)

You are building a zero-dependency static site generator in THIS folder. Do not install npm packages. Node 24 is available.
Do NOT edit anything in `data/` (content is final). Do NOT touch files outside this folder.

## Inputs (already exist)
- `data/site.json`: site settings, hub copy, hub FAQ, course CTA.
- `data/extras.json`: array of extras. Each: `slug, requested_file[], status (published|draft|hidden), published_at (YYYY-MM-DD or ""), eyebrow, title, short_title, description, tags[], video_url, blocks[]`.
- `files/`: PDFs dropped here later (may be empty now).

## Output
- `src/build.mjs`: run with `node src/build.mjs`. Reads data, writes `dist/` (wipe and recreate each run).
- `src/styles.css`, `src/app.js`: copied to `dist/assets/`.
- `package.json` with scripts: `build` = `node src/build.mjs`, `serve` = `node src/serve.mjs` (tiny static server on port 4321 serving `dist/`, maps `/slug/` → `/slug/index.html`, 404 → `dist/404.html`).
- `README.md` (Arabic + English, short): how to add an extra, build, preview.

## Routing rule (most important)
- Hub at `/video-extras/` AND also at `/` (same page; `/` may be a copy or a meta-refresh to `/video-extras/`; prefer a copy).
- Each extra at the ROOT: `/<slug>/index.html`. Never nest under `/video-extras/`. These URLs are permanent.
- Only `status == "published"` gets a page and a hub card. `draft`/`hidden` are skipped.

## Hub page
- Breadcrumb: الرئيسية › ملحقات الفيديوهات
- Eyebrow (Latin, small caps, letter-spaced) + H1 + subtitle, from `site.hub`.
- Intro section: `intro_eyebrow`, `intro_title`, `intro_body`.
- "ALL EXTRAS" section: heading "اختار الفيديو" + count badge "N ملحق" (computed).
- Search input (filters by title/description/tags) + tag chips (all unique tags, click to filter, click again to clear). Implemented in `app.js`, works with no JS too (all cards visible).
- Cards sorted newest first by `published_at`; empty date goes last. Card: optional "الفيديو" link if `video_url` (opens new tab), title (link), description, tags, button "افتح الملحق", and the path `/<slug>/` shown small in Latin/monospace.
- FAQ (details/summary) from `site.hub.faq`.

## Extra page
- Breadcrumb: الرئيسية › ملحقات الفيديوهات › short_title
- Eyebrow + H1 + description as subtitle.
- If `video_url`: a "شوف الفيديو على فيسبوك" button (do NOT embed; just a link card with play icon).
- Render `blocks` in order. Block types:
  - `text {title, body}`: section with h2 and paragraph.
  - `tools {title, items[{name, note, url}]}`: grid of link cards (external, new tab, rel=noopener).
  - `steps {title, items[{title, body?}]}`: numbered list with big numbers 01, 02...
  - `cards {title, items[{title, body}]}`: grid of small cards numbered 01..N.
  - `note {tone: warn|ok, title, items[]}`: callout box; warn = amber tint with ⚠, ok = green tint with ✓.
  - `prompt {title, tool, variants[{label, filename, text}]}`: a prompt box. If >1 variant, tabs (buttons) to switch. Shows filename, "يُستخدم في: {tool}", a preview of the text (max ~12 lines visible, fade + "اعرض البرومبت كامل" toggle), button "انسخ البرومبت" (copies full text of the active variant, shows "اتنسخ ✓" for 2s, fallback for no clipboard API), and "حمّل كملف .txt" linking to `/<slug>/<filename>` (build writes each variant's text to that file, UTF-8). English variants render `dir="ltr"` and left-aligned; Arabic `dir="rtl"`.
  - `downloads {title, items[{label, file}]}`: for each item, if `file` is non-empty AND exists in `files/`, copy it to `dist/files/<file>` and show a download button (with file size in KB/MB). Otherwise show a disabled row "الملف هيترفع قريبًا". Build must print a warning listing missing files.
- Then the course CTA box from `site.course_cta` (title, body, button to url, new tab).
- Footer: brand + "كل الملحقات" link to `/video-extras/`.

## Every page
- `<html lang="ar" dir="rtl">`, viewport meta, `<title>` = title + " | " + brand, meta description, canonical (`base_url` + path), Open Graph tags.
- JSON-LD: hub = `CollectionPage` with `ItemList` of extras; extra = `WebPage` with `isPartOf` the hub, `inLanguage: "ar"`.
- Font: IBM Plex Sans Arabic from Google Fonts (400/500/700), fallback system-ui. Monospace for paths/prompts: "IBM Plex Mono", ui-monospace.
- HTML-escape all text from data. Prompt text keeps line breaks (`white-space: pre-wrap`).
- Also write `dist/sitemap.xml`, `dist/robots.txt`, `dist/404.html` (Arabic, link back to hub).

## Visual design ("academic editorial")
- Background off-white paper `#FAF7F0`, ink `#14213D` (navy), muted `#5B6475`, rule lines `#E6E0D2`, accent navy `#14213D`, highlight cream `#F3E7C4` (use as marker behind key words / active tab), link/accents `#1F4E8C`.
- Max content width 1100px hub / 820px extra page; generous whitespace; 16–18px body, H1 clamp(28px, 5vw, 46px) weight 700.
- Cards: white `#FFFFFF`, 1px border `#E6E0D2`, radius 14px, subtle shadow on hover, lift 2px.
- Eyebrows: Latin uppercase, 12px, letter-spacing .18em, color muted.
- Header: brand "Dr Ahmed Abdou" + small "Thesis Writing with AI", sticky, thin bottom border.
- Fully responsive (cards 3/2/1 columns), RTL-correct, accessible (focus rings, aria-labels on icon buttons, color contrast AA). No external JS libraries. No emojis except ⚠ ✓ in callouts.

## Done when
- `node src/build.mjs` runs with no errors and prints: pages built, files copied, missing files list.
- `dist/` has: `index.html`, `video-extras/index.html`, one folder per published slug (9 now), prompt .txt files, `sitemap.xml`, `robots.txt`, `404.html`, `assets/`.
- `node src/serve.mjs` serves it; spot check that HTML is valid-ish and copy/tabs/search/tag filter work.
- Final message: list of files created and the build output. Keep it short.
