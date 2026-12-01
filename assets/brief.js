/* The morning brief (index.html): one screen that says what matters today, written in the browser from the same public
   data the map shows. Nothing here is typed by a person and nothing is stored.
   It follows the habit of a military brief: the bottom line first, then what was seen, what it means and what to do,
   then how sure we are. Every figure is a count of records; the brief says so. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var box = $('#mbBody'); if (!box) return;
  var SECTOR = { housing: 'housing', building: 'building', water: 'water and drainage', health: 'healthcare', road: 'road', school: 'school', park: 'park', land: 'land works', rail: 'rail' };
  var STAGE = { now: 'under way', soon: 'at tender stage', later: 'planned' }, WARM = { Mam: 1, Ave: 1, Rep: 1, Amp: 1 }, CALL = { Mam: 1, Rep: 1 };
  var RANK = { cr: 0, en: 1, vu: 2, nt: 3 }, MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function fmt(n) { return Number(n || 0).toLocaleString('en-SG'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function sgt(d) { return new Date(d.getTime() + (d.getTimezoneOffset() + 480) * 60000); }
  function metres(ax, ay, bx, by) { var k = Math.cos(ay * Math.PI / 180), dx = (ax - bx) * 111320 * k, dy = (ay - by) * 110540; return Math.sqrt(dx * dx + dy * dy); }
  function J(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function when(d) { var s = sgt(d), h = s.getHours(); return s.getDate() + ' ' + MONTH[s.getMonth()].slice(0, 3) + ', ' + (h % 12 || 12) + ':' + pad(s.getMinutes()) + (h < 12 ? ' am' : ' pm'); }
  function place(p) { p = String(p || '').split(',')[0].trim(); return p && !/^singapore$/i.test(p) ? p : ''; }

  var now = sgt(new Date());
  if ($('#mbDtg')) $('#mbDtg').textContent = pad(now.getDate()) + pad(now.getHours()) + pad(now.getMinutes()) + 'H ' + MON[now.getMonth()] + ' ' + String(now.getFullYear()).slice(2);
  $('#mbDay').textContent = now.toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'long' });

  var t = '?t=' + Math.floor(Date.now() / 36e5);
  Promise.all([J('assets/data/sightings.json' + t), J('assets/data/sites.json' + t), J('assets/data/radar.json' + t), J('assets/data/rare.json' + t), J('assets/data/forecast.json' + t).catch(function () { return null; })]).then(function (a) {
    var S = a[0], T = a[1], R = a[2], RR = a[3], FCJ = a[4], built = new Date(S.built), day = 864e5;
    var obs = S.obs.map(function (r) { return { x: r[1], y: r[2], g: r[3], n: r[4], d: new Date(r[5]), p: r[6] }; });
    var last = obs.filter(function (o) { return built - o.d <= day && built - o.d >= 0; }), week = obs.length;
    /* nearness to a building project: a coarse grid first, then the true distance */
    var CELL = 0.004, grid = {}; T.pts.forEach(function (s, i) { var k = Math.floor(s[1] / CELL) + '|' + Math.floor(s[0] / CELL); (grid[k] = grid[k] || []).push(i); });
    function nearest(o, only) { var gy = Math.floor(o.y / CELL), gx = Math.floor(o.x / CELL), best = null; for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) (grid[(gy + i) + '|' + (gx + j)] || []).forEach(function (ix) { var s = T.pts[ix]; if (only && s[3] !== only) return; var m = metres(o.x, o.y, s[0], s[1]); if (!best || m < best.m) best = { m: m, s: s }; }); return best; }
    var near = last.filter(function (o) { if (!WARM[o.g]) return false; var b = nearest(o); return b && b.m <= 200; }).length;
    var soon = R.rows.filter(function (r) { return r[3] === 'soon'; }), edge = soon.filter(function (r) { return r[9] >= 2; });

    /* 1 the closest call: a mammal or reptile logged nearest a project that is under way, in the two days before the refresh */
    var BIG = /python|cobra|snake|viper|krait|monitor|crocodile|otter|civet|macaque|langur|surili|pangolin|boar|colugo|\bbat\b|turtle|terrapin/i, SMALL = /gecko|skink|garden lizard|\brat\b|shrew|squirrel|treeshrew|mouse/i;
    var call = null; obs.forEach(function (o) { if (built - o.d > 2 * day || SMALL.test(o.n) || !CALL[o.g]) return; var b = nearest(o, 'now'); if (!b || b.m > 300) return; var w = BIG.test(o.n) ? 0 : 1; if (!call || w < call.w || (w === call.w && b.m < call.b.m)) call = { o: o, b: b, w: w }; });
    /* 2 the one most at risk that was logged again this week */
    var rare = (RR.species || []).filter(function (s) { return s.last && new Date(RR.built) - new Date(s.last) <= 7 * day; }).sort(function (p, q) { return (RANK[p.st] - RANK[q.st]) || (new Date(q.last) - new Date(p.last)); })[0];
    /* 3 the site to brief first: at tender stage, closest to forest, most sightings beside it */
    var first = (edge.length ? edge : soon).slice().sort(function (p, q) { return ((q[6] || 0) - (p[6] || 0)) || (q[9] - p[9]); })[0];
    var m = now.getMonth(), high = (R.season || []).filter(function (s) { return s.idx && s.idx[m] >= 1.25; }).sort(function (p, q) { return q.idx[m] - p.idx[m]; }).slice(0, 3);

    var bluf = fmt(last.length) + ' sightings have come in so far for the 24 hours before the last refresh, ' + fmt(near) + ' of them birds, reptiles, mammals or frogs within 200 m of a building project. ' +
      '';
    /* this week's order, from the scored forecast: how many crews to brief, and where most of them are */
    var order = null, fe = FCJ && FCJ.ledger && FCJ.ledger.filter(function (e) { return e.p && e.n === T.pts.length; }).pop();
    if (fe) { var by = {}, nb = 0; T.pts.forEach(function (s, i) { if (s[3] !== 'now' || fe.p[i] < 80) return; nb++; var nm = FCJ.near && FCJ.near[i] >= 0 ? FCJ.names[FCJ.near[i]] : ''; if (nm) by[nm] = (by[nm] || 0) + 1; });
      var top = Object.keys(by).sort(function (p, q) { return by[q] - by[p]; })[0], dd = function (x) { var p = x.split('-'); return (+p[2]) + ' ' + MONTH[+p[1] - 1].slice(0, 3); };
      order = { n: nb, top: top, k: top ? by[top] : 0, w: dd(fe.from) + ' to ' + dd(fe.to) }; }
    bluf += order ? fmt(order.n) + (order.n === 1 ? ' building site is' : ' building sites are') + ' very likely to meet wildlife this week' + (order.top ? ', ' + fmt(order.k) + ' of them near ' + order.top : '') + '. Tell those crews what to do before work starts.' : (first ? 'One project at tender stage sits ' + (first[4] === 0 ? 'inside' : first[4] + ' m from') + ' a forest and should be briefed first.' : '');
    var items = [];
    if (call) { var o = call.o, s = call.b.s, pl = place(o.p); items.push({ k: 'Closest call', what: o.n + ' logged ' + Math.round(call.b.m / 10) * 10 + ' m from a ' + (SECTOR[s[2]] || 'building') + ' project that is ' + STAGE[s[3]] + (pl ? ', at ' + pl : '') + ' (' + when(o.d) + ').', so: 'A crew is working a few hundred metres from where it was.', act: 'Make sure that crew knows the drill: stop, step back, call 9783 7782.', link: ['#top', 'Open the map'] }); }
    else items.push({ k: 'Closest call', what: 'No snake, monitor lizard or larger mammal was logged within 300 m of a project under way in the two days before the refresh.', so: 'Quiet on the record. That is not the same as quiet on site.', act: 'Ask the crew what they saw this week, and log it.', link: ['spot.html', 'Spotter’s guide'] });
    if (rare) items.push({ k: 'Most at risk', what: rare.name + ', ' + rare.status.toLowerCase() + ' (' + rare.auth + '), was logged again on ' + new Date(rare.last).toLocaleDateString('en-SG', { day: 'numeric', month: 'long' }) + ': ' + fmt(rare.year) + ' records this year.', so: 'It is still here. Where exactly is hidden on purpose, so it is not on the map.', act: 'If your crew sees one, log it and do not post where.', link: ['index.html#rare', 'The rare list'] });
    if (!order && first) { var nm = (first[7] || []).map(function (i) { return R.species[i]; }).filter(Boolean).slice(0, 2); items.push({ k: 'Brief this site first', what: 'A ' + (first[10] ? 'house rebuild' : (SECTOR[first[2]] || 'building') + ' project') + (first[8] ? ' near ' + first[8] : '') + ' is at tender stage, ' + (first[4] === 0 ? 'inside' : first[4] + ' m from') + ' a forest of ' + fmt(Math.round(first[5])) + ' ha.', so: (first[6] ? fmt(first[6]) + ' mammal and reptile sightings a year are logged within 500 m' + (nm.length ? ', among them ' + nm.join(' and ') : '') + '.' : 'Nothing has been logged within 500 m, which may only mean nobody has looked.'), act: 'Brief the contractor before the fence goes up, not after.', link: ['radar.html', 'Clearing radar'] }); }

    box.innerHTML = '<ol class="fc-items">' + items.map(function (x) { return '<li><h4>' + x.k + '</h4><dl><div><dt>Seen</dt><dd>' + esc(x.what) + '</dd></div><div><dt>So what</dt><dd>' + esc(x.so) + '</dd></div><div class="fc-do"><dt>Do</dt><dd>' + esc(x.act) + ' <a href="' + x.link[0] + '">' + x.link[1] + ' ›</a></dd></div></dl></li>'; }).join('') + '</ol>' +
      (high.length ? '<p class="fc-season"><span>Season</span>' + MONTH[m] + ' runs above the yearly average for ' + high.map(function (s) { return esc(s.name) + ' (×' + s.idx[m].toFixed(1) + ')'; }).join(', ') + '. Expect more calls about them.</p>' : '');
    $('#mbAsOf').textContent = 'Data last refreshed ' + when(built) + ' Singapore time.';
    var text = 'WILDLIFE FORECAST FOR BUILDING SITES · ' + $('#mbDay').textContent + '\n\nBottom line: ' + bluf + '\n\n' + items.map(function (x, i) { return (i + 1) + '. ' + x.k.toUpperCase() + '\nSeen: ' + x.what + '\nSo what: ' + x.so + '\nDo: ' + x.act; }).join('\n\n') + '\n\nAnimal in trouble on site? ACRES rescue hotline 9783 7782, 7am to 1am.\n' + location.href.split('#')[0] + '#brief';
    $('#mbCopy').addEventListener('click', function () { var b = this; (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { b.textContent = 'Copied. Paste it in the crew chat.'; }, function () { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); b.textContent = 'Copied. Paste it in the crew chat.'; } catch (e) { b.textContent = 'Could not copy on this device'; } ta.parentNode.removeChild(ta); }); });
    $('#mbPrint').addEventListener('click', function () { document.documentElement.classList.add('mb-printing'); window.print(); setTimeout(function () { document.documentElement.classList.remove('mb-printing'); }, 800); });
  }).catch(function () { box.innerHTML = ''; });
})();
