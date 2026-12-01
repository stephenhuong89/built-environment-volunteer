/* Street Unwrapped (unwrapped.html): a year-end recap of the wild animals recorded around one spot in Singapore, drawn as
   seven tall cards to save or share. Every number is a count of research-grade iNaturalist records for the year (mammals,
   birds, reptiles and frogs) inside a box about 1.2 km wide round the spot. The cards are drawn in this browser; nothing
   is stored or sent anywhere except the place search (Esri or OpenStreetMap) and the rounded spot (iNaturalist). */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  if (!$('#uwFind')) return;
  var INAT = 'https://api.inaturalist.org/v1/', OSM = 'https://nominatim.openstreetmap.org/';
  var ESRI = 'https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?f=json&countryCode=SGP&maxLocations=1&SingleLine=';
  var LIC = { 'cc0': 'CC0', 'cc-by': 'CC BY' }, OPTOUT = window.BEV_OPTOUT || [], F = 'Inter, system-ui, sans-serif';
  var now = new Date(), sg = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000), YEAR = sg.getMonth() >= 10 ? sg.getFullYear() : sg.getFullYear() - 1;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var STATUS = { cr: 'Critically endangered', en: 'Endangered', vu: 'Vulnerable', nt: 'Near threatened' };
  var W = 1080, H = 1920, S = null, SQ = null, busy = false;
  each('[data-y]', function (e) { e.textContent = YEAR; });

  function each(sel, f) { Array.prototype.forEach.call(document.querySelectorAll(sel), f); }
  function J(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function fmt(n) { return (+n).toLocaleString('en-SG'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function inSG(lat, lng) { return lat > 1.15 && lat < 1.48 && lng > 103.59 && lng < 104.1; }
  function say(t, bad) { var p = $('#uwSay'); p.textContent = t; p.classList.toggle('bad', !!bad); }
  function cap(q) { return q.replace(/\b[a-z]/g, function (m) { return m.toUpperCase(); }); }
  function nameOf(a) { return a.neighbourhood || a.suburb || a.quarter || a.residential || a.road || a.city_district || a.town || 'Your street'; }
  function load(url) { return new Promise(function (ok) { var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = url + '?uw=1'; }); }

  /* the all-time squares, to say how this spot ranks */
  fetch('assets/data/squares.json').then(function (r) { return r.json(); }).then(function (d) { SQ = d; }).catch(function () {});
  function rank(lat, lng) { if (!SQ) return null; var r = Math.floor((lat - SQ.lat0) / SQ.dlat), c = Math.floor((lng - SQ.lng0) / SQ.dlng), mine = 0, lo = 0;
    SQ.cells.forEach(function (x) { if (x[0] === r && x[1] === c) mine = x[2]; }); SQ.cells.forEach(function (x) { if (x[2] < mine) lo++; });
    var n = c, s = ''; do { s = String.fromCharCode(65 + n % 26) + s; n = Math.floor(n / 26) - 1; } while (n >= 0);
    return { pct: mine ? Math.round(lo / SQ.cells.length * 100) : 0, code: s + (SQ.rows - r), kinds: mine }; }

  /* ---- the numbers ---- */
  function box(lat, lng, h) { return 'swlat=' + (lat - h).toFixed(4) + '&swlng=' + (lng - h).toFixed(4) + '&nelat=' + (lat + h).toFixed(4) + '&nelng=' + (lng + h).toFixed(4); }
  function gather(lat, lng, half) { var q = box(lat, lng, half) + '&d1=' + YEAR + '-01-01&d2=' + YEAR + '-12-31&quality_grade=research&captive=false&iconic_taxa=Mammalia,Aves,Reptilia,Amphibia';
    return Promise.all([J(INAT + 'observations/species_counts?' + q + '&per_page=200'), J(INAT + 'observations/histogram?' + q + '&date_field=observed&interval=month_of_year')]).then(function (a) {
      var sp = (a[0].results || []).filter(function (x) { var t = x.taxon || {}; return t.rank === 'species' && !/domestic|feral/i.test(t.preferred_common_name || ''); });
      return { sp: sp, kinds: sp.length, seen: sp.reduce(function (n, x) { return n + x.count; }, 0), months: (a[1].results || {}).month_of_year || {}, half: half }; }); }
  function photo(t) { return J(INAT + 'observations?place_id=6734&taxon_id=' + t.id + '&photo_license=cc0,cc-by&quality_grade=research&captive=false&order_by=votes&order=desc&per_page=4').then(function (d) {
      var hit = null; (d.results || []).forEach(function (o) { var p = (o.photos || [])[0], u = o.user || {}; if (!hit && p && LIC[p.license_code] && OPTOUT.indexOf(u.login) < 0) hit = { url: p.url.replace('square', 'medium'), by: u.name || u.login, lic: LIC[p.license_code] }; });
      if (!hit) return null; return load(hit.url).then(function (im) { hit.im = im; return im ? hit : null; }); }).catch(function () { return null; }); }
  function persona(d) { var g = { Aves: 0, Reptilia: 0, Mammalia: 0, Amphibia: 0 }, names = d.sp.map(function (x) { return (x.taxon.preferred_common_name || '').toLowerCase(); }).join('|');
    d.sp.forEach(function (x) { var k = x.taxon.iconic_taxon_name; if (g[k] !== undefined) g[k]++; }); d.mix = g; var n = d.kinds || 1;
    if (/otter/.test(names)) return ['Otter Country', 'Otters were recorded here this year. Not many streets can say that.'];
    if (/hornbill/.test(names)) return ['Hornbill Heights', 'Hornbills were recorded here this year. They went missing from Singapore once.'];
    if (g.Reptilia / n >= 0.2) return ['Reptile Row', 'At least one kind in five here has scales.'];
    if (g.Amphibia / n >= 0.1) return ['Frog Chorus', 'Enough frogs on record to keep the whole block awake.'];
    if (g.Mammalia / n >= 0.15) return ['Mammal Corner', 'More furry neighbours than most streets manage.'];
    if (g.Aves / n >= 0.85 && n >= 20) return ['Bird Estate', 'Nearly everything on record here has wings.'];
    return ['Mixed Kampung', 'A bit of everything: wings, scales and fur.']; }

  /* ---- drawing ---- */
  function cv(label) { var c = document.createElement('canvas'); c.width = W; c.height = H; c.setAttribute('role', 'img'); c.setAttribute('aria-label', label); return c; }
  function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  function lines(g, t, maxW) { var out = [], cur = ''; String(t).split(' ').forEach(function (w) { var n = cur ? cur + ' ' + w : w; if (g.measureText(n).width > maxW && cur) { out.push(cur); cur = w; } else cur = n; }); if (cur) out.push(cur); return out; }
  function para(g, t, x, y, maxW, lh) { lines(g, t, maxW).forEach(function (l, i) { g.fillText(l, x, y + i * lh); }); return y + lines(g, t, maxW).length * lh; }
  function fit(g, t, maxW, size, weight) { var z = size; g.font = weight + ' ' + z + 'px ' + F; while (g.measureText(t).width > maxW && z > 40) { z -= 6; g.font = weight + ' ' + z + 'px ' + F; } return z; }
  function cover(g, im, x, y, w, h) { var k = Math.max(w / im.width, h / im.height), iw = im.width * k, ih = im.height * k; g.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); }
  function poss(n) { return n + (/s$/i.test(n) ? '’' : '’s'); }
  function foot(g, col, extra) { if (!extra && S.opts.by) extra = 'Unwrapped by ' + S.opts.by + ' · for ACRES, Singapore’s wildlife rescue charity'; g.fillStyle = col; g.font = '600 30px ' + F; g.textAlign = 'left'; g.fillText('STREET UNWRAPPED ' + YEAR, 80, H - 96); g.font = '500 26px ' + F; g.globalAlpha = .8;
    g.fillText(extra || 'Sightings: iNaturalist · for ACRES, Singapore’s wildlife rescue charity', 80, H - 56); g.globalAlpha = 1; }
  function kick(g, t, col, y) { g.fillStyle = col; g.font = '800 40px ' + F; g.textAlign = 'left'; g.fillText(t.toUpperCase().split('').join(' ').replace(/   /g, '    '), 80, y || 210); }

  function cards(d) { var out = [], c, g, P = persona(d), top = d.sp.slice(0, 5), peak = 1, mx = 0, k, km = d.half > 0.008 ? 'two kilometres' : 'a kilometre';
    for (k = 1; k <= 12; k++) if ((d.months[k] || 0) > mx) { mx = d.months[k]; peak = k; }

    /* 1 cover */
    c = cv('Cover: ' + S.name + ', unwrapped, ' + YEAR); g = c.getContext('2d'); g.fillStyle = '#f2591c'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 6; for (k = 0; k < 9; k++) { g.beginPath(); g.arc(W + 60, 420, 180 + k * 150, 0, 7); g.stroke(); }
    kick(g, S.opts.to ? 'For ' + S.opts.to : S.opts.name ? poss(S.opts.name) + ' street' : 'Your street', '#14110d'); g.fillStyle = '#fff'; g.font = '800 196px ' + F; g.fillText('Un-', 70, 760); g.fillText('wrapped.', 70, 950);
    g.lineWidth = 10; g.strokeStyle = '#14110d'; g.font = '800 400px ' + F; g.strokeText(YEAR, 60, 1360); g.fillStyle = '#ffd23f'; g.fillText(YEAR, 60, 1360);
    g.font = '800 64px ' + F; var nm = S.name, nw; fit(g, nm, 840, 64, '800'); nw = g.measureText(nm).width; g.fillStyle = '#14110d'; rr(g, 70, 1470, nw + 90, 130, 65); g.fill(); g.fillStyle = '#fff'; g.fillText(nm, 115, 1556);
    foot(g, '#14110d'); out.push(c);

    /* 2 the count */
    c = cv(d.kinds + ' kinds of wild animal and ' + d.seen + ' sightings recorded this year'); g = c.getContext('2d'); g.fillStyle = '#0f3d2e'; g.fillRect(0, 0, W, H);
    kick(g, 'This year', '#7fe0b0'); g.fillStyle = '#ffd23f'; var z = fit(g, fmt(d.kinds), 920, 560, '800'); g.fillText(fmt(d.kinds), 60, 820);
    g.fillStyle = '#fff'; g.font = '800 92px ' + F; var y = para(g, 'kinds of wild neighbour were recorded within ' + km + ' of you.', 80, 980, 900, 104);
    g.fillStyle = '#7fe0b0'; g.font = '600 56px ' + F; para(g, fmt(d.seen) + ' verified sightings, each one logged by somebody who stopped to look.', 80, y + 70, 900, 70);
    foot(g, '#fff'); out.push(c);

    /* 3 top five */
    c = cv('Top five: ' + top.map(function (x) { return x.taxon.preferred_common_name || x.taxon.name; }).join(', ')); g = c.getContext('2d'); g.fillStyle = '#f4efe2'; g.fillRect(0, 0, W, H);
    kick(g, 'Your top five', '#c2410c'); g.fillStyle = '#14110d'; g.font = '800 120px ' + F; g.fillText('Most seen.', 76, 380);
    top.forEach(function (x, i) { var yy = 500 + i * 250, t = x.taxon, nm2 = t.preferred_common_name || t.name;
      g.fillStyle = '#c2410c'; g.font = '800 110px ' + F; g.textAlign = 'left'; g.fillText(i + 1, 80, yy + 130);
      g.save(); rr(g, 190, yy, 200, 200, 100); g.clip(); g.fillStyle = '#d9d0bc'; g.fillRect(190, yy, 200, 200); if (x.ph && x.ph.im) cover(g, x.ph.im, 190, yy, 200, 200); g.restore();
      g.fillStyle = '#14110d'; fit(g, nm2, 590, 60, '800'); g.fillText(nm2, 420, yy + 96); g.fillStyle = '#6d6552'; g.font = '600 40px ' + F; g.fillText(fmt(x.count) + (x.count === 1 ? ' sighting' : ' sightings'), 420, yy + 156); });
    foot(g, '#14110d', 'Photos: ' + top.filter(function (x) { return x.ph; }).map(function (x) { return x.ph.by + ' (' + x.ph.lic + ')'; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ').slice(0, 74)); out.push(c);

    /* 4 the season */
    c = cv('Busiest month: ' + MONTHS[peak - 1]); g = c.getContext('2d'); g.fillStyle = '#1c2260'; g.fillRect(0, 0, W, H);
    kick(g, 'Peak season', '#ffd23f'); g.fillStyle = '#fff'; g.font = '800 84px ' + F; g.fillText('Your street was', 78, 400); g.fillText('busiest in', 78, 500);
    g.fillStyle = '#ffd23f'; fit(g, MONTHS[peak - 1] + '.', 920, 230, '800'); g.fillText(MONTHS[peak - 1] + '.', 70, 760);
    for (k = 1; k <= 12; k++) { var v = d.months[k] || 0, bh = mx ? Math.max(14, v / mx * 620) : 14, bx = 80 + (k - 1) * 78; g.fillStyle = k === peak ? '#ffd23f' : 'rgba(255,255,255,.3)'; rr(g, bx, 1560 - bh, 56, bh, 14); g.fill();
      g.fillStyle = k === peak ? '#ffd23f' : 'rgba(255,255,255,.7)'; g.font = '700 30px ' + F; g.textAlign = 'center'; g.fillText(MONTHS[k - 1][0], bx + 28, 1616); }
    g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '500 40px ' + F; g.fillText(fmt(mx) + ' sightings that month', 80, 1710); foot(g, '#fff'); out.push(c);

    /* 5 the rarest */
    var rare = d.rare, rn = rare ? (rare.taxon.preferred_common_name || rare.taxon.name) : '';
    c = cv((rare && STATUS[rare.st] ? 'Most at risk: ' : 'Rarest neighbour: ') + rn); g = c.getContext('2d'); g.fillStyle = '#17120a'; g.fillRect(0, 0, W, H);
    if (rare && rare.ph && rare.ph.im) cover(g, rare.ph.im, 0, 0, W, H);
    var gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(10,8,5,.78)'); gr.addColorStop(.28, 'rgba(10,8,5,.05)'); gr.addColorStop(.52, 'rgba(10,8,5,.1)'); gr.addColorStop(1, 'rgba(10,8,5,.96)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    kick(g, rare && STATUS[rare.st] ? 'Most at risk' : 'Your rarest neighbour', '#ffd23f'); g.fillStyle = '#fff'; g.font = '800 130px ' + F; y = 1330; lines(g, rn, 920).slice(0, 3).forEach(function (l, i) { g.fillText(l, 76, y + i * 136); }); y += lines(g, rn, 920).slice(0, 3).length * 136;
    g.fillStyle = '#ffd23f'; g.font = '700 50px ' + F; g.fillText(rare ? (STATUS[rare.st] ? STATUS[rare.st] + ' worldwide.' : 'Seen just ' + rare.count + (rare.count === 1 ? ' time' : ' times') + ' here this year.') : '', 80, y - 30);
    foot(g, '#fff', rare && rare.ph ? 'Photo: ' + rare.ph.by + ', ' + rare.ph.lic + ' · the same kind of animal, in Singapore' : null); out.push(c);

    /* 6 the personality */
    c = cv('Your street is a ' + P[0]); g = c.getContext('2d'); g.fillStyle = '#0f8f77'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.1)'; for (k = 0; k < 6; k++) { rr(g, -100 + k * 60, 1180 + k * 60, 1400, 44, 22); g.fill(); }
    kick(g, 'Your street is', '#0b1c3e'); g.fillStyle = '#fff'; g.font = '800 190px ' + F; y = 560; P[0].split(' ').forEach(function (w, i) { fit(g, w + (i === P[0].split(' ').length - 1 ? '.' : ''), 920, 190, '800'); g.fillText(w + (i === P[0].split(' ').length - 1 ? '.' : ''), 70, y); y += 196; });
    g.fillStyle = '#0b1c3e'; g.font = '700 58px ' + F; y = para(g, P[1], 80, y + 20, 900, 72);
    var mixN = [['Birds', d.mix.Aves], ['Reptiles', d.mix.Reptilia], ['Mammals', d.mix.Mammalia], ['Frogs', d.mix.Amphibia]], mm = Math.max(d.mix.Aves, d.mix.Reptilia, d.mix.Mammalia, d.mix.Amphibia, 1);
    mixN.forEach(function (x, i) { var yy = 1260 + i * 84; g.fillStyle = '#fff'; g.font = '700 40px ' + F; g.fillText(x[0], 80, yy + 34); g.fillStyle = 'rgba(255,255,255,.25)'; rr(g, 300, yy, 560, 40, 20); g.fill(); g.fillStyle = '#ffd23f'; rr(g, 300, yy, Math.max(40, x[1] / mm * 560), 40, 20); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'right'; g.fillText(x[1], 1000, yy + 34); g.textAlign = 'left'; });
    if (S.rank && S.rank.kinds) { g.fillStyle = '#0b1c3e'; g.font = '600 40px ' + F; para(g, 'On the all-time record, this square has more kinds than ' + S.rank.pct + '% of Singapore.', 80, 1660, 920, 52); }
    foot(g, '#fff'); out.push(c);

    /* 7 the ask */
    c = cv('Give them a ' + (YEAR + 1) + '. ACRES wildlife rescue hotline 9783 7782'); g = c.getContext('2d'); g.fillStyle = '#0b100d'; g.fillRect(0, 0, W, H);
    kick(g, 'One more thing', '#f2591c'); g.fillStyle = '#fff'; g.font = '800 200px ' + F; g.fillText('Give', 70, 620); g.fillText('them a', 70, 820); g.fillStyle = '#ffd23f'; g.fillText((YEAR + 1) + '.', 70, 1020);
    g.fillStyle = 'rgba(255,255,255,.86)'; g.font = '600 54px ' + F; y = para(g, 'When one of your ' + fmt(d.kinds) + ' kinds of neighbour is hurt or trapped, ACRES is who comes.', 80, 1180, 900, 68);
    g.fillStyle = '#f2591c'; rr(g, 80, y + 40, 920, 150, 75); g.fill(); g.fillStyle = '#fff'; g.font = '800 62px ' + F; g.textAlign = 'center'; g.fillText('giving.sg/acres', 540, y + 136); g.textAlign = 'left';
    g.fillStyle = '#fff'; g.font = '700 48px ' + F; g.fillText('Rescue hotline 9783 7782', 80, y + 290); g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '500 40px ' + F; g.fillText('7am to 1am, every day', 80, y + 346); if (S.opts.from) { g.fillStyle = '#ffd23f'; g.font = '700 54px ' + F; g.fillText('From ' + S.opts.from, 80, y + 450); }
    foot(g, '#fff', 'A prototype by CVC Engineers, an advocate for ACRES. Not an ACRES product.'); out.push(c);
    return out; }

  /* ---- putting it on the page ---- */
  function save(c, i) { c.toBlob(function (b) { if (!b) return; var u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = 'street-unwrapped-' + YEAR + '-' + (i + 1) + '.jpg'; document.body.appendChild(l); l.click(); l.parentNode.removeChild(l); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }, 'image/jpeg', .9); }
  function share(c, i) { c.toBlob(function (b) { if (!b) return; var f = new File([b], 'street-unwrapped-' + (i + 1) + '.jpg', { type: 'image/jpeg' }); if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: 'Street Unwrapped ' + YEAR }).catch(function () {}); else save(c, i); }, 'image/jpeg', .9); }
  function show(d, again) { S.d = d; var list = cards(d), row = $('#uwRow'); S.list = list; row.innerHTML = '';
    list.forEach(function (c, i) { var f = document.createElement('figure'), b = document.createElement('div'); f.className = 'uw-card'; b.className = 'uw-act';
      b.innerHTML = '<button type="button" data-a="save">Save</button><button type="button" data-a="share">Share</button>'; b.addEventListener('click', function (e) { var a = e.target.getAttribute('data-a'); if (a === 'save') save(c, i); if (a === 'share') share(c, i); });
      f.appendChild(c); f.appendChild(b); row.appendChild(f); });
    $('#uwAll').onclick = function () { list.forEach(function (c, i) { setTimeout(function () { save(c, i); }, i * 350); }); };
    $('#uwPoster').href = 'shop.html?place=' + S.lat + ',' + S.lng + ',' + encodeURIComponent(S.name);
    $('#uwSquare').href = 'square.html' + (S.rank ? '#' + S.rank.code : '');
    $('#uwOut').hidden = false; $('#uwPlace').textContent = S.name; if (again) return;
    $('#uwOut').scrollIntoView({ behavior: 'smooth', block: 'start' }); say('Done. Seven cards for ' + S.name + '. Save them or send them on.'); }

  function make(lat, lng, name) { if (busy) return; if (!inSG(lat, lng)) { say('That spot is outside Singapore. This works for places in Singapore.', true); return; }
    busy = true; S = { lat: lat, lng: lng, name: name, rank: rank(lat, lng), opts: {} }; say('Counting ' + YEAR + ' around ' + name + '…');
    gather(lat, lng, 0.0055).then(function (d) { return d.kinds >= 5 ? d : gather(lat, lng, 0.011); }).then(function (d) {
      if (!d.kinds) { busy = false; say('Nobody recorded a wild animal near ' + name + ' in ' + YEAR + '. That is not the same as none living there. Try a park or a canal nearby.', true); return; }
      var rare = null; d.sp.forEach(function (x) { var st = ((x.taxon.conservation_status || {}).status || '').toLowerCase(), sc = (STATUS[st] ? ({ cr: 0, en: 1, vu: 2, nt: 3 })[st] : 9) * 1e9 + (x.taxon.observations_count || 1e8); if (!rare || sc < rare.sc) rare = { taxon: x.taxon, count: x.count, st: st, sc: sc }; });
      d.rare = rare; say('Fetching photographs…');
      var want = d.sp.slice(0, 5).map(function (x) { return photo(x.taxon).then(function (p) { x.ph = p; }); }); want.push(photo(rare.taxon).then(function (p) { rare.ph = p; }));
      return Promise.all(want).then(function () { return document.fonts && document.fonts.ready; }).then(function () { busy = false; show(d); }); })
      .catch(function () { busy = false; say('The sightings service did not answer. Wait a minute and try again.', true); }); }

  /* the paid editions: the basket opens ACRES' own page on Giving.sg; when the visitor comes back the cards are redrawn with the names and saved */
  function upsay(t) { $('#uwUpSay').textContent = t; }
  each('[data-up]', function (b) { b.addEventListener('click', function () { if (!S || !S.d || !window.BEV_BASKET) return; var k = b.getAttribute('data-up'), v = function (id) { return ($(id).value || '').trim().replace(/[<>]/g, ''); }, o, item;
    if (k === 'name') { if (!v('#uwName')) { upsay('Type the name for the cover first.'); $('#uwName').focus(); return; } o = { name: v('#uwName') }; item = { id: 'unwrapped-name', title: 'Street Unwrapped · name edition', sub: poss(o.name) + ' street · ' + S.name, amount: 5 }; }
    if (k === 'gift') { if (!v('#uwTo') || !v('#uwFrom')) { upsay('Type both names first: theirs and yours.'); $(v('#uwTo') ? '#uwFrom' : '#uwTo').focus(); return; } o = { to: v('#uwTo'), from: v('#uwFrom') }; item = { id: 'unwrapped-gift', title: 'Street Unwrapped · gift edition', sub: 'For ' + o.to + ', from ' + o.from + ' · ' + S.name, amount: 10 }; }
    if (k === 'co') { if (!v('#uwCo')) { upsay('Type the company or estate name first.'); $('#uwCo').focus(); return; } o = { by: v('#uwCo') }; item = { id: 'unwrapped-company', title: 'Street Unwrapped · company edition', sub: 'Unwrapped by ' + o.by + ' · ' + S.name, amount: 300 }; }
    item.thumb = 'assets/img/mark-96.png'; item.get = function () { S.opts = o; show(S.d, true); S.list.forEach(function (c, i) { setTimeout(function () { save(c, i); }, i * 350); }); upsay('Redrawn and saving. Thank you.'); $('#uwRow').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    window.BEV_BASKET.add(item); upsay('Added to your basket. Check out, give on Giving.sg, then come back to unlock.'); }); });

  function esri(q) { return J(ESRI + encodeURIComponent(q)).then(function (d) { var c = (d.candidates || [])[0]; if (!c || c.score < 80 || !inSG(c.location.y, c.location.x)) throw new Error('none'); return { lat: +c.location.y.toFixed(4), lng: +c.location.x.toFixed(4) }; }); }
  function notFound() { say('That place was not found. Try a postal code, a road name or an estate.', true); }
  $('#uwFind').addEventListener('submit', function (e) { e.preventDefault(); var q = $('#uwQ').value.trim(); if (!q) return; say('Finding that place…');
    var code = (q.replace(/singapore|\s/gi, '').match(/^s?(\d{6})$/i) || [])[1];
    if (code) { esri(code).then(function (p) { return J(OSM + 'reverse?format=json&zoom=16&lat=' + p.lat + '&lon=' + p.lng).then(function (r) { make(p.lat, p.lng, nameOf(r.address || {})); }, function () { make(p.lat, p.lng, 'Singapore ' + code); }); }, notFound); return; }
    J(OSM + 'search?format=json&limit=1&addressdetails=1&countrycodes=sg&q=' + encodeURIComponent(q)).then(function (r) { if (!r.length) throw new Error('none'); make(+(+r[0].lat).toFixed(4), +(+r[0].lon).toFixed(4), cap(q)); })
      .catch(function () { return esri(q).then(function (p) { make(p.lat, p.lng, cap(q)); }, notFound); }); });
  $('#uwHere').addEventListener('click', function () { if (!navigator.geolocation) { say('This device will not share its location. Type a place instead.', true); return; } say('Finding where you are…');
    navigator.geolocation.getCurrentPosition(function (p) { var lat = +p.coords.latitude.toFixed(3), lng = +p.coords.longitude.toFixed(3);
      J(OSM + 'reverse?format=json&zoom=15&lat=' + lat + '&lon=' + lng).then(function (r) { make(lat, lng, nameOf(r.address || {})); }).catch(function () { make(lat, lng, 'Your street'); }); },
      function () { say('Location was not shared. Type a place instead.', true); }, { timeout: 10000, maximumAge: 600000 }); });
  $('#uwChips').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; make(+b.dataset.lat, +b.dataset.lng, b.textContent); });
  var pm = /[?&]place=([\d.]+),([\d.]+),([^&]+)/.exec(location.search); if (pm) setTimeout(function () { make(+pm[1], +pm[2], decodeURIComponent(pm[3])); }, 600);
})();
