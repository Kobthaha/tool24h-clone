/* CNT TOOL - front-end */
(function () {
  'use strict';
  var B = document.body;

  /* ---- THEME (Sáng / Tối) ---- */
  var ICO = {
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>'
  };
  function paintTheme(dark) {
    var h = document.documentElement;
    if (dark) { h.setAttribute('data-d', '1'); h.classList.add('dark'); }
    else { h.removeAttribute('data-d'); h.classList.remove('dark'); }
    h.style.colorScheme = dark ? 'dark' : 'light';
    if (document.body) document.body.classList.toggle('dark', dark);
    document.querySelectorAll('[data-theme-ico]').forEach(function (n) {
      n.innerHTML = dark ? ICO.sun : ICO.moon;
    });
    document.querySelectorAll('.theme-toggle').forEach(function (n) {
      n.setAttribute('aria-pressed', dark ? 'true' : 'false');
      n.setAttribute('title', dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối');
    });
    var meta = document.getElementById('themeMeta');
    if (meta) meta.setAttribute('content', dark ? '#070d1c' : '#eef4ff');
  }
  window.applyTheme = function (mode) {
    var dark = mode === 'dark';
    try { localStorage.setItem('cnt_theme', dark ? 'dark' : 'light'); } catch (e) {}
    paintTheme(dark);
  };
  window.toggleTheme = function () {
    window.applyTheme(B.classList.contains('dark') ? 'light' : 'dark');
  };
  paintTheme(B.classList.contains('dark'));

  /* ---- TOAST ---- */
  window.toast = function (msg) {
    var t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; B.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 2200);
  };

  /* ---- COPY ---- */
  window.copyTxt = function (txt, label) {
    var done = function () { toast((label || 'Đã sao chép') + ' ✓'); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(txt).then(done, fallback);
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = 0;
      B.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('Không sao chép được'); }
      B.removeChild(ta);
    }
  };
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-copy]');
    if (b) { copyTxt(b.getAttribute('data-copy'), b.getAttribute('data-copy-label')); }
  });

  /* ---- MODAL ---- */
  window.openModal = function (id) {
    var m = document.getElementById(id);
    if (!m) return;
    /* Modal mua key phải là con trực tiếp của body để thoát stacking context của .wrap. */
    if (id === 'm-buy' && m.parentNode !== document.body) document.body.appendChild(m);
    m.classList.add('on');
    if (id === 'm-buy') document.body.classList.add('buy-modal-open');
  };
  window.closeModal = function (id) {
    var m = document.getElementById(id);
    if (m) m.classList.remove('on');
    if (id === 'm-buy') document.body.classList.remove('buy-modal-open');
  };
  document.addEventListener('click', function (ev) {
    if (ev.target.classList && ev.target.classList.contains('mask')) {
      ev.target.classList.remove('on');
      if (ev.target.id === 'm-buy') document.body.classList.remove('buy-modal-open');
    }
  });
  window.authTab = function (which) {
    ['login', 'register'].forEach(function (k) {
      var f = document.getElementById('form-' + k), t = document.getElementById('tab-' + k);
      if (f) f.style.display = (k === which) ? 'block' : 'none';
      if (t) t.classList.toggle('on', k === which);
    });
    var ink = document.querySelector('#m-auth .auth-ink'); if (ink) ink.classList.toggle('r', which === 'register');
    var am = document.getElementById('m-auth'); if (am) am.classList.add('on');
    var amsg = document.getElementById('auth-msg'); if (amsg) { amsg.textContent = ''; amsg.classList.remove('on'); }
    try { var u = new URL(location.href); u.searchParams.delete('login'); u.searchParams.delete('tab'); history.replaceState(null, '', u); } catch (e) {}
  };

  /* ---- SLIDER ---- */
  function initSlider() {
    var s = document.querySelector('.slider'); if (!s) return;
    var track = s.querySelector('.slides'), n = track.children.length, i = 0;
    var dots = s.querySelectorAll('.sdots i');
    function go(k) {
      i = (k + n) % n; track.style.transform = 'translateX(-' + (i * 100) + '%)';
      dots.forEach(function (d, x) { d.classList.toggle('on', x === i); });
    }
    dots.forEach(function (d, x) { d.onclick = function () { go(x); }; });
    if (n > 1) setInterval(function () { go(i + 1); }, 5200);
    go(0);
  }

  /* ---- PREDICT POLLING ---- */
  function fmtHist(h, big) {
    return h.map(function (x) {
      return big
        ? '<b class="' + (x.res === 'T' ? 't' : 'x') + '">' + (x.res === 'T' ? 'T' : 'X') + '</b>'
        : '<i class="' + (x.res === 'T' ? 't' : 'x') + '"></i>';
    }).join('');
  }
  window.startPredict = function (portId, mode, table) {
    if (!document.getElementById('plabel') && !document.getElementById('aiPredBox')) return;
    var fail = 0, busy = false, lastSid = null;
    B.classList.add('loading');
    setStatus('Đang đồng bộ phiên mới...');

    function tick() {
      if (busy) return;
      busy = true;
      var t0 = Date.now();
      var url = 'ajax.php?a=predict&port=' + portId + (table ? '&table=' + encodeURIComponent(table) : '') + '&_=' + t0;
      (table && window.__bcrSrc && window.bcrPush ? window.bcrPush(portId, window.__bcrSrc) : Promise.resolve())
        .then(function () { return fetch(url, { headers: { 'X-Requested-With': 'fetch' }, cache: 'no-store' }); })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          setPing(Date.now() - t0);
          if (!d || !d.ok) {
            if (d && d.src && table && window.bcrPush) { window.bcrPush(portId, d.src); }
            fail++; setStatus(d && d.msg ? d.msg : 'Đang kết nối nguồn dữ liệu...');
            if (window.__predictBeat) window.__predictBeat(false, true);
            return;
          }
          var previousSid = lastSid;
          var responseSid = d.sid || d.next || lastSid;
          var changed = previousSid !== null && String(responseSid || '') !== String(previousSid || '');
          if (window.__predictBeat) window.__predictBeat(changed, false);
          fail = 0; render(d);
        })
        .catch(function () {
          fail++; setStatus('Mất kết nối, đang thử lại...');
          if (window.__predictBeat) window.__predictBeat(false, true);
        })
        .finally(function () { busy = false; });
    }
    /* ------------------------------------------------------------------
     * NHỊP POLL TIẾT KIỆM HITS (tránh bị hosting free khoá vì tràn băng thông)
     *  - Cơ bản 3s, tự giãn tới 20s khi phiên không đổi / tab ẩn.
     *  - Dừng hẳn khi tab bị ẩn, chạy lại ngay khi quay lại.
     * ---------------------------------------------------------------- */
    var BASE = 3000, MAX = 20000, delay = BASE, timer = null, idleHits = 0;

    function schedule() {
      clearTimeout(timer);
      if (document.hidden) return;
      timer = setTimeout(run, delay);
    }
    function run() { tick(); schedule(); }
    window.__predictBeat = function (changed, failed) {
      if (failed) { delay = Math.min(MAX, delay * 2); return; }
      if (changed) { idleHits = 0; delay = BASE; }
      else { idleHits++; if (idleHits > 2) delay = Math.min(MAX, Math.round(delay * 1.5)); }
    };
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { clearTimeout(timer); }
      else { delay = BASE; idleHits = 0; run(); }
    });
    run();

    function setStatus(m) { var s = document.getElementById('pstatus'); if (s) s.textContent = m; }
    function setPing(ms) {
      document.querySelectorAll('#mping').forEach(function (n) { n.textContent = ms + 'ms'; });
    }
    function setTxt(id, v) { var n = document.getElementById(id); if (n) n.textContent = v; }
    function robotTxt(id, v) { var n = document.getElementById(id); if (n) n.textContent = v; }
    /* Đếm ngược khung giờ Quay Hũ: server gửi số giây còn lại (d.cd),
       JS tự đếm ngược mỗi giây ở chỗ "Giờ" mà không cần gọi lại server. */
    var __cd = null, __cdTimer = null;
    function cdFmt(s) {
      var m = Math.floor(s / 60), ss = s % 60;
      return (m < 10 ? '0' : '') + m + ':' + (ss < 10 ? '0' : '') + ss;
    }
    function cdStart(base, sec) {
      __cd = { base: base, sec: sec };
      if (__cdTimer) return;
      __cdTimer = setInterval(function () {
        if (!__cd) return;
        if (__cd.sec > 0) __cd.sec--;
        robotTxt('robotSession', __cd.base + ' · còn ' + cdFmt(__cd.sec));
      }, 1000);
    }
    function updateRobotCard(d) {
      var panel = document.getElementById('aiPredBox');
      if (!panel) return;
      var isT = d.pick === 'T';
      var conf = Number(d.conf || 0);
      var sessTxt = d.session_text ? d.session_text : (d.next ? ('#' + d.next) : (d.sid ? ('#' + d.sid) : '#…'));
      if (typeof d.cd === 'number') { robotTxt('robotSession', sessTxt + ' · còn ' + cdFmt(d.cd)); cdStart(sessTxt, d.cd); }
      else { __cd = null; robotTxt('robotSession', sessTxt); }
      robotTxt('robotPick', d.label || (isT ? 'TÀI' : 'XỈU'));
      robotTxt('robotConf', conf ? (conf + '%') : '--%');
      var bar = document.getElementById('robotBar');
      if (bar) bar.style.width = Math.max(0, Math.min(100, conf)) + '%';
      panel.classList.remove('t', 'x');
      panel.classList.add(isT ? 't' : 'x');
      var pk = document.getElementById('robotPick');
      if (pk) { pk.classList.remove('pop'); void pk.offsetWidth; pk.classList.add('pop'); }
      var card = document.querySelector('.robot-card');
      if (card) { card.classList.remove('t', 'x'); card.classList.add(isT ? 't' : 'x'); }
    }

    function show(id, on) { var n = document.getElementById(id); if (n) n.style.display = on ? '' : 'none'; }
    function renderShape(d) {
      var n = document.getElementById('pshape');
      if (!n) return;
      if (d.shape) { n.textContent = 'KHUÔN CẦU: ' + d.shape; n.style.display = ''; }
      else { n.style.display = 'none'; }
    }
    function renderSic(s) {
      var box = document.getElementById('sicBox');
      if (!s) {
        if (box) box.style.display = 'none';
        show('robotSicLine', false);
        return;
      }
      if (box) box.style.display = '';
      var pos = s.pos || [];
      for (var i = 0; i < 3; i++) {
        var p = pos[i];
        setTxt('sicD' + (i + 1), p ? String(p.face) : '?');
        setTxt('sicP' + (i + 1), p ? (p.p + '%') : '--%');
      }
      setTxt('sicTotal', s.total ? String(s.total) : '--');
      setTxt('sicRange', (s.lo && s.hi) ? (s.lo + ' - ' + s.hi) : '--');
      setTxt('sicParity', s.parity ? (s.parity + ' · ' + s.parity_p + '%') : '--');
      setTxt('sicCombo', s.combo || '--');
      setTxt('sicDouble', s.double ? (s.double + '%') : '--');
      var tops = (s.tops || []).map(function (t) { return t.t + ' (' + t.p + '%)'; }).join(' · ');
      setTxt('sicTops', tops || '--');
      setTxt('sicNote', s.note || '');
      var line = s.total ? ('tổng ' + s.total + (s.combo ? ' · ' + s.combo : '')) : '';
      setTxt('robotSic', line || '--');
      show('robotSicLine', !!line);
    }
    function renderBcr(b) {
      var box = document.getElementById('bcrBox');
      if (!b) { if (box) box.style.display = 'none'; return; }
      if (box) box.style.display = '';
      setTxt('bcrRoads', (b.roads && b.roads.length) ? b.roads.join(' · ') : 'Chưa đủ cột cầu');
      setTxt('bcrProfile', (b.profile || '--') + (b.chop ? (' · đảo ' + b.chop + '%') : ''));
    }

    function render(d) {
      /* ------------------------------------------------------------------
       * v24: KHÔNG còn AI chạy trên trình duyệt.
       * Toàn bộ thuật toán nằm trên máy chủ (engine.php) — DevTools chỉ
       * nhìn thấy kết quả cuối cùng đã tính xong.
       * ---------------------------------------------------------------- */
      var h = d.history || [], bet = Number(d.streak || 0);
      if (!bet) { bet = h.length ? 1 : 0; for (var bi = 1; bi < h.length; bi++) { if (h[bi].res === h[0].res) bet++; else break; } }
      d.betLen = bet;

      /* v25: khung DEEP BRAIN cũ đã được gỡ khỏi giao diện.
         Nếu bản HTML cũ còn sót phần tử #ailocal thì dọn luôn cho sạch. */
      var ab = document.getElementById('ailocal');
      if (ab && ab.parentNode) { try { ab.parentNode.removeChild(ab); } catch (e) {} }

      try { updateRobotCard(d); } catch (e) {}

      setStatus(d.reason || '');
      B.classList.remove('loading');
      var isT = d.pick === 'T';
      var cls = isT ? 't' : 'x';
      var sid = document.getElementById('psid'); if (sid) sid.textContent = '#' + (d.next || d.sid || '---');
      var cur = document.getElementById('pcur');
      if (cur) cur.textContent = d.sid ? ('Phiên #' + d.sid + ' · ' + (d.last === 'T' ? 'Tài' : 'Xỉu')
        + (d.total ? ' (' + d.total + ')' : '')
        + (d.dice && d.dice.length === 3 ? ' · ' + d.dice.join('-') : '')) : '';

      var lb = document.getElementById('plabel');
      if (lb) {
        if (lb.textContent !== (d.label || '')) { lb.classList.remove('pop'); void lb.offsetWidth; lb.classList.add('pop'); }
        lb.textContent = d.label || (isT ? 'TÀI' : 'XỈU');
        lb.classList.remove('t', 'x'); lb.classList.add(cls);
      }
      setTxt('ppct', (d.conf || 0) + '%');
      setTxt('mlast', d.last === 'T' ? 'TÀI' : (d.last === 'X' ? 'XỈU' : '--'));
      setTxt('mtotal', d.total ? d.total : '--');

      var st = bet || 1;
      var stTxt = h.length ? (st + ' ' + (h[0].res === 'T' ? 'T' : 'X')) : '--';
      setTxt('mstreak', stTxt);
      setTxt('mstreak2', 'Chuỗi ' + stTxt);

      var bar = document.getElementById('pbar'); if (bar) bar.style.width = (d.conf || 0) + '%';
      var card = document.querySelector('.pcard'); if (card) card.className = 'pcard ' + cls;
      var o = document.getElementById('porbs'); if (o) o.className = 'orbs ' + cls;
      var c = document.getElementById('pcirc');
      if (c) { c.className = 'circ ' + cls; c.style.setProperty('--p', d.conf || 0); }
      var hb = document.getElementById('phist'); if (hb) hb.innerHTML = fmtHist(h, mode === 'big');
      var hd = document.getElementById('pdots'); if (hd) hd.innerHTML = fmtHist(h, false);
      var md = document.getElementById('pmodels');
      if (md) { md.innerHTML = ''; }

      /* ---- v30: KHUÔN CẦU + KHU VỰC SICBO + CẦU PHỤ BACCARAT ---- */
      try { renderShape(d); renderSic(d.sic); renderBcr(d.bcr); } catch (e) {}
      if (lastSid !== null && d.sid && String(d.sid) !== String(lastSid) && typeof toast === 'function') {
        toast('Phiên mới #' + d.sid);
      }
      lastSid = d.sid || d.next || lastSid;
    }
  };

  /* ---- GEAR PANEL ---- */
  window.toggleGear = function () {
    var g = document.querySelector('.gear'), p = document.querySelector('.panel-float');
    if (g) g.classList.toggle('open');
    if (p) p.classList.toggle('on');
  };

  /* ---- BACCARAT TABLES ---- */
  /* v66.2: hosting khong goi duoc API -> trinh duyet tu tai (API co CORS *) roi day len server */
  window.bcrPush = function (portId, src) {
    if (!src || !/^https?:\/\//i.test(src)) return Promise.resolve(false);
    return fetch(src + (src.indexOf('?') < 0 ? '?' : '&') + '_=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.text(); })
      .then(function (txt) {
        return fetch('ajax.php?a=bcr_push&port=' + portId, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' }, body: txt, cache: 'no-store' });
      })
      .then(function (r) { return r.json(); })
      .then(function (d) { window.__bcrSrc = src; window.__bcrPort = portId; return !!(d && d.ok); })
      .catch(function () { return false; });
  };
  window.loadTables = function (portId, pushed) {
    var box = document.getElementById('tbl-list'); if (!box) return;
    if (!pushed) box.innerHTML = '<div class="table-loading"><span></span><b>Đang đồng bộ bàn Baccarat</b><small>Kết nối API trực tiếp...</small></div>';
    fetch('ajax.php?a=tables&port=' + portId + '&_=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      if ((!d.ok || !d.tables || !d.tables.length) && d && d.src && !pushed) {
        return window.bcrPush(portId, d.src).then(function (ok) { loadTables(portId, true); });
      }
      if (!d.ok || !d.tables || !d.tables.length) { box.innerHTML = '<div class="bad-box table-error">' + ((d && d.msg) || 'Không tải được danh sách bàn. Thử lại sau.') + '<button class="btn btn-primary btn-sm" onclick="loadTables(' + portId + ')">Thử lại</button></div>'; return; }
      var count = document.getElementById('tbl-count'); if (count) count.textContent = d.tables.length + ' bàn đang hoạt động';
      box.innerHTML = d.tables.map(function (t) {
        var hot = /8|11|C01/.test(String(t.id));
        return '<a class="gcard bcr-table" href="?p=tool&slug=' + encodeURIComponent(d.slug) + '&table=' + encodeURIComponent(t.id) + '">' +
          '<div class="table-head"><span class="live-dot"></span><small>LIVE</small>' + (hot ? '<em>HOT</em>' : '') + '</div>' +
          '<div class="table-no">' + t.name + '</div><div class="table-info">' + (t.info || 'Đang mở') + '</div><div class="table-open">MỞ DỰ ĐOÁN →</div></a>';
      }).join('');
    }).catch(function () { box.innerHTML = '<div class="bad-box table-error">Lỗi mạng hoặc máy chủ trả sai dữ liệu.<button class="btn btn-primary btn-sm" onclick="loadTables(' + portId + ')">Thử lại</button></div>'; });
  };

  /* ---- CHỌN SỐ TIỀN NẠP ---- */
  function fmtVnd(n) { return (Number(n) || 0).toLocaleString('vi-VN') + 'đ'; }
  function syncAmount(v) {
    document.querySelectorAll('[data-amount-preview]').forEach(function (n) { n.textContent = fmtVnd(v); });
    document.querySelectorAll('.amount-chip').forEach(function (c) {
      c.classList.toggle('on', String(c.getAttribute('data-amount')) === String(v));
    });
  }
  function initAmount() {
    var inp = document.getElementById('deposit-amount'); if (!inp) return;
    document.querySelectorAll('.amount-chip').forEach(function (c) {
      c.addEventListener('click', function () {
        inp.value = c.getAttribute('data-amount');
        syncAmount(inp.value);
      });
    });
    inp.addEventListener('input', function () { syncAmount(inp.value); });
    syncAmount(inp.value);
  }

  /* ---- BULK KEY ---- */
  window.selAll = function (cb) {
    document.querySelectorAll('input[data-sel]').forEach(function (x) { x.checked = cb.checked; });
  };
  document.addEventListener('DOMContentLoaded', function () {
    initSlider();
    initAmount();
    paintTheme(B.classList.contains('dark'));
  });
})();


