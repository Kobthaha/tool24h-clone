/* ============================================================
 *  v61 · CHẾ ĐỘ BẺ (REVERSE MODE)
 *  - Nút nằm trong bảng "LỊCH SỬ DỰ ĐOÁN".
 *  - Bật lên: dự đoán hiển thị bị đảo ngược (AI cố sai nhất có thể).
 *  - CHỈ áp dụng cho tài khoản đang đăng nhập, không đổi cả web.
 * ============================================================ */
(function () {
  var state = null, busy = false;

  function toast(msg) {
    var old = document.getElementById('flipToast');
    if (old) old.remove();
    var d = document.createElement('div');
    d.id = 'flipToast'; d.className = 'flip-toast'; d.textContent = msg;
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.remove(); }, 3000);
  }

  function badge(on) {
    var b = document.getElementById('flipBadge');
    if (on) {
      if (!b) {
        b = document.createElement('div');
        b.id = 'flipBadge'; b.className = 'flip-badge';
        b.innerHTML = '<i></i> CHẾ ĐỘ BẺ ĐANG BẬT';
        b.title = 'Dự đoán đang bị đảo ngược cho riêng bạn. Mở Lịch sử dự đoán để tắt.';
        document.body.appendChild(b);
      }
    } else if (b) b.remove();
  }

  function paint(on) {
    state = !!on;
    var box = document.getElementById('flipMBox');
    var btn = document.getElementById('flipMBtn');
    if (box) box.classList.toggle('on', state);
    if (btn) {
      btn.setAttribute('aria-pressed', state ? 'true' : 'false');
      var t = btn.querySelector('i');
      if (t) t.textContent = state ? 'ĐANG BẺ' : 'TẮT';
    }
    badge(state);
  }

  function req(setVal, done) {
    var url = 'ajax.php?a=flip_mode' + (setVal == null ? '' : '&set=' + setVal) + '&_=' + Date.now();
    var opt = { cache: 'no-store', credentials: 'same-origin' };
    if (setVal != null) {
      var body = new URLSearchParams();
      body.set('set', String(setVal));
      body.set('_csrf', window.CNT_CSRF || '');
      opt.method = 'POST';
      opt.headers = { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' };
      opt.body = body.toString();
    }
    fetch(url, opt)
      .then(function (r) { return r.json(); })
      .then(function (d) { done(d && d.ok ? d : null); })
      .catch(function () { done(null); });
  }

  window.cntFlipSync = function () {
    req(null, function (d) { if (d) paint(d.flip === 1 || d.flip === true); });
  };

  window.cntToggleFlip = function () {
    if (busy) return;
    busy = true;
    var btn = document.getElementById('flipMBtn');
    if (btn) btn.setAttribute('disabled', 'disabled');
    req(2, function (d) {
      busy = false;
      if (btn) btn.removeAttribute('disabled');
      if (!d) { toast('Không đổi được chế độ, thử lại sau.'); return; }
      paint(d.flip === 1 || d.flip === true);
      toast(d.msg || (state ? 'Đã bật chế độ bẻ.' : 'Đã tắt chế độ bẻ.'));
      /* tải lại lịch sử để hiển thị theo chế độ mới */
      try { if (typeof window.loadAiHist === 'function') window.loadAiHist(); } catch (e) {}
    });
  };

  /* mở bảng lịch sử -> đồng bộ trạng thái nút */
  function hook() {
    var orig = window.toggleAiHist;
    if (typeof orig !== 'function' || orig.__flip) return false;
    var wrapped = function (portId) {
      var r = orig.apply(this, arguments);
      try {
        var m = document.getElementById('aiHistMask');
        if (m && m.classList.contains('on')) window.cntFlipSync();
      } catch (e) {}
      return r;
    };
    wrapped.__flip = true;
    window.toggleAiHist = wrapped;
    return true;
  }

  function boot() {
    if (!hook()) setTimeout(hook, 400);
    if (document.getElementById('flipMBox')) window.cntFlipSync();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
