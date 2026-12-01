/* Kids' studio (kids.html): a child picks a real wild animal of Singapore, draws it on screen (or photographs a paper
   drawing), and the page turns the drawing into a card to send to family with ACRES' giving link.
   Everything happens in the browser: the drawing, the name and the card are never uploaded or stored. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var board = $('#kdBoard'); if (!board) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var LIC = { 'cc0': 'CC0', 'cc-by': 'CC BY 4.0' }, F = 'Inter, "Segoe UI", system-ui, sans-serif', GIVE = 'giving.sg/acres';
  var W = 1200, H = 900, g = board.getContext('2d'), strokes = [], base = null, cur = null, color = '#17201a', size = 10, animal = null, cardUrl = '', refIm = null;
  board.width = W; board.height = H;

  /* ── the board ── */
  function paint(ctx, list) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    if (base) { var k = Math.min(W / base.width, H / base.height), w = base.width * k, h = base.height * k; ctx.drawImage(base, (W - w) / 2, (H - h) / 2, w, h); }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    list.forEach(function (s) { ctx.strokeStyle = s.c; ctx.fillStyle = s.c; ctx.lineWidth = s.w; var p = s.p;
      if (p.length === 1) { ctx.beginPath(); ctx.arc(p[0][0], p[0][1], s.w / 2, 0, 6.2832); ctx.fill(); return; }
      ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
      for (var i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
      ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]); ctx.stroke(); }); }
  function redraw() { paint(g, strokes); $('#kdEmpty').hidden = !!(strokes.length || base); stale(); }
  function at(e) { var r = board.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
  board.addEventListener('pointerdown', function (e) { e.preventDefault(); board.setPointerCapture(e.pointerId); cur = { c: color, w: size, p: [at(e)] }; strokes.push(cur); redraw(); });
  board.addEventListener('pointermove', function (e) { if (!cur) return; e.preventDefault(); cur.p.push(at(e)); paint(g, strokes); });
  ['pointerup', 'pointercancel'].forEach(function (n) { board.addEventListener(n, function () { cur = null; }); });
  $('#kdColors').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; color = b.dataset.c;
    Array.prototype.forEach.call(this.children, function (x) { x.setAttribute('aria-pressed', x === b); }); });
  $('#kdSizes').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; size = +b.dataset.w;
    Array.prototype.forEach.call(this.children, function (x) { x.setAttribute('aria-pressed', x === b); }); });
  $('#kdUndo').addEventListener('click', function () { strokes.pop(); redraw(); });
  $('#kdClear').addEventListener('click', function () { strokes = []; base = null; $('#kdFile').value = ''; redraw(); });
  /* a photograph of a paper drawing, read on this device only */
  $('#kdFile').addEventListener('change', function () { var f = this.files && this.files[0]; if (!f) return; var im = new Image(), u = URL.createObjectURL(f);
    im.onload = function () { base = im; strokes = []; redraw(); }; im.onerror = function () { say('That picture could not be opened. Try another.'); }; im.src = u; });
  function say(t) { $('#kdSay').textContent = t; }

  /* ── the animals: real, verified photographs from the shop's catalogue ── */
  function choose(x, el) { animal = x; refIm = null;
    Array.prototype.forEach.call(document.querySelectorAll('#kdPick button'), function (b) { b.setAttribute('aria-pressed', b === el); });
    $('#kdRef').style.backgroundImage = 'url(' + x.large + ')'; $('#kdRefName').textContent = x.name; $('#kdRefBy').textContent = 'Photo: ' + x.by + ', ' + LIC[x.lic];
    $('#kdDrawTitle').textContent = 'Now draw the ' + x.name + '.';
    var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { refIm = im; }; im.src = x.large + '?kd=1'; stale(); }
  fetch('assets/data/shop.json?t=' + Math.floor(Date.now() / 36e5)).then(function (r) { return r.json(); }).then(function (d) {
    var items = d.items.slice(0, 12);
    $('#kdPick').innerHTML = items.map(function (x, i) { return '<button type="button" data-i="' + i + '" aria-pressed="false"><span style="background-image:url(' + esc(x.img) + ')"></span><b>' + esc(x.name) + '</b></button>'; }).join('');
    $('#kdPick').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { choose(items[+b.dataset.i], b); $('#draw').scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
    choose(items[0], $('#kdPick button'));
  }).catch(function () { $('#kdPick').innerHTML = '<p>The animals could not be loaded. Please reload.</p>'; });

  /* ── the card: 1080 x 1350, made here ── */
  function fit(c, text, x, y, maxW, sz, weight) { c.font = weight + ' ' + sz + 'px ' + F; while (c.measureText(text).width > maxW && sz > 18) { sz -= 2; c.font = weight + ' ' + sz + 'px ' + F; } c.fillText(text, x, y); }
  function lines(c, text, x, y, maxW, lh) { var w = String(text).split(' '), l = ''; w.forEach(function (k) { var t = l ? l + ' ' + k : k; if (c.measureText(t).width > maxW && l) { c.fillText(l, x, y); y += lh; l = k; } else l = t; }); if (l) c.fillText(l, x, y); return y + lh; }
  function drawing() { var c = document.createElement('canvas'); c.width = W; c.height = H; paint(c.getContext('2d'), strokes); return c; }
  function stale() { $('#kdOut').hidden = true; }
  function make() {
    if (!strokes.length && !base) { say('Draw something first, or add a photo of your paper drawing.'); $('#draw').scrollIntoView({ behavior: 'smooth' }); return; }
    say('');
    var name = ($('#kdName').value || '').trim().split(/\s+/)[0] || '', age = parseInt($('#kdAge').value, 10), who = (name || 'A young artist') + (age > 0 && age < 19 ? ', age ' + age : '');
    var CW = 1080, CH = 1350, c = document.createElement('canvas'), k = c.getContext('2d'), art = drawing(); c.width = CW; c.height = CH;
    k.fillStyle = '#f6f1e4'; k.fillRect(0, 0, CW, CH);
    k.fillStyle = '#1d6540'; k.font = '700 26px ' + F; k.fillText('J U N I O R   G U A R D I A N', 70, 96);
    k.fillStyle = '#17201a'; fit(k, who, 70, 176, CW - 140, 70, 800);
    k.fillStyle = '#3b463e'; fit(k, 'drew the ' + animal.name + ', a wild neighbour in Singapore.', 70, 228, CW - 140, 36, 500);
    /* the drawing, taped to the card at a slight tilt */
    var dw = 880, dh = dw * H / W, dx = (CW - dw) / 2, dy = 280;
    k.save(); k.translate(CW / 2, dy + dh / 2); k.rotate(-0.018); k.shadowColor = 'rgba(60,45,20,.28)'; k.shadowBlur = 40; k.shadowOffsetY = 18;
    k.fillStyle = '#ffffff'; k.fillRect(-dw / 2 - 16, -dh / 2 - 16, dw + 32, dh + 32); k.shadowColor = 'transparent';
    k.drawImage(art, -dw / 2, -dh / 2, dw, dh);
    k.fillStyle = 'rgba(255,207,107,.85)'; k.save(); k.translate(-dw / 2 + 30, -dh / 2 - 10); k.rotate(-0.5); k.fillRect(-70, -20, 140, 40); k.restore();
    k.save(); k.translate(dw / 2 - 30, -dh / 2 - 10); k.rotate(0.5); k.fillRect(-70, -20, 140, 40); k.restore(); k.restore();
    /* the real animal, small, credited */
    var py = dy + dh + 70, ps = 210;
    k.fillStyle = '#dcd8cb'; k.fillRect(70, py, ps, ps);
    if (refIm) { var s = Math.max(ps / refIm.width, ps / refIm.height), sw = ps / s; k.drawImage(refIm, (refIm.width - sw) / 2, (refIm.height - sw) * 0.4, sw, sw, 70, py, ps, ps); }
    k.fillStyle = '#1d6540'; k.font = '700 22px ' + F; k.fillText('THE REAL ONE', 310, py + 30);
    k.fillStyle = '#17201a'; k.font = '500 30px ' + F; var y = lines(k, 'When one is hurt in Singapore, ACRES rescues it. Like my drawing? Help them.', 310, py + 74, CW - 380, 40);
    k.fillStyle = '#e2574c'; k.font = '800 44px ' + F; k.fillText(GIVE, 310, Math.max(y + 22, py + ps - 6));
    k.fillStyle = '#8a9288'; k.font = '500 18px ' + F;
    k.fillText('Photo: ' + animal.by + ', ' + LIC[animal.lic] + ', via iNaturalist · Built Environment Volunteer for ACRES · prototype demo', 70, CH - 40);
    c.toBlob(function (b) { if (!b) return; if (cardUrl) URL.revokeObjectURL(cardUrl); cardUrl = URL.createObjectURL(b); make.blob = b;
      $('#kdCard').src = cardUrl; $('#kdOut').hidden = false;
      var u = 'url(' + art.toDataURL('image/jpeg', .85) + ')'; Array.prototype.forEach.call(document.querySelectorAll('#kdMocks .art'), function (e) { e.style.backgroundImage = u; });
      Array.prototype.forEach.call(document.querySelectorAll('#kdMocks .lbl'), function (e) { e.textContent = name ? 'By ' + name : animal.name; });
      $('#kdShare').hidden = !(navigator.canShare && window.File && navigator.canShare({ files: [new File([b], 'card.jpg', { type: 'image/jpeg' })] }));
      if ($('#kdSubmit')) $('#kdSubmit').hidden = false;
      $('#kdOut').scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 'image/jpeg', .92);
  }
  $('#kdMake').addEventListener('click', make);
  $('#kdSave').addEventListener('click', function () { if (!cardUrl) return; var l = document.createElement('a'); l.href = cardUrl; l.download = 'my-wild-neighbour.jpg'; document.body.appendChild(l); l.click(); l.parentNode.removeChild(l); });
  $('#kdShare').addEventListener('click', function () { if (!make.blob) return; navigator.share({ files: [new File([make.blob], 'my-wild-neighbour.jpg', { type: 'image/jpeg' })], title: 'My wild neighbour', text: 'I drew a wild neighbour. Like it? Help ACRES rescue them: https://www.' + GIVE }).catch(function () {}); });
  /* ── the gallery wall: drawings hung for sale. In this prototype they hang on this device only and nothing is sent ── */
  var wall = []; try { wall = JSON.parse(localStorage.getItem('bevKids') || '[]'); } catch (e) { wall = []; }
  function keep() { try { localStorage.setItem('bevKids', JSON.stringify(wall)); } catch (e) {} }
  function hang() { var h = '';
    for (var i = 0; i < 8; i++) { var w = wall[i], tilt = ((i * 37) % 5 - 2) * 0.7;
      h += w ? '<figure class="on" style="--r:' + tilt + 'deg"><img src="' + w.img + '" alt="Drawing of a ' + esc(w.animal) + '"><figcaption><b>' + esc(w.who) + '</b><span>' + esc(w.animal) + '</span><div><button type="button" data-buy="card" data-i="' + i + '">Card · $5</button><button type="button" data-buy="print" data-i="' + i + '">Print · $20</button><button type="button" class="x" data-take="' + i + '" aria-label="Take it down">×</button></div></figcaption></figure>'
        : '<figure style="--r:' + tilt + 'deg"><div></div><figcaption><span>Waiting for an artist</span></figcaption></figure>'; }
    if ($('#kdWall')) $('#kdWall').innerHTML = h; }
  if ($('#kdHang')) $('#kdHang').addEventListener('click', function () {
    if (!strokes.length && !base) { $('#kdHangSay').textContent = 'Draw something first.'; return; }
    if (!$('#kdOk').checked) { $('#kdHangSay').textContent = 'A parent or guardian needs to tick the box first.'; return; } $('#kdHangSay').textContent = '';
    var name = ($('#kdName').value || '').trim().split(/\s+/)[0] || '', age = parseInt($('#kdAge').value, 10), who = (name || 'A young artist') + (age > 0 && age < 19 ? ', ' + age : '');
    var c = document.createElement('canvas'); c.width = 1000; c.height = 750; c.getContext('2d').drawImage(drawing(), 0, 0, 1000, 750);
    wall.unshift({ img: c.toDataURL('image/jpeg', .85), who: who, animal: animal.name }); wall = wall.slice(0, 8); keep(); hang();
    $('#kdWall').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  /* a drawing as a file to print: a small card or an A4 print, with the artist's name under it */
  function render(w, kind) { return new Promise(function (ok) { var im = new Image(); im.onload = function () {
      var CW = kind === 'print' ? 2480 : 1240, CH = kind === 'print' ? 3508 : 1754, u = CW / 2480, c = document.createElement('canvas'), k = c.getContext('2d'); c.width = CW; c.height = CH;
      k.fillStyle = '#f6f1e4'; k.fillRect(0, 0, CW, CH); var dw = 2040 * u, dh = dw * 0.75, dx = (CW - dw) / 2, dy = 520 * u;
      k.fillStyle = '#ffffff'; k.shadowColor = 'rgba(60,45,20,.25)'; k.shadowBlur = 60 * u; k.shadowOffsetY = 24 * u; k.fillRect(dx - 50 * u, dy - 50 * u, dw + 100 * u, dh + 100 * u); k.shadowColor = 'transparent';
      k.drawImage(im, dx, dy, dw, dh);
      k.fillStyle = '#1d6540'; k.font = '700 ' + 52 * u + 'px ' + F; k.fillText('W I L D   N E I G H B O U R S ,   D R A W N   B Y   C H I L D R E N', dx - 50 * u, 300 * u);
      k.fillStyle = '#17201a'; fit(k, w.who, dx - 50 * u, dy + dh + 300 * u, dw + 100 * u, 190 * u, 800);
      k.fillStyle = '#3b463e'; k.font = '500 ' + 76 * u + 'px ' + F; k.fillText(w.animal + ' · Singapore, ' + new Date().getFullYear(), dx - 50 * u, dy + dh + 420 * u);
      k.fillStyle = '#8a9288'; k.font = '500 ' + 40 * u + 'px ' + F; k.fillText('Sold for ACRES, Singapore’s wildlife rescue charity · Built Environment Volunteer for ACRES · prototype demo', dx - 50 * u, CH - 170 * u);
      c.toBlob(function (b) { ok(b ? URL.createObjectURL(b) : ''); }, 'image/jpeg', .92); }; im.src = w.img; }); }
  if ($('#kdWall')) $('#kdWall').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.take != null) { wall.splice(+b.dataset.take, 1); keep(); hang(); return; }
    var w = wall[+b.dataset.i], kind = b.dataset.buy; if (!w || !window.BEV_BASKET) return;
    window.BEV_BASKET.add({ id: 'kid-' + kind + '-' + w.who + '-' + w.animal, title: w.who + ' · ' + w.animal, sub: kind === 'print' ? 'A4 print file of the drawing' : 'Card file of the drawing', amount: kind === 'print' ? 20 : 5, thumb: w.img,
      get: function () { render(w, kind).then(function (u) { if (!u) return; var l = document.createElement('a'); l.href = u; l.download = 'drawing-' + kind + '.jpg'; document.body.appendChild(l); l.click(); l.parentNode.removeChild(l); }); } }); });
  hang();
  redraw();
})();

