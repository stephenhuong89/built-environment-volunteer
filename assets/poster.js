/* Wild neighbours (shop.html): a poster of the wild animals recorded around a place the visitor chooses.
   The place is looked up on OpenStreetMap, the sightings on iNaturalist, and the poster is drawn in the visitor's own browser.
   Only photographs their owners released under CC0 or CC BY are used, each credited on the poster. Nothing is stored or sent to this site. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var box = $('#wn'); if (!box) return;
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  var INAT = 'https://api.inaturalist.org/v1/', OSM = 'https://nominatim.openstreetmap.org/';
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var LIC = { 'cc0': 'CC0', 'cc-by': 'CC BY' }, OPTOUT = window.BEV_OPTOUT || [];
  var S = { lat: null, lng: null, name: '', r: 1, picks: [], species: 0, sightings: 0, busy: false };
  var J = function (u) { return fetch(u, { headers: { Accept: 'application/json' } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
  function say(t, bad) { var e = $('#wnSay'); e.textContent = t; e.className = 'wn-say' + (bad ? ' bad' : ''); }
  function when(s) { var a = String(s || '').split('-'); return a.length === 3 ? (+a[2]) + ' ' + MON[+a[1] - 1] + ' ' + a[0] : ''; }
  function inSG(lat, lng) { return lat > 1.15 && lat < 1.48 && lng > 103.59 && lng < 104.1; }

  /* choose up to nine: the best-loved photo of each species, with every kind of animal given a place first */
  function choose(res) {
    var best = {}, list;
    res.forEach(function (o) { var t = o.taxon || {}, p = (o.photos || [])[0], u = o.user || {};
      if (!p || !LIC[p.license_code] || (t.rank_level || 99) > 10 || OPTOUT.indexOf(u.login) >= 0) return;
      if (/domestic/i.test(t.preferred_common_name || '') || /zoo|bird park|bird paradise|river wonders|night safari|aquarium/i.test(o.place_guess || '')) return;
      var d = p.original_dimensions || {}; if ((d.width || 0) < 900) return;
      var x = { id: o.id, tid: t.id, name: t.preferred_common_name || t.name, g: (t.iconic_taxon_name || '').slice(0, 3), date: o.observed_on, by: u.name || u.login, lic: p.license_code, faves: o.faves_count || 0, agree: o.num_identification_agreements || 0, url: p.url.replace('square', 'large') };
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
      return Promise.all([J(INAT + 'observations/species_counts?' + q + '&per_page=1'), J(INAT + 'observations?' + q + '&per_page=0')]).then(function (a) { S.species = a[0].total_results || 0; S.sightings = a[1].total_results || 0; });
    });
  }

  function load(url) { return new Promise(function (ok) { var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = url + '?wn=1'; }); }
  function fit(g, text, x, y, maxW, size, weight, F) { g.font = weight + ' ' + size + 'px ' + F; while (g.measureText(text).width > maxW && size > 20) { size -= 2; g.font = weight + ' ' + size + 'px ' + F; } g.fillText(text, x, y); return size; }
  function lines(g, text, x, y, maxW, lh) { var w = String(text).split(' '), l = ''; w.forEach(function (k) { var t = l ? l + ' ' + k : k; if (g.measureText(t).width > maxW && l) { g.fillText(l, x, y); y += lh; l = k; } else l = t; }); if (l) g.fillText(l, x, y); return y + lh; }

  /* the poster: A-series portrait, 2480 x 3508 px (A4 at 300 dpi; prints cleanly up to A2) */
  function draw() {
    var c = $('#wnCanvas'), g = c.getContext('2d'), W = 2480, H = 3508, M = 150, F = 'Inter, "Segoe UI", system-ui, sans-serif', n = S.picks.length;
    c.width = W; c.height = H;
    return Promise.all(S.picks.map(function (p) { return load(p.url); })).then(function (ims) {
      g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#1d6540'; g.font = '700 46px ' + F; g.fillText('W I L D   N E I G H B O U R S   O F', M, 250);
      g.fillStyle = '#0d1711'; fit(g, ($('#wnName').value || S.name || 'our neighbourhood').trim(), M, 440, W - 2 * M, 210, 800, F);
      g.fillStyle = '#3b463e'; g.font = '500 52px ' + F;
      g.fillText(fmt(S.species) + ' kinds of bird, mammal, reptile and frog recorded within ' + S.r + ' km', M, 545);
      g.fillStyle = '#6b756d'; g.font = '500 40px ' + F; g.fillText(fmt(S.sightings) + ' verified sightings by members of the public · Singapore', M, 608);
      var cols = 3, gap = 50, tw = (W - 2 * M - gap * (cols - 1)) / cols, rows = Math.ceil(n / cols), capH = 148, rowH = tw + capH, top = 664 + Math.max(0, (H - 664 - 300 - rows * rowH) / 2);
      S.picks.forEach(function (p, i) { var x = M + (i % cols) * (tw + gap), y = top + Math.floor(i / cols) * rowH, im = ims[i];
        g.fillStyle = '#dcd8cb'; g.fillRect(x, y, tw, tw);
        if (im) { var s = Math.max(tw / im.width, tw / im.height), sw = tw / s, sh = tw / s; g.drawImage(im, (im.width - sw) / 2, (im.height - sh) * 0.4, sw, sh, x, y, tw, tw); }
        g.fillStyle = '#0d1711'; fit(g, p.name, x, y + tw + 50, tw, 40, 700, F);
        g.fillStyle = '#3b463e'; g.font = '500 28px ' + F; g.fillText('Seen ' + when(p.date), x, y + tw + 87);
        g.fillStyle = '#8a9288'; fit(g, 'Photo: ' + p.by + ', ' + LIC[p.lic], x, y + tw + 120, tw, 24, 500, F); });
      g.fillStyle = '#1d6540'; g.fillRect(M, H - 262, W - 2 * M, 4);
      g.fillStyle = '#3b463e'; g.font = '500 32px ' + F;
      var y = lines(g, 'Every photograph here is a real wild animal, photographed near this place and logged on iNaturalist, where other naturalists confirmed the species. None was made by a computer.', M, H - 196, W - 2 * M, 42);
      g.fillStyle = '#8a9288'; g.font = '500 27px ' + F;
      g.fillText('Made for ACRES, Singapore’s wildlife rescue charity, at the Built Environment Volunteer site · prototype demo · ' + new Date().toLocaleDateString('en-SG', { month: 'long', year: 'numeric' }), M, y + 6);
      return true;
    });
  }

  function make() {
    if (S.busy || S.lat == null) return; S.busy = true; say('Looking up the animals recorded around this place…'); $('#wnOut').hidden = true;
    look(1).then(function () {
      if (S.picks.length < 3) { say('Too few openly licensed photographs have been logged here yet. Try a spot nearer a park, a reservoir or a canal.', true); S.busy = false; return; }
      $('#wnName').value = $('#wnName').value || S.name;
      return draw().then(function () { S.busy = false; $('#wnOut').hidden = false; $('#wnPh').hidden = true;
        say(fmt(S.species) + ' kinds of animal recorded within ' + S.r + ' km. ' + S.picks.length + ' are on your poster.');
        $('#wnList').innerHTML = S.picks.map(function (p) { return '<a href="https://www.inaturalist.org/observations/' + p.id + '" target="_blank" rel="noopener">' + p.name.replace(/[&<>]/g, '') + '</a>'; }).join(' · ');
        $('#wnOut').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
    }).catch(function () { S.busy = false; say('The sightings could not be loaded just now. Please try again in a minute.', true); });
  }
  function place(lat, lng, name) { if (!inSG(lat, lng)) { say('That spot is outside Singapore. This poster works for places in Singapore.', true); return; } S.lat = lat; S.lng = lng; S.name = name || ''; $('#wnName').value = S.name; make(); }
  function nameOf(a) { return a.neighbourhood || a.suburb || a.quarter || a.residential || a.road || a.city_district || a.town || 'our neighbourhood'; }

  $('#wnChips').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; place(+b.dataset.lat, +b.dataset.lng, b.textContent); });
  $('#wnFind').addEventListener('submit', function (e) { e.preventDefault(); var q = $('#wnQ').value.trim(); if (!q) return; say('Finding that place…');
    J(OSM + 'search?format=json&limit=1&addressdetails=1&countrycodes=sg&q=' + encodeURIComponent(q)).then(function (r) { if (!r.length) { say('That place was not found. Try a road name, an estate or a postal code.', true); return; }
      place(+r[0].lat, +r[0].lon, /^\d{6}$/.test(q) ? nameOf(r[0].address || {}) : q.replace(/\b\w/g, function (m) { return m.toUpperCase(); })); }).catch(function () { say('The place search is not answering. Try one of the buttons below.', true); }); });
  $('#wnHere').addEventListener('click', function () { if (!navigator.geolocation) { say('This device will not share its location. Type a place instead.', true); return; } say('Finding where you are…');
    navigator.geolocation.getCurrentPosition(function (p) { var lat = +p.coords.latitude.toFixed(3), lng = +p.coords.longitude.toFixed(3);
      J(OSM + 'reverse?format=json&zoom=15&lat=' + lat + '&lon=' + lng).then(function (r) { place(lat, lng, nameOf(r.address || {})); }).catch(function () { place(lat, lng, 'our neighbourhood'); }); },
      function () { say('Location was not shared. Type a place instead.', true); }, { timeout: 10000, maximumAge: 600000 }); });
  $('#wnName').addEventListener('change', function () { if (S.picks.length) draw(); });
  $('#wnGive').addEventListener('click', function () { $('#wnGet').hidden = false; });
  $('#wnSave').addEventListener('click', function () { var c = $('#wnCanvas'), a = this; c.toBlob(function (b) { if (!b) return; var u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = 'wild-neighbours-' + (($('#wnName').value || 'poster').toLowerCase().replace(/[^a-z0-9]+/g, '-')) + '.jpg'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }, 'image/jpeg', .92); });
})();
