/* ============================================================
 *  CNT TOOL v24 — AI BRIDGE
 *  Thay thế hoàn toàn ai-pro / ai-local / ai-deep / ai-pattern.
 *  File này KHÔNG chứa thuật toán: nó chỉ gom chuỗi kết quả và
 *  hỏi máy chủ. Mọi công thức nằm trong engine.php (server).
 * ============================================================ */
(function (w) {
  'use strict';
  var HIST = [];              // cũ -> mới : {res, total}
  var LAST = { pick: 'T', conf: 0, reason: 'Đang đồng bộ…', shape: '', models: [], skip: false };
  var STAT = { total: 0, hit: 0, acc: 0 };
  var busy = false, dirty = false, pend = null;

  function seqStr() {
    var s = '';
    for (var i = HIST.length - 1; i >= 0 && s.length < 150; i--) s += HIST[i].res;
    return s;
  }
  function totStr() {
    var a = [];
    for (var i = HIST.length - 1; i >= 0 && a.length < 150; i--) a.push(Number(HIST[i].total || 0));
    return a.join(',');
  }
  function ask() {
    if (busy) { dirty = true; return pend; }
    if (HIST.length < 4) return null;
    busy = true;
    pend = fetch('ajax.php?a=brain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Requested-With': 'fetch' },
      cache: 'no-store',
      body: 'seq=' + seqStr() + '&tot=' + totStr()
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.ok) {
        LAST = { pick: d.pick, conf: d.conf, reason: d.reason, shape: d.shape, models: [], skip: false };
      }
      return LAST;
    }).catch(function () { return LAST; }).then(function (v) {
      busy = false;
      if (dirty) { dirty = false; ask(); }
      return v;
    });
    return pend;
  }

  w.AIPRO = {
    load: function (arr) {
      HIST = [];
      (arr || []).forEach(function (x) {
        if (!x) return;
        var r = x.res || x.result || x;
        if (r !== 'T' && r !== 'X') return;
        HIST.push({ res: r, total: Number(x.total || 0) });
      });
      if (HIST.length > 200) HIST = HIST.slice(-200);
      ask();
      return HIST.length;
    },
    push: function (res, total) {
      if (res !== 'T' && res !== 'X') return;
      HIST.push({ res: res, total: Number(total || 0) });
      if (HIST.length > 200) HIST.shift();
      ask();
    },
    learn: function (actual) {
      if (actual !== 'T' && actual !== 'X') return;
      STAT.total++;
      if (LAST && LAST.pick === actual) STAT.hit++;
      STAT.acc = STAT.total ? Math.round(STAT.hit * 100 / STAT.total) : 0;
    },
    predict: function () { ask(); return LAST; },
    predictAsync: function () { return ask() || Promise.resolve(LAST); },
    stats: function () { return { total: STAT.total, hit: STAT.hit, acc: STAT.acc, brains: 'SERVER', name: 'DEEP BRAIN v24' }; },
    history: function () { return HIST.slice(); }
  };
})(window);
