/* Adopt a wild neighbour (adopt.html): pick a kind of animal, follow it for a year. The adopter gets a certificate now and
   a live page that shows, from iNaturalist, how often and where that animal was recorded in Singapore this month.
   Adopting a kind of animal, not one named individual: stories of single rescued animals could only come from ACRES.
   Prototype: this page takes no money and keeps no list; an adoption is remembered on the visitor's own device. */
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
      return '<button type="button" class="ad-c" data-i="' + i + '" aria-pressed="' + (x === cur) + '"><span style="background-image:url(' + esc(x.large) + ')"></span>' + (own ? '<i>Adopted by ' + esc(own.name) + '</i>' : '') + '<b>' + esc(x.name) + '</b></button>'; }).join(''); }
  /* this month and this year, straight from the record */
  function life(x) { $('#adLive').innerHTML = '<p class="ad-wait">Reading this month’s sightings…</p>';
    var q = INAT + encodeURIComponent(x.sci);
    Promise.all([J(q + '&d1=' + D1M + '&order_by=observed_on&order=desc&per_page=1'), J(q + '&d1=' + D1Y + '&per_page=0')]).then(function (a) { if (cur !== x) return;
      var m = a[0].total_results || 0, y = a[1].total_results || 0, o = (a[0].results || [])[0];
      $('#adLive').innerHTML = '<div><b>' + fmt(m) + '</b><span>verified sightings in Singapore in ' + MON[sg.getMonth()] + '</span></div><div><b>' + fmt(y) + '</b><span>so far in ' + sg.getFullYear() + '</span></div>' +
        (o ? '<p>Last recorded on ' + when(o.observed_on) + (o.place_guess && !o.obscured ? ' at ' + esc(o.place_guess.split(',')[0]) : '') + '.</p>' : '<p>None recorded yet this month. Keep looking.</p>');
    }).catch(function () { if (cur === x) $('#adLive').innerHTML = '<p class="ad-wait">The record is not answering just now. Try again in a minute.</p>'; }); }
  function pick(x) { cur = x; draw();
    $('#adPic').style.backgroundImage = 'url(' + x.large + ')'; $('#adName').textContent = x.name; $('#adSci').textContent = x.sci; $('#adBy').textContent = 'Photo: ' + x.by + ', ' + LIC[x.lic];
    var own = mine.filter(function (m) { return m.id === x.id; })[0]; $('#adOwn').textContent = own ? 'Adopted by ' + own.name + ' on this device.' : ''; $('#adPanel').hidden = false; price(); life(x);
    if (history.replaceState) history.replaceState(null, '', '#a' + x.id); }
  function price() { $('#adAdd').innerHTML = 'Adopt the ' + (cur ? esc(cur.name) : 'animal') + ' · $' + fmt(amt) + ' a year <span>›</span>';
    Array.prototype.forEach.call(document.querySelectorAll('#adAmt button'), function (b) { b.setAttribute('aria-pressed', +b.dataset.a === amt); }); }
  grid.addEventListener('click', function (e) { var b = e.target.closest('.ad-c'); if (!b) return; pick(items[+b.dataset.i]); $('#adPanel').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  $('#adAmt').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { amt = +b.dataset.a; price(); } });

  /* the certificate: the photograph, with a small band of words */
  function certificate(x, name, a) { var c = document.createElement('canvas'), W = 1600, H = 1000, g = c.getContext('2d'); c.width = W; c.height = H;
    function text() { var gr = g.createLinearGradient(0, H - 320, 0, H); gr.addColorStop(0, 'rgba(8,13,10,0)'); gr.addColorStop(.45, 'rgba(8,13,10,.74)'); gr.addColorStop(1, 'rgba(8,13,10,.95)'); g.fillStyle = gr; g.fillRect(0, H - 320, W, 320);
      g.fillStyle = '#ffcf6b'; g.font = '700 18px ' + F; g.fillText('C E R T I F I C A T E   O F   A D O P T I O N', 56, H - 158);
      g.fillStyle = '#ffffff'; var size = 40, line = name + ' adopted the ' + x.name + 's of Singapore.'; g.font = '700 ' + size + 'px ' + F; while (g.measureText(line).width > W - 112 && size > 22) { size -= 2; g.font = '700 ' + size + 'px ' + F; } g.fillText(line, 56, H - 106);
      var o = { day: 'numeric', month: 'long', year: 'numeric' }, end = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate() - 1);
      g.fillStyle = 'rgba(255,255,255,.82)'; g.font = '500 19px ' + F; g.fillText(now.toLocaleDateString('en-SG', o) + ' to ' + end.toLocaleDateString('en-SG', o) + ' · $' + fmt(a) + ' to ACRES, Singapore’s wildlife rescue charity', 56, H - 68);
      g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '500 15px ' + F; g.fillText('Photograph by ' + x.by + ', ' + LIC[x.lic] + ' · declared by the giver · Built Environment Volunteer for ACRES · prototype demo', 56, H - 36);
      c.toBlob(function (b) { if (!b) return; var u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = 'adoption-' + x.id + '.jpg'; document.body.appendChild(l); l.click(); l.parentNode.removeChild(l); }, 'image/jpeg', .9); }
    g.fillStyle = '#0d1711'; g.fillRect(0, 0, W, H); var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () { var s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s; g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); text(); }; im.onerror = text; im.src = x.orig + '?ad=1'; }
  $('#adAdd').addEventListener('click', function () { var x = cur, a = amt, name = ($('#adWho').value || '').trim(); if (!x) return;
    if (!name) { $('#adErr').textContent = 'Type the adopter’s name first.'; $('#adWho').focus(); return; } $('#adErr').textContent = '';
    window.BEV_BASKET.add({ id: 'adopt-' + x.id, title: 'Adoption · ' + x.name, sub: 'One year, for ' + name + ' · certificate and a live page', amount: a, thumb: x.img,
      get: function () { certificate(x, name, a); mine = mine.filter(function (m) { return m.id !== x.id; }); mine.push({ id: x.id, name: name }); try { localStorage.setItem('bevAdopt', JSON.stringify(mine)); } catch (e) {} draw(); if (cur === x) $('#adOwn').textContent = 'Adopted by ' + name + ' on this device.'; } }); });

  fetch('assets/data/shop.json?t=' + Math.floor(Date.now() / 36e5)).then(function (r) { return r.json(); }).then(function (d) {
    var seen = {}; items = d.items.filter(function (x) { if (seen[x.sci]) return false; seen[x.sci] = 1; return true; }).slice(0, 16); draw(); price();
    var id = +(location.hash.match(/^#a(\d+)/) || [])[1], x = items.filter(function (i) { return i.id === id; })[0]; if (x) pick(x);
  }).catch(function () { grid.innerHTML = '<p>The animals could not be loaded. Please reload.</p>'; });
})();
