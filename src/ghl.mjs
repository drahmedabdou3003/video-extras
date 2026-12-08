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
const output = path.join(root, 'ghl');
const site = JSON.parse(
  await readFile(path.join(root, 'data/site.json'), 'utf8'),
);
const allExtras = JSON.parse(
  await readFile(path.join(root, 'data/extras.json'), 'utf8'),
);
const extras = allExtras
  .filter(extra => extra.status === 'published')
  .sort((a, b) => (b.published_at || '').localeCompare(a.published_at || ''));
const settings = site.ghl;
const siteUrl = settings.site_url.replace(/\/$/, '');
const assetBase = settings.asset_base.replace(/\/$/, '');
const localAssetBase = (settings.local_asset_base || '/ghl/assets')
  .replace(/\/$/, '');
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

function trimAtWord(text, limit) {
  const value = String(text || '').trim();
  if (value.length <= limit) return value;
  const candidate = value.slice(0, limit + 1);
  const boundary = candidate.lastIndexOf(' ');
  return boundary > 0 ? candidate.slice(0, boundary).trim() : value.slice(0, limit);
}

function seoTitle(title) {
  const complete = `${title} | ${site.brand}`;
  return complete.length <= 60 ? complete : trimAtWord(title, 60);
}

function csvCell(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

function pageHtml(slug) {
  return readFile(path.join(root, 'dist', slug, 'index.html'), 'utf8');
}

function mainContent(html) {
  const match = html.match(
    /<main class="container[^"]*">([\s\S]*?)<\/main>/,
  );
  return match ? match[1] : '';
}

function pageJsonLd(html) {
  const match = html.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
  );
  return match ? match[1] : '{}';
}

function rewriteLinks(html) {
  return html
    .replace(/href="\/video-extras\/?"/g,
      `href="${siteUrl}/video-extras"`)
    .replace(/href="\/([a-z0-9-]+)\/"/g,
      (_, slug) => `href="${siteUrl}/${slug}"`)
    .replace(/href="\/"/g, `href="${siteUrl}/video-extras"`)
    .replace(/href="\/([a-z0-9-]+)\/([^\"]+)" download/g,
      (_, slug, filename) => /\.txt$/i.test(filename)
        ? `href="#" data-filename="${escapeHtml(filename)}" data-download-prompt`
        : `href="${assetBase}/files/${filename}" target="_blank" rel="noopener" download`)
    .replace(/href="\/files\/([^\"]+)" download/g,
      (_, filename) => `href="${assetBase}/files/${filename}" download`);
}

function resetStyles() {
  return [
    '.vx, .vx * {',
    '  text-transform: none;',
    '  letter-spacing: normal;',
    '  text-decoration: none;',
    '  text-shadow: none;',
    '  font-style: normal;',
    '}',
    '.vx h1 { font-size: clamp(28px, 5vw, 46px); font-weight: 700; }',
    '.vx h2 { font-size: 27px; font-weight: 700; }',
    '.vx h3 { font-size: 21px; font-weight: 700; }',
    '.vx h4 { font-size: 18px; font-weight: 700; }',
    '.vx h5 { font-size: 16px; font-weight: 700; }',
    '.vx h6 { font-size: 14px; font-weight: 700; }',
    '.vx .container .intro { max-width: none; }',
  ];
}

function scopeStyles(css) {
  const outputLines = [
    '@import url("https://fonts.googleapis.com/css2?' +
      'family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap");',
    '.vx {',
    '  box-sizing: border-box;',
    '  margin: 0;',
    '  font-family: "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif;',
    '  font-size: 17px;',
    '  line-height: 1.6;',
    '  direction: rtl;',
    '}',
    '.vx *, .vx *::before, .vx *::after { box-sizing: inherit; }',
    '.vx h1, .vx h2, .vx h3, .vx p, .vx ul, .vx ol { margin: 0; }',
    '.vx ul, .vx ol { list-style: none; padding: 0; }',
    '.vx a { color: var(--primary); text-decoration: none; }',
    '.vx a:hover { text-decoration: underline; }',
    '.vx button, .vx input { font: inherit; }',
    '.vx button { color: inherit; }',
    '.vx [hidden] { display: none !important; }',
    ...resetStyles(),
  ];
  let pending = [];

  for (const line of css.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('/*')) {
      outputLines.push(line);
      continue;
    }
    if (trimmed.startsWith('@')) {
      outputLines.push(line);
      pending = [];
      continue;
    }
    if (!trimmed.includes('{')) {
      if (pending.length || trimmed.endsWith(',')) pending.push(trimmed);
      else outputLines.push(line);
      continue;
    }

    pending.push(trimmed.slice(0, trimmed.indexOf('{')).trim());
    const selectorList = pending.join(' ').replace(/\s+/g, ' ').trim();
    const scoped = selectorList.split(',').map(selector => {
      const value = selector.trim();
      if (value === ':root' || value === 'body') return '.vx';
      if (value === '*') return '.vx *';
      return value.startsWith('.vx') ? value : `.vx ${value}`;
    }).join(', ');
    outputLines.push(`${scoped} {`);

    const rest = trimmed.slice(trimmed.indexOf('{') + 1);
    if (rest.trim()) outputLines.push(`  ${rest}`);
    pending = [];
  }
  return outputLines.join('\n').replaceAll('/assets/brand/', `${assetBase}/brand/`);
}

