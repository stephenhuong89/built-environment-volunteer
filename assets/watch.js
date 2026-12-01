/* Watch levels (index.html): every planned project near forest gets a level from 1 to 4, worked out from the six
   signals the clearing radar already lays over it (forest edge, a crossing, water, a major road, wildlife logged alive,
   an animal recorded dead). The rule is deliberately simple so anyone can check it:
     four or more signals agree = level 1, three = level 2, one or two = level 3, none = level 4,
     and a project at tender stage moves up one level, because there is less time left to brief it.
   The levels seen on the last visit are kept on this device only, so the board can say what has moved. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var board = $('#wlBoard'); if (!board) return;
  var SECTOR = { housing: 'Housing', building: 'Building', water: 'Water and drainage', health: 'Healthcare', road: 'Road', school: 'School', park: 'Park', land: 'Land works', rail: 'Rail' };
  var SIG = { F: 'Forest edge', X: 'Crossing', W: 'Water', R: 'Major road', S: 'Wildlife logged', D: 'Recorded dead' };
  var LV = { 1: ['Brief now', 'Four or more signals agree, or three with tenders out.'], 2: ['Brief before mobilising', 'Three signals agree, or one or two with tenders out.'], 3: ['Keep on the list', 'One or two signals, or none with tenders out.'], 4: ['Routine', 'No signal on the record yet.'] };
  function fmt(n) { return Number(n || 0).toLocaleString('en-SG'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ha(v) { return v >= 100 ? fmt(Math.round(v)) + ' ha' : (Math.round(v * 10) / 10) + ' ha'; }
  function what(r) { return (r[10] ? 'House rebuild' : (SECTOR[r[2]] || 'Building') + ' project') + (r[8] ? ' near ' + r[8] : ''); }
  function edge(r) { return r[4] === 0 ? 'Inside a forest of ' + ha(r[5]) : r[4] + ' m from a forest of ' + ha(r[5]); }
  function level(flags, stage) { var n = flags.length, l = n >= 4 ? 1 : n === 3 ? 2 : n >= 1 ? 3 : 4; if (stage === 'soon' && l > 1) l--; return l; }
  function J(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }

  var t = '?t=' + Math.floor(Date.now() / 36e5), cur = 1, rows = [];
  Promise.all([J('assets/data/radar.json' + t), J('assets/data/layers.json' + t)]).then(function (a) {
    var D = a[0], L = a[1]; if (!L.flags || L.flags.length !== D.rows.length) throw new Error('mismatch');
    rows = D.rows.map(function (r, i) { return { r: r, f: L.flags[i], l: level(L.flags[i], r[3]), k: r[0].toFixed(4) + ',' + r[1].toFixed(4) }; });
    var by = { 1: 0, 2: 0, 3: 0, 4: 0 }; rows.forEach(function (x) { by[x.l]++; });
    /* what moved since this device last looked */
    var prev = null, up = 0, down = 0, fresh = 0; try { prev = JSON.parse(localStorage.getItem('bevWatch') || 'null'); } catch (e) { prev = null; }
    if (prev && prev.built !== L.built && prev.lv) rows.forEach(function (x) { var p = prev.lv[x.k]; if (!p) { fresh++; x.ch = 'new'; } else if (x.l < p) { up++; x.ch = 'up'; } else if (x.l > p) { down++; x.ch = 'down'; } });
    if (!prev || prev.built !== L.built) { var lv = {}; rows.forEach(function (x) { lv[x.k] = x.l; }); try { localStorage.setItem('bevWatch', JSON.stringify({ built: L.built, lv: lv })); } catch (e) {} }
    $('#wlHead').textContent = fmt(by[1]); $('#wlAll').textContent = fmt(rows.length);
    $('#wlMoved').textContent = prev && prev.built !== L.built ? 'Since this device last looked (' + prev.built + '): ' + up + ' moved up, ' + down + ' moved down, ' + fresh + ' new.' : 'Signals last laid over the sites on ' + L.built + '. Come back tomorrow and this line says what moved.';
    if ($('#wlChip')) { $('#wlChip').hidden = false; $('#wlChipN').textContent = fmt(by[1]); }
    board.innerHTML = [1, 2, 3, 4].map(function (l) { return '<button type="button" class="wl-l wl-' + l + '" data-l="' + l + '" aria-pressed="' + (l === cur) + '"><small>Level ' + l + '</small><b>' + fmt(by[l]) + '</b><strong>' + LV[l][0] + '</strong><span>' + LV[l][1] + '</span></button>'; }).join('');
    board.addEventListener('click', function (e) { var b = e.target.closest('.wl-l'); if (!b) return; cur = +b.dataset.l; Array.prototype.forEach.call(board.children, function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); }); list(); });
    $('#wlKey').innerHTML = 'FXWRSD'.split('').map(function (q) { return '<span><i class="on">' + q + '</i>' + SIG[q] + ' <em>' + fmt(L.tally[q]) + '</em></span>'; }).join('');
    list();
  }).catch(function () { var s = $('#watch'); if (s) s.style.display = 'none'; });

  function list() { var xs = rows.filter(function (x) { return x.l === cur; }).sort(function (p, q) { return ((q.r[3] === 'soon') - (p.r[3] === 'soon')) || (q.f.length - p.f.length) || ((q.r[6] || 0) - (p.r[6] || 0)); });
    $('#wlTitle').textContent = 'Level ' + cur + ' · ' + LV[cur][0] + ' · ' + fmt(xs.length) + (xs.length === 1 ? ' site' : ' sites');
    $('#wlList').innerHTML = xs.length ? xs.slice(0, 8).map(function (x) { var r = x.r;
      return '<li class="wl-' + x.l + '"><span class="wl-chips">' + 'FXWRSD'.split('').map(function (q) { return '<i class="' + (x.f.indexOf(q) >= 0 ? 'on' : '') + '" title="' + SIG[q] + '">' + q + '</i>'; }).join('') + '</span>' +
        '<div><b>' + esc(what(r)) + (x.ch ? '<u class="' + x.ch + '">' + (x.ch === 'up' ? '▲ moved up' : x.ch === 'down' ? '▼ moved down' : 'new') + '</u>' : '') + '</b><small>' + esc(edge(r)) + ' · ' + (r[6] ? fmt(r[6]) + ' mammal and reptile sightings a year within 500 m' : 'no sightings logged within 500 m') + '</small></div>' +
        '<em>' + (r[3] === 'soon' ? 'At tender stage' : 'Planned') + '</em></li>'; }).join('') + (xs.length > 8 ? '<li class="wl-more">and ' + fmt(xs.length - 8) + ' more at this level. <a href="radar.html#stack">See them on the clearing radar ›</a></li>' : '') : '<li class="wl-more">No site sits at this level today.</li>'; }
})();
