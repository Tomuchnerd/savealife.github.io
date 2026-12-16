/* Save A Life — site interactions. Vanilla JS, no tracking, no network requests. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Mobile menu */
  var mb = $('.menu-btn'), menu = $('#menu');
  if (mb && menu) {
    mb.addEventListener('click', function () {
      var o = menu.classList.toggle('open');
      mb.setAttribute('aria-expanded', o);
    });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { menu.classList.remove('open'); mb.setAttribute('aria-expanded', false); }); });
  }

  /* Scroll reveal */
  var rev = $$('.reveal, .steps');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.15 });
    rev.forEach(function (el) { io.observe(el); });
  } else rev.forEach(function (el) { el.classList.add('in'); });

  /* Table of contents highlight (document pages) */
  var toc = $$('.toc a'), tocBox = $('.toc'), headings = $$('.prose h2[id]');
  if (toc.length && headings.length) {
    var tocMap = {};
    toc.forEach(function (a) { tocMap[a.getAttribute('href').slice(1)] = a; });
    var current = null, scheduled = false;
    // After a click, keep the clicked section highlighted until the reader scrolls away themselves.
    var pinned = null, pinY = null, settle = null;
    var setActive = function (link) {
      if (!link || link === current) return;
      if (current) current.classList.remove('active');
      link.classList.add('active');
      current = link;
      if (tocBox && tocBox.scrollHeight > tocBox.clientHeight) {
        var box = tocBox.getBoundingClientRect(), r = link.getBoundingClientRect();
        if (r.bottom > box.bottom) tocBox.scrollTop += r.bottom - box.bottom;
        else if (r.top < box.top) tocBox.scrollTop -= box.top - r.top;
      }
    };
    var updateToc = function () {
      scheduled = false;
      if (pinned) {
        // Wait for the jump to finish, then release the pin once the reader has scrolled 60px away.
        if (pinY === null || Math.abs(window.scrollY - pinY) < 60) return;
        pinned = null;
      }
      // Headings count as current once they pass 120px from the top (they land at ~90px after a click).
      // Over the last screen of scrolling the line slides down so the final sections highlight one by one.
      var vh = window.innerHeight;
      var remaining = document.documentElement.scrollHeight - (window.scrollY + vh);
      var line = Math.max(120, vh - remaining);
      var activeHeading = headings[0];
      headings.forEach(function (h) { if (h.getBoundingClientRect().top <= line) activeHeading = h; });
      setActive(tocMap[activeHeading.id]);
    };
    var waitForStop = function () {
      clearTimeout(settle);
      settle = setTimeout(function () { if (pinned) pinY = window.scrollY; }, 180);
    };
    var scheduleToc = function () {
      if (pinned && pinY === null) waitForStop();
      if (!scheduled) { scheduled = true; window.requestAnimationFrame(updateToc); }
    };
    toc.forEach(function (a) {
      a.addEventListener('click', function () { pinned = a; pinY = null; setActive(a); waitForStop(); });
    });
    window.addEventListener('scroll', scheduleToc, { passive: true });
    window.addEventListener('resize', scheduleToc);
    updateToc();
  }

  /* ---------- Impact counter (same linear method as the app) ---------- */
  var counter = $('#counter');
  if (counter) {
    var ANNUAL = 178307;          // CDC MMWR 2024, annual average 2020–2021
    var OD_ANNUAL = 79384;        // CDC NCHS Data Brief 549: U.S. drug overdose deaths, 2024
    var cOd = $('#counterOd');
    var yr = $('#year');
    var tick = function () {
      var now = new Date(), y = now.getFullYear();
      var start = new Date(y, 0, 1), end = new Date(y + 1, 0, 1);
      var v = Math.floor(ANNUAL * (now - start) / (end - start));
      counter.textContent = v.toLocaleString('en-US');
      if (cOd) cOd.textContent = Math.floor(OD_ANNUAL * (now - start) / (end - start)).toLocaleString('en-US');
      if (yr) yr.textContent = y;
    };
    tick(); setInterval(tick, 1000);
  }

  /* ---------- Quick check: the app's six questions (content.json), plus a website-only drugs question that decides whether naloxone is shown ---------- */
  var qc = $('#qc'), verdict = $('#verdict');
  if (qc && verdict) {
    var QS = [
      { t: 'Are they hard to wake, unresponsive, or unable to stay awake?', tier: 'call' },
      { t: 'Is their breathing slow, shallow, irregular, or stopping?', tier: 'call' },
      { t: 'Are they blue or pale and clammy, choking or gurgling, or having a seizure?', tier: 'call' },
      { t: 'Are they talking about hurting themselves or ending their life?', tier: 'call' },
      { t: 'Have they vomited more than once but are still awake and responsive?', tier: 'watch' },
      { t: 'Are they very confused, slurring heavily, or unable to stand or walk without help?', tier: 'watch' },
      { t: 'Do you think drugs could be involved, such as opioids, pills, or something that may contain fentanyl?', tier: 'drugs', yes: 'Yes / Not sure', no: 'No', short: 'Drugs' }
    ];
    var OUT = {
      call: { cls: 'alert', title: 'Call 911 now', sum: 'These signs can mean alcohol poisoning or another emergency. Do not wait for them to sleep it off.',
        steps: ['Call 911 (or campus police if you are on campus and they are faster). Stay on the line.',
                'Stay with them. Never leave them alone.',
                'If they are unconscious or very drowsy and breathing, roll them into the recovery position.',
                'Do not give food, coffee, water, or more alcohol. Do not put them in a cold shower.',
                'Tell responders what they drank, how much, and when, and about any other drugs.'] },
      watch: { cls: 'watch', title: 'Watch closely', sum: 'They are drunk but not showing emergency signs yet. Alcohol can keep rising in the body after they stop drinking, so stay alert.',
        steps: ['Stay with them and check on them at least every few minutes. Do not leave them alone to sleep.',
                'Keep them sitting up or lying on their side, never flat on their back.',
                'No more alcohol. Small sips of water are fine if they are alert.',
                'Re-take this check every 15 minutes. If any “call” sign appears, call 911 right away.'] },
      normal: { cls: 'ok', title: 'Likely okay, keep an eye out', sum: 'No warning signs right now. That can change, so keep checking in.',
        steps: ['Encourage water and food, and stop drinking.',
                'Make sure they get home safely with someone sober. Do not let them drive.',
                'If they go to sleep, make sure they are on their side and check their breathing.',
                'If anything on the call list appears, call 911.'] }
    };
    var idx = 0, ans = [], idleHTML = verdict.innerHTML;
    var qEl = $('#qcQ'), cEl = $('#qcCount'), bar = $('#qcBar'), back = $('#qcBack'), dots = $('#qcDots');
    var yes = $('#qcYes'), no = $('#qcNo');
    var esc = function (s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var renderResult = function () {
      var y = QS.filter(function (q, i) { return ans[i] === true; });
      var key = y.some(function (q) { return q.tier === 'call'; }) ? 'call' : y.some(function (q) { return q.tier === 'watch'; }) ? 'watch' : 'normal';
      var o = OUT[key], nalox = y.some(function (q) { return q.tier === 'drugs'; });
      var h = '<h3>' + o.title + '</h3><p>' + o.sum + '</p>';
      if (nalox) h += '<div class="nalox"><strong>' + (key === 'call' ? 'Naloxone may be needed' : 'Drugs may be involved: know where naloxone is') + '</strong><p>' +
        (key === 'call'
          ? 'Call 911 immediately. If an opioid overdose is possible, give naloxone if it is available. Find a listed location or review the instructions while help is on the way.'
          : 'An overdose can get worse quickly. If they become hard to wake or their breathing slows, call 911 and give naloxone if it is available. Find the nearest naloxone now, just in case.') + '</p>' +
        '<div class="nalox-links"><a href="#locator" data-pick="nearest">🗺️ Find naloxone locations</a><a class="alt" href="#naloxone-howto" data-howto>🩺 How to use naloxone</a></div></div>';
      h += '<ol>' + o.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
      h += '<p class="hint">In the app, this screen also shows the recovery position, Good Samaritan and medical amnesty info, and what to tell responders.</p>';
      h += '<div class="row">' + (key === 'call' ? '<span class="call-fake">📞 Call 911</span>' : '') + '<button class="restart" type="button">↺ Start over</button></div>';
      verdict.className = 'verdict ' + o.cls;
      verdict.innerHTML = h;
    };
    var render = function () {
      var done = idx >= QS.length;
      cEl.textContent = done ? 'All ' + QS.length + ' answered' : 'Question ' + (idx + 1) + ' of ' + QS.length;
      if (!done) { yes.textContent = QS[idx].yes || 'Yes'; no.textContent = QS[idx].no || 'No / Not sure'; }
      bar.style.width = (Math.min(idx, QS.length) / QS.length * 100) + '%';
      back.hidden = idx === 0;
      yes.hidden = no.hidden = done;
      qEl.classList.remove('in'); void qEl.offsetWidth;
      if (done) { qEl.className = 'qc-card done'; qEl.textContent = 'Check complete. Your result is ready.'; renderResult(); }
      else { qEl.className = 'qc-card' + (reduce ? '' : ' in'); qEl.textContent = QS[idx].t; verdict.className = 'verdict'; verdict.innerHTML = idleHTML; }
      dots.innerHTML = QS.map(function (q, i) {
        var a = ans[i]; if (i >= idx) a = undefined;
        return '<li class="' + (a === true ? 'y ' + q.tier : a === false ? 'n' : '') + '">' + (q.short || 'Q' + (i + 1)) + (a === true ? ' · Yes' : a === false ? ' · No' : '') + '</li>';
      }).join('');
    };
    var answer = function (v) { ans[idx] = v; idx++; render(); if (idx >= QS.length && window.innerWidth < 860) verdict.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); };
    yes.addEventListener('click', function () { answer(true); });
    no.addEventListener('click', function () { answer(false); });
    back.addEventListener('click', function () { idx = Math.max(0, idx - 1); render(); });
    verdict.addEventListener('click', function (e) {
      if (e.target.closest('.restart')) { idx = 0; ans = []; render(); yes.focus(); }
      if (e.target.closest('[data-howto]')) { var d = $('#naloxone-howto'); if (d) d.open = true; }
      if (e.target.closest('[data-pick]') && window.SALocator) window.SALocator.pickNearest();
    });
    render();
  }

  /* ---------- Overdose: signs and step-through (text from the app's lessons and overdoseSteps) ---------- */
  var odSigns = $('#odSigns');
  if (odSigns) {
    var why = $('#odWhy'), whyIdle = why.innerHTML;
    $$('.od-sign', odSigns).forEach(function (b) {
      b.addEventListener('click', function () {
        var on = b.getAttribute('aria-pressed') !== 'true';
        $$('.od-sign', odSigns).forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', on);
        why.innerHTML = on ? b.dataset.why + ' <strong>Any one sign is enough to call 911.</strong>' : whyIdle;
      });
    });
    var OD = [
      ['📞', "Call 911 now. Put the phone on speaker and follow the dispatcher's instructions."],
      ['💉', 'If opioid overdose is possible, give naloxone if available. Give another dose with a new device after 2–3 minutes if they do not respond or symptoms return.'],
      ['🛌', 'Stay with them and watch their breathing. If they are unconscious but breathing, place them on their side.'],
      ['🚑', 'Keep helping until emergency responders arrive. Naloxone can wear off, so they still need medical care.']
    ];
    var oi = 0, stepEl = $('#odStep'), cnt = $('#odCount'), prev = $('#odPrev'), next = $('#odNext');
    var drawOd = function () {
      cnt.textContent = 'Step ' + (oi + 1) + ' of ' + OD.length;
      stepEl.classList.remove('in'); void stepEl.offsetWidth; if (!reduce) stepEl.classList.add('in');
      stepEl.innerHTML = '<span class="od-ico">' + OD[oi][0] + '</span><span>' + OD[oi][1] + '</span>';
      prev.disabled = oi === 0;
      next.textContent = oi === OD.length - 1 ? '↺ Start again' : 'Next step →';
    };
    prev.addEventListener('click', function () { if (oi > 0) { oi--; drawOd(); } });
    next.addEventListener('click', function () { oi = oi === OD.length - 1 ? 0 : oi + 1; drawOd(); });
    drawOd();
  }
  $$('[data-howto]').forEach(function (a) { if (!a.closest('#verdict')) a.addEventListener('click', function () { var d = $('#naloxone-howto'); if (d) d.open = true; }); });

  /* ---------- Sample campus (used by the locator demo and the screens gallery) ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  var svgEl = function (tag, attrs, parent) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };
  var MAP_W = 600, MAP_H = 270; // wide sample campus
  var ALL = [1, 2, 3, 4, 5, 6, 7], WEEK = [1, 2, 3, 4, 5];
  var SAMPLE_SITES = [
    { id: 'union', name: 'Student Union Info Desk', addr: '1200 Campus Way', x: 305, y: 138, is247: true, details: 'Ground floor, wall box next to the info desk' },
    { id: 'police', name: 'Campus Police Headquarters', addr: '749 University Ave', x: 70, y: 190, is247: true, details: 'Ask at the front window' },
    { id: 'lib', name: 'Main Library Lobby', addr: '1355 Library Ln', x: 160, y: 78, days: ALL, open: '07:30', close: '02:00', details: 'Wall box by the north entrance' },
    { id: 'rec', name: 'Recreation Center Front Desk', addr: '1500 Wells St', x: 455, y: 78, days: ALL, open: '06:00', close: '23:00' },
    { id: 'health', name: 'Student Health Center', addr: '1700 Wells St', x: 390, y: 190, days: WEEK, open: '08:00', close: '17:00', details: 'Ask at check-in' },
    { id: 'north', name: 'North Hall Front Desk', addr: '1515 North Ave', x: 235, y: 22, is247: true },
    { id: 'sci', name: 'Science Hall Lobby', addr: '1450 Clybourn St', x: 530, y: 190, days: WEEK, open: '07:00', close: '22:00' }
  ];
  var drawSampleCampus = function (svg) {
    var el = svgEl;
    el('rect', { x: 0, y: 0, width: MAP_W, height: MAP_H, fill: '#2b3047' }, svg);
    var land = el('g', {}, svg);
    var VX = [0, 40, 115, 195, 270, 345, 420, 495, 560, 600], HY = [0, 48, 112, 160, 215, 270];
    var seed = 7, rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    var greens = { '3,1': 1, '1,2': 1, '6,3': 1 };
    for (var i = 0; i < VX.length - 1; i++) for (var j = 0; j < HY.length - 1; j++) {
      var bx = VX[i] + 6, by = HY[j] + 6, bw = VX[i + 1] - VX[i] - 12, bh = HY[j + 1] - HY[j] - 12;
      if (bw < 8 || bh < 8) continue;
      if (greens[i + ',' + j]) { el('rect', { x: bx, y: by, width: bw, height: bh, rx: 6, fill: '#22574a' }, land); continue; }
      el('rect', { x: bx, y: by, width: bw, height: bh, rx: 3, fill: '#353b57' }, land);
      for (var k = 0; k < 3; k++) {
        var w = 10 + rnd() * (bw * .45), h = 8 + rnd() * (bh * .45);
        el('rect', { x: bx + 3 + rnd() * Math.max(0, bw - w - 6), y: by + 3 + rnd() * Math.max(0, bh - h - 6), width: w, height: h, rx: 2, fill: '#434a6b' }, land);
      }
    }
    var roads = el('g', { stroke: '#6b7192', 'stroke-width': 5 }, svg);
    VX.slice(1, -1).forEach(function (x) { el('line', { x1: x, y1: 0, x2: x, y2: MAP_H }, roads); });
    HY.slice(1, -1).forEach(function (y) { el('line', { x1: 0, y1: y, x2: MAP_W, y2: y }, roads); });
    el('path', { d: 'M0 254 C180 246 420 260 600 250', stroke: '#8a8fb0', 'stroke-width': 10, fill: 'none' }, svg);
    var labels = el('g', { fill: '#c9cce0', 'font-size': 8.5, 'font-weight': 700, 'letter-spacing': '.5', 'font-family': 'inherit' }, svg);
    [['NORTH AVE', 150, 51], ['WELLS ST', 360, 115], ['CAMPUS WAY', 45, 163], ['CLYBOURN ST', 290, 218]].forEach(function (l) { var t = el('text', { x: l[1], y: l[2] - 1 }, labels); t.textContent = l[0]; });
    var t1 = el('text', { x: 111, y: 150, transform: 'rotate(-90 111 150)' }, labels); t1.textContent = 'UNIVERSITY AVE';
    var tg = el('text', { x: 280, y: 86, fill: '#7fd1b9', 'font-size': 8 }, labels); tg.textContent = 'CENTRAL MALL';
  };
  var drawPin = function (parent, s, open) {
    var g = svgEl('g', { transform: 'translate(' + s.x + ' ' + s.y + ')' }, parent);
    svgEl('rect', { x: -11, y: -11, width: 22, height: 22, rx: 5, stroke: '#fff', 'stroke-width': 1.5, fill: open ? '#ef4444' : '#8b8fa3' }, g);
    svgEl('path', { d: 'M-2.6 -7h5.2v4.4h4.4v5.2h-4.4v4.4h-5.2v-4.4h-4.4v-5.2h4.4z', fill: '#fff' }, g);
    return g;
  };

  /* ---------- Naloxone locator demo (same rules as the app's NaloxoneLocatorView) ---------- */
  var locMap = $('#locMap');
  if (locMap) {
    var MI_PER_UNIT = 0.0025; // 600 map units ≈ 1.5 miles
    var SITES = SAMPLE_SITES;
    var HOME = { x: 262, y: 188 };
    var st = { you: { x: HOME.x, y: HOME.y }, on: true, sel: null, mins: 0, day: 1 };
    var el = svgEl;
    var toMin = function (s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; };
    var fmt = function (m) { m = ((m % 1440) + 1440) % 1440; var h = Math.floor(m / 60), mm = m % 60, ap = h < 12 ? 'AM' : 'PM'; h = h % 12 || 12; return h + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap; };
    // Port of CampusNaloxoneLocation.isOpen (ISO weekdays, overnight hours roll into the next day)
    var isOpen = function (s) {
      if (s.is247) return true;
      var o = toMin(s.open), c = toMin(s.close), now = st.mins, d = st.day;
      if (c > o) return s.days.indexOf(d) > -1 && now >= o && now < c;
      if (now >= o) return s.days.indexOf(d) > -1;
      if (now < c) return s.days.indexOf(d === 1 ? 7 : d - 1) > -1;
      return false;
    };
    var dist = function (s) { return Math.hypot(s.x - st.you.x, s.y - st.you.y) * MI_PER_UNIT; };

    drawSampleCampus(locMap);
    var route = el('line', { class: 'route', x1: 0, y1: 0, x2: 0, y2: 0, visibility: 'hidden' }, locMap);
    var pinsG = el('g', {}, locMap);
    var pins = {};
    SITES.forEach(function (s) {
      var g = el('g', { class: 'pin', tabindex: 0, role: 'button', transform: 'translate(' + s.x + ' ' + s.y + ')' }, pinsG);
      var inner = el('g', { class: 'pin-in', style: 'transform-box:fill-box;transform-origin:center' }, g);
      el('rect', { x: -11, y: -11, width: 22, height: 22, rx: 5, stroke: '#fff', 'stroke-width': 1.5 }, inner);
      el('path', { d: 'M-2.6 -7h5.2v4.4h4.4v5.2h-4.4v4.4h-5.2v-4.4h-4.4v-5.2h4.4z', fill: '#fff' }, inner);
      g.addEventListener('click', function (e) { e.stopPropagation(); select(s.id, true); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(s.id, true); } });
      pins[s.id] = g;
    });
    var you = el('g', { class: 'you' }, locMap);
    var youIn = el('g', { class: 'you-in' }, you);
    el('circle', { r: 16, fill: 'rgba(59,130,246,.22)' }, youIn);
    el('circle', { r: 9, fill: '#3b82f6', stroke: '#fff', 'stroke-width': 2.5 }, youIn);
    el('path', { d: 'M-3.5 2.5 L0 -4 L3.5 2.5 L0 1z', fill: '#fff' }, youIn);
    var youT = el('text', { y: 26, 'text-anchor': 'middle', fill: '#fff', 'font-size': 9, 'font-weight': 700 }, youIn); youT.textContent = 'You';

    /* --- controls --- */
    var tR = $('#locT'), tO = $('#locTO'), list = $('#locList'), sub = $('#locSub'), banner = $('#locBanner'), reset = $('#locRecenter');
    var now = new Date();
    st.day = now.getDay() === 0 ? 7 : now.getDay();
    tR.value = Math.floor((now.getHours() * 60 + now.getMinutes()) / 30);
    var dayName = function () { return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][st.day - 1]; };

    var select = function (id, fromMap) {
      st.sel = st.sel === id && fromMap ? null : id;
      draw();
      if (st.sel && fromMap) { var li = $('[data-id="' + st.sel + '"]', list); if (li) li.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }
    };

    var draw = function () {
      st.mins = +tR.value * 30;
      tO.textContent = dayName() + ' ' + fmt(st.mins);
      tR.style.setProperty('--p', (tR.value / tR.max * 100) + '%');
      you.style.transform = 'translate(' + st.you.x + 'px,' + st.you.y + 'px)';
      you.style.display = st.on ? '' : 'none';
      banner.hidden = st.on; reset.hidden = !st.on;
      SITES.forEach(function (s) {
        var open = isOpen(s), p = pins[s.id];
        $('rect', p).setAttribute('fill', open ? '#ef4444' : '#8b8fa3');
        p.classList.toggle('sel', st.sel === s.id);
        p.setAttribute('aria-label', 'Naloxone: ' + s.name + ', ' + (open ? 'open' : 'closed'));
      });
      var ordered = SITES.slice().sort(st.on ? function (a, b) { return dist(a) - dist(b); } : function (a, b) { return a.name < b.name ? -1 : 1; });
      var shown = ordered.slice(0, 5);
      if (st.sel && !shown.some(function (s) { return s.id === st.sel; })) shown[4] = SITES.filter(function (s) { return s.id === st.sel; })[0];
      sub.textContent = st.on ? 'Nearby naloxone sites, sorted using your current location.' : 'Location is off, so sites are listed by name.';
      var more = '<li class="loc-more">' + (st.on ? 'Showing the 5 nearest of ' + SITES.length + ' listed locations.' : 'Showing 5 of ' + SITES.length + ' locations. Use your location to see the nearest first.') + '</li>';
      list.innerHTML = more + shown.map(function (s) {
        var open = isOpen(s);
        var hours = s.is247 ? 'Open 24/7' : 'Hours: ' + fmt(toMin(s.open)) + '–' + fmt(toMin(s.close)) + (s.days.length === 5 ? ', Mon–Fri' : ', daily');
        return '<li class="loc-item' + (st.sel === s.id ? ' sel' : '') + '" data-id="' + s.id + '" tabindex="0">' +
          '<h4><span>' + s.name + '</span><span class="st ' + (open ? 'open">OPEN NOW' : 'closed">CLOSED NOW') + '</span></h4>' +
          '<div class="addr">' + s.addr + '</div>' +
          '<div class="meta">' + (st.on ? '<span class="dist">' + dist(s).toFixed(1) + ' miles from you</span>' : '') + '<span>' + hours + '</span>' + (s.details ? '<span>' + s.details + '</span>' : '') + '</div>' +
          '<div class="acts">' + (open ? '<span class="go">🗺️ Open in Apple Maps</span>' : '<span class="no-go">⦸ Directions unavailable while closed</span>') + '</div></li>';
      }).join('');
      var sel = SITES.filter(function (s) { return s.id === st.sel; })[0];
      if (sel && st.on && isOpen(sel)) {
        route.setAttribute('x1', st.you.x); route.setAttribute('y1', st.you.y); route.setAttribute('x2', sel.x); route.setAttribute('y2', sel.y);
        route.setAttribute('visibility', 'visible');
      } else route.setAttribute('visibility', 'hidden');
    };

    var sizePins = function () {
      var w = locMap.getBoundingClientRect().width || MAP_W;
      locMap.style.setProperty('--ps', Math.max(1, Math.min(1.8, 0.85 * MAP_W / w)).toFixed(2));
    };
    window.addEventListener('resize', sizePins); sizePins();
    var moveTo = function (x, y) { st.you.x = Math.max(8, Math.min(MAP_W - 8, x)); st.you.y = Math.max(8, Math.min(MAP_H - 8, y)); draw(); };
    locMap.addEventListener('click', function (e) {
      if (!st.on) { banner.animate && !reduce && banner.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 240); return; }
      var pt = locMap.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      var p = pt.matrixTransform(locMap.getScreenCTM().inverse());
      moveTo(p.x, p.y);
    });
    locMap.addEventListener('keydown', function (e) {
      if (e.target !== locMap || !st.on) return;
      var d = { ArrowUp: [0, -10], ArrowDown: [0, 10], ArrowLeft: [-10, 0], ArrowRight: [10, 0] }[e.key];
      if (d) { e.preventDefault(); moveTo(st.you.x + d[0], st.you.y + d[1]); }
    });
    list.addEventListener('click', function (e) { var li = e.target.closest('.loc-item'); if (li) select(li.dataset.id, false); });
    list.addEventListener('keydown', function (e) { var li = e.target.closest('.loc-item'); if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(li.dataset.id, false); } });
    tR.addEventListener('input', draw);
    reset.addEventListener('click', function () { st.sel = null; moveTo(HOME.x, HOME.y); });
    $$('#locPerm button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('#locPerm button').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
        st.on = b.dataset.on === '1'; draw();
      });
    });
    window.SALocator = {
      pickNearest: function () {
        if (!st.on) $$('#locPerm button')[0].click();
        var open = SITES.filter(isOpen).sort(function (a, b) { return dist(a) - dist(b); });
        if (open[0]) { st.sel = open[0].id; draw(); }
      }
    };
    draw();
  }

  /* ---------- BAC simulator (Widmark estimate, educational only) ---------- */
  var wt = $('#wt');
  if (wt) {
    var dr = $('#dr'), hr = $('#hr'), r = 0.68;
    var bacN = $('#bacN'), meter = $('#meter'), bacT = $('#bacT'), bacW = $('#bacW');
    var fill = function (el) { el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100) + '%'); };
    var tiers = [
      [0.02, 'Little measurable effect, but alcohol still affects everyone differently.'],
      [0.06, 'Mood and judgment start to change and reactions slow. Driving is already affected.'],
      [0.10, 'Judgment, reaction time and coordination are affected. Driving is unsafe.'],
      [0.20, 'Balance and judgment are clearly impaired. Memory gaps and vomiting become likely.'],
      [0.30, 'Confusion, vomiting and blackouts are likely. This is dangerous.'],
      [Infinity, 'Alcohol poisoning is likely. Loss of consciousness and slowed breathing are real risks.']
    ];
    var calc = function () {
      var lb = +wt.value, d = +dr.value, h = +hr.value;
      $('#wtO').textContent = lb + ' lb';
      $('#drO').textContent = d;
      $('#hrO').textContent = h.toFixed(1) + ' hours';
      [wt, dr, hr].forEach(fill);
      var grams = d * 14, kg = lb * 0.45359237;
      var bac = Math.max(0, grams / (kg * 1000 * r) * 100 - 0.015 * h);
      bacN.textContent = bac.toFixed(3) + '%';
      meter.style.width = (100 - Math.min(100, bac / 0.35 * 100)) + '%';
      for (var i = 0; i < tiers.length; i++) if (bac < tiers[i][0]) { bacT.textContent = tiers[i][1]; break; }
      bacW.classList.toggle('show', bac >= 0.2);
    };
    [wt, dr, hr].forEach(function (el) { el.addEventListener('input', calc); });
    $$('#sex button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('#sex button').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
        r = parseFloat(b.dataset.r); calc();
      });
    });
    calc();
  }

  /* Sample-campus version of the app's Naloxone Locator screen (no real locations shown) */
  var buildLocatorMock = function (alt) {
    var d = document.createElement('div');
    d.className = 'mock'; d.setAttribute('role', 'img'); d.setAttribute('aria-label', alt);
    d.innerHTML =
      '<div class="m-status"><span>9:41</span><span>●●● ▮</span></div>' +
      '<div class="m-nav"><span class="m-circ">‹</span><b>Naloxone Locator</b><span class="m-circ">⌂</span></div>' +
      '<div class="m-btn">🛡 Campus Police</div><div class="m-btn">📞 Call 911</div>' +
      '<div class="m-tile"><span class="m-ico">✚</span><span><b>How to use naloxone</b><small>Step-by-step emergency instructions</small></span><span>›</span></div>' +
      '<div class="m-map"><span class="m-sample">Sample campus</span><span class="m-recenter">➤ Recenter</span></div>';
    var svg = svgEl('svg', { viewBox: '105 0 270 270', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' });
    drawSampleCampus(svg);
    SAMPLE_SITES.forEach(function (s) { drawPin(svg, s, s.id !== 'health'); });
    var you = svgEl('g', { transform: 'translate(262 188)' }, svg);
    svgEl('circle', { r: 16, fill: 'rgba(59,130,246,.22)' }, you);
    svgEl('circle', { r: 9, fill: '#3b82f6', stroke: '#fff', 'stroke-width': 2.5 }, you);
    var yt = svgEl('text', { y: 26, 'text-anchor': 'middle', fill: '#fff', 'font-size': 9, 'font-weight': 700 }, you); yt.textContent = 'You';
    $('.m-map', d).insertBefore(svg, $('.m-map', d).firstChild);
    return d;
  };

  /* ---------- Screens gallery ---------- */
  var tabs = $$('#tabs .tab'), shot = $('#shot');
  if (tabs.length && shot) {
    var imgs = {}, cur = -1, timer = null, userTook = false;
    tabs.forEach(function (t, i) {
      var im;
      if (t.dataset.mock === 'locator') im = buildLocatorMock(t.dataset.alt);
      else { im = new Image(); im.src = 'img/' + t.dataset.img + '.webp'; im.alt = t.dataset.alt; im.width = 540; im.height = 1174; if (i > 0) im.loading = 'lazy'; }
      shot.appendChild(im); imgs[i] = im;
      t.addEventListener('click', function () { userTook = true; clearTimeout(timer); show(i); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); userTook = true; show((cur + 1) % tabs.length); tabs[cur].focus(); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); userTook = true; show((cur - 1 + tabs.length) % tabs.length); tabs[cur].focus(); }
      });
    });
    var show = function (i) {
      cur = i;
      tabs.forEach(function (t, j) {
        var on = j === i, bar = $('.bar', t);
        t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
        bar.classList.remove('run'); void bar.offsetWidth;
        if (on && !userTook && !reduce) bar.classList.add('run');
        imgs[j].classList.toggle('on', on);
      });
      if (!userTook && !reduce) { clearTimeout(timer); timer = setTimeout(function () { show((cur + 1) % tabs.length); }, 6000); }
    };
    var gal = $('.gallery');
    var started = false;
    var go = function () { if (!started) { started = true; show(0); } };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { go(); o.disconnect(); } }, { threshold: 0.2 }).observe(gal);
    } else go();
    show(0); started = true; clearTimeout(timer);
    // auto-advance only after the section scrolls into view
    if ('IntersectionObserver' in window && !reduce) {
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting && !userTook) { clearTimeout(timer); timer = setTimeout(function () { show((cur + 1) % tabs.length); }, 6000); }
        else clearTimeout(timer);
      }, { threshold: 0.4 }).observe(gal);
    }
  }

  /* ---------- Myth or fact flip cards ---------- */
  $$('.flip').forEach(function (c) {
    c.addEventListener('click', function () {
      var on = c.classList.toggle('on'); c.setAttribute('aria-pressed', on);
    });
  });
})();