/* v6.2 · Kéo khung dự đoán AI quanh màn hình (mượt, không trượt) */
(function () {
  var KEY = 'aiPredPos';
  function init() {
    var box = document.getElementById('aiPredBox');
    if (!box || box.__drag) return; box.__drag = 1;
    var panel = box.closest('.ai-robot-panel'); if (!panel) return;

    var x = 0, y = 0, sx = 0, sy = 0, bx = 0, by = 0, on = false, raf = 0, pid = null;

    function clamp() {
      var w = panel.offsetWidth, h = panel.offsetHeight;
      x = Math.min(Math.max(6, x), Math.max(6, window.innerWidth - w - 6));
      y = Math.min(Math.max(6, y), Math.max(6, window.innerHeight - h - 6));
    }
    function paint() {
      raf = 0;
      panel.style.setProperty('--dx', x + 'px');
      panel.style.setProperty('--dy', y + 'px');
    }
    function draw() { if (!raf) raf = requestAnimationFrame(paint); }
    function place(nx, ny) { x = nx; y = ny; clamp(); draw(); }

    /* vị trí đã lưu, nếu chưa có thì lấy đúng chỗ khung đang đứng */
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    var r0 = panel.getBoundingClientRect();
    panel.classList.add('dragged');
    place(saved && isFinite(saved.x) ? saved.x : r0.left, saved && isFinite(saved.y) ? saved.y : r0.top);
    paint();

    box.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      on = true; pid = e.pointerId;
      sx = e.clientX; sy = e.clientY; bx = x; by = y;
      box.classList.add('dragging');
      try { box.setPointerCapture(pid); } catch (err) {}
      e.preventDefault();
    });

    box.addEventListener('pointermove', function (e) {
      if (!on || (pid !== null && e.pointerId !== pid)) return;
      place(bx + (e.clientX - sx), by + (e.clientY - sy));
      e.preventDefault();
    });

    function end(e) {
      if (!on) return;
      on = false; box.classList.remove('dragging');
      try { if (pid !== null) box.releasePointerCapture(pid); } catch (err) {}
      pid = null;
      try { localStorage.setItem(KEY, JSON.stringify({ x: x, y: y })); } catch (err) {}
    }
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', end);
    box.addEventListener('lostpointercapture', end);
    box.addEventListener('dragstart', function (e) { e.preventDefault(); });

    window.addEventListener('resize', function () { clamp(); draw(); });
  }
  if (document.readyState !== 'loading') init();
  document.addEventListener('DOMContentLoaded', init);
})();

