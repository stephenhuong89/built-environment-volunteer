/* Duty board: one live screen for a wildlife rescue team. Everything here is public data, read in the browser and refreshed every five minutes.
   Weather: data.gov.sg (NEA). Sightings and dead-animal records: iNaturalist. Sites: assets/data/radar.json. */
(function () {
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  if (!$('#dmap')) return;
  var INAT = 'https://api.inaturalist.org/v1/', GOV = 'https://api.data.gov.sg/v1/environment/';
  var SECTOR = { housing: 'Housing', building: 'Building', water: 'Water and drainage', health: 'Healthcare', road: 'Road', school: 'School', park: 'Park and public space', land: 'Land preparation', rail: 'Rail' };
  var map = null, ready = false, pop = null, S = { rain: [], live: [], dead: [], sites: [] };
  function sgt(d) { return new Date((d || new Date()).getTime() + 8 * 3600e3); }                 // read with getUTC*
  function two(n) { return String(n).padStart(2, '0'); }
  function day(off) { var d = sgt(new Date(Date.now() - off * 864e5)); return d.getUTCFullYear() + '-' + two(d.getUTCMonth() + 1) + '-' + two(d.getUTCDate()); }
  function ago(t) { var m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? m + ' min ago' : (m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'); }
  function place(p) { return esc(String(p || 'Singapore').replace(/,?\s*(Singapore|SG)\b.*$/i, '').replace(/\s+\d{6}$/, '').trim() || 'Singapore'); }
  function get(u) { return fetch(u, { headers: { Accept: 'application/json' } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }

  /* ── clock and who is on call ── */
  function clock() {
    var n = sgt(), h = n.getUTCHours(), m = n.getUTCMinutes(), mins = h * 60 + m;
    $('#dClock').textContent = two(h) + ':' + two(m);
    var open = mins >= 420 || mins < 60, left = open ? ((mins < 60 ? 60 : 1500) - mins) : (420 - mins);   // 7am to 1am
    var el = $('#dCall'); el.className = 'd-call ' + (open ? 'open' : 'shut');
    el.innerHTML = open
      ? '<small>On call now</small><b>ACRES 9783 7782</b><span>Hotline open. Closes in ' + Math.floor(left / 60) + ' h ' + (left % 60) + ' min, at 1am.</span>'
      : '<small>On call now</small><b>NParks 1800-476-1600</b><span>ACRES hotline is closed. It opens in ' + Math.floor(left / 60) + ' h ' + (left % 60) + ' min, at 7am.</span>';
  }

  /* ── weather: the next two hours, area by area ── */
  function weather() {
    return Promise.all([get(GOV + '2-hour-weather-forecast'), get(GOV + 'rainfall').catch(function () { return null; })]).then(function (a) {
      var f = a[0], pos = {}; (f.area_metadata || []).forEach(function (x) { pos[x.name] = [x.label_location.longitude, x.label_location.latitude]; });
      var it = f.items[0], wet = [], heavy = [];
      it.forecasts.forEach(function (x) { var w = /rain|shower|thunder/i.test(x.forecast); if (w) { wet.push(x.area); if (/heavy|thunder/i.test(x.forecast)) heavy.push(x.area); S.rainTmp.push({ p: pos[x.area], n: x.area, f: x.forecast, h: /heavy|thunder/i.test(x.forecast) }); } });
      var until = it.valid_period && it.valid_period.end ? it.valid_period.end.slice(11, 16) : '';
      var gauges = 0, peak = 0; if (a[1] && a[1].items && a[1].items[0]) a[1].items[0].readings.forEach(function (r) { if (r.value > 0) gauges++; if (r.value > peak) peak = r.value; });
      $('#dRain').innerHTML = wet.length
        ? '<b class="' + (heavy.length ? 'hot' : '') + '">' + wet.length + '</b><span>' + (heavy.length ? 'areas with thundery or heavy showers forecast' : 'areas with showers forecast') + (until ? ' until ' + until : '') + '</span>' +
          '<p>' + (heavy.length ? heavy : wet).slice(0, 12).map(esc).join(' · ') + ((heavy.length ? heavy : wet).length > 12 ? ' …' : '') + '</p>'
        : '<b>0</b><span>areas with rain forecast' + (until ? ' until ' + until : '') + '</span><p>Dry across the island for the next two hours.</p>';
      $('#dGauge').textContent = gauges ? gauges + ' rain gauge' + (gauges > 1 ? 's' : '') + ' wet in the last 5 minutes, up to ' + peak + ' mm' : 'No rain gauge is recording rain right now.';
    }).catch(function () { $('#dRain').innerHTML = '<b>–</b><span>Weather feed not reachable</span>'; });
  }

  /* ── the last 24 hours: mammals, reptiles and amphibians logged with a location ── */
  function live() {
    return get(INAT + 'observations?place_id=6734&verifiable=true&iconic_taxa=Mammalia,Reptilia,Amphibia&d1=' + day(1) + '&per_page=200&order_by=observed_on&order=desc').then(function (j) {
      var rows = j.results.filter(function (o) { return o.location && !o.obscured && o.time_observed_at && Date.now() - new Date(o.time_observed_at) < 864e5; })
        .map(function (o) { var ll = o.location.split(','); return { t: +new Date(o.time_observed_at), n: (o.taxon && (o.taxon.preferred_common_name || o.taxon.name)) || 'Unidentified', p: o.place_guess, x: +ll[1], y: +ll[0], i: o.id, g: o.taxon && o.taxon.iconic_taxon_name }; })
        .sort(function (a, b) { return b.t - a.t; });
      S.liveTmp = rows;
      $('#dLiveN').textContent = fmt(rows.length);
      $('#dLive').innerHTML = rows.slice(0, 7).map(function (r) { return '<li data-k="live" data-i="' + r.i + '"><b>' + esc(r.n) + '</b><span>' + place(r.p) + '</span><em>' + ago(r.t) + '</em></li>'; }).join('') || '<li class="none">Nothing logged in the last 24 hours.</li>';
    }).catch(function () { $('#dLive').innerHTML = '<li class="none">iNaturalist is not reachable just now.</li>'; });
  }

  /* ── roadkill radar: records marked dead, last 30 days on the map, a year in the tally ── */
  function dead() {
    var q = 'place_id=6734&verifiable=true&term_id=17&term_value_id=19&iconic_taxa=Mammalia,Reptilia,Amphibia,Aves';
    return Promise.all([get(INAT + 'observations?' + q + '&d1=' + day(30) + '&per_page=200&order_by=observed_on&order=desc'), get(INAT + 'observations/species_counts?' + q + '&d1=' + day(365) + '&per_page=6'), get(INAT + 'observations?' + q + '&d1=' + day(365) + '&per_page=0')]).then(function (a) {
      var rows = a[0].results.filter(function (o) { return o.location && !o.obscured; }).map(function (o) { var ll = o.location.split(',');
        return { t: +new Date(o.time_observed_at || o.observed_on), n: (o.taxon && (o.taxon.preferred_common_name || o.taxon.name)) || 'Unidentified', p: o.place_guess, x: +ll[1], y: +ll[0], i: o.id }; });
      S.deadTmp = rows;
      $('#dDeadN').textContent = fmt(a[0].total_results); $('#dDeadY').textContent = fmt(a[2].total_results);
      $('#dDead').innerHTML = rows.slice(0, 6).map(function (r) { return '<li data-k="dead" data-i="' + r.i + '"><b>' + esc(r.n) + '</b><span>' + place(r.p) + '</span><em>' + ago(r.t) + '</em></li>'; }).join('') || '<li class="none">No dead-animal records in the last 30 days.</li>';
      var top = a[1].results, max = top.length ? top[0].count : 1;
      $('#dDeadTop').innerHTML = top.map(function (x) { var n = x.taxon.preferred_common_name || x.taxon.name; return '<div><span>' + esc(n) + '</span><i><u style="width:' + Math.round(x.count / max * 100) + '%"></u></i><b>' + x.count + '</b></div>'; }).join('');
    }).catch(function () { $('#dDead').innerHTML = '<li class="none">iNaturalist is not reachable just now.</li>'; });
  }

  /* ── sites about to start at the forest edge (from the clearing radar) ── */
  function sites() {
    return get('assets/data/radar.json?t=' + Math.floor(Date.now() / 36e5)).then(function (d) {
      var edge = d.rows.filter(function (r) { return r[9] >= 2 && !r[10]; }), soon = edge.filter(function (r) { return r[3] === 'soon'; });
      S.sitesTmp = edge;
      $('#dSiteN').textContent = fmt(edge.length); $('#dSoonN').textContent = fmt(soon.length);
      $('#dSites').innerHTML = (soon.length ? soon : edge).slice(0, 5).map(function (r) {
        return '<li data-k="site" data-i="' + d.rows.indexOf(r) + '"><b>' + (SECTOR[r[2]] || 'Building') + ' project' + (r[8] ? ' near ' + esc(r[8]) : '') + '</b><span>' + (r[4] === 0 ? 'inside forest' : r[4] + ' m from forest') + '</span><em>' + (r[3] === 'soon' ? 'out to tender' : 'planned') + '</em></li>'; }).join('');
    }).catch(function () {});
  }

  function fc(rows, fn) { return { type: 'FeatureCollection', features: rows.filter(function (r) { return fn(r)[0] != null; }).map(function (r, i) { var c = fn(r); return { type: 'Feature', geometry: { type: 'Point', coordinates: c }, properties: { i: i } }; }) }; }
  function draw() {
    if (!ready) return;
    map.getSource('rain').setData({ type: 'FeatureCollection', features: S.rain.filter(function (r) { return r.p; }).map(function (r) { return { type: 'Feature', geometry: { type: 'Point', coordinates: r.p }, properties: { h: r.h ? 1 : 0, n: r.n } }; }) });
    map.getSource('live').setData(fc(S.live, function (r) { return [r.x, r.y]; }));
    map.getSource('dead').setData(fc(S.dead, function (r) { return [r.x, r.y]; }));
    map.getSource('site').setData(fc(S.sites, function (r) { return [r[0], r[1]]; }));
  }
  function tip(ll, h) { if (pop) pop.remove(); pop = new maplibregl.Popup({ closeButton: false, offset: 10, maxWidth: '280px' }).setLngLat(ll).setHTML('<div class="rdp">' + h + '</div>').addTo(map); }
  function refresh() {
    S.rainTmp = []; S.liveTmp = S.live; S.deadTmp = S.dead; S.sitesTmp = S.sites;
    return Promise.all([weather(), live(), dead(), sites()]).then(function () {
      S.rain = S.rainTmp; S.live = S.liveTmp; S.dead = S.deadTmp; S.sites = S.sitesTmp; draw();
      var n = sgt(); $('#dUpd').textContent = two(n.getUTCHours()) + ':' + two(n.getUTCMinutes());
    });
  }
  function initMap(forest) {
    if (!window.maplibregl) return;
    map = new maplibregl.Map({ container: 'dmap', attributionControl: false, minZoom: 9, maxZoom: 17.5, maxBounds: [[103.2, 0.95], [104.5, 1.7]], center: [103.82, 1.352], zoom: 10.6,
      style: { version: 8, sources: { sat: { type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize:256,maxzoom:18},road:{type:'raster',tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:18},place:{type:'raster',tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:18}},
        layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#05090a' } }, { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-brightness-max': 0.46, 'raster-saturation': -0.85, 'raster-contrast': 0.12 } },{id:'road',type:'raster',source:'road',minzoom:12.5,paint:{'raster-opacity':.75}},{id:'place',type:'raster',source:'place',minzoom:10.4,paint:{'raster-opacity':.92}}] } });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.on('style.load', function () {
      map.fitBounds([[103.6, 1.21], [104.05, 1.475]], { padding: 24, duration: 0 });
      var empty = { type: 'FeatureCollection', features: [] };
      map.addSource('forest', { type: 'geojson', data: forest || empty });
      map.addLayer({ id: 'forest', type: 'fill', source: 'forest', paint: { 'fill-color': '#3fd07c', 'fill-opacity': 0.26 } });
      ['rain', 'site', 'live', 'dead'].forEach(function (k) { map.addSource(k, { type: 'geojson', data: empty }); });
      map.addLayer({ id: 'rain', type: 'circle', source: 'rain', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 22, 14, 90], 'circle-color': ['match', ['get', 'h'], 1, '#4aa8ff', '#7cc4ff'], 'circle-opacity': ['match', ['get', 'h'], 1, 0.38, 0.2], 'circle-blur': 0.8 } });
      map.addLayer({ id: 'site', type: 'circle', source: 'site', paint: { 'circle-radius': 5, 'circle-color': '#ffd166', 'circle-stroke-color': '#0b0f0d', 'circle-stroke-width': 1.5 } });
      map.addLayer({ id: 'live', type: 'circle', source: 'live', paint: { 'circle-radius': 5.5, 'circle-color': '#ffffff', 'circle-stroke-color': '#0b0f0d', 'circle-stroke-width': 1.5 } });
      map.addLayer({ id: 'dead-h', type: 'circle', source: 'dead', paint: { 'circle-radius': 14, 'circle-color': '#ff5a3c', 'circle-opacity': 0.25, 'circle-blur': 0.6 } });
      map.addLayer({ id: 'dead', type: 'circle', source: 'dead', paint: { 'circle-radius': 5.5, 'circle-color': '#ff5a3c', 'circle-stroke-color': '#0b0f0d', 'circle-stroke-width': 1.5 } });
      ready = true; draw();
      map.on('click', 'live', function (e) { var r = S.live[e.features[0].properties.i]; tip([r.x, r.y], '<small style="color:#fff">Logged ' + ago(r.t) + '</small><b>' + esc(r.n) + '</b><span>' + place(r.p) + '</span><a href="https://www.inaturalist.org/observations/' + r.i + '" target="_blank" rel="noopener">Open the record ›</a>'); });
      map.on('click', 'dead', function (e) { var r = S.dead[e.features[0].properties.i]; tip([r.x, r.y], '<small style="color:#ff7a5c">Recorded dead · ' + ago(r.t) + '</small><b>' + esc(r.n) + '</b><span>' + place(r.p) + '</span><a href="https://www.inaturalist.org/observations/' + r.i + '" target="_blank" rel="noopener">Open the record ›</a>'); });
      map.on('click', 'site', function (e) { var r = S.sites[e.features[0].properties.i]; tip([r[0], r[1]], '<small style="color:#ffd166">Not started yet</small><b>' + (SECTOR[r[2]] || 'Building') + ' project' + (r[8] ? ' near ' + esc(r[8]) : '') + '</b><span>' + (r[4] === 0 ? 'Inside forest' : r[4] + ' m from forest') + '</span><a href="radar.html">Open the clearing radar ›</a>'); });
      map.on('click', 'rain', function (e) { tip(e.lngLat, '<small style="color:#7cc4ff">Next two hours</small><b>' + esc(e.features[0].properties.n) + '</b>'); });
    });
  }
  document.addEventListener('click', function (e) {
    var li = e.target.closest('.d-list li[data-k]'); if (!li || !ready) return;
    var k = li.dataset.k, r = k === 'site' ? null : (k === 'live' ? S.live : S.dead).filter(function (x) { return String(x.i) === li.dataset.i; })[0];
    if (r) { map.flyTo({ center: [r.x, r.y], zoom: 14.5 }); }
    else if (k === 'site') { var s = S.sites.filter(function (x, i) { return true; }); get('assets/data/radar.json').then(function (d) { var row = d.rows[+li.dataset.i]; if (row) map.flyTo({ center: [row[0], row[1]], zoom: 14.5 }); }); }
  });
  clock(); setInterval(clock, 20000);
  get('assets/data/forest.json').catch(function () { return null; }).then(function (f) { initMap(f); refresh(); });
  setInterval(refresh, 5 * 60000);
})();
