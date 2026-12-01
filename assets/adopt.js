/* Ticket Home (wayhome.html): adoption here is never for keeps. A visitor adopts a kind of animal and gives so
   that its kind can get home: found, mended, set free. They get a certificate and a live page that shows, from
   iNaturalist, how often and where that animal was recorded living free in Singapore this month.
   Prototype: this page takes no money and keeps no list; a certificate is remembered on the visitor's own device. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var grid = $('#adGrid'); if (!grid) return;
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var LIC = { 'cc0': 'CC0', 'cc-by': 'CC BY 4.0' }, F = 'Inter, "Segoe UI", system-ui, sans-serif', INAT = 'https://api.inaturalist.org/v1/observations?place_id=6734&quality_grade=research&captive=false&taxon_name=';
  var items = [], cur = null, amt = 50, mine = []; try { mine = JSON.parse(localStorage.getItem('bevAdopt') || '[]'); } catch (e) { mine = []; }
  var J = function (u) { return fetch(u, { headers: { Accept: 'application/json' } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
  function when(s) { var a = String(s || '').split('-'); return a.length === 3 ? (+a[2]) + ' ' + MON[+a[1] - 1] : ''; }
  var now = new Date(), sg = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000), pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var D1M = sg.getFullYear() + '-' + pad(sg.getMonth() + 1) + '-01', D1Y = sg.getFullYear() + '-01-01';

  function draw() { grid.innerHTML = items.map(function (x, i) { var own = mine.filter(function (m) { return m.id === x.id; })[0];
      return '<button type="button" class="ad-c" data-i="' + i + '" aria-pressed="' + (x === cur) + '"><span style="background-image:url(' + esc(x.large) + ')"></span>' + (own ? '<i>Adopted by ' + esc(own.name) + '</i>' : '') + '<b>' + esc(x.name) + '</b></button>'; }).join(''); board(); }
  /* this month and this year, straight from the record */
  function life(x) { $('#adLive').innerHTML = '<p class="ad-wait">Reading this month’s sightings…</p>';
    var q = INAT + encodeURIComponent(x.sci);
    Promise.all([J(q + '&d1=' + D1M + '&order_by=observed_on&order=desc&per_page=1'), J(q + '&d1=' + D1Y + '&per_page=0')]).then(function (a) { if (cur !== x) return;
      var m = a[0].total_results || 0, y = a[1].total_results || 0, o = (a[0].results || [])[0];
      $('#adLive').innerHTML = '<div><b>' + fmt(m) + '</b><span>times seen living free in Singapore in ' + MON[sg.getMonth()] + '</span></div><div><b>' + fmt(y) + '</b><span>so far in ' + sg.getFullYear() + '</span></div>' +
        (o ? '<p>Last recorded on ' + when(o.observed_on) + (o.place_guess && !o.obscured ? ' at ' + esc(o.place_guess.split(',')[0]) : '') + '.</p>' : '<p>None recorded yet this month. Keep looking.</p>');
    }).catch(function () { if (cur === x) $('#adLive').innerHTML = '<p class="ad-wait">The record is not answering just now. Try again in a minute.</p>'; }); }
  function pick(x) { cur = x; draw();
    $('#adPic').style.backgroundImage = 'url(' + x.large + ')'; $('#adName').textContent = x.name; $('#adSci').textContent = x.sci; $('#adBy').textContent = 'Photo: ' + x.by + ', ' + LIC[x.lic];
    var own = mine.filter(function (m) { return m.id === x.id; })[0]; $('#adOwn').textContent = own ? 'Adopted by ' + own.name + ' on this device. Goal: home.' : ''; $('#adPanel').hidden = false; price(); life(x);
    if (history.replaceState) history.replaceState(null, '', '#a' + x.id); }
  function price() { $('#adAdd').innerHTML = 'Buy the ' + (cur ? esc(cur.name) : 'animal') + ' its ticket home · $' + fmt(amt) + ' <span>›</span>';
    Array.prototype.forEach.call(document.querySelectorAll('#adAmt button'), function (b) { b.setAttribute('aria-pressed', +b.dataset.a === amt); }); pass(); }
  /* the departures board: the same sixteen, read like an airport board. Destination is the kind of place that animal lives in */
  var DEST = { Rep: 'The undergrowth', Ave: 'The canopy', Mam: 'The forest', Amp: 'The pond' }, GATE = { Rep: 'R', Ave: 'B', Mam: 'M', Amp: 'A' };
  function board() { var rows = $('#tkRows'); if (!rows) return; var n = {};
    rows.innerHTML = items.map(function (x, i) { var own = mine.filter(function (m) { return m.id === x.id; })[0], k = GATE[x.g] || 'W'; n[k] = (n[k] || 0) + 1;
      return '<button type="button" class="tk-row' + (x === cur ? ' cur' : '') + '" data-i="' + i + '"><span>WN ' + pad(i + 1) + '</span><span>' + esc(x.name) + '</span><span>' + (DEST[x.g] || 'The wild') + '</span><span>' + k + n[k] + '</span><span class="' + (own ? 'on' : '') + '">' + (own ? 'Boarding · ' + esc(own.name) : 'Needs a sponsor') + '</span></button>'; }).join(''); }
  function clock() { var e = $('#tkClock'); if (!e) return; var t = new Date(Date.now() + (new Date().getTimezoneOffset() + 480) * 60000); e.textContent = pad(t.getHours()) + ':' + pad(t.getMinutes()) + ' SGT'; }
  clock(); setInterval(clock, 30000);
  /* the boarding pass, shown before anything is paid: the same fields the saved picture carries */
  function pass() { if (!$('#tkPass')) return; var x = cur, who = ($('#adWho').value || '').trim();
    $('#tkPh').style.backgroundImage = x ? 'url(' + x.large + ')' : ''; $('#tkName').textContent = x ? x.name : 'Your passenger'; $('#tkTo').textContent = x ? (DEST[x.g] || 'The wild') + ', Singapore' : 'The wild, Singapore';
    $('#tkWho').textContent = who || 'Your name'; $('#tkWho').className = who ? '' : 'dim'; $('#tkAmt').textContent = '$' + fmt(amt); $('#tkDate').textContent = now.toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' }); }
  if ($('#tkRows')) $('#tkRows').addEventListener('click', function (e) { var b = e.target.closest('.tk-row'); if (!b) return; pick(items[+b.dataset.i]); $('#adPanel').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  $('#adWho').addEventListener('input', pass);
  grid.addEventListener('click', function (e) { var b = e.target.closest('.ad-c'); if (!b) return; pick(items[+b.dataset.i]); $('#adPanel').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  $('#adAmt').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { amt = +b.dataset.a; price(); } });

  /* the boarding pass: a one-way ticket home in the animal's name, drawn here; nothing is uploaded */
  function certificate(x, name, a) { var c = document.createElement('canvas'), W = 1800, H = 760, g = c.getContext('2d'), PW = 640, o = { day: 'numeric', month: 'short', year: 'numeric' }; c.width = W; c.height = H;
    function rr(x0, y0, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x0, y0, w, h, r); else g.rect(x0, y0, w, h); }
    function field(lbl, val, x0, y0, maxW, size) { g.fillStyle = '#8a9288'; g.font = '700 20px ' + F; g.fillText(lbl, x0, y0); g.fillStyle = '#0d1711'; var z = size || 46; g.font = '800 ' + z + 'px ' + F; while (g.measureText(val).width > maxW && z > 22) { z -= 2; g.font = '800 ' + z + 'px ' + F; } g.fillText(val, x0, y0 + z + 8); }
    function text() {
      g.fillStyle = '#1d6540'; g.fillRect(PW, 0, W - PW, 96); g.fillStyle = '#ffffff'; g.font = '800 40px ' + F; g.fillText('T I C K E T   H O M E', PW + 50, 62);
      g.textAlign = 'right'; g.font = '700 22px ' + F; g.fillStyle = '#ffcf6b'; g.fillText('O N E   W A Y', W - 50, 60); g.textAlign = 'left';
      field('PASSENGER', x.name, PW + 50, 156, 760, 64); field('FROM', 'Rescue', PW + 50, 300, 300); field('TO', 'The wild, Singapore', PW + 400, 300, 440);
      field('SPONSOR', name, PW + 50, 430, 520); field('ISSUED', now.toLocaleDateString('en-SG', o), PW + 620, 430, 240, 38); field('CLASS', 'Free', PW + 50, 560, 200, 38); field('GIFT TO ACRES', '$' + fmt(a), PW + 300, 560, 240, 38);
      /* the stub and its bars: decoration, not a code that scans */
      g.setLineDash([10, 12]); g.strokeStyle = '#b9b3a0'; g.lineWidth = 3; g.beginPath(); g.moveTo(W - 330, 96); g.lineTo(W - 330, H); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#0d1711'; var bx = W - 290; for (var k = 0; k < 34; k++) { var bw = [3, 6, 2, 8, 4][(k * 7 + x.id) % 5]; g.fillRect(bx, 150, bw, 360); bx += bw + 4; if (bx > W - 60) break; }
      g.fillStyle = '#8a9288'; g.font = '700 18px ' + F; g.fillText('FOUND · MENDED · SET FREE', W - 290, 560);
      g.fillStyle = '#8a9288'; g.font = '500 17px ' + F; g.fillText('A keepsake, not a travel document. Declared by the sponsor. Photo: ' + x.by + ', ' + LIC[x.lic] + '.', PW + 50, H - 62);
      g.fillText('Built Environment Volunteer for ACRES, Singapore’s wildlife rescue charity · prototype demo', PW + 50, H - 34);
      c.toBlob(function (b) { if (!b) return; var u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = 'ticket-home-' + x.id + '.jpg'; document.body.appendChild(l); l.click(); l.parentNode.removeChild(l); }, 'image/jpeg', .92); }
    g.fillStyle = '#0b100d'; g.fillRect(0, 0, W, H); g.save(); rr(0, 0, W, H, 44); g.clip(); g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, W, H); g.fillStyle = '#17211b'; g.fillRect(0, 0, PW, H);
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () { var k = Math.max(PW / im.width, H / im.height), w = im.width * k, hh = im.height * k; g.save(); g.beginPath(); g.rect(0, 0, PW, H); g.clip(); g.drawImage(im, (PW - w) / 2, (H - hh) / 2, w, hh); g.restore(); text(); };
    im.onerror = text; im.src = x.large + '?tk=1'; }
  $('#adAdd').addEventListener('click', function () { var x = cur, a = amt, name = ($('#adWho').value || '').trim(); if (!x) return;
    if (!name) { $('#adErr').textContent = 'Type your name first.'; $('#adWho').focus(); return; } $('#adErr').textContent = '';
    window.BEV_BASKET.add({ id: 'adopt-' + x.id, title: 'Ticket Home · ' + x.name, sub: 'Sponsor ' + name + ' · boarding pass and a live page', amount: a, thumb: x.img,
      get: function () { certificate(x, name, a); mine = mine.filter(function (m) { return m.id !== x.id; }); mine.push({ id: x.id, name: name }); try { localStorage.setItem('bevAdopt', JSON.stringify(mine)); } catch (e) {} draw(); if (cur === x) $('#adOwn').textContent = 'Adopted by ' + name + ' on this device. Goal: home.'; } }); });

  fetch('assets/data/shop.json?t=' + Math.floor(Date.now() / 36e5)).then(function (r) { return r.json(); }).then(function (d) {
    var seen = {}; items = d.items.filter(function (x) { if (seen[x.sci]) return false; seen[x.sci] = 1; return true; }).slice(0, 16); draw(); price();
    var id = +(location.hash.match(/^#a(\d+)/) || [])[1], x = items.filter(function (i) { return i.id === id; })[0]; if (x) pick(x);
  }).catch(function () { grid.innerHTML = '<p>The animals could not be loaded. Please reload.</p>'; });
})();