function wrapPreview(name, snippet) {
  const hostileCss = [
    'body{font-family:Times New Roman;font-size:20px;color:#c00;line-height:1;margin:0}',
    'h1{font-size:60px;text-transform:uppercase}',
    'a{color:magenta;text-decoration:underline}',
    'button{background:lime}',
    'ul{list-style:square;padding-left:80px}',
    '.fake{padding:18px;background:#222;color:white;font:16px Arial}',
  ].join('');
  return `<!doctype html><html lang="ar" dir="rtl"><head>` +
    `<meta charset="utf-8"><meta name="viewport" ` +
    `content="width=device-width,initial-scale=1">` +
    `<title>${escapeHtml(name)} preview</title><style>${hostileCss}</style>` +
    `</head><body><header class="fake">GoHighLevel preview</header>` +
    `${snippet}<footer class="fake">Fake GHL footer</footer></body></html>`;
}

async function prepareOutput() {
  await rm(output, { recursive: true, force: true });
  for (const folder of ['assets', 'snippets', 'preview']) {
    await mkdir(path.join(output, folder), { recursive: true });
  }
  const css = await readFile(path.join(root, 'src/styles.css'), 'utf8');
  await writeFile(path.join(output, 'assets/vx.css'), scopeStyles(css), 'utf8');
  await copyFile(path.join(root, 'src/vx.js'), path.join(output, 'assets/vx.js'));
  await copyFile(path.join(root, 'src/vx-loader.js'), path.join(output, 'assets/vx-loader.js'));
  await mkdir(path.join(output, 'assets/brand'), { recursive: true });
  for (const asset of ['cap-navy.svg', 'cap-cream.svg', 'cap-champagne.svg', 'magnifying-glass.svg', 'book-open.svg', 'file-doc.svg', 'list-checks.svg', 'pen-nib.svg', 'question.svg']) {
    await copyFile(path.join(root, 'src/brand', asset), path.join(output, 'assets/brand', asset));
  }
  await mkdir(path.join(output, 'assets/thumbs'), { recursive: true });
  for (const thumb of readdirSync(path.join(root, 'src/thumbs')).filter(name => name.endsWith('.jpg'))) {
    await copyFile(path.join(root, 'src/thumbs', thumb), path.join(output, 'assets/thumbs', thumb));
  }
}

function classifyExtra(extra) {
  if ((extra.blocks || []).some(block => block.type === 'prompt')) return 'prompt';
  if ((extra.blocks || []).some(block => block.type === 'downloads')) return 'guide';
  return 'tool';
}

function buildIndex() {
  return {
    generated_at: new Date().toISOString(),
    count: extras.length,
    items: extras.map(extra => ({
      slug: extra.slug,
      url: `${siteUrl}/${extra.slug}`,
      title: extra.title,
      short_title: extra.short_title,
      eyebrow: extra.eyebrow,
      description: extra.description,
      tags: extra.tags || [],
      video_url: extra.video_url || '',
      thumb: extra.video_url && existsSync(path.join(root, 'src/thumbs', `${extra.slug}.jpg`))
        ? `${assetBase}/thumbs/${extra.slug}.jpg`
        : '',
      published_at: extra.published_at || '',
      type: classifyExtra(extra),
    })),
  };
}

async function copyExtraFiles(extra) {
  for (const block of extra.blocks || []) {
    if (block.type !== 'downloads') continue;
    for (const item of block.items || []) {
      if (!item.file || item.file_url) continue;
      const filename = path.basename(item.file);
      const source = path.join(root, 'files', filename);
      try {
        await stat(source);
        const targetDir = path.join(output, 'assets/files');
        await mkdir(targetDir, { recursive: true });
        await copyFile(source, path.join(targetDir, filename));
      } catch {
        missingFiles.add(item.file);
      }
    }
  }
}

