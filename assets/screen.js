/* "Not an ad" (screen.html): a loop for a mall, lobby or lift screen. Instead of an advertisement it shows the wild animals
   recorded in the square kilometre around the screen: real, freely licensed photographs from iNaturalist, each credited.
   Open it as screen.html?sq=K27 (a square's code from square.html) and, if wanted, &by=Name of the host.
   Prototype: nothing is stored or sent to this site. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var LIC = { 'cc0': 'CC0', 'cc-by': 'CC BY' }, OPTOUT = window.BEV_OPTOUT || [];
  var qs = function (k) { var m = location.search.match(new RegExp('[?&]' + k + '=([^&]*)')); return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : ''; };
  var CODE = (qs('sq') || location.hash.slice(1)).toUpperCase().replace(/[^A-Z0-9]/g, ''), BY = qs('by').slice(0, 48), SHOT = /[?&]shot/.test(location.search);
  var J = function (u) { return fetch(u, { headers: { Accept: 'application/json' } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
  function fail(t) { $('#scMsg').innerHTML = t + '<br><br><a href="square.html">Pick a square ›</a>'; }
  function when(s) { var a = String(s || '').split('-'); return a.length === 3 ? (+a[2]) + ' ' + MON[+a[1] - 1] + ' ' + a[0] : ''; }
  function code(D, r, c) { var n = c, s = ''; do { s = String.fromCharCode(65 + n % 26) + s; n = Math.floor(n / 26) - 1; } while (n >= 0); return s + (D.rows - r); }
  $('#scBack').href = 'square.html' + (CODE ? '#' + CODE : '');
  if (!CODE) { fail('This loop needs a square.'); return; }

  J('assets/data/squares.json?t=' + Math.floor(Date.now() / 36e5)).then(function (D) {
    var cell = D.cells.filter(function (x) { return code(D, x[0], x[1]) === CODE; })[0];
    if (!cell) { fail('Square ' + esc(CODE) + ' has no animals on record yet.'); return; }
    var b = [D.lng0 + cell[1] * D.dlng, D.lat0 + cell[0] * D.dlat, D.lng0 + (cell[1] + 1) * D.dlng, D.lat0 + (cell[0] + 1) * D.dlat];
    var place = J('https://nominatim.openstreetmap.org/reverse?format=json&zoom=16&lat=' + ((b[1] + b[3]) / 2).toFixed(4) + '&lon=' + ((b[0] + b[2]) / 2).toFixed(4))
      .then(function (r) { var a = r.address || {}; return a.neighbourhood || a.suburb || a.quarter || a.residential || a.road || a.city_district || a.town || 'here'; }, function () { return 'here'; });
    var obs = J('https://api.inaturalist.org/v1/observations?place_id=6734&swlng=' + b[0].toFixed(5) + '&swlat=' + b[1].toFixed(5) + '&nelng=' + b[2].toFixed(5) + '&nelat=' + b[3].toFixed(5) +
      '&quality_grade=research&captive=false&iconic_taxa=Mammalia,Aves,Reptilia,Amphibia&photo_license=cc0,cc-by&order_by=votes&order=desc&per_page=80');
    return Promise.all([place, obs]).then(function (a) {
      var seen = {}, pics = [];
      (a[1].results || []).forEach(function (o) { var t = o.taxon || {}, p = (o.photos || [])[0], u = o.user || {}, d = (p && p.original_dimensions) || {};
        if (pics.length >= 8 || !p || !LIC[p.license_code] || seen[t.id] || OPTOUT.indexOf(u.login) >= 0 || /domestic|feral/i.test(t.preferred_common_name || '') || (d.width || 0) < 1000) return;
        seen[t.id] = 1; pics.push({ name: t.preferred_common_name || t.name, date: o.observed_on, by: u.name || u.login, lic: p.license_code, url: p.url.replace('square', 'large') }); });
      if (pics.length < 2) { fail('Square ' + esc(CODE) + ' has too few freely licensed photographs for a loop yet.'); return; }
      run(a[0], cell, pics);
    });
  }).catch(function () { fail('The loop could not be loaded just now.'); });

  function run(place, cell, pics) {
    var where = place === 'here' ? 'this neighbourhood' : place, slides = [];
    $('#scWhere').textContent = '· wild neighbours of ' + (place === 'here' ? 'this square' : place);
    slides.push({ t: 5, h: '<p class="big">Not an <em>ad.</em></p><p class="mid">You have seen enough of those today.</p>' });
    slides.push({ t: 6.5, h: '<p class="big">Meet the <em>neighbours.</em></p><p class="mid">' + fmt(cell[2]) + ' kinds of wild animal are on record in the square kilometre around this screen.</p>' });
    pics.forEach(function (p) { slides.push({ t: 7, pic: p.url, h: '<p class="nm">' + esc(p.name) + '</p><p class="mt">Seen around ' + esc(where) + (p.date ? ' on ' + when(p.date) : '') + '</p><p class="cr">Photo: ' + esc(p.by) + ', ' + LIC[p.lic] + ' · iNaturalist</p>' }); });
    slides.push({ t: 9, h: '<p class="big">Make <em>room.</em></p><p class="mid">They live here too. ' + (BY ? esc(BY) + ' gave this screen to its wild neighbours.' : 'This screen was given to its wild neighbours.') + '</p><div class="hot">Found a wild animal hurt? Do not touch it. Call<b>ACRES 9783 7782</b></div>' });
    var host = $('#scr'), dots = $('#scDots'), els = [], i = -1;
    slides.forEach(function (s) { var e = document.createElement('div'); e.className = 'sl' + (s.pic ? ' pic' : '');
      e.innerHTML = (s.pic ? '<div class="ph" style="background-image:url(' + esc(s.pic) + ')"></div><div class="sh"></div>' : '') + s.h; host.appendChild(e); els.push(e); dots.appendChild(document.createElement('i')); });
    pics.forEach(function (p) { var im = new Image(); im.src = p.url; });
    $('#scMsg').hidden = true; $('#scMsg').style.display = 'none';
    function next() { if (i >= 0) els[i].classList.remove('on'); i = (i + 1) % slides.length;
      els[i].classList.add('on');
      Array.prototype.forEach.call(dots.children, function (d, k) { d.className = k < i ? 'done' : k === i ? 'now' : ''; d.style.setProperty('--t', slides[i].t + 's'); });
      if (!SHOT) setTimeout(next, slides[i].t * 1000); }
    var start = +qs('slide') || 0; i = start - 1; next();
    host.addEventListener('click', function () { var d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen().catch(function () {}); else if (document.exitFullscreen) document.exitFullscreen(); });
  }
})();
