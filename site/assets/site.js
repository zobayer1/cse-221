// CSE 221 course website: header, footer and page renderers. Data comes from data.js (window.SITE).
(function () {
  var S = window.SITE, C = S.course;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var sim = function (id) { return S.simulators.filter(function (s) { return s.id === id; })[0]; };
  var lec = function (dir) { return S.lectures.filter(function (l) { return l.dir === dir; })[0]; };
  var slideUrl = function (dir, n) { return 'slides.html?l=' + encodeURIComponent(dir) + (n > 1 ? '#' + n : ''); };
  var simUrl = function (s) { return 'sim.html?s=' + encodeURIComponent(s.id); };
  S.practice = S.practice || [];
  var practiceFor = function (dir) { return S.practice.filter(function (p) { return p.lecture === dir; }); };
  var prUrl = function (p) { return 'practice.html?p=' + encodeURIComponent(p.id); };
  var page = document.body.getAttribute('data-page');

  // Header and footer.
  var top = document.createElement('header');
  top.className = 'top';
  var nav = [['index.html#lectures', 'Lectures'], ['index.html#simulators', 'Simulators'], ['index.html#practice', 'Practice'], ['glossary.html', 'Glossary']];
  top.innerHTML = '<div class="in"><a class="brand" href="index.html">' + esc(C.code) + ' · ' + esc(C.name) + '</a><nav>' +
    nav.map(function (n) { return '<a href="' + n[0] + '"' + (page === 'glossary' && n[1] === 'Glossary' ? ' class="on"' : '') + '>' + n[1] + '</a>'; }).join('') +
    '</nav></div>';
  var bare = page === 'viewer' || page === 'sim' || page === 'practice';
  if (!bare) document.body.insertBefore(top, document.body.firstChild);
  var CC = 'https://creativecommons.org/licenses/by-nc-sa/4.0/';
  if (!bare) {
    var foot = document.createElement('footer');
    foot.className = 'foot';
    foot.innerHTML = '<div class="in"><div class="side"><a class="cc" href="' + CC + '" rel="license">CC BY-NC-SA 4.0</a>' +
      '<a href="' + esc(C.repo) + '">Source on GitHub</a></div><div class="lic">' +
      '<p>© 2026 ' + esc(C.instructor) + '. The course materials on this site are licensed under the <a href="' + CC + '" rel="license">' +
      'Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License</a>. ' +
      'You may share and adapt them for non-commercial purposes if you give credit and share your adaptations under the same license. ' +
      'The simulators are under the <a href="simulations/LICENSE.txt">MIT License</a>. ' +
      'The BRAC University logo and the textbook cover images belong to their owners.</p></div></div>';
    document.body.appendChild(foot);
  } else {
    var lic = document.createElement('a');
    lic.className = 'cc';
    if (page === 'sim') {
      lic.href = 'simulations/LICENSE.txt';
      lic.title = 'MIT License';
      lic.textContent = 'MIT';
    } else {
      lic.href = CC;
      lic.title = 'Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International';
      lic.textContent = 'CC BY-NC-SA 4.0';
    }
    lic.rel = 'license';
    document.querySelector('.vbar').appendChild(lic);
  }

  var pdfBtn = function (href) { return href ? '<a class="btn" href="' + esc(href) + '" download>PDF</a>' : ''; };

  var R = {};
  R.home = function () {
    document.title = C.code + ' – ' + C.name;
    var q = function (sel) { return document.querySelector(sel); };
    q('#hero').innerHTML = '<div><h1>' + esc(C.code) + ' – ' + esc(C.name) + '</h1><p>' + esc(C.dept) + '<br>' +
      esc(C.instructor) + ' (' + esc(C.initials) + ')</p></div>';

    q('#lectures .grid').innerHTML = S.lectures.map(function (l) {
      var sims = (l.simulators || []).map(sim).filter(Boolean), prs = practiceFor(l.dir);
      var chips = sims.map(function (s) { return '<a class="chip" href="' + simUrl(s) + '">▶ ' + esc(s.title) + '</a>'; })
        .concat(prs.map(function (p) { return '<a class="chip" href="' + prUrl(p) + '">✎ Practice</a>'; }));
      return '<div class="card"><div class="k">' + esc(l.num || 'Start here') + ' · ' + l.total + ' slides</div>' +
        '<h3><a href="' + slideUrl(l.dir, 1) + '">' + esc(l.title) + '</a></h3>' +
        '<p class="clamp" title="' + esc(l.topics) + '">' + esc(l.topics) + '</p>' +
        (chips.length ? '<div class="chips">' + chips.join('') + '</div>' : '') +
        '<div class="acts"><a class="btn pri" href="' + slideUrl(l.dir, 1) + '">View slides</a>' +
        pdfBtn(l.pdf && 'lectures/' + l.dir + '/' + l.pdf) + '</div></div>';
    }).join('');

    q('#simulators .grid').innerHTML = S.simulators.map(function (s) {
      var used = S.lectures.filter(function (l) { return (l.simulators || []).indexOf(s.id) >= 0; });
      return '<div class="card"><div class="k">' + esc(used.map(function (l) { return l.num; }).join(', ') || 'Simulator') + '</div>' +
        '<h3><a href="' + simUrl(s) + '">' + esc(s.title) + '</a></h3><p>' + esc(s.desc) + '</p>' +
        '<div class="acts"><a class="btn pri" href="' + simUrl(s) + '">Open</a><a class="btn" href="' + esc(s.file) + '" download>Download</a></div></div>';
    }).join('');

    q('#practice').hidden = !S.practice.length;
    q('#practice .grid').innerHTML = S.practice.map(function (p) {
      var l = p.lecture && lec(p.lecture);
      return '<div class="card"><div class="k">' + esc(l ? l.num : 'Practice') + '</div>' +
        '<h3><a href="' + prUrl(p) + '">' + esc(p.title) + '</a></h3>' +
        (l ? '<p>Practice for <a href="' + slideUrl(l.dir, 1) + '">' + esc(l.title) + '</a></p>' : '') +
        '<div class="acts"><a class="btn pri" href="' + prUrl(p) + '">Open</a>' + pdfBtn(p.pdf) + '</div></div>';
    }).join('');
  };

  R.glossary = function () {
    document.title = 'Glossary – ' + C.code;
    var g = S.glossary, dl = document.getElementById('gl');
    var id = function (t) { return t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
    dl.innerHTML = g.map(function (t) {
      var refs = (t.see || []).map(function (r) {
        var l = lec(r[0]);
        return l ? '<a href="' + slideUrl(r[0], r[1]) + '">' + esc(l.num || l.title) + ', slide ' + r[1] + ': ' + esc(l.slides[r[1] - 1]) + '</a>' : '';
      });
      if (t.clrs) refs.push('<span>CLRS ' + esc(t.clrs) + '</span>');
      var s = t.sim && sim(t.sim);
      if (s) refs.push('<a href="' + simUrl(s) + '">▶ ' + esc(s.title) + ' simulator</a>');
      return '<div id="' + id(t.term) + '" data-q="' + esc((t.term + ' ' + t.def).toLowerCase()) + '"><dt>' + esc(t.term) + '</dt><dd><p>' + esc(t.def) + '</p><div class="refs">' + refs.join('') + '</div></dd></div>';
    }).join('');
    var letters = [];
    g.forEach(function (t) { var c = t.term[0].toUpperCase(); if (letters.indexOf(c) < 0) letters.push(c); });
    document.getElementById('letters').innerHTML = letters.map(function (c) {
      var first = g.filter(function (t) { return t.term[0].toUpperCase() === c; })[0];
      return '<a href="#' + id(first.term) + '">' + c + '</a>';
    }).join('');
    document.getElementById('q').addEventListener('input', function () {
      var v = this.value.trim().toLowerCase();
      dl.querySelectorAll('[data-q]').forEach(function (el) { el.hidden = v && el.getAttribute('data-q').indexOf(v) < 0; });
    });
    document.getElementById('links').innerHTML = S.links.map(function (grp) {
      return '<h3 class="subhd">' + esc(grp.group) + '</h3><ul class="links">' + grp.items.map(function (i) {
        return '<li><a href="' + esc(i.url) + '">' + esc(i.title) + '</a><span>' + esc(i.by) + '</span></li>';
      }).join('') + '</ul>';
    }).join('') + '<h3 class="subhd">Simulators</h3><ul class="links">' + S.simulators.map(function (s) {
      return '<li><a href="' + simUrl(s) + '">' + esc(s.title) + '</a><span>' + esc(s.desc) + '</span></li>';
    }).join('') + '</ul>';
  };

  R.viewer = function () {
    var params = new URLSearchParams(location.search);
    var L = lec(params.get('l')) || S.lectures[0];
    var i = L.dir === params.get('l') ? Math.min(Math.max(parseInt(location.hash.slice(1), 10) || 1, 1), L.total) : 1;
    var sel = document.getElementById('sel'), cnt = document.getElementById('cnt');
    var prev = document.querySelectorAll('[data-go="-1"]'), next = document.querySelectorAll('[data-go="1"]');
    var idx = S.lectures.indexOf(L), prevL = S.lectures[idx - 1], nextL = S.lectures[idx + 1];
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var src = function (n) { return 'lectures/' + L.dir + '/slide' + pad(n) + '.html'; };

    document.title = (L.num ? L.num + ': ' : '') + L.title + ' – ' + C.code;
    document.getElementById('ttl').innerHTML = (L.num ? '<small>' + esc(L.num) + '</small>' : '') + esc(L.title);
    sel.innerHTML = L.slides.map(function (t, k) { return '<option value="' + (k + 1) + '">' + (k + 1) + '. ' + esc(t) + '</option>'; }).join('');
    var pdf = document.getElementById('pdf');
    if (L.pdf) pdf.href = 'lectures/' + L.dir + '/' + L.pdf; else pdf.remove();

    // Each slide is its own page, and a fresh page draws its text only once its fonts have loaded.
    // Loading it straight into the visible iframe showed a blank stage, then a slide without text,
    // then the text: a flicker on every click. So there are three iframes, stacked: the front one
    // shows the current slide, and the two hidden behind it hold the previous and the next slide,
    // loaded ahead. A slide comes to the front only once its fonts and images are ready, so moving
    // either way swaps at once, and a jump (menu, Home, End) keeps the old slide up until then.
    var stage = document.getElementById('stage');
    var front = document.getElementById('frame'), frames = [front];
    for (var k = 0; k < 2; k++) {
      var fr = document.createElement('iframe');
      fr.title = 'Slide';
      stage.insertBefore(fr, front);
      frames.push(fr);
    }
    var tmo = null;
    function hide(fr) { fr.classList.remove('front'); fr.inert = true; fr.setAttribute('aria-hidden', 'true'); }
    function reveal(fr) { fr.classList.add('front'); fr.inert = false; fr.removeAttribute('aria-hidden'); }
    function load(fr, n) { fr.dataset.n = n; delete fr.dataset.ok; fr.src = src(n); }
    // The hidden iframe holding slide n, if any.
    function holder(n) { return frames.filter(function (f) { return f !== front && +f.dataset.n === n; })[0]; }
    // A hidden iframe free to load another slide: one not holding a slide in keep.
    function spare(keep) {
      var hidden = frames.filter(function (f) { return f !== front; });
      return hidden.filter(function (f) { return keep.indexOf(+f.dataset.n) < 0; })[0] || hidden[0];
    }
    function toFront(fr) {
      clearTimeout(tmo);
      hide(front); front = fr; reveal(fr);
      preload();
    }
    function preload() {   // the next slide first, then the previous one
      [i + 1, i - 1].forEach(function (n) {
        if (n >= 1 && n <= L.total && !holder(n) && +front.dataset.n !== n) load(spare([i - 1, i, i + 1]), n);
      });
    }
    function ready(fr) {
      fr.dataset.ok = '1';
      if (fr !== front && +fr.dataset.n === i) toFront(fr);
      else if (fr === front) preload();
    }
    frames.forEach(function (fr) {
      hide(fr);
      fr.addEventListener('load', function () {
        var n = +fr.dataset.n, doc = null;
        try { doc = fr.contentDocument; } catch (err) { /* file:// */ }
        if (!doc || !doc.body || !doc.fonts) { ready(fr); return; }
        if (doc.location.href.indexOf(src(n)) < 0) return;   // a load this frame has since moved on from
        doc.addEventListener('keydown', onKey);   // keys work after clicking on the slide
        swipe(doc);
        void doc.body.offsetHeight;   // lay the slide out now, so it asks for every font it uses
        doc.fonts.ready.then(function () { if (+fr.dataset.n === n) ready(fr); });
      });
    });
    reveal(front);

    function show(n, push) {
      if (n < 1) { if (prevL) location.href = slideUrl(prevL.dir, prevL.total); return; }
      if (n > L.total) { if (nextL) location.href = slideUrl(nextL.dir, 1); return; }
      i = n;
      if (!front.dataset.n) load(front, i);   // first slide: nothing to hide behind yet
      else if (+front.dataset.n !== i) {
        var fr = holder(i);
        if (!fr) load(fr = spare([i - 1, i + 1]), i);
        if (fr.dataset.ok) toFront(fr);
        else {   // on a slow network, show the slide as it loads rather than wait for ever
          clearTimeout(tmo);
          tmo = setTimeout(function () { var h = holder(i); if (h) toFront(h); }, 2500);
        }
      }
      sel.value = i;
      cnt.textContent = i + ' / ' + L.total;
      prev.forEach(function (b) { b.disabled = i === 1 && !prevL; b.title = i === 1 && prevL ? 'Previous lecture' : 'Previous slide'; });
      next.forEach(function (b) { b.disabled = i === L.total && !nextL; b.title = i === L.total && nextL ? 'Next lecture: ' + nextL.title : 'Next slide'; });
      document.getElementById('nextlec').hidden = !(i === L.total && nextL);
      var url = slideUrl(L.dir, i);
      if (push) history.pushState(null, '', url); else history.replaceState(null, '', url);
    }
    if (nextL) {
      var nl = document.getElementById('nextlec');
      nl.href = slideUrl(nextL.dir, 1);
      nl.textContent = 'Next: ' + (nextL.num || nextL.title) + ' →';
    }
    document.querySelectorAll('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () { show(i + parseInt(b.getAttribute('data-go'), 10), true); });
    });
    sel.addEventListener('change', function () { show(parseInt(sel.value, 10), true); sel.blur(); });
    addEventListener('popstate', function () { show(parseInt(location.hash.slice(1), 10) || 1, false); });

    function fullscreen() {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (stage.requestFullscreen) stage.requestFullscreen();
    }
    document.getElementById('fs').addEventListener('click', fullscreen);
    document.getElementById('open').addEventListener('click', function () { window.open(src(i), '_blank'); });

    function onKey(e) {
      if (e.altKey || e.ctrlKey || e.metaKey || /^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      var k = e.key, go = null;
      if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'n') go = i + 1;
      else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace' || k === 'p') go = i - 1;
      else if (k === 'Home') go = 1;
      else if (k === 'End') go = L.total;
      else if (k === 'f' || k === 'F') { fullscreen(); e.preventDefault(); return; }
      if (go !== null) { e.preventDefault(); show(Math.min(Math.max(go, 0), L.total + 1), true); }
    }
    var x0 = null;
    function swipe(doc) {
      doc.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
      doc.addEventListener('touchend', function (e) {
        if (x0 === null) return;
        var dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1), true);
        x0 = null;
      }, { passive: true });
    }
    document.addEventListener('keydown', onKey);
    swipe(document);
    show(i, false);
  };

  R.sim = function () {
    var id = new URLSearchParams(location.search).get('s');
    var M = sim(id) || S.simulators[0], k = S.simulators.indexOf(M);
    var P = S.simulators[k - 1], N = S.simulators[k + 1];
    var used = S.lectures.filter(function (l) { return (l.simulators || []).indexOf(M.id) >= 0; });
    var frame = document.getElementById('frame'), sel = document.getElementById('sel');

    document.title = M.title + ' simulator – ' + C.code;
    document.getElementById('ttl').innerHTML = (used.length ? '<small>' + esc(used.map(function (l) { return l.num; }).join(', ')) + '</small>' : '') + esc(M.title);
    sel.innerHTML = S.simulators.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.title) + '</option>'; }).join('');
    sel.value = M.id;
    sel.addEventListener('change', function () { location.href = simUrl(sim(sel.value)); });
    [['prev', P, 'Previous'], ['next', N, 'Next']].forEach(function (b) {
      var el = document.getElementById(b[0]);
      el.disabled = !b[1];
      if (b[1]) { el.title = b[2] + ': ' + b[1].title; el.addEventListener('click', function () { location.href = simUrl(b[1]); }); }
    });
    if (used.length) {
      var sl = document.getElementById('slides');
      sl.hidden = false;
      sl.href = slideUrl(used[0].dir, 1);
      sl.title = 'Slides: ' + (used[0].num ? used[0].num + ': ' : '') + used[0].title;
      sl.textContent = (used[0].num || 'Lecture') + ' slides';
    }
    document.getElementById('open').href = M.file;
    document.getElementById('dl').href = M.file;
    var stage = document.getElementById('stage');
    document.getElementById('fs').addEventListener('click', function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (stage.requestFullscreen) stage.requestFullscreen();
    });
    // The simulator uses the arrow keys, Space, Home and End itself, so give it the focus.
    frame.addEventListener('load', function () { frame.focus(); });
    frame.src = M.file;
  };

  R.practice = function () {
    var id = new URLSearchParams(location.search).get('p');
    var all = S.practice, M = all.filter(function (p) { return p.id === id; })[0] || all[0], k = all.indexOf(M);
    var P = all[k - 1], N = all[k + 1], L = M.lecture && lec(M.lecture);
    var frame = document.getElementById('frame'), sel = document.getElementById('sel');

    document.title = M.title + ' – ' + C.code;
    document.getElementById('ttl').innerHTML = (L ? '<small>' + esc(L.num || L.title) + '</small>' : '') + esc(M.title);
    sel.innerHTML = all.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.title) + '</option>'; }).join('');
    sel.value = M.id;
    sel.addEventListener('change', function () { location.href = 'practice.html?p=' + encodeURIComponent(sel.value); });
    [['prev', P, 'Previous'], ['next', N, 'Next']].forEach(function (b) {
      var el = document.getElementById(b[0]);
      el.disabled = !b[1];
      if (b[1]) { el.title = b[2] + ': ' + b[1].title; el.addEventListener('click', function () { location.href = prUrl(b[1]); }); }
    });
    if (L) {
      var sl = document.getElementById('slides');
      sl.hidden = false;
      sl.href = slideUrl(L.dir, 1);
      sl.title = 'Slides: ' + (L.num ? L.num + ': ' : '') + L.title;
      sl.textContent = (L.num || 'Lecture') + ' slides';
    }
    document.getElementById('open').href = M.file;
    var dl = document.getElementById('dl');
    if (M.pdf) dl.href = M.pdf; else dl.remove();
    var stage = document.getElementById('stage');
    document.getElementById('fs').addEventListener('click', function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (stage.requestFullscreen) stage.requestFullscreen();
    });
    frame.src = M.file;
  };

  if (R[page]) R[page]();

  // Our own service worker (sw.js) keeps the domain's other service worker from serving stale pages.
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
