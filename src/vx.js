if (!window.__vxLoaded) {
  window.__vxLoaded = true;
  window.__vxInit = initializeRoots;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initializeRoots);
  else initializeRoots();
}

function initializeRoots() {
  document.querySelectorAll('.vx').forEach(root => {
    if (root.dataset.vxReady) return;
    root.dataset.vxReady = '1';
    if (root.dataset.vx === 'hub') setupHub(root);
    if (root.dataset.vx === 'extra') setupExtra(root);
  });
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}

function renderCard(item, root) {
  const tags = item.tags || [];
  const type = item.type || 'tool';
  const icon = ({ prompt: 'pen-nib', guide: 'file-doc', tool: 'magnifying-glass' })[type];
  const assetBase = root.dataset.index.replace(/extras-index\.json(?:\?.*)?$/, '');
  const playTitle = escapeHtml(item.short_title || item.title);
  const media = item.video_url && item.thumb
    ? `<a class="card-media" href="${escapeHtml(item.video_url)}" target="_blank" rel="noopener" ` +
      `data-video-open data-video-url="${escapeHtml(item.video_url)}" data-video-title="${playTitle}" ` +
      `aria-label="\u0634\u063a\u0651\u0644 \u0627\u0644\u0641\u064a\u062f\u064a\u0648: ${playTitle}">` +
      `<img src="${escapeHtml(item.thumb)}" alt="" loading="lazy"><span class="play-disc" aria-hidden="true">\u25b6</span></a>`
    : '';
  const video = item.video_url && !media
    ? `<a class="button video-card-button" href="${escapeHtml(item.video_url)}" ` +
      `target="_blank" rel="noopener" data-video-open data-video-url="${escapeHtml(item.video_url)}" data-video-title="${escapeHtml(item.short_title || item.title)}">\u25b6 \u0634\u0648\u0641 \u0627\u0644\u0641\u064a\u062f\u064a\u0648</a>`
    : '';
  const title = escapeHtml(item.title);
  const url = escapeHtml(item.url);
  const description = escapeHtml(item.description);
  const terms = escapeHtml(
    [item.title, item.description, ...tags].join(' ').toLocaleLowerCase(),
  );
  const tagList = tags.map(tag =>
    `<span class="tag">${escapeHtml(tag)}</span>`,
  ).join('');
  const chips = escapeHtml(tags.join('|'));
  const typeLabels = { prompt: '\u0628\u0631\u0648\u0645\u0628\u062a', guide: '\u062f\u0644\u064a\u0644 PDF', tool: '\u0623\u062f\u0627\u0629' };
  return `<article class="extra-card type-${type}" data-search="${terms}" ` +
    `data-tags="${chips}">` +
    (media || `<span class="icon-tile"><img src="${assetBase}brand/${icon}.svg" alt="" loading="lazy"></span>`) +
    `<span class="type-badge type-${type}">${typeLabels[type] || typeLabels.tool}</span>${video}` +
    `<p class="eyebrow">${escapeHtml(item.eyebrow)}</p>` +
    `<h3><a href="${url}">${title}</a></h3>` +
    `<p class="card-description">${description}</p>` +
    `<div class="tag-list">${tagList}</div>` +
    `<a class="button" href="${url}">` +
    '\u0627\u0641\u062a\u062d \u0627\u0644\u0645\u0644\u062d\u0642 ' +
    '\u2190</a>' +
    '</article>';
}

function setupHub(root) {
  const list = root.querySelector('#extra-list');
  const input = root.querySelector('#extra-search');
  const chipBox = root.querySelector('.tag-filters');
  const empty = root.querySelector('.empty-state');
  const badge = root.querySelector('[data-vx-count]');
  if (!list || !input || !chipBox) return;
  let activeTag = '';

  function applyFilters() {
    const query = input.value.trim().toLocaleLowerCase();
    const cards = root.querySelectorAll('.extra-card');
    let visible = 0;
    cards.forEach(card => {
      const matchesQuery = card.dataset.search.includes(query);
      const cardTags = card.dataset.tags.split('|');
      const matchesTag = !activeTag || cardTags.includes(activeTag);
      card.hidden = !(matchesQuery && matchesTag);
      if (!card.hidden) visible += 1;
    });
    if (empty) empty.hidden = visible > 0;
  }

  function wireChips() {
    const chips = root.querySelectorAll('[data-filter-tag]');
    chips.forEach(chip => chip.addEventListener('click', () => {
      activeTag = chip.dataset.filterTag === activeTag
        ? ''
        : chip.dataset.filterTag;
      updateChipState(chips, activeTag);
      applyFilters();
    }));
    wireMoreTags(root);
  }

  input.addEventListener('input', applyFilters);
  setupVideoInteractions(root);
  wireChips();
  loadHubIndex(root, list, chipBox, badge, () => {
    activeTag = '';
    wireChips();
    applyFilters();
  }, applyFilters);
}

