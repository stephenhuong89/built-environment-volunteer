/* This week's orders and the forecast's scorecard (index.html). There is one map on this page, the live map at the top;
   this section is the three orders that drive it, and the proof that the forecast behind them can be trusted.
     This week  every project under way, graded by the week-ahead forecast (assets/data/forecast.json, build_forecast.py):
                one chance per project for a named seven-day window, issued before it opens and marked in public after it closes.
     Next up    every planned project near forest, graded by how many of the clearing radar's six signals agree
                (radar.json + layers.json). Four or more = brief, three = watch, fewer = routine; tenders out, up one.
   Weather for the days ahead comes live from NEA through data.gov.sg; what rain does to the record comes from weather.json. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var tiers = $('#fcTiers'); if (!tiers) return;
  var SECTOR = { housing: 'Housing', building: 'Building', water: 'Water and drainage', health: 'Healthcare', road: 'Road', school: 'School', park: 'Park', land: 'Land works', rail: 'Rail' };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], MONU = MON.map(function (m) { return m.toUpperCase(); });
  var COL = ['#7d8a82', '#ffd166', '#ff5a3c'], KEY = ['routine', 'watch', 'brief'], NAME = ['Low', 'Medium', 'High'];
  var HZ = {
    week: { head: ['sites very likely to meet wildlife', 'this week.'], unit: 'under way', view: 'sites',
      why: ['Unlikely or lower. It never means no wildlife.', 'Likely, or an even chance.', 'Very likely or almost certain.'],
      act: ['Carry on. Keep the hotline on the board.', 'Remind the supervisor on Monday.', 'Tell the crew what to do before work starts.'] },
    next: { head: ['planned sites most likely to meet wildlife', 'when work starts.'], unit: 'not started', view: 'next',
      why: ['Two signals or fewer.', 'Three signals agree, or fewer with tenders out.', 'Four or more signals agree, or three with tenders out.'],
      act: ['Keep it on the list.', 'Tell the crew before they move in.', 'Tell the contractor before the fence goes up.'] } };
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function fmt(n) { return Number(n || 0).toLocaleString('en-SG'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function day(iso, yr) { var p = iso.split('-'); return (+p[2]) + ' ' + MON[+p[1] - 1] + (yr ? ' ' + p[0] : ''); }
  function ord(iso) { return Math.round(new Date(iso + 'T12:00:00+08:00') / 864e5); }
  function plus(iso, n) { var d = new Date(iso + 'T12:00:00+08:00'); d.setDate(d.getDate() + n); return new Date(d.getTime() + 8 * 36e5).toISOString().slice(0, 10); }
  function pct(v) { return Math.round(v * 100) + '%'; }
  function J(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function opt(u) { return J(u).catch(function () { return null; }); }
  function range(b) { return Math.round(Math.max(b[1], .01) * 100) + ' to ' + Math.round(Math.min(b[2], .99) * 100) + '%'; }
  function bars(x) { var n = x.sig != null ? 6 : 5, s = ''; for (var k = 0; k < n; k++) s += '<i class="' + ((x.sig != null ? k < x.sig.length : x.p >= [.2, .4, .6, .8, .95][k]) ? 'on' : '') + '"></i>'; return '<span class="fc-sig" style="color:' + COL[x.t] + '">' + s + '</span>'; }

  /* the brief is one line until it is asked for: a click on its head, or any link that points into it */
  var sec = $('#brief'), more = $('#fcMore'), ob = $('#fcOpen');
  function openBrief(on, jump) { if (!more) return; var was = !more.hidden; more.hidden = !on; sec.classList.toggle('fc-open', on); ob.setAttribute('aria-expanded', on ? 'true' : 'false'); ob.firstElementChild.textContent = on ? 'Close' : 'See the forecast';
    if (on && !was) { more.classList.remove('fc-zoom'); void more.offsetWidth; more.classList.add('fc-zoom'); }
    try { sessionStorage.setItem('bevBrief', on ? '1' : '0'); } catch (e) {}
    if (jump) { var el = document.querySelector(jump); if (el) setTimeout(function () { el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); }, 80); } }
  if (more) { $('#brief .fc-head').addEventListener('click', function () { var on = more.hidden; openBrief(on, on ? '#brief' : null); });
    var byHash = function () { if (location.hash === '#brief' || location.hash === '#forecast') openBrief(true, location.hash); };
    window.addEventListener('hashchange', byHash); byHash();
    document.addEventListener('click', function (e) { var a = e.target.closest('a[href="#brief"],a[href="#forecast"]'); if (a) openBrief(true, a.getAttribute('href')); });
    try { if (more.hidden && sessionStorage.getItem('bevBrief') === '1') openBrief(true); } catch (e) {} }

  var t = '?t=' + Math.floor(Date.now() / 36e5), F, S, cur, B, DS = { week: [], next: [] }, hz = 'week', rows = [], sel = 2, groups = [], built = '';
  Promise.all([J('assets/data/forecast.json' + t), J('assets/data/sites.json' + t), opt('assets/data/radar.json' + t), opt('assets/data/layers.json' + t)]).then(function (a) {
    F = a[0]; S = a[1]; B = F.bands; var R = a[2], L = a[3];
    cur = F.ledger.filter(function (e) { return e.p && e.n === S.pts.length; }).pop();
    if (!cur || !F.back) throw new Error('no forecast');
    S.pts.forEach(function (s, i) { if (s[3] !== 'now') return; var p = cur.p[i] / 100, nm = F.near && F.near[i] >= 0 ? F.names[F.near[i]] : '';
      DS.week.push({ lng: s[0], lat: s[1], p: p, t: p >= .8 ? 2 : (p >= .45 ? 1 : 0), place: nm || 'Unnamed area', kind: SECTOR[s[2]] || 'Building', sp: (s[6] || []).map(function (q) { return S.species[q]; }).filter(Boolean) }); });
    if (R && L && L.flags && L.flags.length === R.rows.length) { built = L.built; R.rows.forEach(function (r, i) { var f = L.flags[i], n = f.length, lv = n >= 4 ? 1 : n === 3 ? 2 : n >= 1 ? 3 : 4; if (r[3] === 'soon' && lv > 1) lv--;
      DS.next.push({ lng: r[0], lat: r[1], p: n / 6, sig: f, t: lv === 1 ? 2 : (lv === 2 ? 1 : 0), place: r[8] || 'Unnamed area', kind: r[10] ? 'House rebuild' : (SECTOR[r[2]] || 'Building'), sp: (r[7] || []).map(function (q) { return R.species[q]; }).filter(Boolean) }); }); }
    var nb = DS.week.filter(function (x) { return x.t === 2; }).length, chip = $('#wlChip');
    if (chip) { chip.hidden = false; $('#wlChipN').textContent = fmt(nb); chip.addEventListener('click', function () { if (window.BEV_VIEW) window.BEV_VIEW('sites', 2); }); }
    var hzBox = $('#fcHz'); hzBox.innerHTML = ['week', 'next'].map(function (h) { return DS[h].length ? '<button type="button" role="tab" data-h="' + h + '" aria-selected="false"><b>' + (h === 'week' ? 'This week' : 'Next up') + '</b><small>' + fmt(DS[h].length) + ' sites ' + HZ[h].unit + '</small></button>' : ''; }).join('');
    hzBox.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) horizon(b.dataset.h); });
    tiers.addEventListener('click', function (e) { var b = e.target.closest('.fc-t'); if (b) pick(+b.dataset.t); });
    $('#fcGo').addEventListener('click', function () { if (window.BEV_VIEW) window.BEV_VIEW(HZ[hz].view, hz === 'week' ? sel : null); });
    $('#fcList').addEventListener('click', function (e) { var li = e.target.closest('li[data-g]'), g = li && groups[+li.dataset.g]; if (!g || !window.BEV_VIEW) return; var cx = 0, cy = 0; g.xs.forEach(function (x) { cx += x.lng; cy += x.lat; }); window.BEV_VIEW(HZ[hz].view, hz === 'week' ? sel : null, [cx / g.xs.length, cy / g.xs.length]); });
    $('#fcList').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { var li = e.target.closest('li[data-g]'); if (li) { e.preventDefault(); li.click(); } } });
    horizon('week'); score(); ledger();
  }).catch(function () { var s = $('#forecast'); if (s) s.style.display = 'none'; });

  /* one horizon at a time: the headline and the three orders follow it */
  function horizon(h) { hz = h; rows = DS[h]; var Z = HZ[h], by = [0, 0, 0]; rows.forEach(function (x) { by[x.t]++; });
    Array.prototype.forEach.call($('#fcHz').children, function (b) { b.setAttribute('aria-selected', b.dataset.h === h ? 'true' : 'false'); });
    $('#fcHead').textContent = fmt(by[2]); $('#fcHeadA').textContent = Z.head[0]; $('#fcHeadB').textContent = Z.head[1];
    $('#fcMini').innerHTML = [2, 1, 0].map(function (k) { return '<span><i class="fc-mk fc-mk' + k + '"></i><b>' + fmt(by[k]) + '</b>' + NAME[k].toLowerCase() + '</span>'; }).join('');
    var di = cur.issued.split('-'); $('#fcStamp').innerHTML = h === 'week' ? '<b>Issued ' + di[2] + ' ' + MONU[+di[1] - 1] + ' ' + di[0].slice(2) + '</b>Valid ' + day(cur.from) + ' to ' + day(cur.to, 1) : '<b>Signals laid ' + day(built, 1) + '</b>Six signals per site';
    tiers.innerHTML = [2, 1, 0].map(function (k) { return '<button type="button" class="fc-t fc-' + KEY[k] + '" data-t="' + k + '" aria-pressed="false"><i class="fc-gl"></i><b>' + NAME[k] + '</b><em>' + fmt(by[k]) + '</em><span class="fc-bar"><i style="width:' + (rows.length ? by[k] / rows.length * 100 : 0) + '%"></i></span><u>' + Z.act[k] + '</u><small>' + Z.why[k] + '</small></button>'; }).join('');
    pick(by[2] ? 2 : (by[1] ? 1 : 0)); }

  /* the list answers "where": sites grouped by the nearest place name, biggest group first. A row opens the live map there. */
  function pick(k) { sel = k; Array.prototype.forEach.call(tiers.children, function (c) { c.setAttribute('aria-pressed', +c.dataset.t === k ? 'true' : 'false'); });
    var xs = rows.filter(function (x) { return x.t === k; }), by = {};
    xs.forEach(function (x) { (by[x.place] = by[x.place] || []).push(x); });
    groups = Object.keys(by).map(function (n) { return { n: n, xs: by[n].sort(function (p, q) { return q.p - p.p; }) }; }).sort(function (p, q) { return (q.xs.length - p.xs.length) || (q.xs[0].p - p.xs[0].p); });
    $('#fcTitle').textContent = NAME[k] + ' chance · ' + fmt(xs.length) + (xs.length === 1 ? ' site' : ' sites') + ' in ' + fmt(groups.length) + (groups.length === 1 ? ' place' : ' places');
    $('#fcGo').textContent = 'See ' + (xs.length === 1 ? 'it' : 'all ' + fmt(xs.length)) + ' on the live map ›'; $('#fcGo').style.setProperty('--c', COL[k]);
    $('#fcList').innerHTML = groups.slice(0, 6).map(function (g, gi) { var kinds = {}, sp = {}; g.xs.forEach(function (x) { kinds[x.kind] = 1; x.sp.slice(0, 2).forEach(function (q) { sp[q] = 1; }); });
      return '<li tabindex="0" role="button" data-g="' + gi + '" title="Open the live map at ' + esc(g.n) + '">' + bars(g.xs[0]) + '<div><b>' + esc(g.n) + '</b><small>' + esc(Object.keys(kinds).slice(0, 3).join(', ')) + (Object.keys(sp).length ? ' · expect ' + esc(Object.keys(sp).slice(0, 2).join(', ')) : '') + '</small></div><em>' + g.xs.length + '<small>' + (g.xs.length === 1 ? 'site' : 'sites') + '</small></em></li>'; }).join('') +
      (groups.length > 6 ? '<li class="fc-more">and ' + fmt(groups.length - 6) + ' more places, on the live map.</li>' : '') + (xs.length ? '' : '<li class="fc-more">No site sits here today.</li>'); }

  /* weather for the days ahead (live), and the one thing two years of rain records say it does to the record */
  var WX = { storm: '<path d="M7 15.500h9.500a3.800 3.800 0 0 0 .5-7.560A5.200 5.200 0 0 0 7 7.400 4.100 4.100 0 0 0 7 15.500z"/><path d="M12.500 13.500l-2.500 4h3l-1.500 4" stroke-linejoin="round"/>',
    rain: '<path d="M7 14.500h9.500a3.800 3.800 0 0 0 .5-7.560A5.200 5.200 0 0 0 7 6.400 4.100 4.100 0 0 0 7 14.500z"/><path d="M8.500 17.500l-1 3M12.500 17.500l-1 3M16.500 17.500l-1 3"/>',
    cloud: '<path d="M7 17.500h9.500a3.800 3.800 0 0 0 .5-7.560A5.200 5.200 0 0 0 7 9.400 4.100 4.100 0 0 0 7 17.500z"/>',
    fair: '<circle cx="12" cy="12" r="4.200"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M5.600 18.400l1.800-1.800M16.600 7.400l1.800-1.800"/>',
    haze: '<path d="M4 9c2-1.500 4-1.500 6 0s4 1.500 6 0 3-1.500 4-1M4 13.500c2-1.500 4-1.500 6 0s4 1.500 6 0 3-1.500 4-1M4 18c2-1.500 4-1.500 6 0s4 1.500 6 0 3-1.500 4-1"/>' };
  function kind(txt) { return /thunder/i.test(txt) ? 'storm' : /heavy|shower|rain|drizzle/i.test(txt) ? 'rain' : /haz|mist|fog/i.test(txt) ? 'haze' : /cloud|overcast|wind/i.test(txt) ? 'cloud' : 'fair'; }
  (function () { var box = $('#fcWx'); if (!box) return; var API = 'https://api-open.data.gov.sg/v2/real-time/api/';
    Promise.all([opt('assets/data/weather.json' + t), opt(API + 'twenty-four-hr-forecast'), opt(API + 'four-day-outlook')]).then(function (a) { var E = a[0], d = [], g, o;
      try { g = a[1].data.records[0].general; d.push(['Today', g.forecast.text, g.temperature.high]); } catch (e) {}
      try { o = a[2].data.records[0].forecasts; o.forEach(function (f) { d.push([f.day.slice(0, 3), f.forecast.summary || f.forecast.text, f.temperature.high]); }); } catch (e) {}
      if (!d.length) return;
      var wet = d.filter(function (x) { var k = kind(x[1]); return k === 'storm' || k === 'rain'; }).length, say = '<b>' + (wet ? 'Rain on ' + wet + ' of the next ' + d.length + ' days.' : 'No rain forecast for ' + d.length + ' days.') + '</b>';
      if (E) { var m = E.groups.filter(function (q) { return q.lag === 0 && (q.name === 'Mammals' || q.name === 'All reptiles'); }), thin = m.length ? 1 - m.reduce(function (s, q) { return s + q.wet[0]; }, 0) / m.length : 0, fr = E.groups.filter(function (q) { return q.lag === 1 && q.name === 'Frogs and toads'; })[0];
        say += ' Rain thins the record by about ' + pct(thin) + ': fewer people looking, not fewer animals.' + (fr && fr.heavy[1] > 1 ? ' Frogs come out the morning after a downpour.' : ''); }
      box.innerHTML = '<ol>' + d.map(function (x) { var k = kind(x[1]); return '<li class="fc-w-' + k + '" title="' + esc(x[1]) + ', high ' + x[2] + '°C"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" aria-hidden="true">' + WX[k] + '</svg><b>' + x[0] + '</b></li>'; }).join('') + '</ol><p>' + say + '</p>'; box.hidden = false;
      var w = $('#fcWxNote'); if (w && E) { var q = function (n, l) { return E.groups.filter(function (x) { return x.name === n && x.lag === l; })[0]; }, mm = q('Mammals', 0), rp = q('All reptiles', 0), sn = q('Snakes', 0), fg = q('Frogs and toads', 1), W = E.weekly;
        w.textContent = 'Against a dry day in the same month, a rainy day logs ' + pct(1 - mm.wet[0]) + ' fewer mammals, ' + pct(1 - rp.wet[0]) + ' fewer reptiles and ' + pct(1 - sn.wet[0]) + ' fewer snakes; the day after heavy rain logs ' + pct(fg.heavy[0] - 1) + ' more frogs (' + E.days.reduce(function (s, v) { return s + v; }, 0) + ' days of records from six weather stations, ' + day(E.rain_from, 1) + ' to ' + day(E.rain_to, 1) + '). Rain was then tried in the weekly forecast and left out: over ' + W.weeks + ' unseen weeks it did not lower the error, even given the week’s true rainfall.'; } }); })();

  /* ── the scorecard, drawn: a gauge for the headline word, a ladder for all seven, a grid for the named sites ── */
  function score() { var K = F.back, vl = K.cal[5], br = K.brier, h = vl[0] ? vl[1] / vl[0] : 0;
    function pt(v, r) { var a = Math.PI * (1 - v); return (100 + r * Math.cos(a)).toFixed(1) + ' ' + (104 - r * Math.sin(a)).toFixed(1); }
    function arc(a, b, r) { return 'M' + pt(a, r) + ' A' + r + ' ' + r + ' 0 0 1 ' + pt(b, r); }
    var ok = h >= .795 && h <= .955;
    $('#fcGauge').innerHTML = '<svg viewBox="0 0 200 122" role="img" aria-label="When the forecast said very likely, 80 to 95%, it happened ' + pct(h) + ' of the time"><path d="' + arc(0, 1, 82) + '" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="14" stroke-linecap="round"/>' +
      '<path d="' + arc(.8, .95, 82) + '" fill="none" stroke="rgba(255,209,102,.5)" stroke-width="14"/>' + [.05, .2, .45, .55, .8, .95].map(function (v) { return '<path d="M' + pt(v, 93) + ' L' + pt(v, 97) + '" stroke="rgba(255,255,255,.4)" stroke-width="1.5"/>'; }).join('') +
      '<g class="fc-needle" style="--a:' + ((h - .5) * 180).toFixed(1) + 'deg"><path d="M100 104 L100 30" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></g><circle cx="100" cy="104" r="6.5" fill="#fff"/><text x="12" y="120" class="fc-gt">0</text><text x="188" y="120" text-anchor="end" class="fc-gt">100%</text></svg>' +
      '<p class="fc-gv"><b>' + pct(h) + '</b><span>' + (ok ? '✓ on target' : (h > .95 ? '▲ above the range' : '▼ below the range')) + '</span></p>';
    $('#fcSay').innerHTML = 'It said <b>&ldquo;very likely&rdquo;</b> ' + fmt(vl[0]) + ' times. That word promises 80 to 95%. It happened <b>' + pct(h) + '</b> of the time.';
    $('#fcTest').textContent = 'The weekly forecast, tested on ' + K.weeks + ' weeks it had never seen, ' + day(K.from, 1) + ' to ' + day(K.to, 1) + '.';
    var hit = 0, n = 0;
    $('#fcCal').innerHTML = B.map(function (b, i) { return i; }).reverse().map(function (i) { var c = K.cal[i], b = B[i]; if (!c[0]) return '';
      var v = c[1] / c[0], lo = b[1], hi = Math.min(b[2], 1), good = v >= lo - .005 && v <= hi + .005; n++; if (good) hit++;
      return '<li data-tip="' + b[0] + ' promises ' + range(b) + '. It happened ' + pct(v) + ' of the time, over ' + fmt(c[0]) + ' forecasts."><b>' + b[0] + '</b><span class="fc-track"><i class="fc-span" style="left:' + lo * 100 + '%;width:' + (hi - lo) * 100 + '%"></i><i class="fc-dot' + (good ? '' : ' off') + '" style="--v:' + (v * 100).toFixed(1) + '"></i></span><em>' + (good ? '✓' : (v > hi ? '▲' : '▼')) + ' ' + pct(v) + '</em></li>'; }).join('');
    $('#fcCalSay').innerHTML = '<b>' + hit + ' of ' + n + '</b> words landed inside the range they promise.';
    var top = K.top20.reduce(function (a, x) { return a + x[0]; }, 0) / K.top20.length, blind = K.top20.reduce(function (a, x) { return a + x[1]; }, 0) / K.top20.length;
    $('#fcHit').innerHTML = K.top20.map(function (w, k) { var s = ''; for (var r = 19; r >= 0; r--) s += '<i class="' + (r < w[0] ? 'on' : '') + '"></i>'; return '<span style="--k:' + k + '" data-tip="Test week ' + (k + 1) + ' of ' + K.top20.length + ': ' + w[0] + ' of the 20 named sites logged an animal.">' + s + '</span>'; }).join('') + '<u style="bottom:' + blind / 20 * 100 + '%"><em>20 picked blind</em></u>';
    $('#fcHitSay').innerHTML = 'Of the 20 sites it named each week, <b>' + top.toFixed(1) + '</b> logged an animal. Twenty picked blind: ' + blind.toFixed(1) + '.';
    if ($('#fcOld')) { var o = K.cal_poisson[6], m = K.cal[6]; $('#fcOld').textContent = 'Its error is ' + pct(1 - br.model / br.flat) + ' below one flat guess for every site and ' + pct(1 - br.model / br.persist) + ' below repeating last week.' + (o && o[0] ? ' The map used to work a chance out from the yearly count alone; marked the same way, that figure said "almost certain" ' + fmt(o[0]) + ' times and it happened ' + pct(o[1] / o[0]) + ' of the time' + (m[0] ? ', against ' + pct(m[1] / m[0]) + ' for the forecast' : '') + '.' : ''); } }
  /* the scorecard draws itself when it scrolls into view, and its marks answer when pointed at */
  (function () { var box = $('.fc-trust'), tt = $('#fcTT'); if (!box) return;
    if (RM || !('IntersectionObserver' in window)) box.classList.add('fc-in');
    else new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { box.classList.add('fc-in'); io.disconnect(); } }, { threshold: .25 }).observe(box);
    if (!tt) return;
    box.addEventListener('pointermove', function (e) { var el = e.target.closest('[data-tip]'); if (!el) { tt.hidden = true; return; } tt.textContent = el.getAttribute('data-tip'); tt.hidden = false;
      var r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, w = tt.offsetWidth; tt.style.left = Math.max(4, Math.min(r.width - w - 4, x - w / 2)) + 'px'; tt.style.top = (y - tt.offsetHeight - 14 < 0 ? y + 18 : y - tt.offsetHeight - 14) + 'px'; });
    box.addEventListener('pointerleave', function () { tt.hidden = true; }); })();

  /* ── the ledger as a timeline: issued, first mark, final mark. Nothing is rewritten after the fact. ── */
  function ledger() { var now = Math.round((Date.now() + 8 * 36e5) / 864e5 - .5);
    $('#fcLedger').innerHTML = F.ledger.slice().reverse().slice(0, 6).map(function (e) { var a = ord(e.issued), z = a + 15, pr = Math.max(0, Math.min(1, (now - a) / (z - a))), res = '';
      var N = [[0, 'Issued', day(e.issued)], [8 / 15, 'Week closes · first mark', day(plus(e.to, 1))], [1, 'Final mark', day(plus(e.to, 8))]];
      if (e.state === 'void') res = '<p class="fc-res">Void: ' + esc(e.note || '') + '</p>';
      else if (e.by) { var n = e.by[5][0] + e.by[6][0], h = e.by[5][1] + e.by[6][1]; res = '<p class="fc-res"><b>' + (e.state === 'final' ? 'Final' : 'Provisional') + '.</b> ' + (n ? 'Of ' + fmt(n) + ' sites called very likely or higher, ' + fmt(h) + ' logged an animal (' + pct(h / n) + '). ' : '') + '<span class="fc-meter"><i style="width:' + (n ? h / n * 100 : 0) + '%;background:#ffd166"></i></span></p>'; }
      else res = '<p class="fc-res"><b>Open.</b> No mark yet: the week has not closed. The forecast is fixed and cannot be edited.</p>';
      return '<li class="fc-' + e.state + '"><div class="fc-line"><i class="fc-fill" style="width:' + pr * 100 + '%"></i>' + N.map(function (q) { return '<span class="' + (pr >= q[0] - .001 ? 'done' : '') + '" style="left:' + q[0] * 100 + '%"><b>' + q[1] + '</b><small>' + q[2] + '</small></span>'; }).join('') + '</div>' + res + '</li>'; }).join(''); }
})();
