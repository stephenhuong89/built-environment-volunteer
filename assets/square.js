/* My grandfather's square (square.html): Singapore cut into one-kilometre squares, each raised by the number of kinds of wild animal
   recorded there (assets/data/squares.json, build_squares.py). A visitor finds their square, sees who lives in it, and sponsors
   it for a year through the basket, which hands off to ACRES on Giving.sg. Prototype: this page takes no money and keeps no
   register; a sponsored square is remembered only on the visitor's own device. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var box = $('#sq'); if (!box) return;
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var INAT = 'https://api.inaturalist.org/v1/', OSM = 'https://nominatim.openstreetmap.org/';
  var ESRI = 'https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?f=json&countryCode=SGP&maxLocations=1&SingleLine=';
  var LIC = { 'cc0': 'CC0', 'cc-by': 'CC BY' }, OPTOUT = window.BEV_OPTOUT || [];
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, SHOT = document.documentElement.classList.contains('shot');
  var F = 'Inter, "Segoe UI", system-ui, sans-serif', PRICE = { home: 100, site: 1000, mall: 5000 }, KIND = { home: 'Home square', site: 'Site square', mall: 'Mall square' };
  var D = null, BY = {}, map = null, ready = false, cur = null, tier = 'home', spin = true, mine = [];
  var J = function (u) { return fetch(u, { headers: { Accept: 'application/json' } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
  function say(t, bad) { var e = $('#sqSay'); e.textContent = t; e.className = 'wn-say' + (bad ? ' bad' : ''); }
  try { mine = JSON.parse(localStorage.getItem('bevSquares') || '[]'); } catch (e) { mine = []; }

  /* ── the grid ── */
  function code(r, c) { var n = c, s = ''; do { s = String.fromCharCode(65 + n % 26) + s; n = Math.floor(n / 26) - 1; } while (n >= 0); return s + (D.rows - r); }
  function bounds(r, c) { return [D.lng0 + c * D.dlng, D.lat0 + r * D.dlat, D.lng0 + (c + 1) * D.dlng, D.lat0 + (r + 1) * D.dlat]; }
  function centre(q) { var b = bounds(q.r, q.c); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }
  function poly(r, c) { var b = bounds(r, c), g = 0.00028; return [[[b[0] + g, b[1] + g], [b[2] - g, b[1] + g], [b[2] - g, b[3] - g], [b[0] + g, b[3] - g], [b[0] + g, b[1] + g]]]; }
  function at(lat, lng) { var r = Math.floor((lat - D.lat0) / D.dlat), c = Math.floor((lng - D.lng0) / D.dlng); if (r < 0 || c < 0 || r >= D.rows || c >= D.cols) return null;
    return BY[r + '_' + c] || { r: r, c: c, n: 0, s: 0, g: [0, 0, 0, 0], top: [], code: code(r, c), pct: 0, empty: true }; }
  function feature(q, extra) { var p = { code: q.code, n: q.n, s: q.s }; if (extra) for (var k in extra) p[k] = extra[k]; return { type: 'Feature', properties: p, geometry: { type: 'Polygon', coordinates: poly(q.r, q.c) } }; }
  var HEIGHT = ['*', ['max', ['get', 'n'], 4], 5];

  /* the opening screen can be taller than the window: keep the map's centre inside the part that is on screen */
  function extra() { return Math.max(0, $('#sqMap').clientHeight - innerHeight); }
  function initMap() {
    var IMG = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
    map = new maplibregl.Map({ container: 'sqMap', attributionControl: false, center: [103.82, 1.335], zoom: innerWidth > 1000 ? 10.7 : 9.6, pitch: 55, bearing: -18, maxPitch: 70, minZoom: 9, maxZoom: 16,
      cooperativeGestures: true, dragRotate: true,
      style: { version: 8, sources: { sat: { type: 'raster', tiles: [IMG + 'World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 18 }, place: { type: 'raster', tiles: [IMG + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 18 } },
        layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#05090a' } }, { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-brightness-max': 0.42, 'raster-saturation': -0.75, 'raster-contrast': 0.14 } }] } });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
    map.setPadding({ left: innerWidth > 1000 ? innerWidth * 0.3 : 0, right: 0, top: 0, bottom: extra() });
    map.on('load', function () {
      map.addSource('sq', { type: 'geojson', data: { type: 'FeatureCollection', features: D.list.map(function (q) { return feature(q); }) } });
      map.addSource('sel', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addSource('mine', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'sq', type: 'fill-extrusion', source: 'sq', paint: { 'fill-extrusion-height': HEIGHT, 'fill-extrusion-opacity': 0.86,
        'fill-extrusion-color': ['interpolate', ['linear'], ['get', 'n'], 1, '#14382a', 30, '#1d6540', 80, '#5fa04e', 140, '#c9bd4e', 200, '#ffcf6b', 280, '#fff1c4'] } });
      map.addLayer({ id: 'mine', type: 'fill-extrusion', source: 'mine', paint: { 'fill-extrusion-height': ['+', HEIGHT, 60], 'fill-extrusion-color': '#e2574c', 'fill-extrusion-opacity': 0.95 } });
      map.addLayer({ id: 'sel', type: 'fill-extrusion', source: 'sel', paint: { 'fill-extrusion-height': ['+', HEIGHT, 120], 'fill-extrusion-color': '#ffffff', 'fill-extrusion-opacity': 0.96 } });
      map.addLayer({ id: 'place', type: 'raster', source: 'place', minzoom: 12, paint: { 'raster-opacity': 0.9 } });
      ready = true; flags();
      var tip = $('#sqTip');
      map.on('mousemove', 'sq', function (e) { var p = e.features[0].properties; map.getCanvas().style.cursor = 'pointer';
        tip.hidden = false; tip.style.left = e.point.x + 14 + 'px'; tip.style.top = e.point.y + 14 + 'px'; tip.innerHTML = '<b>Square ' + esc(p.code) + '</b>' + fmt(p.n) + ' kinds · ' + fmt(p.s) + ' sightings'; });
      map.on('mouseleave', 'sq', function () { map.getCanvas().style.cursor = ''; tip.hidden = true; });
      map.on('click', function (e) { var f = map.queryRenderedFeatures(e.point, { layers: ['sq'] })[0], q = f ? D.byCode[f.properties.code] : at(e.lngLat.lat, e.lngLat.lng); if (q) pick(q); });
      map.on('dragstart', function () { spin = false; });
      if (!RM && !SHOT) (function drift() { if (spin && !document.hidden) map.setBearing(map.getBearing() + 0.025); requestAnimationFrame(drift); })();
      var h = (location.hash.match(/^#([A-Z]{1,2}\d{1,2})$/) || [])[1], a = (location.search.match(/[?&]sq=([A-Z]{1,2}\d{1,2})/) || [])[1];
      if ((h || a) && D.byCode[h || a]) setTimeout(function () { pick(D.byCode[h || a]); }, SHOT ? 300 : 1400);
    });
  }
  function flags() { if (!ready) return; map.getSource('mine').setData({ type: 'FeatureCollection', features: mine.map(function (m) { var q = D.byCode[m.code]; return q ? feature(q) : null; }).filter(Boolean) });
    var el = $('#sqMine'); if (!el) return; el.hidden = !mine.length;
    el.innerHTML = mine.length ? '<b>Your squares on this device</b>' + mine.map(function (m) { return '<button type="button" data-code="' + esc(m.code) + '">' + esc(m.code) + ' · ' + esc(m.name) + '</button>'; }).join('') : ''; }

  /* ── one square ── */
  function nameOf(a) { return a.neighbourhood || a.suburb || a.quarter || a.residential || a.road || a.city_district || a.town || ''; }
  function pick(q, label) {
    if (!label && SL.names[q.code]) label = SL.names[q.code][0];
    cur = q; spin = false; box.classList.add('picked');
    var c = centre(q);
    if (ready) { map.getSource('sel').setData({ type: 'FeatureCollection', features: [feature(q)] });
      map.flyTo({ center: c, zoom: 13.4, pitch: 62, bearing: map.getBearing() + 24, duration: RM || SHOT ? 0 : 2400, essential: true, padding: innerWidth > 1000 ? { left: innerWidth * 0.34, right: 430, top: 80, bottom: extra() } : { top: 0, bottom: extra() + innerHeight * 0.3, left: 0, right: 0 } }); }
    $('#sqCard').hidden = false; $('#sqCode').textContent = 'Square ' + q.code; $('#sqPlace').textContent = label || '…';
    $('#sqKinds').textContent = fmt(q.n); $('#sqSeen').textContent = fmt(q.s);
    var max = Math.max.apply(null, q.g.concat([1]));
    $('#sqBars').innerHTML = [['Birds', q.g[1]], ['Reptiles', q.g[2]], ['Mammals', q.g[0]], ['Frogs', q.g[3]]].map(function (x) { return '<div><span>' + x[0] + '</span><i><u style="width:' + Math.round(x[1] / max * 100) + '%"></u></i><b>' + fmt(x[1]) + '</b></div>'; }).join('');
    $('#sqRank').textContent = q.empty ? 'Nothing has been recorded here yet. A quiet square may simply be one nobody has looked at.' : q.pct >= 50 ? 'More kinds recorded than ' + q.pct + '% of Singapore’s squares.' : 'Most recorded here: ' + q.top.join(', ') + '.';
    /* the valuation: the square read like a property listing. Every figure is the square's own count; the grade is its rank among all squares */
    var top = Math.max(1, 100 - q.pct), grade = q.empty ? 'Undiscovered' : q.pct >= 95 ? 'Good Class Square' : q.pct >= 75 ? 'Prime district' : q.pct >= 40 ? 'Heartland favourite' : 'Up-and-coming',
      nb = [['N', 1, 0], ['E', 0, 1], ['S', -1, 0], ['W', 0, -1]].map(function (d) { var x = BY[(q.r + d[1]) + '_' + (q.c + d[2])]; return d[0] + ' ' + (x ? fmt(x.n) : '0'); }).join(' · ');
    $('#sqVal').innerHTML = '<div class="sq-val-h"><span>Valuation report</span><b class="g' + (q.empty ? 0 : q.pct >= 95 ? 4 : q.pct >= 75 ? 3 : q.pct >= 40 ? 2 : 1) + '">' + grade + '</b></div><dl>' +
      '<div><dt>Ranking</dt><dd>' + (q.empty ? 'Unranked' : 'Top ' + top + '% of ' + fmt(D.list.length) + ' squares') + '</dd></div>' +
      '<div><dt>Wildlife yield</dt><dd>' + fmt(q.n) + ' kinds per km²</dd></div>' +
      '<div><dt>Comparables</dt><dd>' + nb + '</dd></div>' +
      '<div><dt>Tenure</dt><dd>1 year, renewable</dd></div>' +
      '<div><dt>Freehold</dt><dd>Stays with the animals</dd></div></dl>' +
      '<p>' + (q.empty ? 'Agent’s note: nobody has viewed this one yet. First mover gets the bragging rights.' : q.pct >= 75 ? 'Agent’s note: location, location, location. Here that means water, old trees and quiet.' : 'Agent’s note: undervalued. One patient neighbour with a camera could move this square up the table.') + '</p>';
    var own = mine.filter(function (m) { return m.code === q.code; })[0];
    $('#sqState').textContent = own ? 'Sponsored by ' + own.name + ' (on this device)' : 'Not yet sponsored'; $('#sqState').className = 'sq-state' + (own ? ' on' : '');
    $('#sqPics').innerHTML = ''; q.pics = null; price();
    if (!label) J(OSM + 'reverse?format=json&zoom=16&lat=' + c[1].toFixed(4) + '&lon=' + c[0].toFixed(4)).then(function (r) { if (cur !== q) return; var ad = r.address || {}; q.place = (ad.country_code || 'sg') === 'sg' ? (nameOf(ad) || 'Singapore') : 'Singapore’s edge'; $('#sqPlace').textContent = q.place; }).catch(function () { if (cur === q) { q.place = 'Singapore'; $('#sqPlace').textContent = q.place; } });
    else q.place = label;
    if (!q.empty) photos(q);
    if (history.replaceState) history.replaceState(null, '', '#' + q.code);
    if (innerWidth <= 1000) $('#sqCard').scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
  }
  /* three real, freely licensed photographs taken inside this square, one per kind of animal */
  function photos(q) {
    var b = bounds(q.r, q.c);
    J(INAT + 'observations?place_id=6734&swlng=' + b[0].toFixed(5) + '&swlat=' + b[1].toFixed(5) + '&nelng=' + b[2].toFixed(5) + '&nelat=' + b[3].toFixed(5) + '&quality_grade=research&captive=false&iconic_taxa=Mammalia,Aves,Reptilia,Amphibia&photo_license=cc0,cc-by&order_by=votes&order=desc&per_page=40').then(function (d) {
      var seen = {}, out = [];
      (d.results || []).forEach(function (o) { var t = o.taxon || {}, p = (o.photos || [])[0], u = o.user || {};
        if (out.length >= 3 || !p || !LIC[p.license_code] || seen[t.id] || OPTOUT.indexOf(u.login) >= 0 || /domestic/i.test(t.preferred_common_name || '')) return;
        seen[t.id] = 1; out.push({ id: o.id, name: t.preferred_common_name || t.name, by: u.name || u.login, lic: p.license_code, url: p.url.replace('square', 'medium') }); });
      q.pics = out; if (cur !== q) return;
      $('#sqPics').innerHTML = out.map(function (p) { return '<a href="https://www.inaturalist.org/observations/' + p.id + '" target="_blank" rel="noopener" style="background-image:url(' + esc(p.url) + ')"><span><b>' + esc(p.name) + '</b>' + esc(p.by) + ', ' + LIC[p.lic] + '</span></a>'; }).join('');
    }).catch(function () {});
  }
  function price() { $('#sqAdd').innerHTML = 'Sponsor this square · $' + fmt(PRICE[tier]) + ' a year <span>›</span>';
    Array.prototype.forEach.call(document.querySelectorAll('#sqTier button'), function (b) { b.setAttribute('aria-pressed', b.dataset.t === tier); });
    $('#sqNameLbl').textContent = tier === 'site' ? 'Your firm’s name, for the square' : tier === 'mall' ? 'Your mall’s name, for the square and the screen' : 'Name for the square: yours or your family’s'; loop(); }
  function loop() { if (!cur) return; var n = ($('#sqName').value || '').trim(); $('#sqLoop').href = 'screen.html?sq=' + cur.code + (tier === 'mall' && n ? '&by=' + encodeURIComponent(n) : ''); $('#sqLoop').hidden = !!cur.empty; }
  $('#sqName').addEventListener('input', loop);

  /* ── the certificate: drawn here, nothing uploaded ── */
  function load(url) { return new Promise(function (ok) { var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = url + '?sq=1'; }); }
  function fit(g, text, x, y, maxW, size, weight) { g.font = weight + ' ' + size + 'px ' + F; while (g.measureText(text).width > maxW && size > 20) { size -= 2; g.font = weight + ' ' + size + 'px ' + F; } g.fillText(text, x, y); }
  function deed(q, name, t) {
    var W = 1800, H = 1200, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
    var gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#0b2a1d'); gr.addColorStop(1, '#16503a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffcf6b'; g.font = '700 30px ' + F; g.fillText('G U A R D I A N   O F   S Q U A R E   ' + q.code.split('').join(' '), 90, 150);
    g.fillStyle = '#ffffff'; fit(g, name, 90, 290, 1000, 120, 800);
    g.fillStyle = '#cfe89a'; fit(g, 'One square kilometre of ' + (q.place || 'Singapore'), 90, 372, 1000, 54, 700);
    g.fillStyle = '#ffffff'; g.font = '500 38px ' + F;
    g.fillText(fmt(q.n) + ' kinds of wild bird, mammal, reptile and frog recorded here', 90, 470);
    g.fillStyle = 'rgba(255,255,255,.72)'; g.font = '500 32px ' + F; g.fillText(fmt(q.s) + ' verified sightings by members of the public', 90, 520);
    var now = new Date(), end = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate() - 1), o = { day: 'numeric', month: 'long', year: 'numeric' };
    g.fillText(KIND[t] + ' · ' + now.toLocaleDateString('en-SG', o) + ' to ' + end.toLocaleDateString('en-SG', o), 90, 570);
    /* the island, one mark per square, this one lit */
    var s = 12, x0 = W - 90 - D.cols * s, y0 = 110;
    D.list.forEach(function (k) { g.fillStyle = k.n > 140 ? '#ffcf6b' : k.n > 60 ? '#6fae4f' : '#1f6b45'; g.globalAlpha = 0.9; g.fillRect(x0 + k.c * s, y0 + (D.rows - 1 - k.r) * s, s - 2, s - 2); });
    g.globalAlpha = 1; g.fillStyle = '#ffffff'; g.fillRect(x0 + q.c * s - 4, y0 + (D.rows - 1 - q.r) * s - 4, s + 6, s + 6);
    g.strokeStyle = '#e2574c'; g.lineWidth = 4; g.strokeRect(x0 + q.c * s - 9, y0 + (D.rows - 1 - q.r) * s - 9, s + 16, s + 16);
    var pics = (q.pics || []).slice(0, 3);
    return Promise.all(pics.map(function (p) { return load(p.url); })).then(function (ims) {
      var tw = 380, y = 660;
      pics.forEach(function (p, i) { var x = 90 + i * (tw + 30), im = ims[i]; g.fillStyle = '#17362a'; g.fillRect(x, y, tw, tw);
        if (im) { var k = Math.max(tw / im.width, tw / im.height), sw = tw / k; g.drawImage(im, (im.width - sw) / 2, (im.height - sw) * 0.4, sw, sw, x, y, tw, tw); }
        g.fillStyle = '#ffffff'; fit(g, p.name, x, y + tw + 40, tw, 28, 700); g.fillStyle = 'rgba(255,255,255,.62)'; fit(g, 'Photo: ' + p.by + ', ' + LIC[p.lic], x, y + tw + 72, tw, 20, 500); });
      g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '500 26px ' + F;
      ['A sponsorship, not ownership: the square stays', 'everyone’s, and the animals stay wild.', 'Every dollar goes to ACRES, Singapore’s', 'wildlife rescue charity.'].forEach(function (l, i) { g.fillText(l, 1330, 700 + i * 38); });
      g.fillStyle = 'rgba(255,255,255,.5)'; g.font = '500 20px ' + F;
      g.fillText('Declared by the giver · counts from iNaturalist · Built Environment Volunteer for ACRES · prototype demo', 90, H - 44);
      return new Promise(function (ok) { c.toBlob(function (b) { ok(b ? URL.createObjectURL(b) : ''); }, 'image/jpeg', .9); });
    });
  }
  function save(url, file) { if (!url) return; var l = document.createElement('a'); l.href = url; l.download = file; document.body.appendChild(l); l.click(); l.parentNode.removeChild(l); }

  /* ── finding a place ── */
  function inSG(lat, lng) { return lat > 1.15 && lat < 1.49 && lng > 103.59 && lng < 104.06; }
  function go(lat, lng, label) { if (!inSG(lat, lng)) { say('That spot is outside Singapore.', true); return; } var q = at(lat, lng); if (!q) { say('That spot is off the map.', true); return; } say('Square ' + q.code + '. This one is yours to sponsor.'); pick(q, label); }
  function esri(q) { return J(ESRI + encodeURIComponent(q)).then(function (d) { var c = (d.candidates || [])[0]; if (!c || c.score < 80) throw new Error('none'); return { lat: c.location.y, lng: c.location.x }; }); }
  function notFound() { say('That place was not found. Try a postal code, a road name or an estate.', true); }
  $('#sqFind').addEventListener('submit', function (e) { e.preventDefault(); var q = $('#sqQ').value.trim(); if (!q || !D) return; say('Finding your square…');
    var pc = (q.replace(/singapore|\s/gi, '').match(/^s?(\d{6})$/i) || [])[1];
    if (pc) { esri(pc).then(function (p) { go(p.lat, p.lng); }, notFound); return; }
    J(OSM + 'search?format=json&limit=1&countrycodes=sg&q=' + encodeURIComponent(q)).then(function (r) { if (!r.length) throw new Error('none'); go(+r[0].lat, +r[0].lon); })
      .catch(function () { return esri(q).then(function (p) { go(p.lat, p.lng); }, notFound); }); });
  $('#sqHere').addEventListener('click', function () { if (!navigator.geolocation) { say('This device will not share its location. Type a place instead.', true); return; } say('Finding where you are…');
    navigator.geolocation.getCurrentPosition(function (p) { go(p.coords.latitude, p.coords.longitude); }, function () { say('Location was not shared. Type a place instead.', true); }, { timeout: 10000, maximumAge: 600000 }); });
  $('#sqTier').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { tier = b.dataset.t; price(); } });
  $('#sqAdd').addEventListener('click', function () { var q = cur; if (!q) return; var name = ($('#sqName').value || '').trim(), t = tier;
    if (!name) { $('#sqErr').textContent = 'Give the square a name first.'; $('#sqName').focus(); return; } $('#sqErr').textContent = '';
    var file = deed(q, name, t);
    window.BEV_BASKET.add({ id: 'square-' + q.code, title: 'Square ' + q.code + ' · ' + name, sub: KIND[t] + ', one year · ' + (q.place || 'Singapore') + ' · ' + fmt(q.n) + ' kinds recorded', amount: PRICE[t],
      thumb: (q.pics && q.pics[0] && q.pics[0].url) || 'assets/img/mark-96.png',
      get: function () { file.then(function (u) { save(u, 'square-' + q.code + '.jpg'); });
        mine = mine.filter(function (m) { return m.code !== q.code; }); mine.push({ code: q.code, name: name, tier: t }); try { localStorage.setItem('bevSquares', JSON.stringify(mine)); } catch (e) {}
        flags(); if (cur === q) { $('#sqState').textContent = 'Sponsored by ' + name + ' (on this device)'; $('#sqState').className = 'sq-state on'; } } }); });
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-code]'); if (!b || !D || !D.byCode[b.dataset.code]) return; $('#top').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); pick(D.byCode[b.dataset.code]); });

  /* ── the listings: the squares read like a property portal. Names come from a small file built from OpenStreetMap; every figure is the square's own count ── */
  var SL = { g: 'all', a: 'all', sort: 'yield', n: 12, names: {} };
  function grade(q) { return q.empty || !q.n ? 0 : q.pct >= 95 ? 4 : q.pct >= 75 ? 3 : q.pct >= 40 ? 2 : 1; }
  function district(q) { var c = centre(q); return c[1] >= 1.40 ? 'North' : c[0] >= 103.90 ? 'East' : c[0] < 103.75 ? 'West' : 'Central'; }
  function listing(q) { var nm = SL.names[q.code] || ['Square ' + q.code, '', ''], b = bounds(q.r, q.c), gr = grade(q), own = mine.filter(function (m) { return m.code === q.code; })[0],
      G = ['Unviewed', 'Fixer-upper', 'Heartland favourite', 'Prime district', 'Good Class Square'][gr], per = q.n ? '$' + (PRICE.home / q.n).toFixed(2) + ' per kind' : 'no kinds yet',
      pic = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=' + b.map(function (v) { return v.toFixed(5); }).join(',') + '&bboxSR=4326&imageSR=3857&size=480,340&format=jpg&f=image';
    return '<article class="sl-card"><button type="button" class="sl-pic" data-code="' + q.code + '" aria-label="View square ' + q.code + ', ' + esc(nm[0]) + '"><img loading="lazy" src="' + pic + '" alt=""><span class="sl-grade g' + gr + '">' + G + '</span>' +
      (own ? '<span class="sl-sold">Sponsored · ' + esc(own.name) + '</span>' : q.pct >= 99 ? '<span class="sl-hot">Top 1%</span>' : '') + '<span class="sl-kinds">' + fmt(q.n) + ' kinds</span></button>' +
      '<div class="sl-body"><div class="sl-price"><b>S$' + fmt(PRICE.home) + '</b><span>a year</span><em>' + per + '</em></div><h3>' + esc(nm[0]) + '</h3><p class="sl-addr">Square ' + q.code + ' · ' + district(q) + (nm[1] && nm[1] !== nm[0] ? ' · ' + esc(nm[1]) : '') + '</p>' +
      '<ul class="sl-spec"><li><b>' + fmt(q.g[1]) + '</b>birds</li><li><b>' + fmt(q.g[2]) + '</b>reptiles</li><li><b>' + fmt(q.g[0]) + '</b>mammals</li><li><b>' + fmt(q.g[3]) + '</b>frogs</li></ul>' +
      '<p class="sl-top">' + (q.top.length ? 'Most recorded: ' + esc(q.top.slice(0, 3).join(', ')) : 'Nothing recorded yet. First viewer names the neighbours.') + '</p>' +
      '<div class="sl-foot"><span>' + fmt(q.s) + ' viewings · 1-year tenure</span><button type="button" class="sl-view" data-code="' + q.code + '">View <i>›</i></button></div></div></article>'; }
  function listings() { var grid = $('#slGrid'); if (!grid || !D) return;
    var pool = D.list.filter(function (q) { return SL.names[q.code] || mine.some(function (m) { return m.code === q.code; }); });
    var out = pool.filter(function (q) { var gr = grade(q), own = mine.some(function (m) { return m.code === q.code; });
      return (SL.g === 'all' || (SL.g === 'mine' ? own : +SL.g === gr)) && (SL.a === 'all' || district(q) === SL.a); });
    out.sort(SL.sort === 'seen' ? function (a, b) { return b.s - a.s; } : SL.sort === 'quiet' ? function (a, b) { return a.n - b.n || a.s - b.s; } : function (a, b) { return b.n - a.n; });
    $('#slN').textContent = fmt(out.length);
    grid.innerHTML = out.length ? out.slice(0, SL.n).map(listing).join('') : '<p class="sl-none">' + (SL.g === 'mine' ? 'No squares in your name on this device yet. View one and put your grandfather’s name on it.' : 'Nothing listed in this district at this grade. Try All Singapore.') + '</p>';
    $('#slMore').hidden = out.length <= SL.n; }
  if ($('#slTabs')) {
    $('#slTabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; SL.g = b.dataset.g; SL.n = 12; Array.prototype.forEach.call(this.children, function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); }); listings(); });
    $('#slArea').addEventListener('change', function () { SL.a = this.value; SL.n = 12; listings(); });
    $('#slSort').addEventListener('change', function () { SL.sort = this.value; SL.n = 12; listings(); });
    $('#slMore').addEventListener('click', function () { SL.n += 12; listings(); }); }

  /* ── the league: richest squares, and the quiet ones nobody has looked at ── */
  function league() {
    var top = D.list.slice().sort(function (a, b) { return b.n - a.n; }).slice(0, 10), quiet = D.list.filter(function (q) { return q.s <= 3; }).length;
    $('#sqTop').innerHTML = top.map(function (q, i) { return '<li><button type="button" data-code="' + q.code + '"><i>' + (i + 1) + '</i><span><b>Square ' + q.code + '</b><small>' + esc(q.top.slice(0, 2).join(' · ')) + '</small></span><em>' + fmt(q.n) + '<small>kinds</small></em></button></li>'; }).join('');
    $('#sqQuiet').textContent = fmt(quiet); $('#sqAll').textContent = fmt(D.list.length); $('#sqAll2').textContent = fmt(D.list.length); $('#sqPot').textContent = '$' + fmt(D.list.length * PRICE.home);
    $('#sqMax').textContent = fmt(top[0].n); $('#sqBuilt').textContent = D.built + (D.complete ? '' : ' (count still running)');
  }

  fetch('assets/data/squares.json?t=' + Math.floor(Date.now() / 36e5)).then(function (r) { return r.json(); }).then(function (d) {
    D = d; D.list = d.cells.map(function (x) { return { r: x[0], c: x[1], n: x[2], s: x[3], g: x[4], top: x[5] }; }); D.byCode = {};
    var sorted = D.list.map(function (q) { return q.n; }).sort(function (a, b) { return a - b; });
    D.list.forEach(function (q) { q.code = code(q.r, q.c); BY[q.r + '_' + q.c] = q; D.byCode[q.code] = q; var lo = 0; while (lo < sorted.length && sorted[lo] < q.n) lo++; q.pct = Math.round(lo / sorted.length * 100); });
    league(); price();
    J('assets/data/square-names.json').then(function (n) { SL.names = n.names || {}; listings(); }).catch(function () { listings(); });
    var rich = D.list.slice().sort(function (a, b) { return b.n - a.n; })[0]; if (rich && $('#sqLoopDemo')) $('#sqLoopDemo').href = 'screen.html?sq=' + rich.code;
    if (window.maplibregl) initMap(); else window.addEventListener('load', initMap);
  }).catch(function () { say('The squares could not be loaded. Please reload.', true); });
})();
