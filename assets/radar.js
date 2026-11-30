/* Clearing radar: projects that have not broken ground yet, against the forest edge. Data: assets/data/radar.json + forest.json (build_radar.py). */
(function () {
  var $ = function (s, c) { return (c || document).querySelector(s); }, $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  if (!$('#rmap')) return;
  var SECTOR = { housing: 'Housing', building: 'Building', water: 'Water and drainage', health: 'Healthcare', road: 'Road', school: 'School', park: 'Park and public space', land: 'Land preparation', rail: 'Rail' };
  var COL = ['', '#ffffff', '#ffd166', '#ff5a3c'], LAB = ['', 'Near the forest', 'At the forest edge', 'Touching the forest'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var D = null, X = null, F = 'big', map = null, pop = null, ready = false;
  // row: [lng, lat, sector, stage, metres, patch ha, sightings a year, [species], place, class 1-3, single house 0/1, records at this spot]
  function what(r) { return (r[10] ? 'House rebuild' : (SECTOR[r[2]] || 'Building') + ' project') + (r[8] ? ' near ' + esc(r[8]) : ''); }
  function ha(h) { return (h >= 20 ? fmt(Math.round(h)) : String(h)) + ' ha'; }
  function edge(r) { return r[4] === 0 ? 'Inside a ' + ha(r[5]) + ' forest' : r[4] + ' m from a ' + ha(r[5]) + ' forest'; }
  function chance(r) { return Math.round((1 - Math.exp(-(r[6] || 0) / 52)) * 100); }
  function names(r) { return (r[7] || []).map(function (i) { return D.species[i]; }).filter(Boolean); }
  function rows() { return D.rows.filter(function (r) { return F === 'all' || (F === 'big' && !r[10]) || (F === 'soon' && r[3] === 'soon'); }); }
  function stage(r) { return r[3] === 'soon' ? 'Out to tender now' : 'Planned, not started'; }

  function html(r) {
    var n = names(r);
    return '<div class="rdp"><small style="color:' + COL[r[9]] + '">' + LAB[r[9]] + '</small><b>' + what(r) + '</b><span>' + edge(r) + '</span>' +
      '<span>' + stage(r) + (r[11] > 1 ? ' · ' + r[11] + ' records here' : '') + '</span>' +
      (r[6] ? '<span><strong>' + fmt(r[6]) + '</strong> mammal and reptile sightings a year within 500 m (logged in about ' + chance(r) + '% of weeks)</span>' : '<span>No mammal or reptile sightings logged within 500 m in the past year.</span>') +
      (n.length ? '<span>Most logged: ' + n.map(esc).join(', ') + '</span>' : '') +
      '<a href="poster.html">Brief this crew: print the poster ›</a></div>';
  }
  function show(r) {
    if (!ready) return;
    if (pop) pop.remove();
    pop = new maplibregl.Popup({ closeButton: true, maxWidth: '320px', offset: 12 }).setLngLat([r[0], r[1]]).setHTML(html(r)).addTo(map);
  }
  function paint() {
    var rs = rows();
    $('#rdTouch').textContent = fmt(rs.filter(function (r) { return r[9] === 3; }).length);
    $('#rdEdge').textContent = fmt(rs.filter(function (r) { return r[9] >= 2; }).length);
    $('#rdNear').textContent = fmt(rs.length);
    $$('#rdFilter button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.f === F); });
    $('#rdList').innerHTML = rs.slice(0, 12).map(function (r, i) {
      var n = names(r).slice(0, 2);
      return '<button type="button" class="rdc k' + r[9] + '" data-i="' + D.rows.indexOf(r) + '"><i>' + (i + 1) + '</i><small>' + LAB[r[9]] + ' · ' + stage(r) + '</small><b>' + what(r) + '</b>' +
        '<span class="e">' + edge(r) + '</span><span class="w">' + (r[6] ? fmt(r[6]) + ' sightings a year nearby' + (n.length ? ': ' + n.map(esc).join(', ') : '') : 'No sightings logged nearby yet') + '</span><em>Show on the map ›</em></button>';
    }).join('') || '<p class="note">Nothing matches this filter.</p>';
    if (ready) map.getSource('pts').setData(geo(rs));
  }
  function geo(rs) { return { type: 'FeatureCollection', features: rs.map(function (r) { return { type: 'Feature', geometry: { type: 'Point', coordinates: [r[0], r[1]] }, properties: { i: D.rows.indexOf(r), c: r[9], s: r[10] } }; }) }; }

  // crossing: [[[lng,lat],[lng,lat]], gap m, ha one side, ha other side, only link 0/1, ha left hanging, [[place, sector, stage, sightings]]]
  function xMid(x) { return [(x[0][0][0] + x[0][1][0]) / 2, (x[0][0][1] + x[0][1][1]) / 2]; }
  function xWhat(x) { var s = x[6][0]; return 'Crossing near ' + esc(s[0]); }
  function xSites(x) { var s = x[6][0]; return (SECTOR[s[1]] || 'Building') + ' project planned within 150 m' + (x[6].length > 1 ? ', and ' + (x[6].length - 1) + ' more' : ''); }
  function xHtml(x) {
    return '<div class="rdp"><small style="color:' + (x[4] ? '#ff5a3c' : '#b98300') + '">' + (x[4] ? 'Only link' : 'One of several links') + '</small><b>' + xWhat(x) + '</b>' +
      '<span>A ' + x[1] + ' m gap between ' + ha(x[2]) + ' and ' + ha(x[3]) + ' of forest.</span><span>' + xSites(x) + '.</span>' +
      (x[4] ? '<span>The map shows no other gap of 400 m or less tying ' + ha(x[5]) + ' of forest to the rest.</span>' : '') +
      '<a href="talk.html">Brief the crew: toolbox talk card ›</a></div>';
  }
  function xShow(x) { if (pop) pop.remove(); pop = new maplibregl.Popup({ closeButton: true, maxWidth: '320px', offset: 12 }).setLngLat(xMid(x)).setHTML(xHtml(x)).addTo(map); }
  function xGeo() { return { type: 'FeatureCollection', features: (X ? X.rows : []).map(function (x, i) { return { type: 'Feature', geometry: { type: 'LineString', coordinates: x[0] }, properties: { i: i, b: x[4] } }; }) }; }
  function crossings() {
    if (!X || !$('#rxList')) return;
    $('#rxN').textContent = fmt(X.rows.length); $('#rxLinks').textContent = fmt(X.links);
    $('#rxList').innerHTML = X.rows.map(function (x, i) {
      return '<button type="button" class="rdc k' + (x[4] ? 3 : 2) + '" data-i="' + i + '"><i>' + (i + 1) + '</i><small>' + (x[4] ? 'Only link' : 'One of several links') + '</small><b>' + xWhat(x) + '</b>' +
        '<span class="e">' + x[1] + ' m gap between ' + ha(x[2]) + ' and ' + ha(x[3]) + ' of forest</span><span class="w">' + xSites(x) + '</span><em>Show on the map ›</em></button>';
    }).join('');
    $('#rxList').addEventListener('click', function (e) { var b = e.target.closest('.rdc'); if (!b) return; var x = X.rows[+b.dataset.i];
      $('#top').scrollIntoView({ behavior: 'smooth' }); if (ready) { map.flyTo({ center: xMid(x), zoom: 15.4, speed: 1.2 }); setTimeout(function () { xShow(x); }, 900); } });
  }
  // six signals per planned site (build_layers.py); flags run in the same order as the radar rows
  var SIG = { F: ['Forest edge', '#3fd07c'], X: ['Crossing', '#6cc5ff'], W: ['Water', '#4aa3ff'], R: ['Major road', '#c9ced6'], S: ['Wildlife logged', '#ffcf6b'], D: ['Recorded dead', '#ff7a5c'] };
  function chips(f) { return 'FXWRSD'.split('').map(function (k) { return '<i class="' + (f.indexOf(k) >= 0 ? 'on' : '') + '" style="--c:' + SIG[k][1] + '" title="' + SIG[k][0] + '">' + k + '</i>'; }).join(''); }
  function stack(L) {
    if (!L || !$('#skList') || L.flags.length !== D.rows.length) { var s = $('#stack'); if (s) s.style.display = 'none'; return; }
    var n = L.flags.length, by = L.by_count, top = 0, max = 0, k;
    for (k = 0; k <= 6; k++) { by[k] = by[k] || 0; if (k >= 4) top += by[k]; if (by[k] > max) max = by[k]; }
    $('#skTop').textContent = fmt(top);
    $('#skBars').innerHTML = [0, 1, 2, 3, 4, 5, 6].filter(function (c) { return c < 6 || by[c]; }).map(function (c) {
      return '<div class="' + (c >= 4 ? 'hot' : '') + '"><b>' + fmt(by[c]) + '</b><u style="height:' + Math.max(3, Math.round(90 * by[c] / max)) + 'px"></u><span>' + (c === 0 ? 'none' : c + (c === 1 ? ' signal' : ' signals')) + '</span></div>'; }).join('');
    $('#skKey').innerHTML = 'FXWRSD'.split('').map(function (q) { return '<span><i class="on" style="--c:' + SIG[q][1] + '">' + q + '</i>' + SIG[q][0] + ' <em>' + fmt(L.tally[q]) + '</em></span>'; }).join('');
    var idx = D.rows.map(function (r, i) { return i; }).filter(function (i) { return L.flags[i].length >= 4; }).sort(function (a, b) { return L.flags[b].length - L.flags[a].length || D.rows[a][4] - D.rows[b][4]; });
    $('#skList').innerHTML = idx.slice(0, 12).map(function (i) { var r = D.rows[i];
      return '<button type="button" class="skc" data-i="' + i + '"><span class="sk-chips">' + chips(L.flags[i]) + '</span><b>' + what(r) + '</b><small>' + edge(r) + ' · ' + fmt(r[6]) + ' sightings a year</small></button>'; }).join('');
    $('#skList').addEventListener('click', function (e) { var b = e.target.closest('.skc'); if (!b) return; var r = D.rows[+b.dataset.i];
      $('#top').scrollIntoView({ behavior: 'smooth' }); if (ready) { map.flyTo({ center: [r[0], r[1]], zoom: 15.2, speed: 1.2 }); setTimeout(function () { show(r); }, 900); } });
    // three things the stack shows that no single layer does
    var has = function (q) { return L.flags.filter(function (f) { return f.indexOf(q) >= 0; }); }, S = has('S'), F = has('F');
    var sd = Math.round(100 * S.filter(function (f) { return f.indexOf('D') >= 0; }).length / Math.max(1, S.length)), dAll = Math.round(100 * L.tally.D / n);
    $('#skFind').innerHTML =
      '<div><b>' + fmt(by[0]) + ' of ' + fmt(n) + '</b><span>planned sites carry no signal at all. A third of the list can wait.</span></div>' +
      '<div><b>' + fmt(F.length) + ' → ' + fmt(top) + '</b><span>Forest edge alone flags ' + fmt(F.length) + ' sites. Asking for four signals narrows it to ' + fmt(top) + '.</span></div>' +
      '<div><b>' + sd + '% vs ' + dAll + '%</b><span>Where wildlife is logged alive about monthly, ' + sd + '% of sites also have an animal recorded dead nearby, against ' + dAll + '% of all sites.</span></div>';
  }
  function season() {
    var el = $('#rdSeason'); if (!el || !D.season || !D.season.length) { if (el) el.closest('section').style.display = 'none'; return; }
    var m0 = (new Date(Date.now() + 8 * 3600e3).getUTCMonth() + 1) % 12, next = [m0, (m0 + 1) % 12, (m0 + 2) % 12];
    $('#rdQ').textContent = MON[next[0]] + ' to ' + MON[next[2]];
    var list = D.season.map(function (s) { return { s: s, q: (s.idx[next[0]] + s.idx[next[1]] + s.idx[next[2]]) / 3 }; }).sort(function (a, b) { return b.q - a.q; });
    el.innerHTML = '<div class="rds-h"><span></span>' + MON.map(function (m, i) { return '<b class="' + (next.indexOf(i) >= 0 ? 'on' : '') + '">' + m[0] + '</b>'; }).join('') + '<span></span></div>' +
      list.map(function (x) {
        var pct = Math.round((x.q - 1) * 100);
        return '<div class="rds-r"><span>' + esc(x.s.name) + '</span>' + x.s.idx.map(function (v, i) {
          var a = Math.max(0.06, Math.min(1, (v - 0.4) / 1.2));
          return '<i class="' + (next.indexOf(i) >= 0 ? 'on' : '') + '" style="background:rgba(255,178,26,' + a.toFixed(2) + ')" title="' + MON[i] + ': ' + v + ' times its usual share"></i>';
        }).join('') + '<em class="' + (pct >= 10 ? 'up' : (pct <= -10 ? 'dn' : '')) + '">' + (pct >= 10 ? pct + '% more than usual' : (pct <= -10 ? Math.abs(pct) + '% less than usual' : 'about usual')) + '</em></div>';
      }).join('');
  }

  function init(forest) {
    $('#rdBuilt').textContent = D.built;
    $('#rdAll').textContent = fmt(D.counts.upcoming); $('#rdGround').textContent = fmt(D.counts.ground);
    paint(); season();
    $('#rdFilter').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; F = b.dataset.f; paint(); });
    $('#rdList').addEventListener('click', function (e) { var b = e.target.closest('.rdc'); if (!b) return; var r = D.rows[+b.dataset.i];
      $('#top').scrollIntoView({ behavior: 'smooth' }); if (ready) { map.flyTo({ center: [r[0], r[1]], zoom: 15.2, speed: 1.2 }); setTimeout(function () { show(r); }, 900); } });
    if (!window.maplibregl) { $('#rmap').classList.add('nomap'); return; }
    var wide = innerWidth > 1000;
    map = new maplibregl.Map({ container: 'rmap', attributionControl: false, minZoom: 9, maxZoom: 17.5, maxBounds: [[103.2, 0.95], [104.5, 1.7]], center: [103.82, 1.352], zoom: 10.4,
      style: { version: 8, sources: { sat: { type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize:256,maxzoom:18},road:{type:'raster',tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:18},place:{type:'raster',tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:18}},
        layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#05090a' } }, { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-brightness-max': 0.5, 'raster-saturation': -0.8, 'raster-contrast': 0.14 } },{id:'road',type:'raster',source:'road',minzoom:12.5,paint:{'raster-opacity':.75}},{id:'place',type:'raster',source:'place',minzoom:10.4,paint:{'raster-opacity':.92}}] } });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.scrollZoom.disable(); map.on('click', function () { map.scrollZoom.enable(); });
    map.on('style.load', function () {
      map.fitBounds([[103.6, 1.21], [104.05, 1.475]], { padding: wide ? { left: Math.min(620, innerWidth * 0.36), right: 30, top: 70, bottom: 40 } : 20, duration: 0 });
      map.addSource('forest', { type: 'geojson', data: forest });
      map.addLayer({ id: 'forest', type: 'fill', source: 'forest', paint: { 'fill-color': '#3fd07c', 'fill-opacity': 0.42 } });
      map.addLayer({ id: 'forest-l', type: 'line', source: 'forest', paint: { 'line-color': '#8cf0a6', 'line-width': 1, 'line-opacity': 0.7 } });
      map.addSource('cross', { type: 'geojson', data: xGeo() });
      map.addLayer({ id: 'cross-c', type: 'line', source: 'cross', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#0b0f0d', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 5, 15, 11] } });
      map.addLayer({ id: 'cross', type: 'line', source: 'cross', layout: { 'line-cap': 'round' }, paint: { 'line-color': ['match', ['get', 'b'], 1, '#ff5a3c', '#6cc5ff'], 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 3, 15, 7] } });
      map.on('click', 'cross', function (e) { xShow(X.rows[e.features[0].properties.i]); });
      map.on('mouseenter', 'cross', function () { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', 'cross', function () { map.getCanvas().style.cursor = ''; });
      map.addSource('pts', { type: 'geojson', data: geo(rows()) });
      map.addLayer({ id: 'halo', type: 'circle', source: 'pts', filter: ['>=', ['get', 'c'], 2], paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, ['match', ['get', 'c'], 3, 13, 9], 15, 30], 'circle-color': ['match', ['get', 'c'], 3, '#ff5a3c', '#ffd166'], 'circle-opacity': 0.22, 'circle-blur': 0.7 } });
      map.addLayer({ id: 'pts', type: 'circle', source: 'pts', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, ['match', ['get', 'c'], 3, 5.5, 2, 4.5, 3], 15, ['match', ['get', 'c'], 3, 11, 2, 9, 7]],
        'circle-color': ['match', ['get', 'c'], 3, '#ff5a3c', 2, '#ffd166', '#ffffff'], 'circle-stroke-color': '#0b0f0d', 'circle-stroke-width': 1.5, 'circle-opacity': ['match', ['get', 'c'], 1, 0.75, 1] } });
      ready = true;
      map.on('click', 'pts', function (e) { show(D.rows[e.features[0].properties.i]); });
      map.on('mouseenter', 'pts', function () { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', 'pts', function () { map.getCanvas().style.cursor = ''; });
    });
  }
  var t = '?t=' + Math.floor(Date.now() / 36e5);
  Promise.all([fetch('assets/data/radar.json' + t).then(function (r) { return r.json(); }), fetch('assets/data/forest.json' + t).then(function (r) { return r.json(); })])
    .then(function (a) { D = a[0]; init(a[1]); fetch('assets/data/layers.json' + t).then(function (r) { return r.json(); }).then(stack).catch(function () { stack(null); }); fetch('assets/data/corridors.json' + t).then(function (r) { return r.json(); }).then(function (x) { X = x; crossings(); if (ready && map.getSource('cross')) map.getSource('cross').setData(xGeo()); }).catch(function () {}); }).catch(function () { $('#rdList').innerHTML = '<p class="note">The radar data could not be loaded. Please reload.</p>'; });
})();
