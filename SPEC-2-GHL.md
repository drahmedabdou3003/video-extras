# Phase 2 spec: GHL embed mode (for Codex)

Phase 1 (static site in `dist/`) is approved. Keep it working unchanged. Add a second output: `ghl/`, which holds snippets to paste into GoHighLevel website pages ("Custom Code" element).
Do NOT edit `data/extras.json`. Read new settings from `data/site.json` -> `ghl` { site_url, asset_base, local_asset_base }.

## ENCODING RULE (hard)
All non-ASCII characters in `src/**` must be JS `\u` escapes, or read from data/*.json. Write every file with Node `fs.writeFileSync(p, s, 'utf8')`. Never use PowerShell Set-Content/Out-File/redirection to write files.
Verify at the end: zero occurrences of U+00D8 and U+00D9 in `src/` and `ghl/`.

## Why this design
GHL can't host raw HTML files; pages are made in its builder. So:
- **Extra pages**: one GHL page per extra at path `/<slug>`. Its Custom Code element holds a FULLY PRE-RENDERED snippet, so content is in the HTML (good for SEO) and needs no data fetch.
- **Hub page**: GHL page at `/video-extras` (also used for the home page). Its snippet holds pre-rendered cards (SEO/no-JS fallback), AND `vx.js` re-fetches `extras-index.json` from `asset_base` and re-renders the card list. So when a new extra is published and the JSON is updated on the asset host, the hub updates WITHOUT touching GHL.

## Build
- `node src/build.mjs` builds `dist/` (as now) AND `ghl/`. Also support `node src/build.mjs --ghl-only`.
- Refactor: share block renderers between both outputs; no duplicated templates.

## Output `ghl/`
1. `ghl/assets/vx.css`: ALL styles scoped under the root class `.vx` (every selector starts with `.vx`). Include a scoped reset inside `.vx` (box-sizing, margins, font-family, line-height, color, list-style, link color, button font inheritance, `direction: rtl`) so GHL's theme CSS can't break it. Load the fonts with `@import` of Google Fonts at the top. Same visual design as phase 1. Max-width container inside `.vx`; the GHL section should be full-width with no padding.
2. `ghl/assets/vx.js`: one script, no dependencies, safe to load twice (guard with `window.__vxLoaded`). On DOMContentLoaded it finds every `.vx` root and:
   - hub (`[data-vx="hub"]`): fetch `data-index` URL (cache-busting `?v=` + 5-minute bucket timestamp), re-render cards newest first (same markup as pre-rendered), then wire search + tag chips (top 8 + "more") + count badge. If fetch fails, keep the pre-rendered cards and still wire search/tags.
   - extra (`[data-vx="extra"]`): wire prompt tabs, "show full prompt" toggle, copy button (clipboard API + textarea fallback, "copied" state 2s), and **.txt download via Blob** built from the prompt text in the DOM (filename from `data-filename`). No .txt files need hosting.
3. `ghl/assets/extras-index.json`: published extras only, newest first: `{ generated_at, count, items: [{ slug, url, title, short_title, eyebrow, description, tags, video_url, published_at }] }`. `url` = `site_url + "/" + slug` (no trailing slash).
4. `ghl/snippets/video-extras.html`: hub snippet:
   ```html
   <link rel="stylesheet" href="{asset_base}/vx.css">
   <div class="vx" data-vx="hub" data-index="{asset_base}/extras-index.json"> ...pre-rendered hub (hero, intro, search, chips, cards, FAQ)... </div>
   <script src="{asset_base}/vx.js" defer></script>
   ```
5. `ghl/snippets/<slug>.html`: one per published extra, same wrapper with `data-vx="extra"` and the full pre-rendered extra page: breadcrumb, hero, video link button if `video_url`, blocks, course CTA, small footer link to `/video-extras`.
   - Internal links use GHL paths: `{site_url}/video-extras` and `{site_url}/<slug>` (no trailing slash).
   - Downloads block: if the item has `file_url` (absolute URL, e.g. GHL media library), link it; else if `file` exists in `files/`, link `{asset_base}/files/<file>` and copy the file to `ghl/assets/files/`; else show the "file coming soon" row. Print the missing list.
   - Include the page JSON-LD `<script type="application/ld+json">` inside the snippet.
6. `ghl/seo.csv` (UTF-8 with BOM so Excel shows Arabic): columns `page_name, path, seo_title, meta_description, snippet_file, snippet_bytes`, one row for the hub and one per extra. seo_title = title + " | " + brand (trim to 60 chars at a word boundary if longer); meta_description = description (trim to 155 chars at a word boundary).
7. `ghl/README-GHL.md` (Egyptian Arabic, short, numbered): how to create the template page in GHL, paste a snippet, set the path/SEO from seo.csv, clone the template for a new extra, and where to upload assets. State that asset_base must be set in data/site.json before the final build.

## Local review harness
- Also write `ghl/preview/index.html` (links to all snippets) and `ghl/preview/<name>.html`. Each preview wraps a snippet in a fake "hostile GHL theme" page: body `font-family: Times New Roman; font-size: 20px; color: #c00; line-height: 1`, global `h1 { font-size: 60px; text-transform: uppercase }`, `a { color: magenta; text-decoration: underline }`, `button { background: lime }`, `ul { list-style: square; padding-left: 80px }`, plus a fake header/footer bar. Previews use `local_asset_base` instead of `asset_base`.
- Extend `src/serve.mjs` so `/ghl/...` serves from the `ghl/` folder; everything else stays as before from `dist/`.

## Done when
- `node src/build.mjs` builds both outputs, no errors; prints pages built, snippet sizes (bytes, flag any > 60 KB), missing files.
- In `/ghl/preview/*.html` the snippet looks like phase 1 despite the hostile theme (no red text, Times font, lime buttons, square bullets, or magenta links leaking in).
- Hub search/tags work; with `extras-index.json` edited to drop an item, a reload of the hub preview shows one card fewer (proves the live fetch).
- Copy, tabs and .txt Blob download work in extra previews.
- Encoding grep = 0. Final message short: files created + build output.
