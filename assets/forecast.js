/* The week-ahead forecast as a situation room (index.html). Reads assets/data/forecast.json, which build_forecast.py writes:
   one chance per project for a named seven-day window, issued before the window opens and marked in public after it closes.
   The page shows it as a picture first: a theatre map, three orders, and a scorecard drawn as a gauge, a ladder and a hit grid.
   The seven words are the US intelligence community's standard scale (ICD 203); the three orders group them for a decision. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var cv = $('#fcMap'); if (!cv) return;
  var SECTOR = { housing: 'Housing', building: 'Building', water: 'Water and drainage', health: 'Healthcare', road: 'Road', school: 'School', park: 'Park', land: 'Land works', rail: 'Rail' };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], MONU = MON.map(function (m) { return m.toUpperCase(); });
  var TIER = [
    { k: 'routine', n: 'Routine', act: 'Carry on. Keep the hotline on the board.', why: 'Unlikely or lower. It never means no wildlife.', col: '#7d8a82' },
    { k: 'watch', n: 'Watch', act: 'Remind the supervisor on Monday.', why: 'Likely, or an even chance.', col: '#ffd166' },
    { k: 'brief', n: 'Brief', act: 'Brief the crew before work starts.', why: 'Very likely or almost certain.', col: '#ff5a3c' }];
  var RAMP = ['#4a4a3c', '#63593a', '#806d3b', '#a0843f', '#c39c46', '#e6b751', '#ffd166'];           // one hue, dim to bright, for the seven words
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function fmt(n) { return Number(n || 0).toLocaleString('en-SG'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function day(iso, yr) { var p = iso.split('-'); return (+p[2]) + ' ' + MON[+p[1] - 1] + (yr ? ' ' + p[0] : ''); }
  function ord(iso) { return Math.round(new Date(iso + 'T12:00:00+08:00') / 864e5); }
  function plus(iso, n) { var d = new Date(iso + 'T12:00:00+08:00'); d.setDate(d.getDate() + n); return new Date(d.getTime() + 8 * 36e5).toISOString().slice(0, 10); }
  function pct(v) { return Math.round(v * 100) + '%'; }
  function J(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function range(b) { return Math.round(Math.max(b[1], .01) * 100) + ' to ' + Math.round(Math.min(b[2], .99) * 100) + '%'; }
  function tierOf(p) { return p >= .8 ? 2 : (p >= .45 ? 1 : 0); }
  function label(x) { var nm = F.near && F.near[x.i] >= 0 ? F.names[F.near[x.i]] : ''; return (SECTOR[x.s[2]] || 'Building') + ' project' + (nm ? ' near ' + nm : ''); }

  var t = '?t=' + Math.floor(Date.now() / 36e5), F, S, G, cur, rows = [], sel = 2, hl = [], B;
  Promise.all([J('assets/data/forecast.json' + t), J('assets/data/sites.json' + t), J('assets/data/coast.json' + t).catch(function () { return null; })]).then(function (a) {
    F = a[0]; S = a[1]; G = a[2]; B = F.bands;
    cur = F.ledger.filter(function (e) { return e.p && e.n === S.pts.length; }).pop();
    if (!cur || !F.back) throw new Error('no forecast');
    function band(p) { for (var i = 0; i < B.length; i++) if (p >= B[i][1] && p < B[i][2]) return i; return B.length - 1; }
    rows = S.pts.map(function (s, i) { var p = cur.p[i] / 100; return { s: s, i: i, p: p, b: band(p), t: tierOf(p) }; }).filter(function (x) { return x.s[3] === 'now'; });
    var by = [0, 0, 0], bb = B.map(function () { return 0; }); rows.forEach(function (x) { by[x.t]++; bb[x.b]++; });
    $('#fcHead').textContent = fmt(by[2]);
    var di = cur.issued.split('-'); $('#fcStamp').innerHTML = '<b>Issued ' + di[2] + ' ' + MONU[+di[1] - 1] + ' ' + di[0].slice(2) + '</b>Valid ' + day(cur.from) + ' to ' + day(cur.to, 1);
    $('#fcTiers').innerHTML = [2, 1, 0].map(function (k) { var T = TIER[k];
      return '<button type="button" class="fc-t fc-' + T.k + '" data-t="' + k + '" aria-pressed="false"><i class="fc-gl"></i><span><b>' + T.n + '</b><small>' + T.why + '</small></span><em>' + fmt(by[k]) + '</em><span class="fc-bar"><i style="width:' + by[k] / rows.length * 100 + '%"></i></span><u>' + T.act + '</u></button>'; }).join('');
    $('#fcTiers').addEventListener('click', function (e) { var b = e.target.closest('.fc-t'); if (b) pick(+b.dataset.t); });
    $('#fcStrip').innerHTML = B.map(function (b, i) { return bb[i] ? '<i style="flex:' + bb[i] + ' 1 0;background:' + RAMP[i] + '" title="' + b[0] + ' (' + range(b) + '): ' + fmt(bb[i]) + ' sites"></i>' : ''; }).join('');
    $('#fcStrip').setAttribute('aria-label', B.map(function (b, i) { return b[0] + ' ' + bb[i]; }).join(', '));
    theatre(); pick(by[2] ? 2 : (by[1] ? 1 : 0)); score(); ledger();
  }).catch(function () { var s = $('#forecast'); if (s) s.style.display = 'none'; });

  /* the list answers "where": sites grouped by the nearest place name, biggest group first */
  var groups = [];
  function pick(k) { sel = k; Array.prototype.forEach.call($('#fcTiers').children, function (c) { c.setAttribute('aria-pressed', +c.dataset.t === k ? 'true' : 'false'); });
    var xs = rows.filter(function (x) { return x.t === k; }), by = {};
    xs.forEach(function (x) { var nm = F.near && F.near[x.i] >= 0 ? F.names[F.near[x.i]] : 'Unnamed area'; (by[nm] = by[nm] || []).push(x); });
    groups = Object.keys(by).map(function (n) { var g = by[n].sort(function (p, q) { return q.p - p.p; }); return { n: n, xs: g }; }).sort(function (p, q) { return (q.xs.length - p.xs.length) || (q.xs[0].p - p.xs[0].p); });
    $('#fcTitle').textContent = TIER[k].n + ' · ' + fmt(xs.length) + (xs.length === 1 ? ' site' : ' sites') + ' in ' + fmt(groups.length) + (groups.length === 1 ? ' place' : ' places');
    $('#fcList').innerHTML = groups.slice(0, 6).map(function (g, gi) { var kinds = {}, sp = {}; g.xs.forEach(function (x) { kinds[SECTOR[x.s[2]] || 'Building'] = 1; (x.s[6] || []).slice(0, 2).forEach(function (q) { if (S.species[q]) sp[S.species[q]] = 1; }); });
      return '<li tabindex="0" data-g="' + gi + '"><span class="fc-sig" title="up to ' + pct(g.xs[0].p) + ' chance this week" style="color:' + TIER[k].col + '">' + [.2, .4, .6, .8, .95].map(function (v) { return '<i class="' + (g.xs[0].p >= v ? 'on' : '') + '"></i>'; }).join('') + '</span><div><b>' + esc(g.n) + '</b><small>' + esc(Object.keys(kinds).slice(0, 3).join(', ')) + (Object.keys(sp).length ? ' · expect ' + esc(Object.keys(sp).slice(0, 2).join(', ')) : '') + '</small></div><em>' + g.xs.length + '<small>' + (g.xs.length === 1 ? 'site' : 'sites') + '</small></em></li>'; }).join('') +
      (groups.length > 6 ? '<li class="fc-more">and ' + fmt(groups.length - 6) + ' more places, all on the map above. <a href="#top">Find your own site on the live map ›</a></li>' : '');
    hl = []; if (draw) draw(); }
  ['mouseover', 'focusin'].forEach(function (ev) { $('#fcList').addEventListener(ev, function (e) { var li = e.target.closest('li[data-g]'); hl = li && groups[+li.dataset.g] ? groups[+li.dataset.g].xs.map(function (x) { return x.i; }) : []; if (draw && !anim) draw(); }); });
  $('#fcList').addEventListener('mouseleave', function () { hl = []; if (draw && !anim) draw(); });

  /* ── the theatre: every project under way on a one-kilometre grid, drawn by what to do about it ── */
  var draw = null, anim = false;
  function theatre() { var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, base = document.createElement('canvas'), tip = $('#fcTip');
    var L0 = 103.6, L1 = 104.06, A0 = 1.16, A1 = 1.48, kx = Math.cos(1.35 * Math.PI / 180), sc = 1, ox = 0, oy = 0;
    function X(lng) { return ox + (lng - L0) * kx * sc; } function Y(lat) { return oy + (A1 - lat) * sc; }
    function size() { var r = cv.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; base.width = cv.width; base.height = cv.height;
      sc = Math.min(W / ((L1 - L0) * kx), H / (A1 - A0)) * .98; ox = (W - (L1 - L0) * kx * sc) / 2; oy = (H - (A1 - A0) * sc) / 2;
      rows.forEach(function (x) { x.x = X(x.s[0]); x.y = Y(x.s[1]); }); still(); frame(performance.now()); }
    function still() { var c = base.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1; c.beginPath();
      for (var g = 103.65; g < L1; g += .05) { c.moveTo(Math.round(X(g)) + .5, 0); c.lineTo(Math.round(X(g)) + .5, H); } for (var h = 1.2; h < A1; h += .05) { c.moveTo(0, Math.round(Y(h)) + .5); c.lineTo(W, Math.round(Y(h)) + .5); } c.stroke();
      if (G) { c.beginPath(); G.rings.forEach(function (r) { r.forEach(function (p, k) { if (k) c.lineTo(X(p[0]), Y(p[1])); else c.moveTo(X(p[0]), Y(p[1])); }); c.closePath(); });
        c.fillStyle = 'rgba(155,232,164,.075)'; c.fill(); c.shadowColor = 'rgba(155,232,164,.7)'; c.shadowBlur = 10; c.strokeStyle = 'rgba(155,232,164,.75)'; c.lineWidth = 1.3; c.lineJoin = 'round'; c.stroke(); c.shadowBlur = 0; }
      var km5 = 5000 / 110574 * sc, sb = $('#fcScale'); if (sb) sb.style.width = km5 + 'px'; }
    function glyph(x, on, t) { var T = x.t, a = on ? 1 : .28;
      if (T === 2) { var pulse = anim && on ? (Math.sin(t / 420 + x.i) + 1) / 2 : .4, r = 5.2;
        if (on) { ctx.fillStyle = 'rgba(255,90,60,' + (.10 + pulse * .16) + ')'; ctx.beginPath(); ctx.arc(x.x, x.y, 9 + pulse * 5, 0, 6.3); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,90,60,' + a + ')'; ctx.strokeStyle = 'rgba(10,15,12,' + a + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x.x, x.y - r - 1); ctx.lineTo(x.x + r, x.y + r - 1); ctx.lineTo(x.x - r, x.y + r - 1); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      else if (T === 1) { ctx.fillStyle = 'rgba(255,209,102,' + a + ')'; ctx.strokeStyle = 'rgba(10,15,12,' + a + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x.x, x.y, 3.4, 0, 6.3); ctx.fill(); ctx.stroke(); }
      else { ctx.fillStyle = 'rgba(214,224,217,' + (on ? .9 : .3) + ')'; ctx.fillRect(x.x - 1.4, x.y - 1.4, 2.8, 2.8); } }
    function frame(t) { if (!W) return; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(base, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (anim && ctx.createConicGradient) { var ang = (t / 7000 % 1) * 6.283, cx = W / 2, cy = H / 2, g = ctx.createConicGradient(ang, cx, cy); g.addColorStop(0, 'rgba(155,232,164,0)'); g.addColorStop(.86, 'rgba(155,232,164,0)'); g.addColorStop(1, 'rgba(155,232,164,.13)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, Math.max(W, H), 0, 6.3); ctx.fill(); }
      [0, 1, 2].forEach(function (k) { rows.forEach(function (x) { if (x.t === k) glyph(x, x.t === sel, t); }); });
      rows.forEach(function (h) { if (hl.indexOf(h.i) < 0) return; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(h.x, h.y, 13, 0, 6.3); ctx.stroke();
        if (hl.length === 1) { ctx.beginPath(); ctx.moveTo(h.x - 22, h.y); ctx.lineTo(h.x - 13, h.y); ctx.moveTo(h.x + 13, h.y); ctx.lineTo(h.x + 22, h.y); ctx.moveTo(h.x, h.y - 22); ctx.lineTo(h.x, h.y - 13); ctx.moveTo(h.x, h.y + 13); ctx.lineTo(h.x, h.y + 22); ctx.stroke(); } }); }
    draw = function () { frame(performance.now()); };
    function loop(t) { if (!anim) return; frame(t); requestAnimationFrame(loop); }
    if (!RM && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { var on = es[0].isIntersecting && !document.hidden; if (on && !anim) { anim = true; requestAnimationFrame(loop); } else if (!on) anim = false; }, { threshold: .15 }).observe(cv);
    function near(e) { var r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, best = null, bd = 16 * 16;
      rows.forEach(function (x) { var d = (x.x - mx) * (x.x - mx) + (x.y - my) * (x.y - my) - (x.t === sel ? 60 : 0); if (d < bd) { bd = d; best = x; } }); return best; }
    function point(e) { var x = near(e); if (!x) { hl = []; tip.hidden = true; if (!anim) draw(); return; } hl = [x.i];
      tip.innerHTML = '<small style="color:' + TIER[x.t].col + '">' + TIER[x.t].n + ' · ' + esc(B[x.b][0]) + '</small><b>' + esc(label(x)) + '</b><span class="fc-meter"><i style="width:' + x.p * 100 + '%;background:' + TIER[x.t].col + '"></i></span><em>' + pct(x.p) + ' chance this week</em>';
      tip.hidden = false; var tw = tip.offsetWidth, th = tip.offsetHeight; tip.style.left = Math.max(6, Math.min(W - tw - 6, x.x - tw / 2)) + 'px'; tip.style.top = (x.y - th - 18 < 4 ? x.y + 18 : x.y - th - 18) + 'px'; if (!anim) draw(); }
    cv.addEventListener('pointermove', point); cv.addEventListener('pointerdown', point); cv.addEventListener('pointerleave', function () { hl = []; tip.hidden = true; if (!anim) draw(); });
    var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(size, 150); }); size(); }

  /* ── the scorecard, drawn: a gauge for the headline word, a ladder for all seven, a grid for the named sites ── */
  function score() { var K = F.back, vl = K.cal[5], br = K.brier, h = vl[0] ? vl[1] / vl[0] : 0;
    function pt(v, r) { var a = Math.PI * (1 - v); return (100 + r * Math.cos(a)).toFixed(1) + ' ' + (104 - r * Math.sin(a)).toFixed(1); }
    function arc(a, b, r) { return 'M' + pt(a, r) + ' A' + r + ' ' + r + ' 0 0 1 ' + pt(b, r); }
    var ok = h >= .795 && h <= .955;
    $('#fcGauge').innerHTML = '<svg viewBox="0 0 200 122" role="img" aria-label="When the forecast said very likely, 80 to 95%, it happened ' + pct(h) + ' of the time"><path d="' + arc(0, 1, 82) + '" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="14" stroke-linecap="round"/>' +
      '<path d="' + arc(.8, .95, 82) + '" fill="none" stroke="rgba(255,209,102,.5)" stroke-width="14"/>' + [.05, .2, .45, .55, .8, .95].map(function (v) { return '<path d="M' + pt(v, 93) + ' L' + pt(v, 97) + '" stroke="rgba(255,255,255,.4)" stroke-width="1.5"/>'; }).join('') +
      '<path d="M100 104 L' + pt(h, 74) + '" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><circle cx="100" cy="104" r="6.5" fill="#fff"/><text x="12" y="120" class="fc-gt">0</text><text x="188" y="120" text-anchor="end" class="fc-gt">100%</text></svg>' +
      '<p class="fc-gv"><b>' + pct(h) + '</b><span>' + (ok ? '✓ on target' : (h > .95 ? '▲ above the range' : '▼ below the range')) + '</span></p>';
    $('#fcSay').innerHTML = 'It said <b>&ldquo;very likely&rdquo;</b> ' + fmt(vl[0]) + ' times. That word promises 80 to 95%. It happened <b>' + pct(h) + '</b> of the time.';
    $('#fcTest').textContent = K.weeks + ' weeks the method had never seen, ' + day(K.from, 1) + ' to ' + day(K.to, 1) + '.';
    $('#fcCal').innerHTML = B.map(function (b, i) { return i; }).reverse().map(function (i) { var c = K.cal[i], b = B[i]; if (!c[0]) return '';
      var v = c[1] / c[0], lo = b[1], hi = Math.min(b[2], 1), good = v >= lo - .005 && v <= hi + .005;
      return '<li title="' + b[0] + ': promised ' + range(b) + ', happened ' + pct(v) + ' of ' + fmt(c[0]) + ' forecasts"><b>' + b[0] + '</b><span class="fc-track"><i class="fc-span" style="left:' + lo * 100 + '%;width:' + (hi - lo) * 100 + '%"></i><i class="fc-dot' + (good ? '' : ' off') + '" style="left:' + v * 100 + '%"></i></span><em>' + (good ? '✓' : (v > hi ? '▲' : '▼')) + ' ' + pct(v) + '</em></li>'; }).join('');
    var hit = 0, n = 0; B.forEach(function (b, i) { var c = K.cal[i]; if (!c[0]) return; var v = c[1] / c[0]; n++; if (v >= b[1] - .005 && v <= Math.min(b[2], 1) + .005) hit++; });
    $('#fcCalSay').innerHTML = '<b>' + hit + ' of ' + n + '</b> words landed inside the range they promise.';
    var top = K.top20.reduce(function (a, x) { return a + x[0]; }, 0) / K.top20.length, blind = K.top20.reduce(function (a, x) { return a + x[1]; }, 0) / K.top20.length;
    $('#fcHit').innerHTML = K.top20.map(function (w, k) { var s = ''; for (var r = 19; r >= 0; r--) s += '<i class="' + (r < w[0] ? 'on' : '') + '"></i>'; return '<span title="Test week ' + (k + 1) + ': ' + w[0] + ' of 20 named sites logged an animal">' + s + '</span>'; }).join('') + '<u style="bottom:' + blind / 20 * 100 + '%"><em>20 picked blind</em></u>';
    $('#fcHitSay').innerHTML = 'Of the 20 sites it named each week, <b>' + top.toFixed(1) + '</b> logged an animal. Twenty picked blind: ' + blind.toFixed(1) + '.';
    var mx = Math.max(br.flat, br.persist, br.model), E = [['One flat guess for every site', br.flat, 0], ['Same as last week', br.persist, 0], ['This forecast', br.model, 1]];
    $('#fcErr').innerHTML = E.map(function (e) { return '<li class="' + (e[2] ? 'me' : '') + '"><b>' + e[0] + '</b><span class="fc-bar"><i style="width:' + e[1] / mx * 100 + '%"></i></span></li>'; }).join('');
    $('#fcErrSay').innerHTML = 'Error, shorter is better. <b>' + pct(1 - br.model / br.flat) + '</b> less than a flat guess, <b>' + pct(1 - br.model / br.persist) + '</b> less than repeating last week.';
    if ($('#fcOld')) { var o = K.cal_poisson[6], m = K.cal[6]; $('#fcOld').textContent = o && o[0] ? 'Why the method changed: the map used to work a chance out from the yearly count alone. Marked the same way, that figure said "almost certain" ' + fmt(o[0]) + ' times and it happened ' + pct(o[1] / o[0]) + ' of the time.' + (m[0] ? ' The forecast says it ' + fmt(m[0]) + ' times and it happens ' + pct(m[1] / m[0]) + '.' : '') : ''; } }

  /* ── the ledger as a timeline: issued, week open, first mark, final mark. Nothing is rewritten after the fact. ── */
  function ledger() { var now = Math.round((Date.now() + 8 * 36e5) / 864e5 - .5);
    $('#fcLedger').innerHTML = F.ledger.slice().reverse().slice(0, 6).map(function (e) { var a = ord(e.issued), z = a + 15, pr = Math.max(0, Math.min(1, (now - a) / (z - a))), res = '';
      var N = [[0, 'Issued', day(e.issued)], [8 / 15, 'Week closes · first mark', day(plus(e.to, 1))], [1, 'Final mark', day(plus(e.to, 8))]];
      if (e.state === 'void') res = '<p class="fc-res">Void: ' + esc(e.note || '') + '</p>';
      else if (e.by) { var n = e.by[5][0] + e.by[6][0], h = e.by[5][1] + e.by[6][1]; res = '<p class="fc-res"><b>' + (e.state === 'final' ? 'Final' : 'Provisional') + '.</b> ' + (n ? 'Of ' + fmt(n) + ' sites called very likely or higher, ' + fmt(h) + ' logged an animal (' + pct(h / n) + '). ' : '') + '<span class="fc-meter"><i style="width:' + (n ? h / n * 100 : 0) + '%;background:#ffd166"></i></span></p>'; }
      else res = '<p class="fc-res"><b>Open.</b> No mark yet: the week has not closed. The forecast is fixed and cannot be edited.</p>';
      return '<li class="fc-' + e.state + '"><div class="fc-line"><i class="fc-fill" style="width:' + pr * 100 + '%"></i>' + N.map(function (q) { return '<span class="' + (pr >= q[0] - .001 ? 'done' : '') + '" style="left:' + q[0] * 100 + '%"><b>' + q[1] + '</b><small>' + q[2] + '</small></span>'; }).join('') + '</div>' + res + '</li>'; }).join(''); }
})();