function makeSnippet(name, html, kind) {
  let body = rewriteLinks(mainContent(html))
    .replaceAll('/assets/brand/', `${assetBase}/brand/`)
    .replaceAll('/assets/thumbs/', `${assetBase}/thumbs/`);
  if (kind === 'hub') {
    body = body.replace(
      '<span class="count-badge">',
      '<span class="count-badge" data-vx-count>',
    );
  }
  const rootAttrs = kind === 'hub'
    ? `data-vx="hub" data-index="${assetBase}/extras-index.json"`
    : 'data-vx="extra"';
  const header = `<header class="site-header"><div class="header-row"><a class="brand-lockup" href="${escapeHtml(site.brand_url)}"><img class="brand-logo" src="${assetBase}/brand/cap-navy.svg" alt=""><span class="brand-rule" aria-hidden="true"></span><span class="brand-names"><span class="brand-name">${escapeHtml(site.brand)}</span><span class="brand-ar">${escapeHtml(site.brand_ar)}</span></span></a><a class="brand-link" href="${escapeHtml(site.brand_url)}">${escapeHtml(site.brand_link)}</a></div></header>`;
  const footer = `<footer class="site-footer"><span class="footer-lockup"><img src="${assetBase}/brand/cap-navy.svg" alt=""><span><strong>${escapeHtml(site.brand)}</strong><br><small>${escapeHtml(site.brand_ar)}</small></span></span><span class="footer-signature">${escapeHtml(site.signature)}</span><a href="${siteUrl}/video-extras">\u0643\u0644 \u0627\u0644\u0645\u0644\u062d\u0642\u0627\u062a</a></footer>`;
  const width = kind === 'hub' ? 'wide' : 'narrow';
  return `<link rel="stylesheet" href="${assetBase}/vx.css">` +
    `<div class="vx" ${rootAttrs}>${header}<div class="container ${width}">` +
    `${body}</div>${footer}` +
    `<script type="application/ld+json">${pageJsonLd(html)}</script></div>` +
    `<script src="${assetBase}/vx.js" defer></script>`;
}

function buildSeoRow(name, extra, snippet) {
  const title = extra ? extra.title : site.hub.title;
  const description = extra ? extra.description : site.hub.subtitle;
  return [
    title,
    `/${name}`,
    seoTitle(title),
    trimAtWord(description, 155),
    `${name}.html`,
    Buffer.byteLength(snippet, 'utf8'),
  ];
}

async function writePage(name, extra, kind) {
  const html = await pageHtml(name === 'video-extras' ? name : name);
  if (extra) await copyExtraFiles(extra);
  const snippet = makeSnippet(name, html, kind);
  await writeFile(
    path.join(output, 'snippets', `${name}.html`),
    snippet,
    'utf8',
  );
  await mkdir(path.join(output, 'assets/pages'), { recursive: true });
  const row = buildSeoRow(name, extra, snippet);
  const seo = `<template data-vx-seo data-title="${escapeHtml(row[2])}" data-description="${escapeHtml(row[3])}"></template>`;
  await writeFile(path.join(output, 'assets/pages', `${name}.html`), seo + snippet, 'utf8');
  return { name, snippet, row };
}

async function writePreviews(pages) {
  for (const page of pages) {
    const snippet = page.snippet.replaceAll(assetBase, localAssetBase);
    await writeFile(
      path.join(output, 'preview', `${page.name}.html`),
      wrapPreview(page.name, snippet),
      'utf8',
    );
  }
  const links = pages.map(({ name }) =>
    `<li><a href="${name}.html">${escapeHtml(name)}</a></li>`,
  ).join('');
  const index = '<!doctype html><meta charset="utf-8">' +
    '<title>GHL previews</title><h1>GHL previews</h1>' +
    `<ul>${links}</ul>`;
  await writeFile(path.join(output, 'preview/index.html'), index, 'utf8');
}

async function writeSeoCsv(rows) {
  const headers = [
    'page_name',
    'path',
    'seo_title',
    'meta_description',
    'snippet_file',
    'snippet_bytes',
  ];
  const csv = [headers, ...rows]
    .map(row => row.map(csvCell).join(','))
    .join('\r\n');
  await writeFile(path.join(output, 'seo.csv'), `\uFEFF${csv}`, 'utf8');
}

