/* Tool24h static clone — local mock backend + auth.
 * Intercepts fetch('ajax.php?a=...') and login/register forms so the dumped
 * front-end runs on a static host (GitHub Pages) with no PHP.
 * All state lives in localStorage. Demo only — not real security. */
(function () {
  'use strict';

  var U_KEY = 't24h_users', S_KEY = 't24h_session', C_KEY = 't24h_config';

  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return 'h' + h.toString(16); }

  /* ---------- seed data ---------- */
  var defCfg = {
    announcement: '',
    giftcodes: { 'TOOL24H': 10, 'VIP25': 25 },
    ports: [
      { id: 1, name: 'LC79 MD5', cat: 'md5' }, { id: 2, name: 'LC79 Tài Xỉu', cat: 'taixiu' },
      { id: 3, name: 'Sunwin Tài Xỉu', cat: 'taixiu' }, { id: 4, name: 'Hitclub Tài Xỉu', cat: 'taixiu' },
      { id: 5, name: 'BetVip Hũ', cat: 'hũ' }, { id: 6, name: '789 Sicbo', cat: 'sicbo' },
      { id: 7, name: 'B52 MD5', cat: 'md5' }, { id: 8, name: 'Rikvip Tài Xỉu', cat: 'taixiu' }
    ]
  };
  var cfg = read(C_KEY, defCfg);
  if (!cfg.ports) cfg.ports = defCfg.ports;
  if (!cfg.giftcodes) cfg.giftcodes = defCfg.giftcodes;

  var users = read(U_KEY, null);
  if (!users || !users.length) {
    users = [
      { username: 'admin', email: 'admin@tool24h.local', pass: hash('Admin@2026'), role: 'admin', vip: 9, keyExp: Date.now() + 3650 * 864e5, created: Date.now() },
      { username: 'demo', email: 'demo@tool24h.local', pass: hash('demo123'), role: 'user', vip: 1, keyExp: Date.now() + 7 * 864e5, created: Date.now() }
    ];
    write(U_KEY, users);
  }

  /* ---------- auth ---------- */
  function getUser(name) { var u = users.filter(function (x) { return x.username.toLowerCase() === String(name || '').toLowerCase(); })[0]; return u || null; }
  function saveUsers() { write(U_KEY, users); }
  function session() { return read(S_KEY, null); }
  function current() { var s = session(); return s ? getUser(s.username) : null; }
  function keyOk(u) { return !!u && (u.role === 'admin' || Number(u.vip) > 0 || Number(u.keyExp || 0) > Date.now()); }

  var Auth = {
    current: function () { return current(); },
    keyOk: keyOk,
    login: function (name, pass) {
      var u = getUser(name);
      if (!u) return { ok: false, msg: 'Tài khoản không tồn tại.' };
      if (u.pass !== hash(pass)) return { ok: false, msg: 'Sai mật khẩu.' };
      write(S_KEY, { username: u.username, at: Date.now() });
      return { ok: true, user: u };
    },
    register: function (name, email, pass) {
      name = String(name || '').trim();
      if (!/^[A-Za-z0-9_.]{3,60}$/.test(name)) return { ok: false, msg: 'Tên đăng nhập 3-60 ký tự, không dấu.' };
      if (getUser(name)) return { ok: false, msg: 'Tên đăng nhập đã tồn tại.' };
      if (String(pass || '').length < 6) return { ok: false, msg: 'Mật khẩu tối thiểu 6 ký tự.' };
      users.push({ username: name, email: String(email || ''), pass: hash(pass), role: 'user', vip: 0, keyExp: 0, created: Date.now() });
      saveUsers();
      write(S_KEY, { username: name, at: Date.now() });
      return { ok: true };
    },
    logout: function () { try { localStorage.removeItem(S_KEY); } catch (e) {} location.href = 'index.html'; },
    users: function () { return users; },
    save: saveUsers,
    getUser: getUser
  };
  window.CloneAuth = Auth;
  window.__cloneKeyState = function () {
    var u = current();
    if (!u) return { logged: false, ok: false, reason: 'login' };
    return { logged: true, ok: keyOk(u), reason: keyOk(u) ? 'none' : 'nokey' };
  };

  /* ---------- deterministic simulation ---------- */
  function h32(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function rnd(seed) { var x = h32(seed); x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }
  var SLOT_MS = 30000;
  function sim(port, table) {
    port = Number(port) || 1;
    var now = Date.now();
    var sid = Math.floor(now / SLOT_MS);
    var state = read('t24h_sim_' + port, null);
    if (!state || state.slot !== sid) {
      /* carry history across slot change */
      var prev = state ? state.hist : [];
      var seed = port + ':' + sid;
      var r1 = rnd(seed + ':res');
      var res = r1 < 0.52 ? 'T' : 'X';
      var total = res === 'T' ? 11 + Math.floor(rnd(seed + ':tot') * 7) : 4 + Math.floor(rnd(seed + ':tot') * 7);
      var d1 = 1 + Math.floor(rnd(seed + ':d1') * 6), d2 = 1 + Math.floor(rnd(seed + ':d2') * 6);
      var d3 = Math.max(1, Math.min(6, total - d1 - d2));
      state = { slot: sid, hist: (prev || []).concat([{ res: res, total: total, sid: sid - 1 }]).slice(-24) };
      write('t24h_sim_' + port, state);
    }
    var hist = state.hist || [];
    var prevSid = sid - 1;
    var lastEntry = hist.filter(function (x) { return x.sid === prevSid; })[0] || hist[hist.length - 1] || { res: 'T', total: 11 };
    var last = lastEntry.res, total = lastEntry.total;
    var pseed = port + ':' + sid + ':' + (table || '');
    var pick = rnd(pseed + ':pick') < 0.5 ? 'T' : 'X';
    var conf = 66 + Math.floor(rnd(pseed + ':conf') * 27);
    var dice = [];
    var dd = 6, rest = total;
    for (var k = 0; k < 3; k++) {
      var face = k === 2 ? rest : Math.max(1, Math.min(6, rest - (2 - k)));
      dice.push(face); rest -= face;
    }
    if (total < 3) { dice = [1, 1, 1]; total = 3; }
    var shapes = ['Cầu 1-1', 'Cầu 2-1', 'Bệt 3', 'Cầu 1-2', 'Đảo nhịp', 'Cầu 3-1', 'Cầu bệt 4'];
    var shape = shapes[Math.floor(rnd(pseed + ':shape') * shapes.length)];
    /* streak from history */
    var streak = 1;
    for (var j = hist.length - 2; j >= 0 && hist[j].res === last; j--) streak++;
    /* sicbo */
    var s1 = 1 + Math.floor(rnd(pseed + ':s1') * 6), s2 = 1 + Math.floor(rnd(pseed + ':s2') * 6), s3 = 1 + Math.floor(rnd(pseed + ':s3') * 6);
    var st = s1 + s2 + s3;
    var sic = {
      pos: [{ face: s1, p: 18 + Math.floor(rnd(pseed + ':p1') * 20) }, { face: s2, p: 18 + Math.floor(rnd(pseed + ':p2') * 20) }, { face: s3, p: 18 + Math.floor(rnd(pseed + ':p3') * 20) }],
      total: st, lo: st - 1, hi: st + 1, parity: st % 2 ? 'Lẻ' : 'Chẵn', parity_p: 48 + Math.floor(rnd(pseed + ':pp') * 10),
      combo: st === 3 || st === 18 ? 'Bão' : (st % 2 ? 'Tài' : 'Xỉu'), double: 8 + Math.floor(rnd(pseed + ':dbl') * 14),
      tops: [{ t: 'Cược Tài', p: 46 + Math.floor(rnd(pseed + ':t1') * 10) }, { t: 'Cược Xỉu', p: 42 + Math.floor(rnd(pseed + ':t2') * 10) }],
      note: 'Dữ liệu mô phỏng (bản demo tĩnh).'
    };
    /* baccarat */
    var bcr = {
      roads: ['BBPPB', 'PBB', 'BPBP', 'TTB'],
      profile: (rnd(pseed + ':bcr') < 0.5 ? 'Cầu 1-1' : 'Cầu 2-1'), chop: 52 + Math.floor(rnd(pseed + ':chop') * 20)
    };
    var secLeft = Math.max(0, Math.ceil(((sid + 1) * SLOT_MS - now) / 1000));
    return {
      ok: true, sid: sid, next: sid, pick: pick, label: pick === 'T' ? 'TÀI' : 'XỈU', conf: conf,
      last: last, total: total, dice: dice, history: hist.slice().reverse(), streak: streak,
      reason: 'Đã đồng bộ · mô phỏng cục bộ', shape: shape, sic: sic, bcr: bcr,
      cd: secLeft, session_text: '#' + sid
    };
  }

  /* ---------- ajax mock ---------- */
  function json(obj) { return new Response(JSON.stringify(obj), { status: 200, headers: { 'Content-Type': 'application/json' } }); }
  function formBody(init) {
    var b = init && init.body;
    if (!b) return {};
    if (typeof b === 'string') { var o = {}; new URLSearchParams(b).forEach(function (v, k) { o[k] = v; }); return o; }
    return {};
  }
  function handleAjax(url, init) {
    var u = new URL(url, location.href);
    var a = u.searchParams.get('a') || '';
    var port = Number(u.searchParams.get('port') || 1);
    var user = current();
    switch (a) {
      case 'predict': return json(sim(port, u.searchParams.get('table')));
      case 'brain': {
        var f = formBody(init), seq = String(f.seq || '');
        var lastCh = seq.charAt(seq.length - 1);
        var pick = lastCh === 'T' ? 'X' : 'T';
        return json({ ok: true, pick: pick, conf: 68 + Math.floor(rnd(seq + Math.random()) * 20), reason: 'Phân tích chuỗi ' + seq.slice(-8), shape: 'Cầu 1-1' });
      }
      case 'tables': return json({ ok: true, slug: 'baccarat', tables: [{ id: '8', name: 'Bàn 8', info: 'Đang mở' }, { id: '11', name: 'Bàn 11', info: 'Đang mở' }, { id: 'C01', name: 'Bàn C01', info: 'HOT' }] });
      case 'bcr_push': return json({ ok: true });
      case 'key_status': return json(window.__cloneKeyState());
      case 'gift': {
        var code = (u.searchParams.get('code') || '').trim().toUpperCase();
        var pct = cfg.giftcodes[code];
        if (pct) return json({ ok: true, code: code, percent: pct, msg: 'Mã hợp lệ: giảm ' + pct + '%', left: 3 });
        return json({ ok: false, msg: 'Mã không hợp lệ hoặc đã hết hạn.' });
      }
      case 'flip_mode': {
        var st = read('t24h_flip', 0);
        if (u.searchParams.get('set') != null) { st = st ? 0 : 1; write('t24h_flip', st); }
        return json({ ok: true, flip: st, msg: st ? 'Đã bật chế độ bẻ.' : 'Đã tắt chế độ bẻ.' });
      }
      case 'port_switch': {
        var f2 = formBody(init), pid = Number(f2.port || port);
        var p = (cfg.ports || []).filter(function (x) { return x.id === pid; })[0];
        return json({ ok: true, name: p ? p.name : 'Game', url: 'tool.html?slug=' + encodeURIComponent((p ? p.name : 'game').toLowerCase().replace(/\s+/g, '-')) });
      }
      case 'ai_recent': {
        var s = sim(port);
        var rows = [];
        for (var i = 0; i < 12; i++) {
          var r = rnd('ai:' + port + ':' + i);
          var res = r < 0.52 ? 'T' : 'X';
          var pk = rnd('pk:' + port + ':' + i) < 0.58 ? res : (res === 'T' ? 'X' : 'T');
          rows.push({ sid: s.sid - 1 - i, pick: pk === 'T' ? 'TÀI' : 'XỈU', conf: 66 + Math.floor(rnd('c' + i) * 25), res: res === 'T' ? 'TÀI' : 'XỈU', win: pk === res });
        }
        var win = rows.filter(function (x) { return x.win; }).length, lose = rows.length - win;
        return json({ ok: true, port: port, ports: cfg.ports.map(function (p2) { return { id: p2.id, name: p2.name, cat: p2.cat, lock: false, maint: false }; }), rows: rows, win: win, lose: lose, rate: Math.round(win * 100 / rows.length) });
      }
      default: return json({ ok: false, msg: 'Chức năng không khả dụng trong bản demo tĩnh.' });
    }
  }

  var origFetch = window.fetch ? window.fetch.bind(window) : null;
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if (url.indexOf('ajax.php') >= 0) {
      try { return Promise.resolve(handleAjax(url, init)); } catch (e) { return Promise.resolve(json({ ok: false, msg: String(e) })); }
    }
    if (url.indexOf('127.0.0.1:8123') >= 0) return Promise.resolve(new Response(''));
    return origFetch ? origFetch(input, init) : Promise.reject(new Error('no fetch'));
  };

  /* ---------- form intercept (login/register modal on index) ---------- */
  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || !f.id) return;
    var r;
    if (f.id === 'form-login') {
      ev.preventDefault(); ev.stopImmediatePropagation();
      r = Auth.login(f.elements.username.value, f.elements.password.value);
      if (r.ok) { location.href = r.user.role === 'admin' ? 'admin.html' : 'index.html'; }
      else { var m = document.getElementById('auth-msg'); if (m) { m.textContent = r.msg; m.classList.add('on'); } }
    } else if (f.id === 'form-register') {
      ev.preventDefault(); ev.stopImmediatePropagation();
      r = Auth.register(f.elements.username.value, f.elements.email ? f.elements.email.value : '', f.elements.password.value);
      if (r.ok) { location.reload(); }
      else { var m2 = document.getElementById('auth-msg'); if (m2) { m2.textContent = r.msg; m2.classList.add('on'); } }
    }
  }, true);

  /* ---------- header + announcement sync ---------- */
  function syncUI() {
    var u = current();
    var acts = document.querySelector('.hdr-actions');
    if (acts) {
      if (u) {
        acts.innerHTML =
          (u.role === 'admin' ? '<a class="authbtn" href="admin.html">Quản trị</a>' : '') +
          '<span class="authbtn pri" title="' + (keyOk(u) ? 'Key đang hoạt động' : 'Chưa có key') + '">' + u.username + '</span>' +
          '<a class="authbtn" href="#" onclick="CloneAuth.logout();return false;">Đăng xuất</a>';
      } else {
        acts.innerHTML = '<a class="authbtn" href="login.html">Đăng nhập</a><a class="authbtn pri" href="login.html?tab=register">Đăng ký</a>';
      }
    }
    if (cfg.announcement) {
      var cand = document.querySelectorAll('.announce p, [class*=announce] p, .thongbao p');
      cand.forEach(function (n) { n.textContent = cfg.announcement; });
    }
    /* fake online counter for looks */
    document.querySelectorAll('.online-now').forEach(function (n) { n.textContent = (1200 + Math.floor(Math.random() * 300)).toLocaleString('vi-VN'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncUI); else syncUI();
  window.CloneConfig = { get: function () { return cfg; }, set: function (c) { cfg = c; write(C_KEY, cfg); } };
  window.CloneSim = sim;
})();
