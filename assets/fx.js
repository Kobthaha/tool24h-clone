/* ============================================================
   v53 · Hiệu ứng khi bấm (KHÔNG có âm thanh)
   - Gợn sóng (ripple) trên nút / link / tab / card bấm được
   - Lún nhẹ khi giữ chuột, nảy lại khi thả
   - Tia sáng nhỏ toả ra tại điểm chạm
   - Tôn trọng prefers-reduced-motion
   ============================================================ */
(function () {
  'use strict';
  if (window.__cntFx53) return;
  window.__cntFx53 = 1;

  var reduce = false;
  try {
    reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  var SEL = 'button,.btn,a,.tabs a,.icobtn,.authbtn,.chip,.card.click,.dlist a,label.ann-th,input[type=submit],[data-fx]';

  function target(el) {
    if (!el || !el.closest) return null;
    var t = el.closest(SEL);
    if (!t) return null;
    if (t.disabled || t.getAttribute('aria-disabled') === 'true') return null;
    if (t.hasAttribute('data-nofx')) return null;
    return t;
  }

  /* ---- gợn sóng ---- */
  function ripple(el, x, y) {
    if (reduce) return;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var cs = window.getComputedStyle(el);
    if (cs.position === 'static') el.style.position = 'relative';
    if (cs.overflow !== 'hidden') el.style.overflow = 'hidden';

    var size = Math.max(r.width, r.height) * 2.1;
    var s = document.createElement('span');
    s.className = 'fx-ripple';
    s.style.width = s.style.height = size + 'px';
    s.style.left = (x - r.left - size / 2) + 'px';
    s.style.top = (y - r.top - size / 2) + 'px';
    el.appendChild(s);
    setTimeout(function () {
      if (s.parentNode) s.parentNode.removeChild(s);
    }, 650);
  }

  /* ---- tia sáng tại điểm chạm ---- */
  function spark(x, y) {
    if (reduce) return;
    var box = document.createElement('div');
    box.className = 'fx-spark';
    box.style.left = x + 'px';
    box.style.top = y + 'px';
    for (var i = 0; i < 6; i++) {
      var i2 = document.createElement('i');
      i2.style.transform = 'rotate(' + (i * 60) + 'deg)';
      box.appendChild(i2);
    }
    document.body.appendChild(box);
    setTimeout(function () {
      if (box.parentNode) box.parentNode.removeChild(box);
    }, 520);
  }

  function down(e) {
    var p = (e.touches && e.touches[0]) || e;
    var el = target(e.target);
    if (!el) return;
    el.classList.add('fx-press');
    ripple(el, p.clientX, p.clientY);
  }

  function up() {
    var list = document.querySelectorAll('.fx-press');
    for (var i = 0; i < list.length; i++) list[i].classList.remove('fx-press');
  }

  document.addEventListener('pointerdown', down, true);
  document.addEventListener('pointerup', up, true);
  document.addEventListener('pointercancel', up, true);
  window.addEventListener('blur', up);

  document.addEventListener('click', function (e) {
    if (!target(e.target)) return;
    spark(e.clientX, e.clientY);
  }, true);

  /* ---- bàn phím: Enter / Space cũng có hiệu ứng ---- */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var el = target(document.activeElement);
    if (!el) return;
    var r = el.getBoundingClientRect();
    ripple(el, r.left + r.width / 2, r.top + r.height / 2);
  }, true);

  /* ---- hiện dần các khối khi cuộn tới ---- */
  try {
    if (!reduce && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (x) {
          if (x.isIntersecting) {
            x.target.classList.add('fx-in');
            io.unobserve(x.target);
          }
        });
      }, { threshold: 0.06 });
      var run = function () {
        document.querySelectorAll('.card,.tblwrap,.panel').forEach(function (c) {
          if (!c.classList.contains('fx-in') && !c.dataset.fxSeen) {
            c.dataset.fxSeen = '1';
            c.classList.add('fx-rise');
            io.observe(c);
          }
        });
      };
      if (document.readyState !== 'loading') run();
      else document.addEventListener('DOMContentLoaded', run);
    }
  } catch (e) {}
})();
