/* Loads a pre-rendered page from the asset host into a GHL page.
   GHL Custom Code per page:
   <div data-vx-page="SLUG"></div>
   <script src="ASSET_BASE/vx-loader.js"></script>
   Edits to existing pages go live with a git push; GHL is not touched. */
(function () {
  var script = document.currentScript;
  var base = script ? script.src.replace(/\/[^\/]*$/, '') : '';
  var bucket = Math.floor(Date.now() / 300000);

  function loadVx() {
    if (window.__vxInit) { window.__vxInit(); return; }
    var js = document.createElement('script');
    js.src = base + '/vx.js?v=' + bucket;
    document.head.appendChild(js);
  }

  function applySeo(el) {
    var t = el.querySelector('template[data-vx-seo]');
    if (!t) return;
    var title = t.getAttribute('data-title');
    var desc = t.getAttribute('data-description');
    if (title && !document.title.trim()) document.title = title;
    if (desc && !document.querySelector('meta[name="description"]')) {
      var m = document.createElement('meta');
      m.name = 'description'; m.content = desc;
      document.head.appendChild(m);
    }
  }

  function hideEmptySections() {
    document.querySelectorAll('.c-section').forEach(function (s) {
      if (s.querySelector('[data-vx-page], img, iframe, video, form')) return;
      if (!s.textContent.trim()) s.style.display = 'none';
    });
  }

  function mount(el) {
    if (el.getAttribute('data-vx-mounted')) return;
    el.setAttribute('data-vx-mounted', '1');
    var page = el.getAttribute('data-vx-page') ||
      location.pathname.replace(/^\/+|\/+$/g, '').split('/').pop() || 'video-extras';
    /* Old links from earlier posts. */
    var aliases = { '5-ai-tools-page': '5-ai-tools-for-researchers' };
    page = aliases[page] || page;
    function get(name) {
      return fetch(base + '/pages/' + encodeURIComponent(name) + '.html?v=' + bucket)
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); });
    }
    /* Unknown paths (site root, the funnel's own path, a renamed step) show the hub. */
    get(page)
      .catch(function () { if (page === 'video-extras') throw new Error('hub'); return get('video-extras'); })
      .then(function (html) {
        el.innerHTML = html.replace(/<script\b(?![^>]*application\/ld\+json)[^>]*>[\s\S]*?<\/script>/gi, '');
        applySeo(el);
        hideEmptySections();
        loadVx();
      })
      .catch(function () {
        el.innerHTML = '<p style="padding:32px;text-align:center;font-family:sans-serif">' +
          '<a href="/video-extras">\u0643\u0644 \u0627\u0644\u0645\u0644\u062d\u0642\u0627\u062a</a></p>';
      });
  }

  function run() {
    var el = document.querySelector('[data-vx-page]');
    if (el) mount(el);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
