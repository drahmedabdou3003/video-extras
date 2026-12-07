function setupHubFilters() {
  const searchInput = document.querySelector('#extra-search');
  if (!searchInput) return;

  const cards = [...document.querySelectorAll('.extra-card')];
  const chips = [...document.querySelectorAll('[data-filter-tag]')];
  const emptyState = document.querySelector('.empty-state');
  let activeTag = '';

  for (const chip of chips) {
    chip.setAttribute('aria-pressed', String(chip.dataset.filterTag === ''));
  }

  function filterCards() {
    const query = searchInput.value.trim().toLocaleLowerCase();
    let visibleCount = 0;

    for (const card of cards) {
      const matchesQuery = card.dataset.search.includes(query);
      const tags = card.dataset.tags.split('|');
      const matchesTag = !activeTag || tags.includes(activeTag);
      card.hidden = !(matchesQuery && matchesTag);
      if (!card.hidden) visibleCount += 1;
    }

    emptyState.hidden = visibleCount > 0;
  }

  searchInput.addEventListener('input', filterCards);
  for (const chip of chips) {
    chip.addEventListener('click', () => {
      activeTag = chip.dataset.filterTag === activeTag ? '' : chip.dataset.filterTag;
      for (const otherChip of chips) {
        const active = otherChip.dataset.filterTag === activeTag;
        otherChip.classList.toggle('active', active);
        otherChip.setAttribute('aria-pressed', String(active));
      }
      filterCards();
    });
  }
}

function setupMoreTags() {
  const button = document.querySelector('[data-more-tags]');
  if (!button) return;

  const hiddenChips = [...document.querySelectorAll('.extra-tag-chip')];
  button.addEventListener('click', () => {
    const expanded = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!expanded));
    button.textContent = expanded
      ? '\u0627\u0644\u0645\u0632\u064a\u062f'
      : '\u0627\u062e\u0641\u064a';
    for (const chip of hiddenChips) chip.hidden = expanded;
  });
}

function setupPromptTabs(prompt) {
  const tabs = [...prompt.querySelectorAll('[data-variant]')];
  const panels = [...prompt.querySelectorAll('[data-variant-panel]')];

  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      const selected = tab.dataset.variant;
      for (const candidate of tabs) {
        const active = candidate.dataset.variant === selected;
        candidate.classList.toggle('active', active);
        candidate.setAttribute('aria-selected', String(active));
      }
      for (const panel of panels) {
        panel.hidden = panel.dataset.variantPanel !== selected;
      }
    });
  }
}

function setupPromptExpansion(prompt) {
  const expandButtons = prompt.querySelectorAll('.expand-prompt');
  for (const button of expandButtons) {
    button.addEventListener('click', () => {
      const panel = button.closest('[data-variant-panel]');
      const preview = panel.querySelector('[data-prompt-preview]');
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!expanded));
      preview.classList.toggle('expanded', !expanded);
      button.textContent = expanded
        ? '\u0627\u0639\u0631\u0636 \u0627\u0644\u0628\u0631\u0648\u0645\u0628\u062a \u0643\u0627\u0645\u0644'
        : '\u0627\u062e\u0641\u064a';
    });
  }
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.append(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  textarea.remove();
  if (!copied) throw new Error('Clipboard API unavailable');
}

function setupPromptCopy(prompt) {
  const buttons = prompt.querySelectorAll('[data-copy-prompt]');
  for (const button of buttons) {
    button.addEventListener('click', async () => {
      const panel = button.closest('[data-variant-panel]');
      const text = panel.querySelector('pre code').textContent;
      const status = panel.querySelector('.copy-status');
      try {
        await copyText(text);
        status.textContent = '\u0627\u062a\u0646\u0633\u062e \u2713';
      } catch {
        status.textContent = [
          '\u062a\u0639\u0630\u0631 \u0627\u0644\u0646\u0633\u062e\u060c',
          '\u062d\u062f\u062f \u0627\u0644\u0646\u0635 \u0648\u0627\u0646\u0633\u062e\u0647.',
        ].join(' ');
      }

      button.disabled = true;
      setTimeout(() => {
        status.textContent = '';
        button.disabled = false;
      }, 2000);
    });
  }
}

function setupPrompts() {
  for (const prompt of document.querySelectorAll('[data-prompt]')) {
    setupPromptTabs(prompt);
    setupPromptExpansion(prompt);
    setupPromptCopy(prompt);
  }
}

setupHubFilters();
setupMoreTags();
setupPrompts();
setupVideoInteractions(document);

function videoEmbedUrl(url, autoplay = false) {
  return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&width=360&t=0${autoplay ? '&autoplay=1' : ''}`;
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
  iframe.src = videoEmbedUrl(url, true);
  return iframe;
}

function setupVideoInteractions(scope) {
  scope.querySelectorAll('[data-video-play]').forEach(poster => {
    poster.addEventListener('click', event => {
      event.preventDefault();
      const frame = poster.closest('[data-video-frame]');
      poster.replaceWith(createVideoIframe(poster.dataset.videoUrl, poster.dataset.videoTitle));
      frame.classList.add('is-playing');
    });
  });
  const modal = scope.querySelector('[data-video-modal]');
  if (!modal) return;
  let returnFocus = null;
  const frame = modal.querySelector('[data-video-modal-frame]');
  const extraLink = modal.querySelector('[data-video-extra]');
  function close() {
    if (modal.open) modal.close();
    frame.replaceChildren();
    if (returnFocus?.isConnected) returnFocus.focus();
  }
  scope.querySelectorAll('[data-video-open]').forEach(button => button.addEventListener('click', event => {
    event.preventDefault();
    returnFocus = button;
    frame.replaceChildren(createVideoIframe(button.dataset.videoUrl, button.dataset.videoTitle));
    extraLink.href = button.closest('.extra-card')?.querySelector('h3 a')?.href || '#';
    modal.showModal();
    modal.querySelector('[data-video-close]').focus();
  }));
  modal.querySelector('[data-video-close]').addEventListener('click', close);
  modal.addEventListener('click', event => { if (event.target === modal) close(); });
  modal.addEventListener('close', () => { frame.replaceChildren(); if (returnFocus?.isConnected) returnFocus.focus(); });
}
