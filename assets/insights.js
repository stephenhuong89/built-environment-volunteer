/* 'What the data says' (insights.html). Draws four sets of charts from assets/data/insights.json (build_insights.py).
   Each chart is small multiples in one colour, so no animal group depends on colour to be told apart. No tracking, no storage. */
(function () {
  'use strict';
  var root = document.getElementById('ins'); if (!root) return;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  var pct = function (x, d) { return (x * 100).toFixed(d == null ? 0 : d) + '%'; };
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var hh = function (h) { return (h < 10 ? '0' : '') + h + ':00'; };

  /* one tooltip for every chart; it follows the pointer and also shows on keyboard focus */
  var tip = document.createElement('div'); tip.className = 'ins-tip'; tip.hidden = true; document.body.appendChild(tip);
  function hover(node, html) {
    node.setAttribute('tabindex', '0');
    var show = function (e) { tip.innerHTML = html; tip.hidden = false; var r = node.getBoundingClientRect(), x = (e && e.clientX) || r.left + r.width / 2, y = (e && e.clientY) || r.top;
      tip.style.left = Math.max(8, Math.min(window.innerWidth - tip.offsetWidth - 8, x - tip.offsetWidth / 2)) + 'px'; tip.style.top = Math.max(8, y - tip.offsetHeight - 14) + 'px'; node.classList.add('hot'); };
    var hide = function () { tip.hidden = true; node.classList.remove('hot'); };
    node.addEventListener('pointerenter', show); node.addEventListener('pointermove', show); node.addEventListener('pointerleave', hide); node.addEventListener('focus', function () { show(); }); node.addEventListener('blur', hide);
  }
  function table(head, rows) { return '<details class="ins-table"><summary>See the numbers</summary><div><table><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
    rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return i ? '<td>' + c + '</td>' : '<th>' + c + '</th>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></details>'; }

  /* 1. the 24-hour clock: one dial per group, wedge length = that hour's share of the group's sightings */
  function clocks(D) {
    var wrap = $('#insClock'), facts = [];
    D.hours.forEach(function (h, g) {
      var tot = h.reduce(function (a, b) { return a + b; }, 0), max = Math.max.apply(null, h), peak = h.indexOf(max);
      var night = h.reduce(function (a, v, i) { return a + (i < 7 || i >= 19 ? v : 0); }, 0) / tot;
      facts.push({ name: D.groups[g], night: night, peak: peak });
      var card = document.createElement('figure'); card.className = 'ins-dial';
      var S = 220, c = S / 2, r0 = 30, r1 = 96, svg = el('svg', { viewBox: '0 0 ' + S + ' ' + S, role: 'img', 'aria-label': D.groups[g] + ': sightings by hour of the day' });
      var arc = function (a0, a1, ra, rb) { var p = function (a, r) { var t = (a - 90) * Math.PI / 180; return (c + r * Math.cos(t)).toFixed(2) + ' ' + (c + r * Math.sin(t)).toFixed(2); };
        return 'M' + p(a0, ra) + 'L' + p(a0, rb) + 'A' + rb + ' ' + rb + ' 0 0 1 ' + p(a1, rb) + 'L' + p(a1, ra) + 'A' + ra + ' ' + ra + ' 0 0 0 ' + p(a0, ra) + 'Z'; };
      el('path', { d: arc(285, 360, r0, r1) + arc(0, 105, r0, r1), 'class': 'night' }, svg);          // 7pm to 7am
      el('circle', { cx: c, cy: c, r: r1, 'class': 'rim' }, svg);
      h.forEach(function (v, i) {
        var w = el('path', { d: arc(i * 15 + 1.2, i * 15 + 13.8, r0, r0 + (r1 - r0) * (v / max)), 'class': 'wedge' + (i === peak ? ' peak' : '') }, svg);
        hover(w, '<b>' + hh(i) + ' to ' + hh((i + 1) % 24) + '</b>' + pct(v / tot, 1) + ' of ' + D.groups[g].toLowerCase() + ' sightings<span>' + fmt(v) + ' records</span>');
      });
      [[0, '12am'], [6, '6am'], [12, '12pm'], [18, '6pm']].forEach(function (t) { var a = (t[0] * 15 - 90) * Math.PI / 180; el('text', { x: c + 106 * Math.cos(a), y: c + 106 * Math.sin(a) + 3.5, 'class': 'tick', 'text-anchor': 'middle' }, svg).textContent = t[1]; });
      card.appendChild(svg);
      var cap = document.createElement('figcaption'); cap.innerHTML = '<b>' + D.groups[g] + '</b><span>' + pct(night) + ' logged at night</span><em>busiest ' + hh(peak) + '</em>'; card.appendChild(cap); wrap.appendChild(card);
    });
    var by = facts.slice().sort(function (a, b) { return b.night - a.night; });
    $('#insClockSay').innerHTML = '<b>' + by[0].name + ' belong to the night:</b> ' + pct(by[0].night) + ' of their sightings are logged between 7pm and 7am, against ' + pct(by[by.length - 1].night) + ' for ' + by[by.length - 1].name.toLowerCase() + '. A night shift meets different animals from a day shift.';
    $('#insClockTable').innerHTML = table(['Hour'].concat(D.groups), D.hours[0].map(function (_, i) { return [hh(i)].concat(D.hours.map(function (h) { return fmt(h[i]); })); }));
  }

  /* 2. the year: one strip of twelve bars per group, height = that month's share */
  function months(D) {
    var wrap = $('#insMonth'), best = null;
    D.months.forEach(function (m, g) {
      var tot = m.reduce(function (a, b) { return a + b; }, 0), max = Math.max.apply(null, m), min = Math.min.apply(null, m), peak = m.indexOf(max), swing = max / min;
      if (!best || swing > best.swing) best = { name: D.groups[g], swing: swing, hi: peak, lo: m.indexOf(min) };
      var card = document.createElement('figure'); card.className = 'ins-strip';
      var W = 300, H = 120, bw = 20, gap = 5, svg = el('svg', { viewBox: '0 0 ' + W + ' ' + (H + 18), role: 'img', 'aria-label': D.groups[g] + ': sightings by month' });
      el('line', { x1: 0, x2: W, y1: H + .5, y2: H + .5, 'class': 'base' }, svg);
      m.forEach(function (v, i) { var h = Math.max(2, (H - 8) * v / max), x = i * (bw + gap);
        var b = el('path', { d: 'M' + x + ' ' + H + 'V' + (H - h + 4) + 'a4 4 0 0 1 4 -4h' + (bw - 8) + 'a4 4 0 0 1 4 4V' + H + 'Z', 'class': 'bar' + (i === peak ? ' peak' : '') }, svg);
        hover(b, '<b>' + MON[i] + '</b>' + pct(v / tot, 1) + ' of ' + D.groups[g].toLowerCase() + ' sightings<span>' + fmt(v) + ' records</span>');
        el('text', { x: x + bw / 2, y: H + 14, 'class': 'tick', 'text-anchor': 'middle' }, svg).textContent = MON[i][0]; });
      card.appendChild(svg);
      var cap = document.createElement('figcaption'); cap.innerHTML = '<b>' + D.groups[g] + '</b><span>peak in ' + MON[peak] + '</span><em>' + swing.toFixed(1) + '× the quietest month</em>'; card.appendChild(cap); wrap.appendChild(card);
    });
    $('#insMonthSay').innerHTML = '<b>' + best.name + ' swing the most through the year:</b> ' + MON[best.hi] + ' brings ' + best.swing.toFixed(1) + ' times the sightings of ' + MON[best.lo] + '. A site that starts in the busy months should brief its crew first.';
    $('#insMonthTable').innerHTML = table(['Month'].concat(D.groups), MON.map(function (n, i) { return [n].concat(D.months.map(function (m) { return fmt(m[i]); })); }));
  }

  /* 3. distance from forest: one full-width bar per group, six bands from inside the forest to more than 1 km away */
  function forest(D) {
    var F = D.forest, wrap = $('#insForest'), far = [];
    $('#insForestKey').innerHTML = F.labels.map(function (l, i) { return '<span><i class="b' + i + '"></i>' + l + '</span>'; }).join('');
    F.counts.forEach(function (row, g) {
      var tot = row.reduce(function (a, b) { return a + b; }, 0), beyond = (row[4] + row[5]) / tot; far.push({ name: F.groups[g], beyond: beyond, tot: tot });
      var line = document.createElement('div'); line.className = 'ins-bar';
      line.innerHTML = '<b>' + F.groups[g] + '<span>' + fmt(tot) + ' sightings</span></b><div class="ins-track"></div>';
      row.forEach(function (v, i) { if (!v) return; var s = document.createElement('i'); s.className = 'b' + i; s.style.flexGrow = v; if (v / tot >= .07) s.textContent = pct(v / tot);
        hover(s, '<b>' + F.labels[i] + '</b>' + pct(v / tot, 1) + ' of ' + F.groups[g].toLowerCase() + '<span>' + fmt(v) + ' records in the past year</span>'); line.lastChild.appendChild(s); });
      wrap.appendChild(line);
    });
    var all = F.counts.reduce(function (a, r) { return a.map(function (v, i) { return v + r[i]; }); }, [0, 0, 0, 0, 0, 0]), T = all.reduce(function (a, b) { return a + b; }, 0);
    $('#insForestSay').innerHTML = '<b>' + pct(all[0] / T) + ' were logged inside forest, and ' + pct((all[3] + all[4] + all[5]) / T) + ' more than 250 m from any forest.</b> Most are where you would expect, but a large share turn up on ordinary sites away from the tree line. A site does not need to touch forest to meet wildlife.';
    $('#insForestTable').innerHTML = table(['Distance from forest'].concat(F.groups), F.labels.map(function (l, i) { return [l].concat(F.counts.map(function (r) { return fmt(r[i]); })); }));
  }

  /* 4. the record itself: sightings a year, and the people who logged them. Two charts, one axis each. */
  function years(D) {
    var Y = D.years, wrap = $('#insYear');
    [[1, 'Animal sightings logged', 'sightings'], [2, 'People who logged one', 'people']].forEach(function (cfg) {
      var card = document.createElement('figure'); card.className = 'ins-col';
      var n = Y.length, W = 520, H = 190, gap = 8, bw = (W - gap * (n - 1)) / n, max = Math.max.apply(null, Y.map(function (y) { return y[cfg[0]]; }));
      var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + (H + 40), role: 'img', 'aria-label': cfg[1] + ' in Singapore, by year' });
      el('line', { x1: 0, x2: W, y1: H + 20.5, y2: H + 20.5, 'class': 'base' }, svg);
      Y.forEach(function (y, i) { var v = y[cfg[0]], h = Math.max(2, H * v / max), x = i * (bw + gap), top = H + 20 - h, last = i === n - 1;
        var b = el('path', { d: 'M' + x + ' ' + (H + 20) + 'V' + (top + 4) + 'a4 4 0 0 1 4 -4h' + (bw - 8) + 'a4 4 0 0 1 4 4V' + (H + 20) + 'Z', 'class': 'bar' + (last ? ' part' : '') }, svg);
        hover(b, '<b>' + y[0] + (last ? ' so far' : '') + '</b>' + fmt(v) + ' ' + cfg[2]);
        el('text', { x: x + bw / 2, y: H + 35, 'class': 'tick', 'text-anchor': 'middle' }, svg).textContent = "'" + String(y[0]).slice(2);
        if (i === 0 || i === n - 2 || v === max) el('text', { x: x + bw / 2, y: top - 6, 'class': 'val', 'text-anchor': 'middle' }, svg).textContent = v >= 1000 ? (v / 1000).toFixed(v >= 1e4 ? 0 : 1) + 'k' : v; });
      card.appendChild(svg);
      var cap = document.createElement('figcaption'); cap.innerHTML = '<b>' + cfg[1] + '</b><span>each year, Singapore</span>'; card.appendChild(cap); wrap.appendChild(card);
    });
    var a = Y[0], z = Y[Y.length - 2] || Y[Y.length - 1];
    $('#insYearSay').innerHTML = '<b>The record is growing fast:</b> ' + fmt(a[1]) + ' sightings from ' + fmt(a[2]) + ' people in ' + a[0] + ', against ' + fmt(z[1]) + ' from ' + fmt(z[2]) + ' people in ' + z[0] + '. More eyes mean a better map, and people who work outdoors at dawn and after dark see what others miss.';
    $('#insYearTable').innerHTML = table(['Year', 'Sightings', 'People'], Y.map(function (y) { return [y[0], fmt(y[1]), fmt(y[2])]; }));
  }

  fetch('assets/data/insights.json?t=' + Math.floor(Date.now() / 36e5)).then(function (r) { return r.json(); }).then(function (D) {
    clocks(D); months(D); forest(D); years(D);
    var b = $('#insBuilt'); if (b) b.textContent = D.built;
  }).catch(function () { root.insertAdjacentHTML('afterbegin', '<p class="note">The data could not be loaded. Please reload.</p>'); });
})();
