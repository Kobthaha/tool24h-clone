/* V46 — hiệu ứng 3D: nghiêng thẻ theo chuột + xuất hiện khi cuộn.
   Chỉ chạy trên máy có con trỏ (PC), điện thoại giữ mượt & tiết kiệm pin. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var SEL = '.card,.lc-card,.tl-panel,.vip-sec,.stat';

  function tilt(el) {
    el.addEventListener('mousemove', function (e) {
      var r = el.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - .5;
      var py = (e.clientY - r.top) / r.height - .5;
      el.style.setProperty('--ry', (px * 6).toFixed(2) + 'deg');
      el.style.setProperty('--rx', (-py * 6).toFixed(2) + 'deg');
      el.classList.add('tilt3d');
    });
    el.addEventListener('mouseleave', function () {
      el.classList.remove('tilt3d');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    });
  }

  function reveal() {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (items) {
      items.forEach(function (it) {
        if (it.isIntersecting) { it.target.classList.add('in'); io.unobserve(it.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .06 });
    document.querySelectorAll(SEL).forEach(function (el, i) {
      if (i > 60) return;
      el.classList.add('rv3d');
      el.style.transitionDelay = Math.min(i * 40, 240) + 'ms';
      io.observe(el);
    });
  }

  function init() {
    if (!reduce) reveal();
    if (fine && !reduce) document.querySelectorAll(SEL).forEach(tilt);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();


/* V47 — custom game picker (v74.4: menu nổi trên body, không bị khung nào che) */
(function () {
  function initGamePicker(root) {
    var trigger = root.querySelector('[data-game-trigger]');
    var menu = root.querySelector('[data-game-menu]');
    var play = root.querySelector('[data-game-play]');
    if (!trigger || !menu || !play) return;
    var home = menu.parentNode, nextSib = menu.nextSibling;
    function place() {
      var r = trigger.getBoundingClientRect(), vh = window.innerHeight, gap = 6;
      var below = vh - r.bottom - 12, above = r.top - 12;
      var up = below < 220 && above > below;
      var h = Math.min(320, Math.max(160, up ? above : below));
      menu.style.cssText = 'position:fixed;left:' + Math.max(8, r.left) + 'px;width:' + Math.min(r.width, window.innerWidth - 16) + 'px;' +
        (up ? 'bottom:' + (vh - r.top + gap) + 'px;top:auto;' : 'top:' + (r.bottom + gap) + 'px;bottom:auto;') +
        'right:auto;max-height:' + h + 'px;overflow-y:auto;z-index:99999;opacity:1;visibility:visible;transform:none;pointer-events:auto;display:block';
    }
    function close() {
      if (!root.classList.contains('is-open')) return;
      root.classList.remove('is-open'); trigger.setAttribute('aria-expanded', 'false');
      menu.classList.remove('gp-floating'); menu.style.cssText = '';
      home.insertBefore(menu, nextSib && nextSib.parentNode === home ? nextSib : null);
      window.removeEventListener('scroll', onMove, true); window.removeEventListener('resize', onMove);
    }
    function onMove() { place(); }
    function open() {
      root.classList.add('is-open'); trigger.setAttribute('aria-expanded', 'true');
      document.body.appendChild(menu); menu.classList.add('gp-floating'); place();
      window.addEventListener('scroll', onMove, true); window.addEventListener('resize', onMove);
    }
    trigger.addEventListener('click', function (e) { e.stopPropagation(); root.classList.contains('is-open') ? close() : open(); });
    var opts = menu.querySelectorAll('[data-game-option]');
    opts.forEach(function (option) {
      option.addEventListener('click', function () {
        opts.forEach(function (item) { item.classList.remove('is-selected'); item.setAttribute('aria-selected', 'false'); });
        option.classList.add('is-selected'); option.setAttribute('aria-selected', 'true');
        var name = root.querySelector('[data-game-name]');
        var small = trigger.querySelector('small');
        var logo = root.querySelector('[data-game-logo]');
        if (name) name.textContent = option.getAttribute('data-name') || '';
        if (small) small.textContent = option.getAttribute('data-category') || 'Game';
        play.setAttribute('href', option.getAttribute('data-url') || '#');
        var image = option.getAttribute('data-image') || '';
        if (logo) logo.innerHTML = image ? '<img src="' + image.replace(/"/g, '&quot;') + '" alt="">' : '<span class="game-fallback">G</span>';
        close();
      });
    });
    document.addEventListener('click', function (event) { if (!root.contains(event.target) && !menu.contains(event.target)) close(); });
    document.addEventListener('keydown', function (event) { if (event.key === 'Escape') close(); });
  }
  function bootPickers() { document.querySelectorAll('[data-game-picker]').forEach(initGamePicker); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootPickers); else bootPickers();
})();
