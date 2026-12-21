/* =========================================================
   IRIS & INK · web layer
   Desktop / tablet  -> full-screen animated presentation  (html.fx)
   Phones            -> vertical, scroll-revealed layout    (html.m)
   Skipped for ?print=1 (PDF render) and ?slide=N (previews),
   so the printed deck stays exactly as designed.
   Test helpers: ?still=1 shows final states without motion; ?vh=844 fixes the phone viewport height.
   ========================================================= */
(function () {
  var params = new URLSearchParams(location.search);
  if (params.has('print') || params.has('slide')) return;

  var root = document.documentElement;
  var canFx = 'IntersectionObserver' in window && !!(window.CSS && CSS.supports && CSS.supports('clip-path', 'circle(10%)'));
  function narrow() { return innerWidth < 900 || innerHeight < 560; }
  var mobile = narrow();
  if (!mobile && !canFx) return;            // old desktop browser: plain deck

  window.IIFX = true;                        // tells the inline deck script to stand down
  root.classList.add(mobile ? 'm' : 'fx');
  var fine = !mobile && matchMedia('(pointer: fine)').matches;
  if (fine) root.classList.add('fine');
  var still = params.has('still');
  if (still) root.classList.add('still');
  var reduced = still || !canFx || matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DUR = reduced ? 50 : 1300;

  /* free web fonts for devices without the Windows/Office fonts (phones, Macs).
     Local fonts stay first in every stack, so this PC renders exactly as before. */
  var fl = document.createElement('link');
  fl.rel = 'stylesheet';
  fl.href = 'https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;1,6..96,400&family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Jost:wght@300;400;500&family=Pinyon+Script&display=swap';
  document.head.appendChild(fl);

  addEventListener('resize', function () { if (narrow() !== mobile) location.reload(); });
  document.addEventListener('DOMContentLoaded', init);

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
  function each(sel, fn, scope) { Array.prototype.forEach.call((scope || document).querySelectorAll(sel), fn); }
  var skipIntro = null;

  function init() {
    var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
    var GROUPS = '.list, .dec, .index, .menu, .hues, .grid6, .tl, .three, .facts, .dials';

    /* ---------- choreography variables ---------- */
    slides.forEach(function (s) {
      each('.rv', function (r, i) { r.style.setProperty('--d', (.42 + i * .12).toFixed(2) + 's'); }, s);
      each('.script', function (r, i) { r.style.setProperty('--sd', (.55 + i * .35).toFixed(2) + 's'); }, s);
      each(GROUPS, function (g) {
        Array.prototype.forEach.call(g.children, function (c, i) { c.style.setProperty('--ld', (.7 + i * .1).toFixed(2) + 's'); });
      }, s);
      each('.p svg *', function (shape) { shape.setAttribute('pathLength', '1'); }, s);
      each('.mark', function (m) { var n = parseInt(m.textContent, 10) || 1; m.style.setProperty('--md', (1.5 + n * .22).toFixed(2) + 's'); m.style.setProperty('--mi', n); }, s);
      each('.fact .hair', function (h, i) { h.style.setProperty('--d', (1 + i * .15).toFixed(2) + 's'); }, s);
    });

    /* ---------- count-up numbers ---------- */
    var counters = [];
    each('.fact .n, .proof b', function (n) {
      var node = n.firstChild; if (!node || node.nodeType !== 3) return;
      var m = node.nodeValue.match(/^(\s*)([\d,]+(?:\.\d+)?)(.*)$/);
      if (!m || /–/.test(node.nodeValue)) return;
      var raw = m[2];
      counters.push({ host: n, slide: n.closest('.slide'), node: node, pre: m[1], post: m[3], target: parseFloat(raw.replace(/,/g, '')),
                      dec: (raw.split('.')[1] || '').length, comma: raw.indexOf(',') > -1, orig: node.nodeValue });
    });
    function fmt(c, v) { var s = v.toFixed(c.dec); if (c.comma) s = Number(s).toLocaleString('en-IN'); return c.pre + s + c.post; }
    function count(c, delay, alive) {
      if (reduced) { c.node.nodeValue = c.orig; return; }
      var t0 = performance.now() + delay, d = 1700;
      c.node.nodeValue = fmt(c, 0);
      (function tick() {
        var p = Math.min(1, Math.max(0, (performance.now() - t0) / d)), e = 1 - Math.pow(1 - p, 4);
        if (p >= 1 || !alive()) { c.node.nodeValue = c.orig; return; }
        c.node.nodeValue = fmt(c, c.target * e);
        setTimeout(tick, 16);
      })();
    }

    /* ---------- demo slides: decisions linked to markers (hover and tap) ---------- */
    var tip = el('div', 'ii-tip'); document.body.appendChild(tip);
    each('.slide.demo', function (s) {
      var items = s.querySelectorAll('.dec li'), marks = s.querySelectorAll('.mark');
      function on(n) {
        s.classList.add('focus');
        Array.prototype.forEach.call(items, function (li, i) { li.classList.toggle('hl', i + 1 === n); });
        Array.prototype.forEach.call(marks, function (m) { m.classList.toggle('hl', parseInt(m.textContent, 10) === n); });
      }
      function off() {
        s.classList.remove('focus'); tip.classList.remove('on');
        Array.prototype.forEach.call(items, function (li) { li.classList.remove('hl'); });
        Array.prototype.forEach.call(marks, function (m) { m.classList.remove('hl'); });
      }
      function toggle(n) { var li = items[n - 1]; if (li && li.classList.contains('hl')) off(); else on(n); }
      Array.prototype.forEach.call(items, function (li, i) {
        li.setAttribute('data-hot', '');
        li.addEventListener('mouseenter', function () { if (fine) on(i + 1); });
        li.addEventListener('mouseleave', function () { if (fine) off(); });
        li.addEventListener('click', function (e) { e.stopPropagation(); if (!fine) toggle(i + 1); });
      });
      Array.prototype.forEach.call(marks, function (m) {
        var n = parseInt(m.textContent, 10), li = items[n - 1]; if (!li) return;
        m.setAttribute('data-hot', '');
        m.addEventListener('mouseenter', function () {
          if (!fine) return;
          on(n);
          tip.innerHTML = '<i>Design decision ' + n + '</i><b>' + li.querySelector('b').textContent + '</b><span>' + li.querySelector('div > span').textContent + '</span>';
          var r = m.getBoundingClientRect(), w = 250;
          var left = Math.min(innerWidth - w - 16, Math.max(16, r.left + r.width / 2 - w / 2));
          var top = r.top - 124; if (top < 12) top = r.bottom + 14;
          tip.style.left = left + 'px'; tip.style.top = top + 'px'; tip.classList.add('on');
        });
        m.addEventListener('mouseleave', function () { if (fine) off(); });
        m.addEventListener('click', function (e) { e.stopPropagation(); if (!fine) toggle(n); });
      });
    });

    /* ---------- contact details become live links ---------- */
    each('.person .ln', function (ln) {
      var label = (ln.querySelector('span') || {}).textContent || '', value = (ln.lastChild && ln.lastChild.nodeValue) || '';
      var href = /mail/i.test(label) ? 'mailto:' + value.trim() : /phone/i.test(label) ? 'tel:' + value.replace(/\s/g, '') : '';
      if (!href) return;
      ln.setAttribute('data-href', href); ln.setAttribute('data-hot', ''); ln.setAttribute('role', 'link'); ln.tabIndex = 0;
      ln.addEventListener('click', function (e) { e.stopPropagation(); location.href = href; });
      ln.addEventListener('keydown', function (e) { if (e.key === 'Enter') location.href = href; });
    });

    var start = mobile ? setupMobile(slides, GROUPS, counters, count) : setupDesk(slides, counters, count, tip);
    intro(start);
    if (params.has('scroll')) setTimeout(function () { scrollTo(0, parseInt(params.get('scroll'), 10) || 0); }, 50);   // test helper
  }

  /* =========================================================
     PHONES: one long, elegant scroll
     ========================================================= */
  function setupMobile(slides, GROUPS, counters, count) {
    var lastW = innerWidth;
    function setVh() { root.style.setProperty('--vh', (parseInt(params.get('vh'), 10) || innerHeight) + 'px'); }
    function setMs() { var cw = Math.min(innerWidth - 48, 560); root.style.setProperty('--ms', Math.min(1, cw / 712).toFixed(4)); }
    setVh(); setMs();
    addEventListener('resize', function () { setMs(); if (innerWidth !== lastW) { lastW = innerWidth; setVh(); } });

    var prog = el('div', 'ii-prog'); document.body.appendChild(prog);
    function onScroll() {
      var max = document.documentElement.scrollHeight - innerHeight;
      prog.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0).toFixed(4) + ')';
    }
    addEventListener('scroll', onScroll, { passive: true }); onScroll();

    each(GROUPS, function (g) { Array.prototype.forEach.call(g.children, function (c) { c.classList.add('ch'); }); });
    var targets = Array.prototype.slice.call(document.querySelectorAll('.rv, .ch, .stage, .hair, .vr, .frame, .frame2, .tl, .fact .n, .proof b'));
    var byHost = new Map(); counters.forEach(function (c) { byHost.set(c.host, c); });

    return function () {
      if (reduced) {
        targets.forEach(function (t) { t.classList.add('vis'); });
        slides.forEach(function (s) { s.classList.add('in'); });
        counters.forEach(function (c) { c.node.nodeValue = c.orig; });
        return;
      }
      var io = new IntersectionObserver(function (entries) {
        var shown = entries.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; })
          .sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; });
        shown.forEach(function (t, i) {
          t.style.setProperty('--vd', (i * .09).toFixed(2) + 's');
          t.classList.add('vis'); io.unobserve(t);
          var s = t.closest('.slide'); if (s) s.classList.add('in');
          var c = byHost.get(t); if (c) count(c, 250 + i * 90, function () { return true; });
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
      targets.forEach(function (t) { io.observe(t); });
    };
  }

  /* =========================================================
     DESKTOP / TABLET: full-screen presentation
     ========================================================= */
  function setupDesk(slides, counters, count, tip) {
    var cur = -1, busy = false;
    function fit() { root.style.setProperty('--s', Math.min(innerWidth / 1280, innerHeight / 720)); }
    fit(); addEventListener('resize', fit);

    var ring = el('div', 'ii-ring'); document.body.appendChild(ring);
    if (!reduced) document.body.appendChild(el('div', 'ii-grain'));
    var hud = el('div', 'ii-hud',
      '<button aria-label="Previous slide" data-hot><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<div class="ii-bar"><i></i></div><div class="ii-count">01 — 15</div><div class="ii-bar" style="visibility:hidden"></div>' +
      '<button aria-label="Next slide" data-hot><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>' +
      '<button aria-label="Full screen" data-hot title="Full screen (F)"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>');
    document.body.appendChild(hud);
    var btns = hud.querySelectorAll('button'), bar = hud.querySelector('.ii-bar i'), counter = hud.querySelector('.ii-count');
    btns[0].addEventListener('click', function (e) { e.stopPropagation(); go(cur - 1); });
    btns[1].addEventListener('click', function (e) { e.stopPropagation(); go(cur + 1); });
    btns[2].addEventListener('click', function (e) { e.stopPropagation(); toggleFull(); });
    var hint = el('div', 'ii-hint', fine ? 'Scroll, use the arrow keys or click to continue' : 'Swipe to continue'); document.body.appendChild(hint);

    function toggleFull() { if (!document.fullscreenElement) { if (root.requestFullscreen) root.requestFullscreen(); } else { document.exitFullscreen(); } }
    var idleT; function wake() { hud.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(function () { hud.classList.add('idle'); }, 2600); }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function isDark(s) { return s.classList.contains('dark') || s.classList.contains('cover'); }

    function go(i, instant) {
      if (busy || i < 0 || i >= slides.length || i === cur) return;
      busy = true;
      var prev = slides[cur], next = slides[i];
      slides.forEach(function (s) { s.classList.remove('prev', 'enter', 'leave'); });
      if (prev) { prev.classList.remove('cur'); prev.classList.add('prev', 'leave'); }
      next.classList.add('cur');
      if (!instant) { next.classList.add('enter'); ring.classList.remove('go'); void ring.offsetWidth; ring.classList.add('go'); }
      void next.offsetWidth;
      setTimeout(function () {
        next.classList.add('in');
        counters.forEach(function (c) { if (c.slide === next) count(c, 700, function () { return next.classList.contains('in'); }); });
      }, 40);
      cur = i;
      counter.textContent = pad(i + 1) + ' — ' + pad(slides.length);
      bar.style.width = ((i + 1) / slides.length * 100) + '%';
      hud.classList.toggle('light', !isDark(next));
      tip.classList.remove('on');
      if (history.replaceState) history.replaceState(null, '', '#' + (i + 1));
      setTimeout(function () { if (prev) prev.classList.remove('prev', 'leave', 'in'); next.classList.remove('enter'); busy = false; }, instant ? 30 : DUR);
      wake();
    }

    addEventListener('keydown', function (e) {
      if (skipIntro) { e.preventDefault(); skipIntro(); return; }
      var k = e.key;
      if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ' || k === 'Enter') { e.preventDefault(); go(cur + 1); }
      else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); go(cur - 1); }
      else if (k === 'Home') go(0); else if (k === 'End') go(slides.length - 1);
      else if (k === 'f' || k === 'F') toggleFull();
    });
    var wheelLock = 0;
    addEventListener('wheel', function (e) {
      e.preventDefault();
      if (skipIntro) { skipIntro(); return; }
      var now = Date.now(); if (now < wheelLock || Math.abs(e.deltaY) < 12) return;
      wheelLock = now + DUR + 150; go(cur + (e.deltaY > 0 ? 1 : -1));
    }, { passive: false });
    var tx = null, ty = null;
    addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    addEventListener('touchend', function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 40) go(cur + ((Math.abs(dx) > Math.abs(dy) ? dx : dy) < 0 ? 1 : -1));
      tx = ty = null;
    });
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-hot], .ii-hud')) return;
      go(cur + (e.clientX < innerWidth * .22 ? -1 : 1));
    });

    /* pointer: cursor, parallax, ambient light */
    var dot = el('div', 'ii-dot'), cring = el('div', 'ii-cring');
    document.body.appendChild(dot); document.body.appendChild(cring);
    var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY; wake();
      root.style.setProperty('--px', (mx / innerWidth - .5).toFixed(3));
      root.style.setProperty('--py', (my / innerHeight - .5).toFixed(3));
      var s = slides[cur]; if (s) {
        var r = s.getBoundingClientRect(), sc = r.width / 1280;
        s.style.setProperty('--lx', ((mx - r.left) / sc).toFixed(0) + 'px');
        s.style.setProperty('--ly', ((my - r.top) / sc).toFixed(0) + 'px');
      }
      cring.classList.toggle('hot', !!(e.target.closest && e.target.closest('[data-hot], .hue, .tl > div, button')));
    });
    addEventListener('mousedown', function () { cring.classList.add('down'); });
    addEventListener('mouseup', function () { cring.classList.remove('down'); });
    (function loop() {
      rx += (mx - rx) * .16; ry += (my - ry) * .16;
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      cring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)';
      requestAnimationFrame(loop);
    })();

    var first = Math.max(0, Math.min(slides.length - 1, (parseInt(location.hash.slice(1), 10) || 1) - 1));
    return function (instant) {
      go(first, instant);
      if (first === 0) { setTimeout(function () { hint.classList.add('on'); }, 2600); setTimeout(function () { hint.classList.remove('on'); }, 7000); }
    };
  }

  /* =========================================================
     INTRO: the ring draws, the ink drops, then the deck opens
     ========================================================= */
  function intro(start) {
    var seen = false; try { seen = sessionStorage.getItem('ii-intro') === '1'; } catch (e) {}
    if (reduced || seen) { start(true); return; }
    try { sessionStorage.setItem('ii-intro', '1'); } catch (e) {}
    var box = el('div', 'ii-intro',
      '<svg viewBox="0 -2 120 120"><defs><linearGradient id="iiG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D2B98E"/><stop offset=".5" stop-color="#A8875A"/><stop offset="1" stop-color="#8A6C42"/></linearGradient></defs>' +
      '<circle class="ring" pathLength="1" cx="60" cy="58" r="45" fill="none" stroke="url(#iiG)" stroke-width="1.3" transform="rotate(90 60 58)"/>' +
      '<circle class="ring2" pathLength="1" cx="60" cy="58" r="33" fill="none" stroke="url(#iiG)" stroke-width=".5" opacity=".55" transform="rotate(90 60 58)"/>' +
      '<text class="amp" x="57" y="78" text-anchor="middle" font-family="Edwardian Script ITC, Pinyon Script, Palace Script MT, cursive" font-size="64" fill="url(#iiG)">&amp;</text></svg>' +
      '<div class="wm">IRIS &amp; INK</div>');
    document.body.appendChild(box);
    if (mobile) document.body.style.overflow = 'hidden';
    var done = false;
    function finish() {
      if (done) return; done = true; skipIntro = null;
      box.classList.add('out'); document.body.style.overflow = '';
      start(false);
      setTimeout(function () { box.remove(); }, 1200);
    }
    skipIntro = finish;
    box.addEventListener('click', function (e) { e.stopPropagation(); finish(); });
    box.addEventListener('touchend', function () { finish(); }, { passive: true });
    setTimeout(finish, 3300);
  }
})();
