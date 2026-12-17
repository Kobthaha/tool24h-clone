/* ============================================================
 *  v57 · BẢNG "LỊCH SỬ DỰ ĐOÁN + ĐỔI GAME NGAY"
 *  - Nút nằm ngay dưới nút bánh răng.
 *  - Bấm vào tên game là chuyển sang game đó ngay lập tức,
 *    không phải thoát ra rồi nhập lại key (dùng lại key đang mở).
 * ============================================================ */
(function () {
  var curPort = 0, busy = false, swBusy = false;

  function esc(s) { return String(s == null ? '' : s).replace(/[<>&"]/g, function (c) {
    return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c];
  }); }

  function side(v) { return v === 'TÀI' ? '<span class="t">TÀI</span>' : '<span class="x">XỈU</span>'; }

  function toast(msg) {
    var old = document.getElementById('aiHistToast');
    if (old) old.remove();
    var d = document.createElement('div');
    d.id = 'aiHistToast'; d.className = 'ai-hist-toast'; d.textContent = msg;
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.remove(); }, 2600);
  }

  function render(d) {
    var ports = document.getElementById('aiHistPorts');
    var stat  = document.getElementById('aiHistStat');
    var box   = document.getElementById('aiHistRows');
    if (!box) return;

    if (ports) {
      var list = d.ports || [];
      var CAT = { taixiu: 'taixiu', sicbo: 'sicbo', baccarat: 'baccarat', md5: 'md5' };
      ports.innerHTML = list.length ? list.map(function (p) {
        var cls = 'gsw-item' + (p.id === d.port ? ' on' : '') + (p.maint ? ' maint' : '');
        var cat = esc(CAT[p.cat] || p.cat || 'game');
        var meta = p.maint ? 'Đang bảo trì' : (p.id === d.port ? 'Đang chơi' : (p.kind === 'view' ? 'Có game' : 'Khung dự đoán'));
        var logo = p.img
          ? '<img src="' + esc(p.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display=\'none\'">'
          : '<b>' + esc(String(p.name || '?').slice(0, 2).toUpperCase()) + '</b>';
        return '<button type="button" class="' + cls + '" data-port="' + p.id + '" data-q="' +
               esc(String(p.name || '').toLowerCase()) + '"' + (p.maint ? ' disabled' : '') + '>' +
               '<span class="gsw-logo">' + logo + '</span>' +
               '<span class="gsw-txt"><strong>' + esc(p.name) + '</strong>' +
               '<small>' + cat + ' · ' + esc(meta) + '</small></span>' +
               '<i class="gsw-dot"></i></button>';
      }).join('') : '<span class="ai-hist-empty">Chưa có cổng game nào.</span>';

      ports.querySelectorAll('.gsw-item').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = Number(b.getAttribute('data-port')) || 0;
          if (!id) return;
          if (id === curPort) { loadAiHist(id); return; }
          switchPort(id, b);
        });
      });

      var sx = document.getElementById('gswSearch');
      if (sx && !sx._wired) {
        sx._wired = true;
        sx.addEventListener('input', function () {
          var q = this.value.trim().toLowerCase();
          var box = document.getElementById('aiHistPorts');
          if (!box) return;
          var seen = 0;
          box.querySelectorAll('.gsw-item').forEach(function (it) {
            var hit = !q || (it.getAttribute('data-q') || '').indexOf(q) >= 0;
            it.style.display = hit ? '' : 'none';
            if (hit) seen++;
          });
          var em = box.querySelector('.gsw-none');
          if (!seen) {
            if (!em) { em = document.createElement('div'); em.className = 'ai-hist-empty gsw-none'; em.textContent = 'Không tìm thấy game nào.'; box.appendChild(em); }
          } else if (em) { em.remove(); }
        });
      }
    }

    if (stat) {
      var tot = (d.win || 0) + (d.lose || 0);
      stat.innerHTML = tot
        ? '<span class="pill">Đã đối chiếu <b>' + tot + '</b> phiên</span>' +
          '<span class="pill">Thắng <b style="color:#4ade80">' + d.win + '</b></span>' +
          '<span class="pill">Thua <b style="color:#f87171">' + d.lose + '</b></span>' +
          '<span class="pill">Tỷ lệ <b>' + d.rate + '%</b></span>'
        : '<span class="pill">Cổng này chưa có phiên nào được đối chiếu</span>';
    }

    var rows = d.rows || [];
    box.innerHTML = rows.length
      ? '<div class="ai-hist-row head"><span>PHIÊN</span><span>DỰ ĐOÁN</span><span>THỰC TẾ</span><span>KẾT QUẢ</span></div>' +
        rows.map(function (r) {
          return '<div class="ai-hist-row"><span>#' + esc(r.sid) + '</span><span>' + side(r.pick) +
            ' <small style="color:#7f92ab">' + (r.conf || 0) + '%</small></span><span>' + side(r.res) + '</span>' +
            '<span class="' + (r.win ? 'w' : 'l') + '">' + (r.win ? '✔ THẮNG' : '✘ THUA') + '</span></div>';
        }).join('')
      : '<div class="ai-hist-empty">Chưa có lịch sử dự đoán ở cổng này. Chạy vài phiên rồi quay lại nhé.</div>';
  }

  function switchPort(id, btn) {
    if (swBusy) return;
    swBusy = true;
    var old = btn ? btn.innerHTML : '';
    if (btn) btn.classList.add('loading');
    var body = new URLSearchParams();
    body.set('port', String(id));
    body.set('_csrf', window.CNT_CSRF || '');
    fetch('ajax.php?a=port_switch', {
      method: 'POST', credentials: 'same-origin', cache: 'no-store',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
      body: body.toString()
    })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.ok && d.url) {
          toast('Đang vào ' + (d.name || 'game') + '...');
          window.location.replace(d.url);
          return;
        }
        swBusy = false;
        if (btn) btn.classList.remove('loading');
        toast((d && d.msg) || 'Không đổi được cổng game.');
        if (d && d.need_key && d.url) setTimeout(function () { window.location.href = d.url; }, 1200);
      })
      .catch(function () {
        swBusy = false;
        if (btn) btn.classList.remove('loading');
        toast('Lỗi mạng, thử lại sau.');
      });
  }

  window.loadAiHist = function (portId) {
    if (busy) return;
    busy = true;
    curPort = Number(portId) || curPort || 0;
    var box = document.getElementById('aiHistRows');
    if (box) box.innerHTML = '<div class="ai-hist-empty">Đang tải dữ liệu...</div>';
    fetch('ajax.php?a=ai_recent&port=' + curPort + '&_=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        busy = false;
        if (!d || !d.ok) {
          if (box) box.innerHTML = '<div class="ai-hist-empty">' + esc((d && d.msg) || 'Không tải được dữ liệu.') + '</div>';
          return;
        }
        curPort = d.port || curPort;
        render(d);
      })
      .catch(function () {
        busy = false;
        if (box) box.innerHTML = '<div class="ai-hist-empty">Lỗi mạng, thử lại sau.</div>';
      });
  };

  window.toggleAiHist = function (portId) {
    var m = document.getElementById('aiHistMask');
    var b = document.getElementById('aiHistBtn');
    if (!m) return;
    var open = !m.classList.contains('on');
    m.classList.toggle('on', open);
    if (b) b.classList.toggle('on', open);
    if (open) loadAiHist(portId || curPort);
  };

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var m = document.getElementById('aiHistMask');
    if (m && m.classList.contains('on')) window.toggleAiHist();
  });

  /* Nhóm menu "Nạp Số Dư" thu gọn / mở rộng */
  window.cntGrp = function (el) {
    var g = el && el.closest ? el.closest('.dgrp') : null;
    if (!g) return;
    var open = !g.classList.contains('open');
    g.classList.toggle('open', open);
    el.setAttribute('aria-expanded', open ? 'true' : 'false');
    try { localStorage.setItem('cnt_grp_' + (g.id || 'x'), open ? '1' : '0'); } catch (e) {}
  };
  (function restore() {
    function run() {
      document.querySelectorAll('.dgrp').forEach(function (g) {
        var v = null;
        try { v = localStorage.getItem('cnt_grp_' + (g.id || 'x')); } catch (e) {}
        if (v === null) return;
        g.classList.toggle('open', v === '1');
        var h = g.querySelector('.dgrp-h');
        if (h) h.setAttribute('aria-expanded', v === '1' ? 'true' : 'false');
      });
    }
    if (document.readyState !== 'loading') run();
    else document.addEventListener('DOMContentLoaded', run);
  })();
})();