function updateChipState(chips, activeTag) {
  chips.forEach(chip => {
    const active = chip.dataset.filterTag === activeTag;
    chip.classList.toggle('active', active);
    chip.setAttribute('aria-pressed', String(active));
  });
}

function wireMoreTags(root) {
  const button = root.querySelector('[data-more-tags]');
  if (!button) return;
  button.addEventListener('click', () => {
    const expanded = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(expanded));
    button.textContent = expanded ? '\u0627\u062e\u0641\u064a' : '\u0627\u0644\u0645\u0632\u064a\u062f';
    root.querySelectorAll('.extra-tag-chip').forEach(chip => {
      chip.hidden = !expanded;
    });
  });
}

function renderTagChips(items) {
  const counts = new Map();
  items.forEach(item => (item.tags || []).forEach(tag => {
    counts.set(tag, (counts.get(tag) || 0) + 1);
  }));
  const tags = [...counts].sort((a, b) =>
    b[1] - a[1] || a[0].localeCompare(b[0]),
  );
  const chip = (tag, hidden = false) => {
    const extraClass = hidden ? ' extra-tag-chip' : '';
    const hiddenAttr = hidden ? ' hidden' : '';
    return `<button class="tag-chip${extraClass}" type="button" ` +
      `data-filter-tag="${escapeHtml(tag)}"${hiddenAttr}>` +
      `${escapeHtml(tag)}</button>`;
  };
  const fixed = '<button class="tag-chip active" type="button" ' +
    'data-filter-tag="" aria-pressed="true">' +
    '\u0643\u0644 \u0627\u0644\u0645\u0644\u062d\u0642\u0627\u062a</button>';
  const visible = tags.slice(0, 8).map(([tag]) => chip(tag)).join('');
  const hidden = tags.slice(8).map(([tag]) => chip(tag, true)).join('');
  const more = tags.length > 8
    ? '<button class="tag-chip more-tags" type="button" ' +
      'data-more-tags aria-expanded="false">' +
      '\u0627\u0644\u0645\u0632\u064a\u062f</button>'
    : '';
  return `${fixed}${visible}${hidden}${more}`;
}

function loadHubIndex(root, list, chipBox, badge, onLoaded, onFailure) {
  const indexUrl = root.dataset.index;
  const separator = indexUrl.includes('?') ? '&' : '?';
  const cacheBucket = Math.floor(Date.now() / 300000);
  fetch(`${indexUrl}${separator}v=${cacheBucket}`)
    .then(response => {
      if (!response.ok) throw new Error('Index request failed');
      return response.json();
    })
    .then(data => {
      const items = (data.items || []).slice().sort((a, b) =>
        (b.published_at || '').localeCompare(a.published_at || ''),
      );
    list.innerHTML = items.map(item => renderCard(item, root)).join('');
      setupVideoOpeners(root);
      if (badge) badge.textContent = `${items.length} \u0645\u0644\u062d\u0642`;
      chipBox.innerHTML = renderTagChips(items);
      onLoaded();
    })
    .catch(onFailure);
}

function setupExtra(root) {
  root.querySelectorAll('[data-prompt]').forEach(setupPrompt);
  root.querySelectorAll('[data-download-prompt]').forEach(setupDownload);
  setupVideoInteractions(root);
}

