import {
  copyFile,
  mkdir,
  readFile,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');

/* A still frame of the extra's video, saved in src/thumbs/<slug>.jpg. */
function thumbPath(extra) {
  return extra.video_url && existsSync(path.join(root, 'src', 'thumbs', `${extra.slug}.jpg`))
    ? `/assets/thumbs/${extra.slug}.jpg`
    : '';
}

const playLabel = '\u0634\u063a\u0651\u0644 \u0627\u0644\u0641\u064a\u062f\u064a\u0648';

function renderCardMedia(extra) {
  const thumb = thumbPath(extra);
  if (!thumb) return '';
  const title = extra.short_title || extra.title;
  return `<a class="card-media" href="${escapeHtml(extra.video_url)}" target="_blank" rel="noopener" data-video-open data-video-url="${escapeHtml(extra.video_url)}" data-video-title="${escapeHtml(title)}" aria-label="${playLabel}: ${escapeHtml(title)}">` +
    `<img src="${thumb}" alt="" loading="lazy"><span class="play-disc" aria-hidden="true">\u25b6</span></a>`;
}
const site = JSON.parse(await readFile(path.join(root, 'data/site.json'), 'utf8'));
const extrasData = JSON.parse(await readFile(path.join(root, 'data/extras.json'), 'utf8'));
const extras = extrasData
  .filter(extra => extra.status === 'published')
  .sort((a, b) => (b.published_at || '').localeCompare(a.published_at || ''));
const hubPath = '/video-extras/';
const missingFiles = new Set();

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}