async function writeReadme() {
  const instructions = [
    '# \u062a\u062c\u0647\u064a\u0632 \u0627\u0644\u0635\u0641\u062d\u0627\u062a \u0641\u064a GoHighLevel',
    '1. \u0623\u0646\u0634\u0626 \u0635\u0641\u062d\u0629 Template ' +
    '\u062c\u062f\u064a\u062f\u0629 \u0641\u064a Website Builder\u060c \u0648\u0636\u0639 ' +
    '\u0641\u064a\u0647\u0627 \u0639\u0646\u0635\u0631 Custom Code ' +
    '\u0628\u0639\u0631\u0636 \u0643\u0627\u0645\u0644 \u0648\u0645\u0646 ' +
    '\u063a\u064a\u0631 Padding \u0644\u0644\u0642\u0633\u0645.',
    '2. \u0627\u0646\u0633\u062e \u0645\u062d\u062a\u0648\u0649 ' +
    '\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0645\u0646\u0627\u0633\u0628 ' +
    '\u0645\u0646 `snippets/` \u0648\u0627\u0644\u0635\u0642\u0647 ' +
    '\u062f\u0627\u062e\u0644 \u0639\u0646\u0635\u0631 Custom Code.',
    '3. \u0627\u0636\u0628\u0637 \u0645\u0633\u0627\u0631 ' +
    '\u0627\u0644\u0635\u0641\u062d\u0629 \u0648\u0639\u0646\u0648\u0627\u0646 SEO ' +
    '\u0648\u0627\u0644\u0648\u0635\u0641 \u0645\u0646 `seo.csv`\u060c \u062b\u0645 ' +
    '\u0627\u062d\u0641\u0638 \u0627\u0644\u0635\u0641\u062d\u0629.',
    '4. \u0644\u0625\u0636\u0627\u0641\u0629 \u0645\u0644\u062d\u0642 ' +
    '\u062c\u062f\u064a\u062f\u060c \u0627\u0646\u0633\u062e \u0635\u0641\u062d\u0629 ' +
    'Template\u060c \u062d\u062f\u0651\u062b \u0627\u0644\u0645\u0633\u0627\u0631 ' +
    '\u0648SEO\u060c \u0648\u0627\u0644\u0635\u0642 snippet ' +
    '\u0627\u0644\u0645\u0644\u062d\u0642 \u0627\u0644\u062c\u062f\u064a\u062f.',
    '5. \u0627\u0631\u0641\u0639 `vx.css` \u0648`vx.js` \u0648`extras-index.json` ' +
    '\u0648\u0645\u062c\u0644\u062f `files/` \u0625\u0644\u0649 \u0645\u062c\u0644\u062f ' +
    'assets \u0639\u0644\u0649 ' +
    '\u0627\u0644\u0627\u0633\u062a\u0636\u0627\u0641\u0629\u060c \u0645\u0639 ' +
    '\u0627\u0644\u062d\u0641\u0627\u0638 \u0639\u0644\u0649 \u0646\u0641\u0633 ' +
    '\u0627\u0644\u0645\u0633\u0627\u0631\u0627\u062a.',
    '6. \u0644\u0627\u0632\u0645 \u062a\u0636\u0628\u0637 `asset_base` \u0641\u064a ' +
    '`data/site.json` \u0642\u0628\u0644 \u0627\u0644build ' +
    '\u0627\u0644\u0646\u0647\u0627\u0626\u064a.',
  ];
  await writeFile(
    path.join(output, 'README-GHL.md'),
    instructions.join('\n'),
    'utf8',
  );
}

function printSummary(pages) {
  const sizes = pages.map(({ name, snippet }) => {
    const bytes = Buffer.byteLength(snippet, 'utf8');
    const warning = bytes > 60000 ? ' [OVER 60 KB]' : '';
    return `${name}.html=${bytes}${warning}`;
  });
  console.log(`GHL pages built: ${pages.length} (1 hub, ${extras.length} extras)`);
  console.log(`Snippet sizes (bytes): ${sizes.join(', ')}`);
  console.log(`Missing files: ${missingFiles.size ? [...missingFiles].join(', ') : 'none'}`);
}

await prepareOutput();
await writeFile(
  path.join(output, 'assets/extras-index.json'),
  JSON.stringify(buildIndex(), null, 2),
  'utf8',
);
const pages = [await writePage('video-extras', null, 'hub')];
for (const extra of extras) {
  pages.push(await writePage(extra.slug, extra, 'extra'));
}
await writePreviews(pages);
await writeSeoCsv(pages.map(page => page.row));
await writeReadme();
printSummary(pages);
