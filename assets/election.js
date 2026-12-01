/* Singapore's Wild Neighbour of the Year (election.html). Candidates, teams and totals come from assets/data/election.json
   (build_election.py). A vote is a dollar given to ACRES through a team's own Giving.sg page; this page takes no money and
   stores nothing. The campaign poster is drawn in the visitor's own browser. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var grid = $('#elGrid'); if (!grid) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  var money = function (n) { return '$' + fmt(Math.round(n || 0)); };
  var LIC = { 'cc0': 'CC0', 'cc-by': 'CC BY' }, D = null, cur = null;
  function votes(k) { return D.teams.filter(function (t) { return t.animal === k; }).reduce(function (a, t) { return a + (t.raised || 0); }, 0); }
  function backers(k) { return D.teams.filter(function (t) { return t.animal === k; }); }

  function draw() {
    var total = D.teams.reduce(function (a, t) { return a + (t.raised || 0); }, 0), rank = D.candidates.slice().sort(function (a, b) { return votes(b.key) - votes(a.key) || (b.beside || 0) - (a.beside || 0); });
    $('#elTotal').textContent = money(total); $('#elTeams').textContent = fmt(D.teams.length); $('#elCands').textContent = fmt(D.candidates.length);
    grid.innerHTML = rank.map(function (c, i) { var v = votes(c.key), b = backers(c.key);
      return '<article class="elc"><div class="im" style="background-image:url(' + esc(c.photo ? c.photo.img : '') + ')">' + (c.status ? '<i class="st">' + esc(c.status) + '</i>' : '') + '<span class="no">' + (i + 1) + '</span></div>' +
        '<div class="tx"><h3>' + esc(c.name) + '</h3><p class="sl">“' + esc(c.slogan) + '”</p>' +
        '<dl><div><dt>Votes</dt><dd>' + fmt(Math.round(v)) + '</dd></div><div><dt>Backed by</dt><dd>' + (b.length ? fmt(b.length) + (b.length === 1 ? ' firm' : ' firms') : 'nobody yet') + '</dd></div></dl>' +
        '<p class="why">' + (c.beside ? 'Among the three most-logged animals beside <b>' + fmt(c.beside) + '</b> building projects. ' : 'Its locations are hidden to protect it, so it cannot be counted beside sites. ') + '<b>' + fmt(c.year) + '</b> sightings in the past year.</p>' +
        '<div class="acts"><button type="button" class="btn go" data-k="' + c.key + '">Make its campaign poster <span>›</span></button></div>' +
        (c.photo ? '<small>Photo: ' + esc(c.photo.by) + ', ' + LIC[c.photo.lic] + ' · <a href="https://www.inaturalist.org/observations/' + c.photo.id + '" target="_blank" rel="noopener">verified sighting</a></small>' : '') + '</div></article>'; }).join('');
    var rows = D.teams.slice().sort(function (a, b) { return (b.raised || 0) - (a.raised || 0); }), name = function (k) { var c = D.candidates.filter(function (x) { return x.key === k; })[0]; return c ? c.name : k; };
    $('#elTable').innerHTML = rows.length ? rows.map(function (t, i) {
      return '<a class="elr" href="' + esc(t.url) + '" target="_blank" rel="noopener"><i>' + (i + 1) + '</i><b>' + esc(t.team) + '</b><span>for the ' + esc(name(t.animal)) + '</span><em>' + money(t.raised) + '</em><small>' + (t.donors != null ? fmt(t.donors) + ' donors' : '') + '</small></a>'; }).join('')
      : '<div class="el-empty"><b>No team has entered yet.</b><span>The first firm on this table sets the pace for everyone after it.</span></div>';
    var r = D.reference || {};
    $('#elRef').innerHTML = r.raised ? 'Reader check, ' + esc(r.read || D.built) + ': ACRES’ own last campaign on Giving.sg reads <b>' + money(r.raised) + '</b> from <b>' + fmt(r.donors) + '</b> donors' + (r.ended ? ' (closed)' : '') + '. Team totals are read off Giving.sg the same way, once a day.' : 'Team totals are read off each team’s Giving.sg page once a day.';
    $('#elBuilt').textContent = D.built;
  }

  /* the campaign poster: photograph on top, the candidate's name and slogan below, the firm's name as its backer */
  function fit(g, text, x, y, maxW, size, weight, F, min) { g.font = weight + ' ' + size + 'px ' + F; while (g.measureText(text).width > maxW && size > (min || 40)) { size -= 4; g.font = weight + ' ' + size + 'px ' + F; } g.fillText(text, x, y); return size; }
  var turn = 0;
  function poster() {
    var mine = ++turn, c = cur, cv = $('#elCanvas'), g = cv.getContext('2d'), W = 2480, H = 3508, M = 160, F = 'Inter, "Segoe UI", system-ui, sans-serif', firm = ($('#elFirm').value || '').trim();
    cv.width = W; cv.height = H;
    function words() {
      if (mine !== turn) return;   // a newer poster has been asked for since: let that one draw
      var top = 2090;
      g.fillStyle = '#0d1711'; g.fillRect(0, top, W, H - top);
      g.fillStyle = '#ffb21a'; g.fillRect(0, top, W, 26);
      g.fillStyle = '#ffcf6b'; g.font = '800 96px ' + F; g.fillText('V O T E', M, top + 250);
      g.fillStyle = '#ffffff'; fit(g, c.name.toUpperCase(), M, top + 520, W - 2 * M, 250, 800, F, 110);
      g.fillStyle = '#cfe89a'; g.font = 'italic 500 84px ' + F; fit(g, '“' + c.slogan + '”', M, top + 690, W - 2 * M, 84, 'italic 500', F, 50);
      g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '600 62px ' + F; g.fillText('Singapore’s Wild Neighbour of the Year', M, top + 900);
      g.fillStyle = 'rgba(255,255,255,.72)'; g.font = '500 50px ' + F; g.fillText('A vote is a dollar to ACRES, Singapore’s wildlife rescue charity.', M, top + 980);
      if (firm) { g.fillStyle = '#ffcf6b'; g.font = '700 56px ' + F; fit(g, 'Backed by ' + firm, M, top + 1130, W - 2 * M, 56, 700, F, 36); }
      g.fillStyle = 'rgba(255,255,255,.5)'; g.font = '500 32px ' + F;
      g.fillText((c.photo ? 'A real wild ' + c.name + ' in Singapore. Photo: ' + c.photo.by + ', ' + LIC[c.photo.lic] + '. ' : '') + 'Prototype demo, not yet endorsed by ACRES.', M, H - 110);
      $('#elOut').hidden = false;
    }
    g.fillStyle = '#17211b'; g.fillRect(0, 0, W, H);
    if (!c.photo) return words();
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () { if (mine !== turn) return; var bh = 2090, s = Math.max(W / im.width, bh / im.height), sw = W / s, sh = bh / s; g.drawImage(im, (im.width - sw) / 2, (im.height - sh) * 0.4, sw, sh, 0, 0, W, bh); words(); };
    im.onerror = words; im.src = c.photo.orig + '?el=1';
  }
  function open(k) { cur = D.candidates.filter(function (x) { return x.key === k; })[0]; if (!cur) return; $('#elWho').textContent = cur.name; $('#elOut').hidden = true; $('#elModal').hidden = false; document.body.classList.add('sh-open'); poster(); $('#elFirm').focus(); }
  function close() { $('#elModal').hidden = true; document.body.classList.remove('sh-open'); }
  grid.addEventListener('click', function (e) { var b = e.target.closest('button[data-k]'); if (b) open(b.dataset.k); });
  $('#elClose').addEventListener('click', close); $('#elModal').addEventListener('click', function (e) { if (e.target === this) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#elModal').hidden) close(); });
  $('#elFirm').addEventListener('input', function () { clearTimeout(poster.t); poster.t = setTimeout(poster, 350); });
  $('#elSave').addEventListener('click', function () { $('#elCanvas').toBlob(function (b) { if (!b) return; var u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = 'vote-' + cur.key + '.jpg'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }, 'image/jpeg', .92); });

  fetch('assets/data/election.json?t=' + Math.floor(Date.now() / 36e5)).then(function (r) { return r.json(); }).then(function (d) { D = d; draw(); })
    .catch(function () { grid.innerHTML = '<p class="note">The candidates could not be loaded. Please reload.</p>'; });
})();