function safeJson(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

function canonical(pagePath) {
  return `${site.base_url.replace(/\/$/, '')}${pagePath}`;
}

function renderHeadline(title) {
  const split = String(title).indexOf(':');
  if (split < 0) return `<span class="aa-two">${escapeHtml(title)}</span>`;
  return `<span class="aa-two"><span>${escapeHtml(title.slice(0, split + 1))}</span> ` +
    `<span class="lt">${escapeHtml(title.slice(split + 1).trim())}</span></span>`;
}

function renderIcon(name, alt = '') {
  return `<span class="icon-tile"><img src="/assets/brand/${name}.svg" alt="${escapeHtml(alt)}" loading="lazy"></span>`;
}

function renderSectionTitle(title, icon) {
  return `<div class="section-title">${renderIcon(icon)}<h2>${escapeHtml(title)}</h2></div>`;
}

function renderMeta(title, description, pagePath) {
  const fullTitle = `${title} | ${site.brand}`;
  return [
    `<title>${escapeHtml(fullTitle)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
    `<link rel="canonical" href="${escapeHtml(canonical(pagePath))}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:title" content="${escapeHtml(fullTitle)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(canonical(pagePath))}">`,
    `<meta property="og:site_name" content="${escapeHtml(site.brand)}">`,
  ].join('');
}

function renderHeader() {
  return `<header class="site-header">
    <div class="header-row">
      <a class="brand-lockup" href="${escapeHtml(site.brand_url)}">
        <img class="brand-logo" src="/assets/brand/cap-navy.svg" alt="">
        <span class="brand-rule" aria-hidden="true"></span>
        <span class="brand-names">
          <span class="brand-name">${escapeHtml(site.brand)}</span>
          <span class="brand-ar">${escapeHtml(site.brand_ar)}</span>
        </span>
      </a>
      <a class="brand-link" href="${escapeHtml(site.brand_url)}">${escapeHtml(site.brand_link)}</a>
    </div>
  </header>`;
}

function extraType(extra) {
  if ((extra.blocks || []).some(block => block.type === 'prompt')) return 'prompt';
  if ((extra.blocks || []).some(block => block.type === 'downloads')) return 'guide';
  return 'tool';
}

function typeLabel(type) {
  return ({ prompt: '\u0628\u0631\u0648\u0645\u0628\u062a', guide: '\u062f\u0644\u064a\u0644 PDF', tool: '\u0623\u062f\u0627\u0629' })[type];
}

function typeIcon(type) {
  return ({ prompt: 'pen-nib', guide: 'file-doc', tool: 'magnifying-glass' })[type];
}

function renderTypeBadge(type) {
  return `<span class="type-badge type-${type}">${typeLabel(type)}</span>`;
}

function renderFooter() {
  return `<footer class="site-footer">
    <span class="footer-lockup"><img src="/assets/brand/cap-navy.svg" alt=""><span><strong>${escapeHtml(site.brand)}</strong><br><small>${escapeHtml(site.brand_ar)}</small></span></span>
    <span class="footer-signature">${escapeHtml(site.signature)}</span>
    <a href="${hubPath}">\u0643\u0644 \u0627\u0644\u0645\u0644\u062d\u0642\u0627\u062a</a>
  </footer>`;
}

function renderShell({ title, description, pagePath, body, jsonld, width = 'wide' }) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    ${renderMeta(title, description, pagePath)}
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="/assets/styles.css">
    <script type="application/ld+json">${safeJson(jsonld)}</script>
    <script src="/assets/app.js" defer></script>
  </head>
  <body>
    ${renderHeader()}
    <main class="container ${width}">${body}</main>
    ${renderFooter()}
  </body>
</html>`;
}

function renderBreadcrumb(tail = '') {
  const hubLabel = [
    '\u0645\u0644\u062d\u0642\u0627\u062a',
    '\u0627\u0644\u0641\u064a\u062f\u064a\u0648\u0647\u0627\u062a',
  ].join(' ');
  const hubMarkup = tail
    ? `<a href="${hubPath}">${hubLabel}</a>`
    : `<span aria-current="page">${hubLabel}</span>`;
  const tailMarkup = tail
    ? `<span aria-hidden="true">\u203a</span>` +
      `<span aria-current="page">${escapeHtml(tail)}</span>`
    : '';

  return `<nav class="breadcrumbs" aria-label="Breadcrumb">
    <a href="/">\u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629</a>
    <span aria-hidden="true">\u203a</span>
    ${hubMarkup}
    ${tailMarkup}
  </nav>`;
}

function renderTags(extra) {
  return (extra.tags || [])
    .map(tag => `<span class="tag">${escapeHtml(tag)}</span>`)
    .join('');
}

function getTagCounts() {
  const counts = new Map();
  for (const extra of extras) {
    for (const tag of new Set(extra.tags || [])) {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function renderExtraCard(extra) {
  const searchTerms = [extra.title, extra.description, ...(extra.tags || [])];
  const type = extraType(extra);
  const media = renderCardMedia(extra);
  const videoLink = extra.video_url && !media
    ? `<a class="button video-card-button" href="${escapeHtml(extra.video_url)}" target="_blank" rel="noopener" data-video-open data-video-url="${escapeHtml(extra.video_url)}" data-video-title="${escapeHtml(extra.short_title || extra.title)}">\u25b6 \u0634\u0648\u0641 \u0627\u0644\u0641\u064a\u062f\u064a\u0648</a>`
    : '';

  return `<article class="extra-card type-${type}"
      data-search="${escapeHtml(searchTerms.join(' ').toLocaleLowerCase())}"
      data-tags="${escapeHtml((extra.tags || []).join('|'))}">
    ${media || renderIcon(typeIcon(type))}
    ${renderTypeBadge(type)}
    ${videoLink}
    <p class="eyebrow">${escapeHtml(extra.eyebrow)}</p>
    <h3><a href="/${escapeHtml(extra.slug)}/">${escapeHtml(extra.title)}</a></h3>
    <p class="card-description">${escapeHtml(extra.description)}</p>
    <div class="tag-list">${renderTags(extra)}</div>
    <a class="button" href="/${escapeHtml(extra.slug)}/">
      \u0627\u0641\u062a\u062d \u0627\u0644\u0645\u0644\u062d\u0642
      <span aria-hidden="true">\u2190</span>
    </a>
  </article>`;
}

function renderTagChips() {
  const tags = getTagCounts();
  const firstTags = tags.slice(0, 8);
  const hiddenTags = tags.slice(8);
  const chips = (list, hidden = false) => list.map(([tag]) => `
    <button class="tag-chip${hidden ? ' extra-tag-chip' : ''}"
        type="button" data-filter-tag="${escapeHtml(tag)}"${hidden ? ' hidden' : ''}>
      ${escapeHtml(tag)}
    </button>`).join('');

  return `<div class="tag-filters" aria-label="Filter by tag">
    <button class="tag-chip active" type="button" data-filter-tag="" aria-pressed="true">
      \u0643\u0644 \u0627\u0644\u0645\u0644\u062d\u0642\u0627\u062a
    </button>
    ${chips(firstTags)}
    ${chips(hiddenTags, true)}
    ${hiddenTags.length ? `<button class="tag-chip more-tags" type="button"
      data-more-tags aria-expanded="false">\u0627\u0644\u0645\u0632\u064a\u062f</button>` : ''}
  </div>`;
}

function renderFaq() {
  return (site.hub.faq || []).map(item => `
    <details>
      <summary>${escapeHtml(item.q)}</summary>
      <p>${escapeHtml(item.a)}</p>
    </details>`).join('');
}

function createHubJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: site.hub.title,
    url: canonical(hubPath),
    inLanguage: 'ar',
    description: site.hub.subtitle,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: extras.map((extra, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: extra.title,
        url: canonical(`/${extra.slug}/`),
      })),
    },
  };
}

function renderHubPage() {
  const hub = site.hub;
  const body = `${renderBreadcrumb()}
    <section class="hero" data-theme="ink">
      <p class="eyebrow">${escapeHtml(hub.eyebrow)}</p>
      <h1>${renderHeadline(hub.title)}</h1>
      <p class="lede">${escapeHtml(hub.subtitle)}</p>
      <span class="audience">${escapeHtml(site.audience)}</span>
    </section>
    <section class="intro">
      <p class="eyebrow">${escapeHtml(hub.intro_eyebrow)}</p>
      <h2>${escapeHtml(hub.intro_title)}</h2>
      <p>${escapeHtml(hub.intro_body)}</p>
    </section>
    <section class="extras-section" aria-labelledby="extras-heading">
      <div class="section-heading">
        <div>
          <p class="eyebrow">ALL EXTRAS</p>
          <h2 id="extras-heading">\u0627\u062e\u062a\u0627\u0631 \u0627\u0644\u0641\u064a\u062f\u064a\u0648</h2>
        </div>
        <span class="count-badge">${extras.length} \u0645\u0644\u062d\u0642</span>
      </div>
      <div class="filters">
        <label class="search-label" for="extra-search">
          ${'\u0627\u0628\u062d\u062b \u0641\u064a \u0627\u0644\u0645\u0644\u062d\u0642\u0627\u062a'}
        </label>
        <input id="extra-search" type="search"
          placeholder="${[
            '\u0627\u0628\u062d\u062b \u0628\u0627\u0644\u0639\u0646\u0648\u0627\u0646',
            '\u0623\u0648 \u0627\u0644\u0623\u062f\u0627\u0629',
            '\u0623\u0648 \u0627\u0644\u062a\u0627\u062c',
          ].join(' ')}"
          autocomplete="off">
        ${renderTagChips()}
      </div>
    <div class="card-grid" id="extra-list">${extras.map(renderExtraCard).join('')}</div>
      ${renderVideoModal()}
      <p class="empty-state" hidden>
        ${'\u0645\u0641\u064a\u0634 \u0645\u0644\u062d\u0642\u0627\u062a'}
        ${'\u0645\u0637\u0627\u0628\u0642\u0629 \u0644\u0628\u062d\u062b\u0643.'}
      </p>
    </section>
    <section class="faq">
      <p class="eyebrow">FAQ</p>
      ${renderSectionTitle('\u0623\u0633\u0626\u0644\u0629 \u0634\u0627\u0626\u0639\u0629', 'question')}
      ${renderFaq()}
    </section>`;

  return renderShell({
    title: hub.title,
    description: hub.subtitle,
    pagePath: hubPath,
    body,
    jsonld: createHubJsonLd(),
  });
}

function renderTextBlock(block) {
  return `<section class="content-section">
    <h2>${escapeHtml(block.title)}</h2>
    <p>${escapeHtml(block.body)}</p>
  </section>`;
}

function renderToolsBlock(block) {
  const items = (block.items || []).map(item => `
    <a class="tool-card" href="${escapeHtml(item.url)}" target="_blank" rel="noopener">
      <strong>${escapeHtml(item.name)}</strong>
      <span>${escapeHtml(item.note)}</span>
      <span class="tool-visit">\u0627\u0641\u062a\u062d \u0627\u0644\u0623\u062f\u0627\u0629 \u2197</span>
    </a>`).join('');
  return `<section class="content-section">${renderSectionTitle(block.title, 'magnifying-glass')}
    <div class="tool-grid">${items}</div></section>`;
}

function renderStepsBlock(block) {
  const items = (block.items || []).map((item, index) => `
    <li>
      <span class="number">${index + 1}</span>
      <div>
        <h3>${escapeHtml(item.title)}</h3>
        ${item.body ? `<p>${escapeHtml(item.body)}</p>` : ''}
      </div>
    </li>`).join('');
  return `<section class="content-section">
    ${renderSectionTitle(block.title, 'list-checks')}<ol class="steps">${items}</ol>
  </section>`;
}

function renderCardsBlock(block) {
  const items = (block.items || []).map((item, index) => `
    <article class="small-card">
      <span class="number">${index + 1}</span>
      <h3>${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.body)}</p>
    </article>`).join('');
  return `<section class="content-section">
    <h2>${escapeHtml(block.title)}</h2><div class="small-card-grid">${items}</div>
  </section>`;
}

function renderNoteBlock(block) {
  const warning = block.tone === 'warn';
  const icon = warning ? '\u26a0' : '\u2713';
  const items = (block.items || []).map(item => `<li>${escapeHtml(item)}</li>`).join('');
  return `<aside class="callout ${warning ? 'warn' : 'ok'}">
    <span class="callout-icon" aria-hidden="true">${icon}</span>
    <div><h2>${escapeHtml(block.title)}</h2><ul class="plain-list">${items}</ul></div>
  </aside>`;
}

function renderPromptVariant(variant, index, extra, tool) {
  const direction = /[\u0600-\u06ff]/.test(variant.text) ? 'rtl' : 'ltr';
  const hidden = index > 0 ? ' hidden' : '';
  return `<div class="prompt-variant" data-variant-panel="${index}"${hidden}>
    <div class="prompt-meta">
      <code>${escapeHtml(variant.filename)}</code>
      <span>\u064a\u064f\u0633\u062a\u062e\u062f\u0645 \u0641\u064a: ${escapeHtml(tool)}</span>
    </div>
    <pre class="prompt-preview" data-prompt-preview dir="${direction}"><code>${escapeHtml(variant.text)}</code></pre>
    <button class="text-button expand-prompt" type="button" aria-expanded="false">
      \u0627\u0639\u0631\u0636 \u0627\u0644\u0628\u0631\u0648\u0645\u0628\u062a \u0643\u0627\u0645\u0644
    </button>
    <div class="prompt-actions">
      <button class="button copy-button" type="button" data-copy-prompt>
        \u0627\u0646\u0633\u062e \u0627\u0644\u0628\u0631\u0648\u0645\u0628\u062a
      </button>
      <a class="button button-outline" href="/${escapeHtml(extra.slug)}/${escapeHtml(variant.filename)}" download>
        \u062d\u0645\u0651\u0644 \u0643\u0645\u0644\u0641 <bdi dir="ltr">.txt</bdi>
      </a>
    </div>
    <span class="copy-status" aria-live="polite"></span>
  </div>`;
}

function renderPromptBlock(block, extra) {
  const variants = block.variants || [];
  const tabs = variants.length > 1 ? `<div class="prompt-tabs" role="tablist"
      aria-label="Prompt variants">
    ${variants.map((variant, index) => `<button type="button" role="tab"
      aria-selected="${index === 0}" class="prompt-tab${index === 0 ? ' active' : ''}"
      data-variant="${index}">${escapeHtml(variant.label)}</button>`).join('')}
  </div>` : '';
  const panels = variants
    .map((variant, index) => renderPromptVariant(variant, index, extra, block.tool))
    .join('');
  return `<section class="content-section prompt-box" data-prompt>
    ${renderSectionTitle(block.title, 'pen-nib')}${tabs}${panels}
  </section>`;
}

function formatFileSize(bytes) {
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function renderDownloadItem(item) {
  const label = escapeHtml(item.label);
  if (item.file_url) return `<a class="download-row" href="${escapeHtml(item.file_url)}" target="_blank" rel="noopener"><span><strong>${label}</strong></span><span class="button button-outline">\u062a\u062d\u0645\u064a\u0644 \u2193</span></a>`;
  if (!item.file) {
    return `<div class="download-row disabled"><strong>${label}</strong>
      <span>${missingDownloadText()}</span></div>`;
  }

  const filename = path.basename(item.file);
  const source = path.join(root, 'files', filename);
  try {
    const info = await stat(source);
    await mkdir(path.join(out, 'files'), { recursive: true });
    await copyFile(source, path.join(out, 'files', filename));
    return `<a class="download-row" href="/files/${escapeHtml(filename)}" download>
      <span><strong>${label}</strong>
        <small>${escapeHtml(filename)} \u00b7 ${formatFileSize(info.size)}</small>
      </span>
      <span class="button button-outline">\u062a\u062d\u0645\u064a\u0644 \u2193</span>
    </a>`;
  } catch {
    missingFiles.add(item.file);
    return `<div class="download-row disabled">
      <span><strong>${label}</strong><small>${escapeHtml(filename)}</small></span>
      <span>${missingDownloadText()}</span>
    </div>`;
  }
}

async function renderDownloadsBlock(block) {
  const rows = await Promise.all((block.items || []).map(renderDownloadItem));
  return `<section class="content-section downloads">
    ${renderSectionTitle(block.title, 'file-doc')}<div class="download-list">${rows.join('')}</div>
  </section>`;
}

function missingDownloadText() {
  return `${'\u0627\u0644\u0645\u0644\u0641 \u0647\u064a\u062a\u0631\u0641\u0639'} ` +
    '\u0642\u0631\u064a\u0628\u064b\u0627';
}

async function renderBlock(block, extra) {
  const renderers = {
    text: () => renderTextBlock(block),
    tools: () => renderToolsBlock(block),
    steps: () => renderStepsBlock(block),
    cards: () => renderCardsBlock(block),
    note: () => renderNoteBlock(block),
    prompt: () => renderPromptBlock(block, extra),
    downloads: () => renderDownloadsBlock(block),
  };
  return renderers[block.type] ? renderers[block.type]() : '';
}

function createExtraJsonLd(extra) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: extra.title,
    url: canonical(`/${extra.slug}/`),
    description: extra.description,
    inLanguage: 'ar',
    isPartOf: {
      '@type': 'CollectionPage',
      name: site.hub.title,
      url: canonical(hubPath),
    },
  };
  if (extra.video_url) data.video = {
    '@type': 'VideoObject',
    name: extra.title,
    description: extra.description,
    uploadDate: extra.published_at,
    embedUrl: facebookEmbedUrl(extra.video_url),
    contentUrl: extra.video_url,
    thumbnailUrl: thumbPath(extra)
      ? `${site.ghl?.asset_base || site.base_url}/thumbs/${extra.slug}.jpg`
      : `${site.ghl?.asset_base || site.base_url}/brand/cap-navy.svg`,
  };
  return data;
}

