# Phase 5 spec: Facebook video embeds (for Codex)

Phases 1–4 are approved; keep the current look (SPEC-4) and all behaviour. `data/extras.json` now has `video_url` (a Facebook reel URL like `https://www.facebook.com/reel/<id>/`) for every published extra. Do NOT edit data/*.json.

## ENCODING RULE (hard, unchanged)
Non-ASCII in `src/**` only as `\u` escapes or read from `data/*.json`. Write files with Node fs utf8 only. Final grep for U+00D8 / U+00D9 in `src/` and in the non-PDF files of `dist/`, `ghl/` = 0.

## Embed URL
`https://www.facebook.com/plugins/video.php?href=<encodeURIComponent(video_url)>&show_text=false&width=360&t=0`
iframe attrs: `width="360" height="640"` (9:16), `loading="lazy"`, `allowfullscreen`, `allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"`, `title` = extra short title, `style` none (size via CSS), `frameborder="0"`, `scrolling="no"`.

## 1. Extra page: the video in the hero
- When `video_url` exists, the navy hero becomes two columns on desktop (≥ 900px): text on the RIGHT (RTL start), a phone-shaped video frame on the LEFT: 9:16, width 300px, radius 22, 6px `--navy2` border, soft shadow. Under it a small link «شوف الفيديو على فيسبوك ↗» (opens video_url, new tab) in `--acc`.
- Mobile: the video goes under the hero text, centred, width min(300px, 100%), keep 9:16 with `aspect-ratio: 9/16` and the iframe filling it (width:100%; height:100%).
- Lazy: render a poster first (navy2 box with a big champagne circular play button 72px and the text «شغّل الفيديو»), and only on click replace it with the iframe (autoplay). No iframe in the initial HTML (keeps pages fast and SEO clean). Without JS, the poster is a link to video_url.
- Remove the old separate `video-card` / `video-link` block if it duplicates this.

## 2. Hub cards: a video button + modal
- Each card with `video_url` gets a secondary button next to/above «افتح الملحق»: «▶ شوف الفيديو» (outline 2px `--line`, `--ink` text, 44px high). Main button stays primary.
- Click opens ONE shared modal (dialog element, `--navy` 70% backdrop): centred phone frame 9:16, height min(80vh, 640px), close button (×, 44px, top-left), Esc and backdrop click close it, focus returns to the button. The iframe is created on open and removed on close (video stops).
- Below the frame in the modal: «افتح صفحة الملحق» link to the extra.
- Works in both outputs: dist (app.js) and GHL (vx.js, scoped under `.vx`, live-rendered cards from `extras-index.json` must also get the button — `video_url` is already in the index).
- No JS: the button is a plain link to video_url (new tab).

## 3. Also
- The hostile-theme previews in `ghl/preview/*` must show the poster/modal correctly (no leaks; buttons not lime).
- JSON-LD on extra pages: add a `VideoObject` (name = title, description, uploadDate = published_at, embedUrl = the plugin URL, contentUrl = video_url, thumbnailUrl = `{site_url or asset_base}/brand/cap-navy.svg`) when video_url exists.
- Snippets stay < 60 KB.

## Done when
- `node src/build.mjs` builds both outputs, "Missing files: none".
- Encoding grep = 0, no hex outside tokens, JS syntax OK.
- Final message short: what changed + build output + checks.