/* The shelf: artworks listed for sale, the way a shop lists products. Until real works are sent to ACRES these are sample
   listings (pictures made by computer, labelled as samples, not for sale). */
(function () {
  'use strict';
  var grid = document.getElementById('kmGrid'); if (!grid) return;
  var $ = function (s) { return document.querySelector(s); };
  var LIST = [
    { id: 'pangolin', k: 'craft', title: 'Pangolin', what: 'Papier-mâché, poster paint', size: '32 cm long', by: 'A Primary 4 pupil', price: 60 },
    { id: 'otters', k: 'paint', title: 'Otter family', what: 'Poster paint on paper', size: '42 × 30 cm', by: 'A Primary 3 pupil', price: 35 },
    { id: 'hornbill', k: 'craft', title: 'Hornbill on a branch', what: 'Air-dry clay, painted', size: '14 cm tall', by: 'A Primary 5 pupil', price: 45 },
    { id: 'kingfisher', k: 'print', title: 'Kingfisher', what: 'Torn-paper collage on card', size: '30 × 30 cm', by: 'A Primary 2 pupil', price: 30 },
    { id: 'lizard', k: 'print', title: 'Monitor lizard', what: 'Two-colour lino print', size: '21 × 30 cm', by: 'A Secondary 1 student', price: 40 },
    { id: 'civet', k: 'paint', title: 'Civet under the moon', what: 'Wax crayon and watercolour', size: '30 × 42 cm', by: 'A Primary 4 pupil', price: 35 }
  ], show = 'all';
  function draw() { grid.innerHTML = LIST.filter(function (x) { return show === 'all' || x.k === show; }).map(function (x) {
      return '<button type="button" class="km-c" data-id="' + x.id + '"><span class="km-im" style="background-image:url(assets/img/kidart-' + x.id + '.jpg)"><i>Sample</i></span><b>' + x.title + '</b><span class="km-m">' + x.what + '</span><span class="km-b">' + x.by + '</span><em>$' + x.price + '</em></button>'; }).join(''); }
  function open(x) { $('#kmPic').style.backgroundImage = 'url(assets/img/kidart-' + x.id + '.jpg)'; $('#kmTitle').textContent = x.title; $('#kmBy').textContent = 'By ' + x.by.charAt(0).toLowerCase() + x.by.slice(1) + ' (sample)';
    $('#kmFacts').innerHTML = '<div><dt>Made of</dt><dd>' + x.what + '</dd></div><div><dt>Size</dt><dd>' + x.size + '</dd></div><div><dt>How many</dt><dd>One original</dd></div>'; $('#kmPrice').textContent = '$' + x.price;
    $('#kmModal').hidden = false; document.body.classList.add('sh-open'); $('#kmClose').focus(); }
  function close() { $('#kmModal').hidden = true; document.body.classList.remove('sh-open'); }
  grid.addEventListener('click', function (e) { var b = e.target.closest('.km-c'); if (!b) return; open(LIST.filter(function (x) { return x.id === b.dataset.id; })[0]); });
  $('#kmFilter').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; show = b.dataset.k; Array.prototype.forEach.call(this.children, function (c) { c.setAttribute('aria-pressed', c === b); }); draw(); });
  $('#kmClose').addEventListener('click', close); $('#kmSend').addEventListener('click', close);
  $('#kmModal').addEventListener('click', function (e) { if (e.target === this) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#kmModal').hidden) close(); });
  draw();
})();
