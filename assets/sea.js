/* The Sea page (sea.html). Sea animals logged in Singapore's waters and marine and coastal works, from assets/data/sea.json
   (build_sea.py). Three colours for three families of animal; each dot also carries its name on click. No tracking, no storage. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  if (!$('#smap')) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  var FAM = { m: ['Mammals and turtles', '#d95926'], f: ['Fish', '#3987e5'], i: ['Crabs, clams and corals', '#199e70'] };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var D = null, map = null, pop = null, ready = false, only = -1;
  function when(s) { var a = String(s || '').split('-'); return a.length > 1 ? MON[+a[1] - 1] + ' ' + a[0] : ''; }
  function show(ll, html) { if (pop) pop.remove(); pop = new maplibregl.Popup({ closeButton: true, maxWidth: '300px', offset: 12 }).setLngLat(ll).setHTML(html).addTo(map); }
  function animals() { return { type: 'FeatureCollection', features: D.pts.filter(function (p) { return only < 0 || p[2] === only; }).map(function (p, i) {
    return { type: 'Feature', geometry: { type: 'Point', coordinates: [p[0], p[1]] }, properties: { f: D.kinds[p[2]][1], k: p[2], n: p[3], t: p[4] } }; }) }; }
  function tiles() {
    var tot = D.kinds.reduce(function (a, k) { return a + k[2]; }, 0), on = D.kinds.reduce(function (a, k) { return a + k[3]; }, 0);
    $('#seaAll').textContent = fmt(tot); $('#seaHid').textContent = fmt(tot - on); $('#seaWorks').textContent = fmt(D.works.length);
    $('#seaKinds').innerHTML = D.kinds.map(function (k, i) {
      return '<button type="button" class="seak" data-i="' + i + '" aria-pressed="false"><i style="background:' + FAM[k[1]][1] + '"></i><b>' + esc(k[0]) + '</b><span class="n">' + fmt(k[2]) + '</span>' +
        '<small>' + (k[2] ? fmt(k[3]) + ' on the map' + (k[2] - k[3] ? ' · ' + fmt(k[2] - k[3]) + ' with the place hidden' : '') : 'none logged') + '</small>' + (k[4] ? '<em>' + esc(k[4]) + '</em>' : '') + '</button>'; }).join('');
    $('#seaKinds').addEventListener('click', function (e) { var b = e.target.closest('.seak'); if (!b) return; var i = +b.dataset.i; only = only === i ? -1 : i;
      Array.prototype.forEach.call(document.querySelectorAll('.seak'), function (x) { x.setAttribute('aria-pressed', +x.dataset.i === only); });
      if (ready) map.getSource('sea').setData(animals()); $('#top').scrollIntoView({ behavior: 'smooth' }); });
    var planned = D.works.filter(function (w) { return w[3] === 'planned'; }).length;
    $('#seaSay').innerHTML = '<b>' + fmt(tot) + ' sea animals of these nine kinds were logged in three years, and ' + fmt(tot - on) + ' of them have their place hidden.</b> Turtles, dugongs and other threatened animals are hidden on purpose, so the map shows the common ones and under-shows the rare ones. ' +
      fmt(D.works.length) + ' marine and coastal works are on the project list, ' + fmt(planned) + ' of them not yet started.';
    $('#seaBuilt').textContent = D.built;
  }
  function init() {
    tiles();
    if (!window.maplibregl) { $('#smap').classList.add('nomap'); return; }
    var wide = innerWidth > 1000;
    map = new maplibregl.Map({ container: 'smap', attributionControl: false, minZoom: 9, maxZoom: 17, maxBounds: [[103.2, 0.95], [104.5, 1.7]], center: [103.82, 1.3], zoom: 10.2,
      style: { version: 8, sources: { sat: { type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 18 },
          place: { type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 18 } },
        layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#05090a' } }, { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-brightness-max': 0.55, 'raster-saturation': -0.55, 'raster-contrast': 0.14 } },
          { id: 'place', type: 'raster', source: 'place', minzoom: 10.4, paint: { 'raster-opacity': 0.9 } }] } });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.scrollZoom.disable(); map.on('click', function () { map.scrollZoom.enable(); });
    map.on('style.load', function () {
      map.fitBounds([[103.6, 1.16], [104.08, 1.475]], { padding: wide ? { left: Math.min(620, innerWidth * 0.36), right: 30, top: 70, bottom: 40 } : 20, duration: 0 });
      map.addSource('works', { type: 'geojson', data: { type: 'FeatureCollection', features: D.works.map(function (w, i) { return { type: 'Feature', geometry: { type: 'Point', coordinates: [w[0], w[1]] }, properties: { i: i, s: w[3] } }; }) } });
      map.addSource('sea', { type: 'geojson', data: animals() });
      map.addLayer({ id: 'sea-h', type: 'circle', source: 'sea', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 7, 15, 18], 'circle-color': ['match', ['get', 'f'], 'm', FAM.m[1], 'f', FAM.f[1], FAM.i[1]], 'circle-opacity': 0.18, 'circle-blur': 0.8 } });
      map.addLayer({ id: 'sea', type: 'circle', source: 'sea', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 3.2, 15, 7], 'circle-color': ['match', ['get', 'f'], 'm', FAM.m[1], 'f', FAM.f[1], FAM.i[1]], 'circle-stroke-color': '#05090a', 'circle-stroke-width': 1.2 } });
      map.addLayer({ id: 'works', type: 'circle', source: 'works', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 5, 15, 10], 'circle-color': ['match', ['get', 's'], 'planned', '#ffffff', 'rgba(255,255,255,0)'], 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } });
      ready = true;
      map.on('click', 'sea', function (e) { var p = e.features[0].properties, k = D.kinds[p.k]; show(e.lngLat, '<div class="rdp"><small style="color:#ffcf6b">' + esc(k[0]) + '</small><b>' + esc(p.n) + '</b><span>Logged ' + esc(when(p.t)) + ' by a member of the public.</span></div>'); });
      map.on('click', 'works', function (e) { var w = D.works[e.features[0].properties.i]; show([w[0], w[1]], '<div class="rdp"><small style="color:#ffcf6b">' + (w[3] === 'planned' ? 'Planned, not started' : 'Under way') + '</small><b>' + esc(w[2]) + '</b><span>' + esc(w[4]) + ' project, shown without its name.</span><a href="#crew">What a marine crew should do ›</a></div>'); });
      ['sea', 'works'].forEach(function (l) { map.on('mouseenter', l, function () { map.getCanvas().style.cursor = 'pointer'; }); map.on('mouseleave', l, function () { map.getCanvas().style.cursor = ''; }); });
    });
  }
  fetch('assets/data/sea.json?t=' + Math.floor(Date.now() / 36e5)).then(function (r) { return r.json(); }).then(function (d) { D = d; init(); })
    .catch(function () { $('#seaKinds').innerHTML = '<p class="note">The sea data could not be loaded. Please reload.</p>'; });
})();