function facebookEmbedUrl(url) {
  return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&width=360&t=0`;
}

function renderVideoPoster(extra, className = '') {
  if (!extra.video_url) return '';
  const title = extra.short_title || extra.title;
  const thumb = thumbPath(extra);
  return `<div class="video-frame ${className}" data-video-frame>
    <a class="video-poster${thumb ? ' has-thumb' : ''}" href="${escapeHtml(extra.video_url)}" target="_blank" rel="noopener" data-video-play data-video-url="${escapeHtml(extra.video_url)}" data-video-title="${escapeHtml(title)}" aria-label="\u0634\u063a\u0651\u0644 \u0627\u0644\u0641\u064a\u062f\u064a\u0648: ${escapeHtml(title)}">
      ${thumb ? `<img class="video-thumb" src="${thumb}" alt="" loading="lazy">` : ''}<span class="play-disc" aria-hidden="true">\u25b6</span><span class="play-label">\u0634\u063a\u0651\u0644 \u0627\u0644\u0641\u064a\u062f\u064a\u0648</span>
    </a>
    <a class="video-external" href="${escapeHtml(extra.video_url)}" target="_blank" rel="noopener">\u0634\u0648\u0641 \u0627\u0644\u0641\u064a\u062f\u064a\u0648 \u0639\u0644\u0649 \u0641\u064a\u0633\u0628\u0648\u0643 \u2197</a>
  </div>`;
}

function renderVideoModal() {
  return `<dialog class="video-modal" data-video-modal aria-label="Facebook video">
    <button class="video-modal-close" type="button" data-video-close aria-label="Close">\u00d7</button>
    <div class="video-modal-frame" data-video-modal-frame></div>
    <a class="video-modal-extra" data-video-extra href="#">\u0627\u0641\u062a\u062d \u0635\u0641\u062d\u0629 \u0627\u0644\u0645\u0644\u062d\u0642</a>
  </dialog>`;
}

function renderCourseCta() {
  const cta = site.course_cta;
  return `<aside class="course-cta" data-theme="ink">
    <p class="eyebrow">THESIS WRITING WITH AI</p>
    <h2>${renderHeadline(cta.title)}</h2>
    <p>${escapeHtml(cta.body)}</p>
    <a class="button" href="${escapeHtml(cta.url)}" target="_blank" rel="noopener">
      ${escapeHtml(cta.label)} \u2197
    </a>
  </aside>`;
}

async function renderExtraPage(extra) {
  const blocks = await Promise.all((extra.blocks || []).map(block => renderBlock(block, extra)));
  const body = `${renderBreadcrumb(extra.short_title)}
    <section class="hero extra-hero type-${extraType(extra)}" data-theme="ink">
      <div class="extra-hero-copy">
        ${renderTypeBadge(extraType(extra))}
        <p class="eyebrow">${escapeHtml(extra.eyebrow)}</p>
        <h1>${renderHeadline(extra.title)}</h1>
        <p class="lede">${escapeHtml(extra.description)}</p>
        <div class="tag-list">${renderTags(extra)}</div>
      </div>
      ${renderVideoPoster(extra, 'hero-video')}
    </section>
    <div class="article-content">${blocks.join('')}</div>
    ${renderCourseCta()}`;

  return renderShell({
    title: extra.title,
    description: extra.description,
    pagePath: `/${extra.slug}/`,
    body,
    jsonld: createExtraJsonLd(extra),
    width: 'narrow',
  });
}

function renderNotFoundPage() {
  const title = `${'\u0627\u0644\u0635\u0641\u062d\u0629'} ${'\u0645\u0634 \u0645\u0648\u062c\u0648\u062f\u0629'}`;
  const description = `${'\u0627\u0644\u0635\u0641\u062d\u0629 \u0627\u0644\u0644\u064a'} ` +
    `${'\u0628\u062a\u062f\u0648\u0631 \u0639\u0644\u064a\u0647\u0627'} ` +
    `${'\u0645\u0634 \u0645\u0648\u062c\u0648\u062f\u0629.'}`;
  const body = `<section class="hero">
    <p class="eyebrow">404</p>
    <h1>${title}</h1>
    <p class="lede">${description}</p>
    <a class="button" href="${hubPath}">
      \u0627\u0631\u062c\u0639 \u0644\u0643\u0644 \u0627\u0644\u0645\u0644\u062d\u0642\u0627\u062a
    </a>
  </section>`;
  return renderShell({
    title,
    description,
    pagePath: '/404.html',
    body,
    jsonld: { '@context': 'https://schema.org', '@type': 'WebPage', inLanguage: 'ar' },
    width: 'narrow',
  });
}

async function writePromptFiles(extra) {
  for (const block of extra.blocks || []) {
    if (block.type !== 'prompt') continue;
    for (const variant of block.variants || []) {
      await writeFile(
        path.join(out, extra.slug, path.basename(variant.filename)),
        variant.text,
        'utf8',
      );
    }
  }
}

async function writeExtra(extra) {
  const extraDirectory = path.join(out, extra.slug);
  await mkdir(extraDirectory, { recursive: true });
  await writeFile(path.join(extraDirectory, 'index.html'), await renderExtraPage(extra));
  await writePromptFiles(extra);
}

function listPromptFiles() {
  return extras.flatMap(extra => (extra.blocks || []).flatMap(block => {
    if (block.type !== 'prompt') return [];
    return (block.variants || []).map(variant =>
      `${extra.slug}/${path.basename(variant.filename)}`);
  }));
}

async function build() {
  await rm(out, { recursive: true, force: true });
  await mkdir(path.join(out, 'assets'), { recursive: true });
  await mkdir(path.join(out, 'assets', 'brand'), { recursive: true });
  await mkdir(path.join(out, 'video-extras'), { recursive: true });
  await copyFile(path.join(root, 'src', 'styles.css'), path.join(out, 'assets', 'styles.css'));
  await copyFile(path.join(root, 'src', 'app.js'), path.join(out, 'assets', 'app.js'));
  for (const asset of ['cap-navy.svg', 'cap-cream.svg', 'cap-champagne.svg', 'magnifying-glass.svg', 'book-open.svg', 'file-doc.svg', 'list-checks.svg', 'pen-nib.svg', 'question.svg']) {
    await copyFile(path.join(root, 'src', 'brand', asset), path.join(out, 'assets', 'brand', asset));
  }
  await mkdir(path.join(out, 'assets', 'thumbs'), { recursive: true });
  for (const thumb of readdirSync(path.join(root, 'src', 'thumbs')).filter(name => name.endsWith('.jpg'))) {
    await copyFile(path.join(root, 'src', 'thumbs', thumb), path.join(out, 'assets', 'thumbs', thumb));
  }

  const hubPage = renderHubPage();
  await writeFile(path.join(out, 'index.html'), hubPage);
  await writeFile(path.join(out, 'video-extras', 'index.html'), hubPage);
  for (const extra of extras) await writeExtra(extra);
  await writeFile(path.join(out, '404.html'), renderNotFoundPage());

  const sitemapPaths = [hubPath, ...extras.map(extra => `/${extra.slug}/`)];
  const sitemapUrls = sitemapPaths.map(pagePath =>
    `<url><loc>${escapeHtml(canonical(pagePath))}</loc></url>`).join('');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemapUrls}</urlset>`;
  await writeFile(path.join(out, 'sitemap.xml'), sitemap);
  await writeFile(path.join(out, 'robots.txt'),
    `User-agent: *\nAllow: /\nSitemap: ${canonical('/sitemap.xml')}\n`);

  const copiedFiles = ['assets/styles.css', 'assets/app.js'];
  const promptFiles = listPromptFiles();
  console.log(`Pages built: ${extras.length + 3} (2 hub routes, ${extras.length} extras, 404)`);
  console.log(`Files copied: ${copiedFiles.length} (${copiedFiles.join(', ')})`);
  console.log(`Prompt files written: ${promptFiles.length}`);
  console.log(`Missing files: ${missingFiles.size ? [...missingFiles].join(', ') : 'none'}`);
}

if(process.argv.includes('--ghl-only')) await import('./ghl.mjs'); else { await build(); await import('./ghl.mjs'); }