function createVideoIframe(url, title) {
  const iframe = document.createElement('iframe');
  iframe.width = '360';
  iframe.height = '640';
  iframe.loading = 'lazy';
  iframe.allowFullscreen = true;
  iframe.allow = 'autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share';
  iframe.title = title;
  iframe.setAttribute('frameborder', '0');
  iframe.setAttribute('scrolling', 'no');
  iframe.src = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&width=360&t=0&autoplay=1`;
  return iframe;
}

function setupVideoOpeners(scope) {
  scope.querySelectorAll('[data-video-open]').forEach(button => {
    if (button.dataset.videoWired) return;
    button.dataset.videoWired = 'true';
    button.addEventListener('click', event => {
      const modal = scope.querySelector('[data-video-modal]');
      if (!modal) return;
      event.preventDefault();
      const frame = modal.querySelector('[data-video-modal-frame]');
      frame.replaceChildren(createVideoIframe(button.dataset.videoUrl, button.dataset.videoTitle));
      modal.querySelector('[data-video-extra]').href = button.closest('.extra-card')?.querySelector('h3 a')?.href || '#';
      modal.__returnFocus = button;
      modal.showModal();
      modal.querySelector('[data-video-close]').focus();
    });
  });
}

function setupVideoInteractions(scope) {
  scope.querySelectorAll('[data-video-play]').forEach(poster => {
    poster.addEventListener('click', event => {
      event.preventDefault();
      const frame = poster.closest('[data-video-frame]');
      const iframe = createVideoIframe(poster.dataset.videoUrl, poster.dataset.videoTitle);
      poster.replaceWith(iframe);
      frame.classList.add('is-playing');
    });
  });
  const modal = scope.querySelector('[data-video-modal]');
  if (!modal) return;
  setupVideoOpeners(scope);
  const frame = modal.querySelector('[data-video-modal-frame]');
  const close = () => {
    if (modal.open) modal.close();
    frame.replaceChildren();
    if (modal.__returnFocus?.isConnected) modal.__returnFocus.focus();
  };
  modal.querySelector('[data-video-close]').addEventListener('click', close);
  modal.addEventListener('click', event => { if (event.target === modal) close(); });
  modal.addEventListener('close', () => {
    frame.replaceChildren();
    if (modal.__returnFocus?.isConnected) modal.__returnFocus.focus();
  });
}

function setupPrompt(prompt) {
  prompt.querySelectorAll('[data-variant]').forEach(tab => {
    tab.addEventListener('click', () => selectVariant(prompt, tab));
  });
  prompt.querySelectorAll('.expand-prompt').forEach(button => {
    button.addEventListener('click', () => togglePrompt(button));
  });
  prompt.querySelectorAll('[data-copy-prompt]').forEach(button => {
    button.addEventListener('click', () => copyPrompt(button));
  });
}

function selectVariant(prompt, selectedTab) {
  const selected = selectedTab.dataset.variant;
  prompt.querySelectorAll('[data-variant]').forEach(tab => {
    const active = tab === selectedTab;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  prompt.querySelectorAll('[data-variant-panel]').forEach(panel => {
    panel.hidden = panel.dataset.variantPanel !== selected;
  });
}

function togglePrompt(button) {
  const panel = button.closest('[data-variant-panel]');
  const preview = panel.querySelector('[data-prompt-preview]');
  const expanded = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', String(expanded));
  preview.classList.toggle('expanded', expanded);
  button.textContent = expanded
    ? '\u0627\u062e\u0641\u064a'
    : '\u0627\u0639\u0631\u0636 \u0627\u0644\u0628\u0631\u0648\u0645\u0628\u062a \u0643\u0627\u0645\u0644';
}

async function copyPrompt(button) {
  const panel = button.closest('[data-variant-panel]');
  const text = panel.querySelector('pre code').textContent;
  const status = panel.querySelector('.copy-status');
  try {
    await copyText(text);
    status.textContent = '\u0627\u062a\u0646\u0633\u062e \u2713';
  } catch {
    status.textContent = '\u062a\u0639\u0630\u0631 \u0627\u0644\u0646\u0633\u062e';
  }
  button.disabled = true;
  setTimeout(() => {
    status.textContent = '';
    button.disabled = false;
  }, 2000);
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.append(area);
  area.select();
  const copied = document.execCommand('copy');
  area.remove();
  if (!copied) throw new Error('Clipboard copy failed');
}

function setupDownload(link) {
  link.addEventListener('click', event => {
    event.preventDefault();
    const panel = link.closest('[data-variant-panel]');
    const text = panel?.querySelector('pre code')?.textContent || '';
    downloadText(text, link.dataset.filename || 'prompt.txt');
  });
}

function downloadText(text, filename) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
