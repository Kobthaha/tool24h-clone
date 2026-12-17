/* v64 · khóa game bằng xích lửa khi chưa có key, tự mở khi mua key,
   chìa khóa rơi vỡ khi key hết hạn / bị admin xóa. */
(function () {
  var K = window.CNT_KEY || { logged: false, ok: false };
  var SEL = '[data-game-play],.hot-play,[data-game-option],a[href*="p=port"]';
  var LS = 'cnt_key_ok';
  var lockSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

  function boxOf(el) { return el.closest('.game-hub') || el.closest('.hot-card,.game-card,.gcard,.card,[data-game-option]') || el; }
  function chainHTML(n) { var h = ''; for (var i = 0; i < n; i++) h += '<i class="kl-link ' + (i % 2 ? 'v' : 'h') + '"></i>'; return h; }
  function layout(o) {
    var w = o.offsetWidth, h = o.offsetHeight, L = Math.hypot(w, h) + 120, a = Math.atan2(h, w) * 180 / Math.PI, n = Math.ceil(L / 30);
    o.querySelectorAll('.kl-ch').forEach(function (c, i) {
      c.style.width = L + 'px'; c.style.setProperty('--a', (i ? -a : a) + 'deg');
      if (c.children.length !== n) c.innerHTML = chainHTML(n);
    });
  }
  function lockAll() {
    if (!K.logged) return; // chưa đăng nhập: giữ luồng đăng nhập cũ
    document.querySelectorAll(SEL).forEach(function (el) {
      var b = boxOf(el);
      if (b.classList.contains('kl-locked')) return;
      b.classList.add('kl-locked');
      var o = document.createElement('div');
      o.className = 'kl-ov';
      o.innerHTML = '<div class="kl-ch c1"></div><div class="kl-ch c2"></div><div class="kl-fx"></div>' +
        '<div class="kl-pad3"><div class="kl-shk"></div><div class="kl-body"><span class="kl-hole"></span></div></div>' +
        '<div class="kl-tx">🔥 CHƯA CÓ KEY · BẤM ĐỂ MUA KEY MỞ KHÓA 🔥</div>';
      o.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); location.href = 'prices.html'; }, true);
      b.appendChild(o); layout(o);
    });
  }
  window.addEventListener('resize', function () { document.querySelectorAll('.kl-ov').forEach(layout); });
  function unlockAll() {
    document.querySelectorAll('.kl-ov').forEach(function (o) {
      o.classList.add('kl-open');
      setTimeout(function () { o.remove(); o.parentNode && o.parentNode.classList.remove('kl-locked'); }, 1500);
    });
    document.querySelectorAll('.kl-locked').forEach(function (b) { setTimeout(function () { b.classList.remove('kl-locked'); }, 1500); });
  }
  function screen(ok, msg, cb) {
    var d = document.createElement('div');
    d.className = 'kb-scr' + (ok ? ' ku-scr' : '');
    var h = '<div class="kb-key">🔑</div>';
    if (!ok) for (var i = 0; i < 18; i++) {
      var a = Math.random() * 6.28, r = 90 + Math.random() * 160;
      h += '<i class="kb-bit" style="--x:' + Math.cos(a) * r + 'px;--y:' + Math.sin(a) * r + 'px"></i>';
    }
    h += '<div class="kb-lock">' + (ok ? '🔓' : '🔒') + '</div><div class="kb-msg">' + msg + '</div>';
    d.innerHTML = h; document.body.appendChild(d);
    setTimeout(function () { cb ? cb() : d.remove(); }, 3000);
  }
  function check(cb) {
    fetch('ajax.php?a=key_status', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.json(); }).then(cb).catch(function () {});
  }
  var isTool = /[?&]p=tool\b/.test(location.search);
  var lockPage = document.querySelector('[data-keylock-page]');

  function apply(s) {
    var was = localStorage.getItem(LS);
    if (s.logged) localStorage.setItem(LS, s.ok ? '1' : '0');
    if (!s.logged) return;
    if (s.ok) {
      unlockAll();
      if (lockPage) {
        lockPage.querySelectorAll('.kl-chain').forEach(function (c) { c.style.animation = 'klFallL .9s ease-in forwards'; });
        screen(true, 'ĐÃ MỞ KHÓA! ĐANG VÀO GAME...', function () { location.href = 'tool.html?slug=' + encodeURIComponent(lockPage.dataset.slug); });
      }
    } else {
      if (isTool || was === '1') {
        var m = s.reason === 'expired' ? 'KEY ĐÃ HẾT HẠN HOẶC BỊ XÓA — GAME ĐÃ KHÓA' : 'KEY KHÔNG TỒN TẠI — GAME ĐÃ KHÓA';
        screen(false, m, function () {
          if (isTool) location.href = 'prices.html'; else location.reload();
        });
      }
      lockAll();
    }
  }
  function boot() {
    if (K.logged && !K.ok) {
      lockAll();
      if (localStorage.getItem(LS) === '1' && !isTool) apply(K);
      localStorage.setItem(LS, '0');
    } else if (K.logged) { if (localStorage.getItem(LS) === '0' && !lockPage) screen(true, 'MUA KEY THÀNH CÔNG — TẤT CẢ GAME ĐÃ MỞ KHÓA!'); localStorage.setItem(LS, '1'); }
    var last = K.ok;
    setInterval(function () {
      check(function (s) { if (s.ok !== last) { last = s.ok; K = s; apply(s); } });
    }, lockPage ? 4000 : 15000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
