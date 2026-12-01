/* Wild Cards (game.html): a prototype of a walking game. Real sightings near the player become hidden cards at the
   places they were recorded. Walk to within 60 m of a place and its card turns over: the real photograph, the animal's
   name, how rare it is round here. You collect places, not animals: nothing rewards getting close to a living thing.
   Sightings and photographs come from iNaturalist (CC0 / CC BY only, each credited). The player's position stays in the
   browser, except that the starting spot, rounded to about 100 m, is sent to iNaturalist to fetch what was seen nearby. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var host = $('#gm'); if (!host) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var LIC = { 'cc0': 'CC0', 'cc-by': 'CC BY' }, OPTOUT = window.BEV_OPTOUT || [], REACH = 60, RANGE = 0.6;
  var RARE = [['common', 'Common'], ['uncommon', 'Uncommon'], ['rare', 'Rare'], ['legend', 'Legendary']];
  var TIP = { Ave: 'A young bird on the ground is often fine: its parents are near. Watch from a distance before you call.', Mam: 'Never feed it and never corner it. Give it room and it will move on.', Rep: 'Keep back and keep pets away. Most snakes and lizards only want to leave.', Amp: 'Frogs breathe through their skin. Please do not pick one up.' };
  var map = null, me = null, meMark = null, traces = [], marks = {}, watch = null, demo = false, busy = false, album = {};
  try { album = JSON.parse(localStorage.getItem('bevCards') || '{}'); } catch (e) { album = {}; }
  var J = function (u) { return fetch(u, { headers: { Accept: 'application/json' } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
  function say(t) { $('#gmSay').textContent = t; }
  function when(s) { var a = String(s || '').split('-'); return a.length === 3 ? (+a[2]) + ' ' + MON[+a[1] - 1] + ' ' + a[0] : ''; }
  function dist(a, b) { var R = 6371000, p = Math.PI / 180, x = (b[0] - a[0]) * p * Math.cos((a[1] + b[1]) / 2 * p), y = (b[1] - a[1]) * p; return Math.sqrt(x * x + y * y) * R; }
  function compass(a, b) { var d = Math.atan2((b[0] - a[0]) * Math.cos(a[1] * Math.PI / 180), b[1] - a[1]) * 180 / Math.PI; return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(((d + 360) % 360) / 45) % 8]; }
  function ring(c, m) { var out = []; for (var i = 0; i <= 48; i++) { var a = i / 48 * 2 * Math.PI; out.push([c[0] + m / 111320 * Math.cos(a) / Math.cos(c[1] * Math.PI / 180), c[1] + m / 110574 * Math.sin(a)]); } return { type: 'Feature', geometry: { type: 'LineString', coordinates: out }, properties: {} }; }
  function keep() { try { localStorage.setItem('bevCards', JSON.stringify(album)); } catch (e) {} }
  /* score: knowing and caring, never catching */
  var score = 0, pending = null; try { score = +localStorage.getItem('bevScore') || 0; } catch (e) {}
  function points(n) { score += n; try { localStorage.setItem('bevScore', score); } catch (e) {} $('#gmPts').textContent = score.toLocaleString('en-SG'); $('#gmLv').textContent = 1 + Math.floor(Math.sqrt(score / 150)); }
  /* powers: what that kind of animal does for the neighbourhood. Broad, well-established roles by family; an animal
     that fits none keeps the plain truth that it is part of the food web. */
  var POWER = { hunt: ['Hunter', 'Keeps other animals in balance by hunting them.'], pest: ['Pest controller', 'Eats the insects and rats that would otherwise overrun us.'], seed: ['Seed spreader', 'Eats fruit and plants new trees wherever it goes.'],
    pollen: ['Pollinator', 'Carries pollen from flower to flower as it feeds.'], clean: ['Cleaner', 'Eats what has died, so nothing is left to rot.'], fish: ['Fisher', 'Hunts fish and shows that the water is alive.'], web: ['Neighbour', 'Eats something and feeds something. That is the food web.'] };
  var RULES = [[/sunbird|spiderhunter|flowerpecker/i, 'pollen'], [/hornbill|bulbul|barbet|koel|green pigeon|fruit dove|starling|civet|squirrel|macaque|fruit bat|flying fox|oriole/i, 'seed'],
    [/kingfisher|heron|egret|bittern|tern|cormorant|darter|otter|osprey|fish eagle|fish owl/i, 'fish'], [/eagle|hawk|kite|falcon|owl|crocodile|shikra|goshawk|baza|buzzard/i, 'hunt'],
    [/crow|monitor|vulture|myna|adjutant/i, 'clean'], [/snake|python|cobra|viper|racer|krait|gecko|lizard|skink|agamid|frog|toad|swift|swallow|flycatcher|bee-eater|drongo|nightjar|woodpecker|tailorbird|fantail|shrew|bat|pangolin|warbler|shrike/i, 'pest']];
  function power(name) { for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(name)) return RULES[i][1]; return 'web'; }
  var QUIZ = {
    Ave: [['A young bird is on the ground, feathered and hopping. What is usually best?', 'Leave it and watch from a distance', 'Take it home and feed it', 'Put it in the nearest tree'], ['A bird flies into your flat. What helps most?', 'Open the windows, dim the room, step back', 'Chase it with a towel', 'Shut every window']],
    Mam: [['A wild monkey or otter comes close. What do you do?', 'Stay calm, keep your distance, never feed it', 'Offer it a snack', 'Run at it to scare it'], ['Why should wild mammals never be fed?', 'They lose their fear and stop finding their own food', 'They do not like our food', 'It is fine in small amounts']],
    Rep: [['You see a snake on a path. What now?', 'Stop, step back slowly and let it leave', 'Poke it with a stick', 'Pick it up by the tail'], ['A monitor lizard is sunning itself by a canal. What is it doing?', 'Warming up: it needs the sun to get going', 'Looking for people to chase', 'It is ill']],
    Amp: [['Why should you not pick up a frog?', 'Its skin is delicate and it breathes partly through it', 'It will bite', 'It brings bad luck'], ['Frogs are calling loudly after rain. Why?', 'They are calling for a mate', 'They are in pain', 'They are warning of a flood']]
  };
  function ask(t) { var bank = QUIZ[t.g] || QUIZ.Mam, q = bank[Math.floor(Math.random() * bank.length)], opts = q.slice(1).map(function (a, i) { return { a: a, ok: i === 0 }; }).sort(function () { return Math.random() - 0.5; }), box = $('#gmQuiz');
    $('#gmTip').hidden = true; box.hidden = false; $('#gmKeep').hidden = true;
    box.innerHTML = '<b>' + esc(q[0]) + '</b>' + opts.map(function (o, i) { return '<button type="button" data-i="' + i + '">' + esc(o.a) + '</button>'; }).join('');
    box.onclick = function (e) { var b = e.target.closest('button'); if (!b || box.dataset.done) return; box.dataset.done = '1'; var o = opts[+b.dataset.i];
      Array.prototype.forEach.call(box.querySelectorAll('button'), function (x, i) { x.className = opts[i].ok ? 'ok' : x === b ? 'no' : ''; x.disabled = true; });
      points(o.ok ? 50 : 10); box.insertAdjacentHTML('beforeend', '<em>' + (o.ok ? 'Right. +50' : 'Now you know. +10') + '</em>'); pending.stage = 2; $('#gmKeep').hidden = false; $('#gmKeep').textContent = 'Let it go'; bonus(); }; }
  /* a working neighbourhood: four different powers found in one place. Cards never fight; they score together */
  function bonus() { var has = {}, n = 0; traces.forEach(function (t) { if (album[t.id] && t.p !== 'web' && !has[t.p]) { has[t.p] = 1; n++; } }); var key = 'bevSet' + traces.map(function (t) { return t.id; }).slice(0, 3).join('');
    try { if (n >= 4 && !localStorage.getItem(key)) { localStorage.setItem(key, '1'); points(200); setTimeout(function () { say('A working neighbourhood: four different powers in one place. +200'); }, 500); } } catch (e) {} }

  function initMap(c) {
    var IMG = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
    map = new maplibregl.Map({ container: 'gmMap', attributionControl: false, center: c, zoom: 16.2, pitch: 50, bearing: 0, maxZoom: 18, minZoom: 13,
      style: { version: 8, sources: { sat: { type: 'raster', tiles: [IMG + 'World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 18 }, place: { type: 'raster', tiles: [IMG + 'Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 18 } },
        layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#05090a' } }, { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-brightness-max': 0.5, 'raster-saturation': -0.6 } }, { id: 'place', type: 'raster', source: 'place', paint: { 'raster-opacity': 0.7 } }] } });
    map.on('load', function () { map.addSource('reach', { type: 'geojson', data: ring(c, REACH) });
      map.addLayer({ id: 'reach', type: 'line', source: 'reach', paint: { 'line-color': '#ffcf6b', 'line-width': 2, 'line-dasharray': [2, 2], 'line-opacity': 0.8 } }); });
    var el = document.createElement('div'); el.className = 'gm-me'; meMark = new maplibregl.Marker({ element: el }).setLngLat(c).addTo(map);
  }
  function place(c) { me = c; if (!map) initMap(c); meMark.setLngLat(c); if (map.getSource('reach')) map.getSource('reach').setData(ring(c, REACH)); map.easeTo({ center: c, duration: 600 }); check(); }

  /* ── the hidden cards: one per kind of animal, at the place it was really seen ── */
  function hunt(c) { say('Listening for your wild neighbours…');
    return J('https://api.inaturalist.org/v1/observations?lat=' + c[1].toFixed(3) + '&lng=' + c[0].toFixed(3) + '&radius=' + RANGE + '&quality_grade=research&captive=false&iconic_taxa=Mammalia,Aves,Reptilia,Amphibia&photo_license=cc0,cc-by&order_by=votes&order=desc&per_page=200').then(function (d) {
      var by = {}, n = {};
      (d.results || []).forEach(function (o) { var t = o.taxon || {}, p = (o.photos || [])[0], u = o.user || {}, l = (o.location || '').split(',');
        if (!p || !LIC[p.license_code] || l.length !== 2 || OPTOUT.indexOf(u.login) >= 0 || /domestic|feral/i.test(t.preferred_common_name || '') || (t.rank_level || 99) > 10) return;
        n[t.id] = (n[t.id] || 0) + 1;
        if (!by[t.id]) by[t.id] = { id: t.id, name: t.preferred_common_name || t.name, g: (t.iconic_taxon_name || '').slice(0, 3), oc: t.observations_count || 0, p: power(t.preferred_common_name || t.name || ''), threat: /^(vu|en|cr)$|vulnerable|endangered/i.test(((t.conservation_status || {}).status || '') + '|' + ((t.conservation_status || {}).status_name || '')), ll: [+l[1], +l[0]], date: o.observed_on, by: u.name || u.login, lic: p.license_code, url: p.url.replace('square', 'medium'), obs: o.id }; });
      var list = Object.keys(by).map(function (k) { by[k].n = n[k]; return by[k]; }).sort(function (a, b) { return a.n - b.n; });
      /* rarity: a threatened status, or how seldom that kind of animal is recorded anywhere */
      list.forEach(function (t) { t.r = t.threat || t.oc < 4000 ? 3 : t.oc < 15000 ? 2 : t.oc < 60000 ? 1 : 0; });
      traces = list.slice(0, 30); pins(); return traces.length; }); }
  function pins() { Object.keys(marks).forEach(function (k) { marks[k].remove(); }); marks = {};
    traces.forEach(function (t) { var el = document.createElement('button'); el.type = 'button'; el.className = 'gm-pin r' + t.r + (album[t.id] ? ' got' : ''); el.setAttribute('aria-label', album[t.id] ? t.name : 'A hidden card');
      if (album[t.id]) el.style.backgroundImage = 'url(' + t.url + ')';
      el.addEventListener('click', function () { if (album[t.id]) show(t, false); else say('That one is ' + Math.round(dist(me, t.ll)) + ' m to the ' + compass(me, t.ll) + '. Walk within ' + REACH + ' m to turn it over.'); });
      marks[t.id] = new maplibregl.Marker({ element: el }).setLngLat(t.ll).addTo(map); }); hud(); }
  function nearest() { var best = null; traces.forEach(function (t) { if (album[t.id]) return; var d = dist(me, t.ll); if (!best || d < best.d) best = { t: t, d: d }; }); return best; }
  function hud() { var got = traces.filter(function (t) { return album[t.id]; }).length, b = me ? nearest() : null;
    $('#gmGot').textContent = got; $('#gmAll').textContent = traces.length; $('#gmBar').style.width = (traces.length ? got / traces.length * 100 : 0) + '%'; $('#gmTotal').textContent = Object.keys(album).length;
    if (!traces.length) return;
    if (!b) { say('You have turned over every card round here. Try another place.'); $('#gmWalk').hidden = true; return; }
    say('Nearest hidden card: ' + Math.round(b.d) + ' m to the ' + compass(me, b.t.ll) + '.'); $('#gmWalk').hidden = !demo; }
  function check() { if (busy || !me) return; var b = nearest(); if (b && b.d <= REACH) show(b.t, true); else hud(); }

  /* ── a card turns over ── */
  /* ── the shot: hold the animal in the ring with slow hands. Nothing is caught; steadiness is the whole skill ── */
  var GRADE = ['A glimpse', 'A good shot', 'A clean shot'], RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function lens(t, done) { busy = true;
    var box = $('#gmLens'), ask = $('#gmAsk'), view = $('#gmView'), ring = $('#gmRing'), blur = $('#gmBlur'), cam = $('#gmCam'), big = t.url.replace('medium', 'large');
    var p = 0, slips = 0, was = false, px = -999, py = -999, t0 = 0, last = 0, live = true, stream = null, usingCam = false, gyro = false, a0 = null, b0 = null, yaw = 0, pitch = 0;
    var off = (Math.random() < 0.5 ? -1 : 1) * (25 + Math.random() * 30);                       // where it sits: so many degrees left or right of where you first look
    $('#gmCard').hidden = true; $('#gmKeep').hidden = true; ask.hidden = false; view.hidden = true; $('#gmLsay').textContent = ''; $('#gmMeter').style.width = '0%'; box.hidden = false; $('#gmReveal').hidden = false;
    view.className = 'gm-view'; ring.style.backgroundImage = ''; ring.style.filter = ''; blur.style.backgroundImage = 'url(' + big + ')';
    function pos(e) { var r = view.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; }
    function gone() { px = py = -999; }
    function tilt(e) { var al = e.webkitCompassHeading != null ? 360 - e.webkitCompassHeading : e.alpha, be = e.beta; if (al == null || be == null) return;
      if (a0 == null) { a0 = al; b0 = be; } gyro = true; yaw = ((al - a0 + 540) % 360) - 180; pitch = be - b0; }
    function finish(g) { if (!live) return; live = false; window.removeEventListener('deviceorientation', tilt);
      if (stream) { stream.getTracks().forEach(function (k) { k.stop(); }); cam.srcObject = null; }
      box.hidden = true; $('#gmCard').hidden = false; $('#gmKeep').hidden = false; view.onpointermove = view.onpointerdown = view.onpointerleave = view.onpointerup = null; done(g); }
    $('#gmSkip').onclick = function () { finish(0); };
    function run() { ask.hidden = true; view.hidden = false; view.onpointermove = pos; view.onpointerdown = pos; view.onpointerleave = gone; view.onpointerup = function (e) { if (e.pointerType !== 'mouse') gone(); };
      t0 = last = performance.now(); requestAnimationFrame(step); }
    function step(now) { if (!live) return; var dt = Math.min(0.25, (now - last) / 1000), w = view.clientWidth, hh = view.clientHeight, q = (now - t0) / 1000, x, y, on; last = now;
      if (usingCam && gyro) {                                                                    // turn your body: the animal stays put in the world, the phone is the window
        x = w / 2 + (off + yaw) * (w / 46) + w * 0.05 * Math.sin(q * 1.3); y = hh / 2 + pitch * (hh / 44) + hh * 0.04 * Math.cos(q * 1.1);
        on = Math.hypot(x - w / 2, y - hh / 2) < 70; view.classList.add('gy');
      } else { x = w * (0.5 + 0.3 * Math.sin(q * 0.9) + 0.08 * Math.sin(q * 2.3)); y = hh * (0.5 + 0.26 * Math.cos(q * 0.7) + 0.08 * Math.sin(q * 1.9)); on = Math.hypot(px - x, py - y) < (usingCam ? 95 : 62); }
      ring.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; if (was && !on) slips++; was = on; p = Math.max(0, Math.min(1, p + (on ? dt / 3 : -dt / 6)));
      ring.classList.toggle('on', on); $('#gmMeter').style.width = (p * 100).toFixed(1) + '%';
      var f = 'blur(' + ((usingCam ? 14 : 26) * (1 - p)).toFixed(1) + 'px) brightness(' + (0.55 + 0.45 * p).toFixed(2) + ')'; if (usingCam) ring.style.filter = f; else blur.style.filter = f;
      $('#gmLsay').textContent = on ? 'Hold it… steady…' : usingCam && gyro ? (x < 0 ? 'It is to your left. Turn slowly.' : x > w ? 'It is to your right. Turn slowly.' : 'There. Bring it to the middle.') : p > 0.05 ? 'You lost it. Slowly now.' : 'Something is here. Keep it in the ring.';
      if (p >= 1) { view.classList.add('flash'); setTimeout(function () { view.classList.remove('flash'); finish(slips <= 1 ? 2 : slips <= 4 ? 1 : 0); }, 260); return; }
      requestAnimationFrame(step); }
    /* both requests must be made inside the tap itself, or phones refuse them */
    $('#gmCamOn').onclick = function () {
      try { var D = window.DeviceOrientationEvent; if (D && D.requestPermission) D.requestPermission().then(function (r) { if (r === 'granted') window.addEventListener('deviceorientation', tilt); }).catch(function () {}); else window.addEventListener('deviceorientation', tilt); } catch (e) {}
      var md = navigator.mediaDevices; if (!md || !md.getUserMedia) { run(); return; }
      md.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then(function (st) { if (!live) { st.getTracks().forEach(function (k) { k.stop(); }); return; }
        stream = st; cam.srcObject = st; var pl = cam.play(); if (pl && pl.catch) pl.catch(function () {}); usingCam = true; view.classList.add('cam'); ring.style.backgroundImage = 'url(' + big + ')'; run(); }, function () { run(); }); };
    $('#gmCamOff').onclick = run;
  }

  /* ── a card turns over ── */
  function show(t, fresh) { if (fresh && !RM && !/[?&]nolens/.test(location.search)) lens(t, function (g) { card(t, true, g); }); else card(t, fresh, fresh ? 1 : (album[t.id] || {}).g); }
  function card(t, fresh, grade) { busy = true; var c = $('#gmCard'); grade = grade == null ? 1 : grade;
    c.className = 'gm-card r' + t.r + (fresh ? '' : ' open'); $('#gmPhoto').style.backgroundImage = 'url(' + t.url.replace('medium', 'large') + ')';
    $('#gmRare').textContent = RARE[t.r][1]; $('#gmName').textContent = t.name; $('#gmGrade').textContent = GRADE[grade] + ' · left wild'; $('#gmPow').innerHTML = '<b>' + POWER[t.p][0] + '</b>' + POWER[t.p][1]; $('#gmPow').className = 'gm-pow p-' + t.p; $('#gmSeen').textContent = 'Seen here on ' + when(t.date) + ' · ' + t.n + (t.n === 1 ? ' record' : ' records') + ' nearby';
    $('#gmTip').textContent = TIP[t.g] || 'Watch from a distance. If it is hurt or trapped, do not touch it.'; $('#gmBy').innerHTML = 'Photo: ' + esc(t.by) + ', ' + LIC[t.lic] + ' · <a href="https://www.inaturalist.org/observations/' + t.obs + '" target="_blank" rel="noopener">the record</a>';
    $('#gmKeep').textContent = fresh ? 'Know it? +50' : 'Close'; $('#gmReveal').hidden = false; $('#gmTip').hidden = false; $('#gmQuiz').hidden = true; delete $('#gmQuiz').dataset.done; pending = fresh ? { t: t, stage: 0 } : null;
    if (fresh) points([10, 20, 30][grade] + t.r * 20);
    if (fresh) { setTimeout(function () { c.classList.add('open'); burst(t.r); }, 650); album[t.id] = { name: t.name, url: t.url, r: t.r, g: grade, p: t.p, by: t.by, lic: t.lic }; keep(); var m = marks[t.id]; if (m) { var e = m.getElement(); e.classList.add('got'); e.style.backgroundImage = 'url(' + t.url + ')'; } } }
  function burst(r) { var b = $('#gmBurst'), n = 14 + r * 10, h = ''; for (var i = 0; i < n; i++) { var a = Math.random() * 360, d = 90 + Math.random() * 190; h += '<i style="--a:' + a + 'deg;--d:' + d + 'px;--t:' + (0.6 + Math.random() * 0.7) + 's"></i>'; } b.className = 'gm-burst r' + r; b.innerHTML = h; setTimeout(function () { b.innerHTML = ''; }, 1500); }
  $('#gmKeep').addEventListener('click', function () { if (pending && pending.stage === 0) { pending.stage = 1; ask(pending.t); return; }
    pending = null; $('#gmReveal').hidden = true; busy = false; hud(); setTimeout(check, 400); });
  points(0);

  /* ── the album ── */
  $('#gmAlbumBtn').addEventListener('click', function () { var ids = Object.keys(album), h = ids.map(function (k) { var a = album[k]; return '<figure class="r' + a.r + '"><span style="background-image:url(' + esc(a.url) + ')"></span><figcaption><b>' + esc(a.name) + '</b><em>' + RARE[a.r][1] + ' · ' + POWER[a.p || 'web'][0] + '</em></figcaption></figure>'; }).join('');
    traces.forEach(function (t) { if (!album[t.id]) h += '<figure class="no"><span>?</span><figcaption><b>Hidden nearby</b><em>' + RARE[t.r][1] + '</em></figcaption></figure>'; });
    $('#gmAlbumGrid').innerHTML = h || '<p>No cards yet. Start walking.</p>'; $('#gmAlbum').hidden = false; });
  $('#gmAlbumClose').addEventListener('click', function () { $('#gmAlbum').hidden = true; });
  $('#gmReset').addEventListener('click', function () { album = {}; keep(); score = 0; points(0); $('#gmAlbum').hidden = true; if (map) pins(); });

  /* ── starting: where you are, or a demo walk ── */
  function begin(c, isDemo) { demo = isDemo; $('#gmStart').hidden = true; host.classList.add('on'); place(c);
    hunt(c).then(function (n) { if (!n) { say('Nothing has been recorded within ' + RANGE * 1000 + ' m of here with a photograph we may use. Try the demo place.'); return; } hud(); check(); })
      .catch(function () { say('The sightings could not be loaded just now. Please try again in a minute.'); }); }
  $('#gmHere').addEventListener('click', function () { if (!navigator.geolocation) { $('#gmErr').textContent = 'This device will not share its location. Try the demo walk.'; return; } $('#gmErr').textContent = 'Finding where you are…';
    navigator.geolocation.getCurrentPosition(function (p) { var c = [p.coords.longitude, p.coords.latitude];
      if (!(c[1] > 1.15 && c[1] < 1.49 && c[0] > 103.59 && c[0] < 104.06)) { $('#gmErr').textContent = 'You seem to be outside Singapore. Try the demo walk.'; return; }
      begin(c, false); watch = navigator.geolocation.watchPosition(function (q) { place([q.coords.longitude, q.coords.latitude]); }, function () {}, { enableHighAccuracy: true, maximumAge: 5000 }); },
      function () { $('#gmErr').textContent = 'Location was not shared. Try the demo walk.'; }, { enableHighAccuracy: true, timeout: 12000 }); });
  $('#gmDemo').addEventListener('click', function () { begin([103.8443, 1.3636], true); });
  /* the demo walk: the dot strolls to the nearest hidden card, as feet would */
  $('#gmWalk').addEventListener('click', function () { var b = nearest(); if (!b || busy) return; var from = me.slice(), to = b.t.ll, far = b.d, t0 = performance.now(), ms = Math.min(4200, 1200 + far * 9), stop = Math.max(0, 1 - (REACH - 15) / far);
    (function step(t) { var k = Math.min(1, (t - t0) / ms), e = k * k * (3 - 2 * k) * stop; place([from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]); if (k < 1 && !busy) requestAnimationFrame(step); })(t0); });
  if (/[?&]demo/.test(location.search)) setTimeout(function () { $('#gm').scrollIntoView(); $('#gmDemo').click(); }, 600);
  /* the teaser quotes the real size of the world: every square counted for Own your square */
  fetch('assets/data/squares.json').then(function (r) { return r.json(); }).then(function (d) { var n = 0; d.cells.forEach(function (x) { n += x[3]; }); if ($('#tzSq')) { $('#tzSq').textContent = d.cells.length.toLocaleString('en-SG'); $('#tzSeen').textContent = n.toLocaleString('en-SG'); } }).catch(function () {});
  /* the mock-up screens lower down borrow real photographs from the shop's catalogue */
  fetch('assets/data/shop.json?t=' + Math.floor(Date.now() / 36e5)).then(function (r) { return r.json(); }).then(function (d) {
    Array.prototype.forEach.call(document.querySelectorAll('#phStrip [data-p], .tz-c [data-p], .tz-screen [data-p], .tz-phones [data-p]'), function (e) { var x = d.items[+e.dataset.p % d.items.length]; if (x) { e.style.backgroundImage = 'url(' + x.large + ')'; e.title = x.name + ' · photo ' + x.by; } });
    var nm = document.querySelector('.tz-phones [data-n]'), it = d.items[1 % d.items.length]; if (nm && it) nm.textContent = it.name;
    var pins = document.querySelectorAll('#phStrip .ph-pin, #phStrip .ph-tray i, .tz-phones .ph-pin, .tz-phones .ph-near i'); Array.prototype.forEach.call(pins, function (e, i) { var x = d.items[(i + 8) % d.items.length]; if (x) e.style.backgroundImage = 'url(' + x.img + ')'; }); }).catch(function () {});
})();