/* ============================================================
 *  v37 · NHẬT KÝ AI — cổng game + phiên gần đây (dự đoán/thực tế/thắng thua)
 * ============================================================ */
(function () {
  var aiLogPort = 0, aiLogBusy = false;

  function side(v) { return v === 'TÀI' ? '<span class="t">TÀI</span>' : '<span class="x">XỈU</span>'; }

  function renderAiLog(d) {
    var ports = document.getElementById('aiLogPorts');
    var stat = document.getElementById('aiLogStat');
    var box = document.getElementById('aiLogRows');
    if (!box) return;
    if (ports) {
      ports.innerHTML = (d.ports || []).map(function (p) {
        var cls = 'ai-log-port' + (p.id === d.port ? ' on' : '') + (p.lock ? ' lock' : '');
        var tag = p.maint ? ' · bảo trì' : (p.lock ? ' · chưa mở' : '');
        return '<button type="button" class="' + cls + '" data-port="' + p.id + '">' +
          String(p.name).replace(/[<>]/g, '') + tag + '</button>';
      }).join('') || '<span class="ai-log-empty">Chưa có cổng game nào.</span>';
      ports.querySelectorAll('.ai-log-port').forEach(function (b) {
        b.addEventListener('click', function () { loadAiLog(Number(b.getAttribute('data-port'))); });
      });
    }
    if (stat) {
      var tot = (d.win || 0) + (d.lose || 0);
      stat.innerHTML = tot
        ? '<span class="pill">Đã đối chiếu <b>' + tot + '</b> phiên</span>' +
          '<span class="pill">Thắng <b style="color:#4ade80">' + d.win + '</b></span>' +
          '<span class="pill">Thua <b style="color:#f87171">' + d.lose + '</b></span>' +
          '<span class="pill">Tỷ lệ <b>' + d.rate + '%</b></span>'
        : '<span class="pill">Chưa có phiên nào được đối chiếu ở cổng này</span>';
    }
    var rows = d.rows || [];
    box.innerHTML = rows.length
      ? '<div class="ai-log-row head"><span>PHIÊN</span><span>DỰ ĐOÁN</span><span>THỰC TẾ</span><span>KẾT QUẢ</span></div>' +
        rows.map(function (r) {
          return '<div class="ai-log-row"><span>#' + r.sid + '</span><span>' + side(r.pick) +
            ' <small style="color:#7f92ab">' + (r.conf || 0) + '%</small></span><span>' + side(r.res) + '</span>' +
            '<span class="' + (r.win ? 'w' : 'l') + '">' + (r.win ? '✔ THẮNG' : '✘ THUA') + '</span></div>';
        }).join('')
      : '<div class="ai-log-empty">Chưa có phiên nào được đối chiếu. Hãy mở tool dự đoán vài phiên rồi quay lại.</div>';
  }

  window.loadAiLog = function (portId) {
    if (aiLogBusy) return;
    aiLogBusy = true;
    aiLogPort = Number(portId) || aiLogPort || 0;
    var box = document.getElementById('aiLogRows');
    if (box) box.innerHTML = '<div class="ai-log-empty">Đang tải dữ liệu...</div>';
    fetch('ajax.php?a=ai_recent&port=' + aiLogPort + '&_=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        aiLogBusy = false;
        if (!d || !d.ok) {
          if (box) box.innerHTML = '<div class="ai-log-empty">' + ((d && d.msg) || 'Không tải được dữ liệu.') + '</div>';
          return;
        }
        aiLogPort = d.port || aiLogPort;
        renderAiLog(d);
      })
      .catch(function () {
        aiLogBusy = false;
        if (box) box.innerHTML = '<div class="ai-log-empty">Lỗi mạng, thử lại sau.</div>';
      });
  };

  window.toggleAiLog = function (portId) {
    var m = document.getElementById('aiLogMask');
    var g = document.getElementById('aiGearBtn');
    if (!m) return;
    var open = !m.classList.contains('on');
    m.classList.toggle('on', open);
    if (g) g.classList.toggle('on', open);
    if (open) loadAiLog(portId || aiLogPort);
  };

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var m = document.getElementById('aiLogMask');
    if (m && m.classList.contains('on')) window.toggleAiLog();
  });
})();

