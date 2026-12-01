/* The shop's opening act (shop.html): type a place, the map flies there, its sightings light up, and the real photographs
   lift off the map and assemble into a poster. Then the poster is shown hung in a home, an office and along a site hoarding.
   The place is looked up on OpenStreetMap and the sightings on iNaturalist; everything is drawn in the visitor's own browser.
   Only photographs released under CC0 or CC BY are used, each credited. Nothing is stored or sent to this site. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var box = $('#wn'); if (!box) return;
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  var INAT = 'https://api.inaturalist.org/v1/', OSM = 'https://nominatim.openstreetmap.org/';
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var LIC = { 'cc0': 'CC0', 'cc-by': 'CC BY' }, OPTOUT = window.BEV_OPTOUT || [];
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, SHOT = document.documentElement.classList.contains('shot');
  var S = { lat: null, lng: null, name: '', r: 1, picks: [], pts: [], species: 0, sightings: 0, busy: false, ims: [], url: '', panel: '' };
  var W = 2480, H = 3508, M = 150, F = 'Inter, "Segoe UI", system-ui, sans-serif', map = null, mapReady = false, spin = true;
  var J = function (u) { return fetch(u, { headers: { Accept: 'application/json' } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
  var wait = function (ms) { return new Promise(function (ok) { setTimeout(ok, RM || SHOT ? 0 : ms); }); };
  /* gifts: from mid-November to Boxing Day (Singapore time) a gift is a Christmas gift */
  var SG = new Date(Date.now() + (new Date().getTimezoneOffset() + 480) * 60000), XMAS = (SG.getMonth() === 10 && SG.getDate() >= 15) || (SG.getMonth() === 11 && SG.getDate() <= 26);
  var GIFT = XMAS ? 'Christmas gift' : 'gift';
  function gift() { var box = $('#wnGiftBox'); if (!box || box.hidden) return null; var to = ($('#wnTo').value || '').trim(), from = ($('#wnFrom').value || '').trim(); return to ? { to: to, from: from } : null; }
  function say(t, bad) { var e = $('#wnSay'); e.textContent = t; e.className = 'wn-say' + (bad ? ' bad' : ''); }
  function when(s) { var a = String(s || '').split('-'); return a.length === 3 ? (+a[2]) + ' ' + MON[+a[1] - 1] + ' ' + a[0] : ''; }
  function inSG(lat, lng) { return lat > 1.15 && lat < 1.48 && lng > 103.59 && lng < 104.1; }
  function count(el, to, ms) { if (RM || SHOT) { el.textContent = fmt(to); return; } var t0 = performance.now(); (function step(t) { var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(Math.round(to * e)); if (k < 1) requestAnimationFrame(step); })(t0); }

  /* ── the map behind the opening screen ── */
  function initMap() {
    if (!window.maplibregl || !$('#shMap')) return;
    var IMG = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
    map = new maplibregl.Map({ container: 'shMap', interactive: false, attributionControl: false, center: [103.82, 1.345], zoom: 10.6, pitch: 48, bearing: -14,
      style: { version: 8, sources: { sat: { type: 'raster', tiles: [IMG + 'World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 18 }, place: { type: 'raster', tiles: [IMG + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 18 } },
        layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#05090a' } }, { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-brightness-max': 0.5, 'raster-saturation': -0.7, 'raster-contrast': 0.16 } }, { id: 'place', type: 'raster', source: 'place', minzoom: 12, paint: { 'raster-opacity': 0.85 } }] } });
    map.on('load', function () {
      var FC = { type: 'FeatureCollection', features: [] };
      map.addSource('wn', { type: 'geojson', data: FC }); map.addSource('wnr', { type: 'geojson', data: FC });
      map.addLayer({ id: 'wnr', type: 'line', source: 'wnr', paint: { 'line-color': '#ffcf6b', 'line-width': 2, 'line-opacity': 0.7, 'line-dasharray': [2, 2] } });
      map.addLayer({ id: 'wn-h', type: 'circle', source: 'wn', paint: { 'circle-radius': 16, 'circle-color': '#ffcf6b', 'circle-opacity': 0.16, 'circle-blur': 0.8 } });
      map.addLayer({ id: 'wn', type: 'circle', source: 'wn', paint: { 'circle-radius': 4, 'circle-color': '#ffcf6b', 'circle-stroke-color': '#05090a', 'circle-stroke-width': 1.2 } });
      mapReady = true;
      if (!RM && !SHOT) (function drift() { if (spin && !document.hidden) map.setBearing(map.getBearing() + 0.02); requestAnimationFrame(drift); })();
    });
  }
  function ring(lat, lng, km) { var c = []; for (var i = 0; i <= 64; i++) { var a = i / 64 * 2 * Math.PI; c.push([lng + km / 111.32 * Math.cos(a) / Math.cos(lat * Math.PI / 180), lat + km / 110.574 * Math.sin(a)]); } return { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: c }, properties: {} }] }; }
  function dots(n) { if (mapReady) map.getSource('wn').setData({ type: 'FeatureCollection', features: S.pts.slice(0, n).map(function (p) { return { type: 'Feature', geometry: { type: 'Point', coordinates: p }, properties: {} }; }) }); }

  /* ── choosing the photographs: the best-loved photo of each species, with every kind of animal given a place first ── */
  function choose(res) {
    var best = {}, list;
    res.forEach(function (o) { var t = o.taxon || {}, p = (o.photos || [])[0], u = o.user || {};
      if (!p || !LIC[p.license_code] || (t.rank_level || 99) > 10 || OPTOUT.indexOf(u.login) >= 0) return;
      if (/domestic|feral/i.test(t.preferred_common_name || '') || /zoo|bird park|bird paradise|river wonders|night safari|aquarium/i.test(o.place_guess || '')) return;
      var d = p.original_dimensions || {}; if ((d.width || 0) < 900) return;
      var ll = (o.location || '').split(',');
      var x = { id: o.id, tid: t.id, name: t.preferred_common_name || t.name, g: (t.iconic_taxon_name || '').slice(0, 3), date: o.observed_on, by: u.name || u.login, lic: p.license_code, faves: o.faves_count || 0, agree: o.num_identification_agreements || 0, url: p.url.replace('square', 'large'), ll: ll.length === 2 ? [+ll[1], +ll[0]] : [S.lng, S.lat] };
      if (!best[x.tid] || x.faves > best[x.tid].faves) best[x.tid] = x; });
    list = Object.keys(best).map(function (k) { return best[k]; }).sort(function (a, b) { return b.faves - a.faves || b.agree - a.agree; });
    var out = [], used = {};
    ['Mam', 'Rep', 'Amp', 'Ave'].forEach(function (g) { var x = list.filter(function (i) { return i.g === g; })[0]; if (x) { out.push(x); used[x.tid] = 1; } });
    list.forEach(function (x) { if (out.length < 9 && !used[x.tid]) { out.push(x); used[x.tid] = 1; } });
    return out.slice(0, 9);
  }
  function look(r) {
    var q = 'lat=' + S.lat.toFixed(3) + '&lng=' + S.lng.toFixed(3) + '&radius=' + r + '&quality_grade=research&captive=false&iconic_taxa=Mammalia,Aves,Reptilia,Amphibia';
    return J(INAT + 'observations?' + q + '&photo_license=cc0,cc-by&order_by=votes&order=desc&per_page=200').then(function (d) {
      var picks = choose(d.results || []);
      if (picks.length < 6 && r < 3) return look(r + 1);
      S.r = r; S.picks = picks;
      S.pts = (d.results || []).map(function (o) { var l = (o.location || '').split(','); return l.length === 2 ? [+l[1], +l[0]] : null; }).filter(Boolean);
      return Promise.all([J(INAT + 'observations/species_counts?' + q + '&per_page=1'), J(INAT + 'observations?' + q + '&per_page=0')]).then(function (a) { S.species = a[0].total_results || 0; S.sightings = a[1].total_results || 0; });
    });
  }

  /* ── the poster: A-series portrait, 2480 x 3508 px (A4 at 300 dpi; prints cleanly up to A2) ── */
  function geom(n) { var cols = 3, gap = 50, tw = (W - 2 * M - gap * (cols - 1)) / cols, rows = Math.ceil(n / cols), rowH = tw + 148, top = 664 + Math.max(0, (H - 664 - 300 - rows * rowH) / 2);
    return { tw: tw, at: function (i) { return [M + (i % cols) * (tw + gap), top + Math.floor(i / cols) * rowH]; } }; }
  function load(url) { return new Promise(function (ok) { var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = url + '?wn=1'; }); }
  function fit(g, text, x, y, maxW, size, weight) { g.font = weight + ' ' + size + 'px ' + F; while (g.measureText(text).width > maxW && size > 20) { size -= 2; g.font = weight + ' ' + size + 'px ' + F; } g.fillText(text, x, y); }
  function lines(g, text, x, y, maxW, lh) { var w = String(text).split(' '), l = ''; w.forEach(function (k) { var t = l ? l + ' ' + k : k; if (g.measureText(t).width > maxW && l) { g.fillText(l, x, y); y += lh; l = k; } else l = t; }); if (l) g.fillText(l, x, y); return y + lh; }
  var SL = window.BEV_SLOGANS || ['Make room'];
  function slogan() { var e = $('#wnSlogan'), v = (e && e.value) || SL[0]; return /[.!?]$/.test(v) ? v : v + '.'; }
  function caps(t) { return t.toUpperCase().split('').join(' '); }
  function headline(g, text, x, y, maxW, big, small, weight) {
    g.font = weight + ' ' + big + 'px ' + F; var one = big; while (g.measureText(text).width > maxW && one > 40) { one -= 4; g.font = weight + ' ' + one + 'px ' + F; }
    if (one >= small) { g.fillText(text, x, y); return; }
    var w = text.split(' '), best = 1, gap = 1e9; for (var i = 1; i < w.length; i++) { var d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < gap) { gap = d; best = i; } }
    var a = w.slice(0, best).join(' '), b = w.slice(best).join(' '), sz = small; g.font = weight + ' ' + sz + 'px ' + F;
    while (Math.max(g.measureText(a).width, g.measureText(b).width) > maxW && sz > 40) { sz -= 4; g.font = weight + ' ' + sz + 'px ' + F; }
    g.fillText(a, x, y - sz * 0.71); g.fillText(b, x, y + sz * 0.27); }
  function draw() {
    var c = $('#wnCanvas'), g = c.getContext('2d'), G = geom(S.picks.length), tw = G.tw;
    c.width = W; c.height = H;
    g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, W, H);
    var gf = gift();
    if (gf) { g.fillStyle = XMAS ? '#a2302b' : '#1d6540'; g.fillRect(0, 0, W, 132); g.fillStyle = '#fff3d6';
      fit(g, ('A ' + GIFT + ' for ' + gf.to + (gf.from ? '  ·  from ' + gf.from : '') + (XMAS ? '  ·  ' + SG.getFullYear() : '')).toUpperCase().split('').join(' '), M, 86, W - 2 * M, 44, 700); }
    g.fillStyle = '#1d6540'; fit(g, caps('Wild neighbours of ' + ($('#wnName').value || S.name || 'our neighbourhood').trim()), M, 250, W - 2 * M, 46, 700);
    g.fillStyle = '#0d1711'; headline(g, slogan(), M, 440, W - 2 * M, 210, 112, 800);
    g.fillStyle = '#3b463e'; g.font = '500 52px ' + F; g.fillText(fmt(S.species) + ' kinds of bird, mammal, reptile and frog recorded within ' + S.r + ' km', M, 545);
    g.fillStyle = '#6b756d'; g.font = '500 40px ' + F; g.fillText(fmt(S.sightings) + ' verified sightings by members of the public · Singapore', M, 608);
    S.picks.forEach(function (p, i) { var xy = G.at(i), x = xy[0], y = xy[1], im = S.ims[i];
      g.fillStyle = '#dcd8cb'; g.fillRect(x, y, tw, tw);
      if (im) { var s = Math.max(tw / im.width, tw / im.height), sw = tw / s, sh = tw / s; g.drawImage(im, (im.width - sw) / 2, (im.height - sh) * 0.4, sw, sh, x, y, tw, tw); }
      g.fillStyle = '#0d1711'; fit(g, p.name, x, y + tw + 50, tw, 40, 700);
      g.fillStyle = '#3b463e'; g.font = '500 28px ' + F; g.fillText('Seen ' + when(p.date), x, y + tw + 87);
      g.fillStyle = '#8a9288'; fit(g, 'Photo: ' + p.by + ', ' + LIC[p.lic], x, y + tw + 120, tw, 24, 500); });
    g.fillStyle = '#1d6540'; g.fillRect(M, H - 262, W - 2 * M, 4);
    g.fillStyle = '#3b463e'; g.font = '500 32px ' + F;
    var y = lines(g, 'Every photograph here is a real wild animal, photographed near this place and logged on iNaturalist, where other naturalists confirmed the species. None was made by a computer.', M, H - 196, W - 2 * M, 42);
    g.fillStyle = '#8a9288'; g.font = '500 27px ' + F;
    g.fillText('Made for ACRES, Singapore’s wildlife rescue charity, at the Built Environment Volunteer site · prototype demo · ' + new Date().toLocaleDateString('en-SG', { month: 'long', year: 'numeric' }), M, y + 6);
    return new Promise(function (ok) { c.toBlob(function (b) { if (S.url) URL.revokeObjectURL(S.url); S.url = b ? URL.createObjectURL(b) : ''; panel().then(ok); }, 'image/jpeg', .9); });
  }

  /* the photographs lift off the map and settle into their places on the poster */
  function fly() {
    var frame = $('#wnFrame'), layer = $('#wnFly'), R = frame.getBoundingClientRect(), k = R.width / W, G = geom(S.picks.length), mr = $('#shMap').getBoundingClientRect();
    if (RM || SHOT || !mapReady || !layer.animate) return Promise.resolve();
    layer.innerHTML = '';
    return Promise.all(S.picks.map(function (p, i) {
      if (!S.ims[i]) return null;
      var from = map.project(p.ll), to = G.at(i), el = document.createElement('i'), size = G.tw * k;
      el.style.cssText = 'background-image:url(' + S.ims[i].src + ');width:' + size + 'px;height:' + size + 'px;left:' + (R.left + to[0] * k) + 'px;top:' + (R.top + to[1] * k) + 'px';
      layer.appendChild(el);
      var dx = mr.left + from.x - (R.left + to[0] * k) - size / 2, dy = mr.top + from.y - (R.top + to[1] * k) - size / 2;
      return el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.06)', opacity: 0, borderRadius: '50%' }, { opacity: 1, offset: .12 }, { transform: 'translate(' + dx * .35 + 'px,' + (dy * .35 - 70) + 'px) scale(.7)', borderRadius: '30%', offset: .6 }, { transform: 'none', opacity: 1, borderRadius: '0' }],
        { duration: 1250, delay: i * 130, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' }).finished;
    }).filter(Boolean));
  }

  /* ── the hoarding panel: the same animals laid out 2:1 for a site hoarding, with the firm's name and the rescue hotline ── */
  function panel() {
    var c = document.createElement('canvas'), g = c.getContext('2d'), PW = 4000, PH = 2000, n = ($('#wnName').value || S.name || 'our neighbourhood').trim(), f = ($('#wnFirm').value || '').trim();
    c.width = PW; c.height = PH;
    var gr = g.createLinearGradient(0, 0, PW, PH); gr.addColorStop(0, '#0f3a28'); gr.addColorStop(1, '#1d6540'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    g.fillStyle = '#ffcf6b'; fit(g, caps('Wild neighbours of ' + n), 150, 290, 1330, 50, 700);
    g.fillStyle = '#ffffff'; headline(g, slogan(), 150, 520, 1330, 230, 140, 800);
    g.fillStyle = '#e9f3d6'; g.font = '500 66px ' + F;
    var y = lines(g, fmt(S.species) + ' kinds of bird, mammal, reptile and frog live within ' + S.r + ' km of this site.', 150, 680, 1330, 86);
    g.fillStyle = '#ffffff'; g.font = '700 66px ' + F; lines(g, f ? f + ' shares this site with them.' : 'We share this site with them.', 150, y + 40, 1330, 86);
    g.fillStyle = '#ffb21a'; if (g.roundRect) { g.beginPath(); g.roundRect(150, PH - 600, 1330, 380, 36); g.fill(); } else g.fillRect(150, PH - 600, 1330, 380);
    g.fillStyle = '#17120a'; g.font = '600 50px ' + F; g.fillText('Found a wild animal here? Do not touch it. Call', 205, PH - 490);
    g.font = '800 132px ' + F; g.fillText('ACRES 9783 7782', 200, PH - 340);
    g.font = '500 42px ' + F; g.fillText('Wildlife rescue hotline', 205, PH - 268);
    var x0 = 1640, tw = 525, gap = 40, y0 = 250;
    S.picks.slice(0, 8).forEach(function (p, i) { var x = x0 + (i % 4) * (tw + gap), yy = y0 + Math.floor(i / 4) * (tw + 160), im = S.ims[i];
      g.fillStyle = '#17362a'; g.fillRect(x, yy, tw, tw);
      if (im) { var k = Math.max(tw / im.width, tw / im.height), sw = tw / k, sh = tw / k; g.drawImage(im, (im.width - sw) / 2, (im.height - sh) * 0.4, sw, sh, x, yy, tw, tw); }
      g.fillStyle = '#ffffff'; fit(g, p.name, x, yy + tw + 56, tw, 42, 700);
      g.fillStyle = 'rgba(255,255,255,.66)'; fit(g, 'Photo: ' + p.by + ', ' + LIC[p.lic], x, yy + tw + 96, tw, 26, 500); });
    g.fillStyle = 'rgba(255,255,255,.62)'; g.font = '500 32px ' + F;
    g.fillText('Every photograph is a real wild animal recorded near here and confirmed on iNaturalist. Made for ACRES, Singapore’s wildlife rescue charity · prototype demo', 150, PH - 100);
    return new Promise(function (ok) { c.toBlob(function (bl) { if (S.panel) URL.revokeObjectURL(S.panel); S.panel = bl ? URL.createObjectURL(bl) : ''; hang(); ok(); }, 'image/jpeg', .88); });
  }

  /* ── the gift card: a picture to send the person, saying a gift to ACRES was made in their name ── */
  function giftCard(gf) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), CW = 1080, CH = 1350, n = ($('#wnName').value || S.name || 'your neighbourhood').trim(), picks = S.picks.slice(0, 6), ims = S.ims.slice(0, 6), sp = S.species;
    c.width = CW; c.height = CH;
    var gr = g.createLinearGradient(0, 0, CW, CH); gr.addColorStop(0, '#0c2f21'); gr.addColorStop(1, '#17503a'); g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
    g.fillStyle = XMAS ? '#a2302b' : '#ffb21a'; g.fillRect(0, 0, CW, 18);
    g.fillStyle = '#ffcf6b'; g.font = '700 26px ' + F; g.fillText((XMAS ? 'C H R I S T M A S   ' + SG.getFullYear().toString().split('').join(' ') + '   ·   ' : '') + 'A   G I F T   I N   Y O U R   N A M E', 70, 110);
    g.fillStyle = '#ffffff'; fit(g, gf.to + ',', 70, 212, CW - 140, 84, 800);
    g.fillStyle = '#cfe89a'; fit(g, 'your street has wild neighbours.', 70, 296, CW - 140, 64, 800);
    var tw = 300, gap = 20, x0 = 70, y0 = 350;
    picks.forEach(function (p, i) { var x = x0 + (i % 3) * (tw + gap), y = y0 + Math.floor(i / 3) * (tw + 62), im = ims[i];
      g.fillStyle = '#17362a'; g.fillRect(x, y, tw, tw);
      if (im) { var k = Math.max(tw / im.width, tw / im.height), sw = tw / k, sh = tw / k; g.drawImage(im, (im.width - sw) / 2, (im.height - sh) * 0.4, sw, sh, x, y, tw, tw); }
      g.fillStyle = '#ffffff'; fit(g, p.name, x, y + tw + 34, tw, 24, 650); });
    g.fillStyle = '#ffffff'; g.font = '500 34px ' + F;
    var y = lines(g, (gf.from || 'Someone who cares about you') + ' gave to ACRES, Singapore’s wildlife rescue charity, in your name, and had a poster made of the ' + fmt(sp) + ' kinds of animal recorded around ' + n + '.', 70, 1126, CW - 140, 46);
    g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '500 19px ' + F;
    var by = []; picks.forEach(function (p) { if (by.indexOf(p.by) < 0) by.push(p.by); });
    y = lines(g, 'Real wild animals, photographed nearby and confirmed on iNaturalist. Photos: ' + by.join(', ') + ' (CC BY or CC0).', 70, Math.max(y + 4, 1272), CW - 140, 26);
    g.fillText('The gift is declared by the giver · Built Environment Volunteer for ACRES · prototype demo', 70, CH - 28);
    return new Promise(function (ok) { c.toBlob(function (bl) { ok(bl ? URL.createObjectURL(bl) : ''); }, 'image/jpeg', .9); });
  }
  function save(url, file) { if (!url) return; var l = document.createElement('a'); l.href = url; l.download = file; document.body.appendChild(l); l.click(); l.remove(); }

  /* ── where it will hang: a home, an office, a site hoarding ── */
  function hang() {
    if (!S.url) return;
    Array.prototype.forEach.call(document.querySelectorAll('.scn-art'), function (e) { e.style.backgroundImage = 'url(' + S.url + ')'; });
    if (S.panel) Array.prototype.forEach.call(document.querySelectorAll('.hd-pn'), function (e) { e.style.backgroundImage = 'url(' + S.panel + ')'; });
  }

  function make() {
    if (S.busy || S.lat == null) return; S.busy = true; spin = false; box.classList.add('busy'); box.classList.remove('done');
    $('#wnOut').hidden = true; $('#wnCount').hidden = true; $('#wnFly').innerHTML = ''; dots(0);
    say('Flying to ' + (S.name || 'your place') + '…');
    if (mapReady) { map.getSource('wnr').setData(ring(S.lat, S.lng, 1)); map.flyTo({ center: [S.lng, S.lat], zoom: 14.1, pitch: 58, bearing: 20 - Math.random() * 60, duration: RM || SHOT ? 0 : 2600, essential: true, padding: innerWidth > 1000 ? { left: 0, right: innerWidth * 0.34, top: 0, bottom: 0 } : { top: 0, bottom: innerHeight * 0.3, left: 0, right: 0 } }); }
    Promise.all([look(1), wait(2300)]).then(function () {
      if (S.picks.length < 3) { say('Too few openly licensed photographs have been logged here yet. Try a spot nearer a park, a reservoir or a canal.', true); S.busy = false; box.classList.remove('busy'); return; }
      if (mapReady && S.r > 1) map.getSource('wnr').setData(ring(S.lat, S.lng, S.r));
      say('Lighting up every sighting within ' + S.r + ' km…');
      $('#wnCount').hidden = false; count($('#wnSpecies'), S.species, 1500); count($('#wnSight'), S.sightings, 1500);
      var n = S.pts.length, t0 = performance.now(); if (RM || SHOT) dots(n); else (function step(t) { var k = Math.min(1, (t - t0) / 1300); dots(Math.ceil(n * k)); if (k < 1) requestAnimationFrame(step); })(t0);
      return Promise.all([Promise.all(S.picks.map(function (p) { return load(p.url); })), wait(1500)]).then(function (a) {
        S.ims = a[0]; $('#wnName').value = S.name; say('Lifting the photographs off the map…');
        return fly();
      }).then(function () { return draw(); }).then(function () {
        box.classList.remove('busy'); box.classList.add('done'); $('#wnFly').innerHTML = ''; S.busy = false; $('#wnOut').hidden = false;
        say(fmt(S.species) + ' kinds of animal live within ' + S.r + ' km of ' + (S.name || 'this place') + '. These ' + S.picks.length + ' are on your poster.');
        $('#wnList').innerHTML = S.picks.map(function (p) { return '<a href="https://www.inaturalist.org/observations/' + p.id + '" target="_blank" rel="noopener">' + p.name.replace(/[&<>]/g, '') + '</a>'; }).join(' · ');
        var h = $('#hang'); if (h) h.classList.add('ready');
      });
    }).catch(function () { S.busy = false; box.classList.remove('busy'); say('The sightings could not be loaded just now. Please try again in a minute.', true); });
  }
  function place(lat, lng, name) { if (!inSG(lat, lng)) { say('That spot is outside Singapore. This works for places in Singapore.', true); return; } S.lat = lat; S.lng = lng; S.name = name || ''; make(); }
  function nameOf(a) { return a.neighbourhood || a.suburb || a.quarter || a.residential || a.road || a.city_district || a.town || 'our neighbourhood'; }

  $('#wnChips').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; place(+b.dataset.lat, +b.dataset.lng, b.textContent); });
  /* finding the place: a six-digit postal code goes to Esri's geocoder, which knows every Singapore postal code;
     anything else goes to OpenStreetMap first and to Esri if OpenStreetMap does not know it */
  var ESRI = 'https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?f=json&countryCode=SGP&maxLocations=1&SingleLine=';
  function esri(q) { return J(ESRI + encodeURIComponent(q)).then(function (d) { var c = (d.candidates || [])[0]; if (!c || c.score < 80 || !inSG(c.location.y, c.location.x)) throw new Error('none'); return { lat: +c.location.y.toFixed(4), lng: +c.location.x.toFixed(4) }; }); }
  function cap(q) { return q.replace(/\b[a-z]/g, function (m) { return m.toUpperCase(); }); }
  function notFound() { say('That place was not found. Try a postal code, a road name or an estate.', true); }
  $('#wnFind').addEventListener('submit', function (e) { e.preventDefault(); var q = $('#wnQ').value.trim(); if (!q) return; say('Finding that place…');
    var code = (q.replace(/singapore|\s/gi, '').match(/^s?(\d{6})$/i) || [])[1];
    if (code) { esri(code).then(function (p) {
        return J(OSM + 'reverse?format=json&zoom=16&lat=' + p.lat + '&lon=' + p.lng).then(function (r) { place(p.lat, p.lng, nameOf(r.address || {})); }, function () { place(p.lat, p.lng, 'Singapore ' + code); }); }, notFound); return; }
    J(OSM + 'search?format=json&limit=1&addressdetails=1&countrycodes=sg&q=' + encodeURIComponent(q)).then(function (r) { if (!r.length) throw new Error('none'); place(+r[0].lat, +r[0].lon, cap(q)); })
      .catch(function () { return esri(q).then(function (p) { place(p.lat, p.lng, cap(q)); }, notFound); }); });
  $('#wnHere').addEventListener('click', function () { if (!navigator.geolocation) { say('This device will not share its location. Type a place instead.', true); return; } say('Finding where you are…');
    navigator.geolocation.getCurrentPosition(function (p) { var lat = +p.coords.latitude.toFixed(3), lng = +p.coords.longitude.toFixed(3);
      J(OSM + 'reverse?format=json&zoom=15&lat=' + lat + '&lon=' + lng).then(function (r) { place(lat, lng, nameOf(r.address || {})); }).catch(function () { place(lat, lng, 'our neighbourhood'); }); },
      function () { say('Location was not shared. Type a place instead.', true); }, { timeout: 10000, maximumAge: 600000 }); });
  $('#wnName').addEventListener('change', function () { if (S.picks.length) draw(); });
  /* the line on the poster: forty to choose from, or let the dice pick */
  (function () { var sel = $('#wnSlogan'); if (!sel) return;
    sel.innerHTML = SL.map(function (t, i) { return '<option' + (i ? '' : ' selected') + '>' + t.replace(/[&<>]/g, '') + '</option>'; }).join('');
    sel.addEventListener('change', function () { if (S.picks.length && !S.busy) draw(); });
    $('#wnDice').addEventListener('click', function () { var i; do { i = Math.floor(Math.random() * SL.length); } while (SL.length > 1 && i === sel.selectedIndex); sel.selectedIndex = i; if (S.picks.length && !S.busy) draw(); }); })();
  /* gift mode */
  (function () { var b = $('#wnGift'), box = $('#wnGiftBox'); if (!b) return;
    b.textContent = '＋ Make it a ' + GIFT; var note = $('#shxSeason'); if (note && XMAS) note.hidden = false;
    b.addEventListener('click', function () { box.hidden = !box.hidden; b.setAttribute('aria-expanded', String(!box.hidden)); b.textContent = box.hidden ? '＋ Make it a ' + GIFT : '− Not a gift'; if (!box.hidden) $('#wnTo').focus(); if (S.picks.length && !S.busy) draw(); });
    ['wnTo', 'wnFrom'].forEach(function (id) { $('#' + id).addEventListener('change', function () { if (S.picks.length && !S.busy) draw(); }); }); })();
  var firmT = 0; $('#wnFirm').addEventListener('input', function () { clearTimeout(firmT); firmT = setTimeout(function () { if (S.url) panel(); }, 350); });

  /* scenes and the basket */
  var PRICE = { home: [25, 'Home print file, up to A2'], office: [250, 'Office print file, up to A0'], site: [0, ''] }, scene = 'home', PER_M = 10;
  function len() { return +$('#hdLen').value || 100; }
  function amount(s) { return s === 'site' ? len() * PER_M : PRICE[s][0]; }
  function what(s) { return s === 'site' ? 'Hoarding artwork for ' + fmt(len()) + ' m, about ' + fmt(Math.round(len() / 2.4)) + ' panels' : PRICE[s][1]; }
  function setScene(s) { scene = s; Array.prototype.forEach.call(document.querySelectorAll('#scnTabs button'), function (b) { b.setAttribute('aria-pressed', b.dataset.s === s); });
    $('#scn').setAttribute('data-s', s); $('#scnFirm').hidden = $('#scnLen').hidden = s !== 'site'; $('#hdM').textContent = fmt(len());
    $('#scnAdd').innerHTML = 'Add to basket · $' + fmt(amount(s)) + ' <span>›</span>'; $('#scnWhat').textContent = what(s); }
  $('#scnTabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setScene(b.dataset.s); });
  $('#hdLen').addEventListener('input', function () { setScene('site'); });
  $('#scnAdd').addEventListener('click', function () { if (!S.url) { $('#top').scrollIntoView({ behavior: 'smooth' }); say('Pick a place first, and your poster is made in about ten seconds.'); return; }
    var name = ($('#wnName').value || S.name || 'our neighbourhood').trim(), site = scene === 'site', url = site ? S.panel : S.url, firm = ($('#wnFirm').value || '').trim(), gf = site ? null : gift(), card = gf ? giftCard(gf) : null, slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (site) S.panel = ''; else S.url = '';   // the basket now owns this file
    window.BEV_BASKET.add({ id: 'poster-' + name + '-' + scene, title: 'Wild neighbours of ' + name + (site && firm ? ' · ' + firm : ''), sub: what(scene) + (gf ? ' · a ' + GIFT + ' for ' + gf.to : ''), amount: amount(scene), thumb: url,
      get: function () { save(url, 'wild-neighbours-' + slug + (site ? '-hoarding' : '') + '.jpg'); },
      cert: card ? function () { card.then(function (u) { save(u, 'gift-card-' + slug + '.jpg'); }); } : null, certLabel: 'Gift card' });
    draw(); });
  $('#wnNext').addEventListener('click', function () { $('#hang').scrollIntoView({ behavior: 'smooth' }); });
  setScene('home');
  if (window.maplibregl) initMap(); else window.addEventListener('load', initMap);
  var auto = (location.search.match(/[?&]place=([\d.]+),([\d.]+),([^&]+)/) || []); if (auto.length) setTimeout(function () { place(+auto[1], +auto[2], decodeURIComponent(auto[3])); }, SHOT ? 1500 : 2500);
})();