/* ================= v41 · MUA KEY + GIFTCODE + SLIDER NẠP + MẬT KHẨU ================= */
(function () {
  var BASE = 0, PCT = 0, CODE = '';
  function vnd(n) { return (Math.round(n) || 0).toLocaleString('vi-VN') + 'đ'; }
  function paint() {
    var t = Math.max(0, Math.round(BASE * (100 - PCT) / 100));
    var d = document.getElementById('buyDiscRow');
    if (d) d.style.display = PCT > 0 ? '' : 'none';
    var el;
    if ((el = document.getElementById('buyBase'))) el.textContent = vnd(BASE);
    if ((el = document.getElementById('buyDisc'))) el.textContent = '-' + PCT + '% (-' + vnd(BASE - t) + ')';
    if ((el = document.getElementById('buyTotal'))) el.textContent = vnd(t);
  }
  window.buyOpen = function (pid, name, price, vip) {
    BASE = Number(price) || 0; PCT = 0; CODE = '';
    var el;
    if ((el = document.getElementById('buyPid'))) el.value = pid;
    if ((el = document.getElementById('buyName'))) el.textContent = name || 'Gói key';
    if ((el = document.getElementById('buyVip'))) el.textContent = vip || '--';
    if ((el = document.getElementById('buyGift'))) el.value = '';
    if ((el = document.getElementById('giftMsg'))) { el.textContent = ''; el.className = 'gift-msg'; }
    paint();
    window.openModal('m-buy');
  };
  document.addEventListener('click', function (ev) {
    var trigger = ev.target.closest && ev.target.closest('.buy-trigger');
    if (!trigger || trigger.disabled) return;
    ev.preventDefault();
    window.buyOpen(
      trigger.getAttribute('data-buy-id') || '',
      trigger.getAttribute('data-buy-name') || 'Gói key',
      Number(trigger.getAttribute('data-buy-price')) || 0,
      trigger.getAttribute('data-buy-vip') || '--'
    );
  });
  var buyMask = document.getElementById('m-buy');
  if (buyMask) buyMask.addEventListener('click', function (ev) {
    if (ev.target === buyMask) window.closeModal('m-buy');
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') window.closeModal('m-buy');
  });
  var buyForm = document.getElementById('buyForm');
  if (buyForm) buyForm.addEventListener('submit', function (ev) {
    var pid = document.getElementById('buyPid');
    var submit = document.getElementById('buySubmit');
    if (!pid || !pid.value) {
      ev.preventDefault();
      if (typeof window.toast === 'function') window.toast('Vui lòng chọn lại gói cần mua.');
      return;
    }
    if (buyForm.dataset.submitting === '1') { ev.preventDefault(); return; }
    buyForm.dataset.submitting = '1';
    if (submit) { submit.disabled = true; submit.setAttribute('aria-busy', 'true'); }
  });
  window.giftCheck = function () {
    var i = document.getElementById('buyGift'), m = document.getElementById('giftMsg');
    if (!i || !m) return;
    var code = (i.value || '').trim();
    if (!code) { PCT = 0; CODE = ''; paint(); m.className = 'gift-msg bad'; m.textContent = 'Bạn chưa nhập mã.'; return; }
    m.className = 'gift-msg'; m.textContent = 'Đang kiểm tra mã...';
    fetch('ajax.php?a=gift&code=' + encodeURIComponent(code), { credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.ok) {
          PCT = Number(d.percent) || 0; CODE = d.code;
          m.className = 'gift-msg ok';
          m.textContent = '✔ ' + d.msg + (d.left ? ' · bạn còn ' + d.left + ' lượt dùng mã này' : '');
        } else {
          PCT = 0; CODE = '';
          m.className = 'gift-msg bad';
          m.textContent = '✖ ' + ((d && d.msg) || 'Mã không hợp lệ.');
        }
        paint();
      })
      .catch(function () { m.className = 'gift-msg bad'; m.textContent = 'Không kiểm tra được mã, thử lại nhé.'; });
  };

  /* Thanh trượt chọn số tiền nạp */
  function initDepRange() {
    var r = document.getElementById('deposit-range'), i = document.getElementById('deposit-amount');
    if (!r || !i) return;
    function fill() {
      var p = (r.value - r.min) / (r.max - r.min) * 100;
      r.style.setProperty('--fill', p + '%');
    }
    r.addEventListener('input', function () {
      i.value = r.value; fill();
      i.dispatchEvent(new Event('input', { bubbles: true }));
    });
    i.addEventListener('input', function () {
      var v = Number(i.value) || 0;
      if (v >= Number(r.min) && v <= Number(r.max)) { r.value = v; fill(); }
    });
    fill();
  }

  /* Hiện/ẩn mật khẩu + đo độ mạnh */
  window.pwToggle = function (id, btn) {
    var el = document.getElementById(id); if (!el) return;
    var show = el.type === 'password';
    el.type = show ? 'text' : 'password';
    if (btn) btn.classList.toggle('on', show);
  };
  window.pwMeter = function (v) {
    var bar = document.getElementById('pwBar'), txt = document.getElementById('pwTxt');
    if (!bar || !txt) return;
    var s = 0;
    if (v.length >= 6) s++;
    if (v.length >= 10) s++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
    if (/[0-9]/.test(v)) s++;
    if (/[^A-Za-z0-9]/.test(v)) s++;
    var lv = Math.min(3, Math.floor(s * 3 / 5)) || (v ? 1 : 0);
    bar.className = 'lv' + lv;
    bar.style.width = (v ? Math.max(12, s * 20) : 0) + '%';
    txt.textContent = !v ? 'Độ mạnh mật khẩu' : (lv <= 1 ? 'Mật khẩu yếu' : lv === 2 ? 'Mật khẩu khá' : 'Mật khẩu mạnh');
  };

  document.addEventListener('DOMContentLoaded', initDepRange);
})();
