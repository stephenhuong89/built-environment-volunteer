/* The shop's collection (shop.html): real, verified photographs of wild animals in Singapore (assets/data/shop.json,
   build_shop.py), shown as a strip of large cards. A card opens the photograph full-screen; from there it goes in the basket.
   The certificate is drawn in the visitor's own browser. This page takes no money, stores nothing and sends nothing. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var grid = $('#shGrid'); if (!grid) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var LIC = { 'cc0': 'CC0', 'cc-by': 'CC BY 4.0' }, D = null, cur = null, amt = 25, group = 'all';
  function when(s) { var a = String(s || '').split('-'); return a.length === 3 ? (+a[2]) + ' ' + MON[+a[1] - 1] + ' ' + a[0] : ''; }
  function proof(x) { return 'Verified wild · logged ' + when(x.date) + ' · species confirmed by ' + (x.agree === 1 ? '1 naturalist' : fmt(x.agree) + ' naturalists'); }

  function draw() {
    var items = D.items.filter(function (x) { return group === 'all' || x.g === group; });
    grid.innerHTML = items.map(function (x, i) {
      return '<button type="button" class="shc" data-id="' + x.id + '" style="--i:' + i + '"><span class="im" style="background-image:url(' + esc(x.large) + ')"></span>' +
        (x.status ? '<i class="st">' + esc(x.status) + '</i>' : '') + '<span class="cap"><b>' + esc(x.name) + '</b><span>' + esc(x.by) + ' · ✓ ' + (x.agree === 1 ? '1 naturalist' : fmt(x.agree) + ' naturalists') + '</span></span></button>'; }).join('');
    grid.scrollLeft = 0;
  }
  /* a card leans towards the pointer */
  grid.addEventListener('pointermove', function (e) { var c = e.target.closest('.shc'); if (!c || e.pointerType === 'touch') return; var r = c.getBoundingClientRect();
    c.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5) * -7 + 'deg'); c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 9 + 'deg'); });
  grid.addEventListener('pointerout', function (e) { var c = e.target.closest('.shc'); if (c) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); } });
  $('#shPrev').addEventListener('click', function () { grid.scrollBy({ left: -grid.clientWidth * .8, behavior: 'smooth' }); });
  $('#shNext').addEventListener('click', function () { grid.scrollBy({ left: grid.clientWidth * .8, behavior: 'smooth' }); });

  function open(x) {
    cur = x; $('#shPic').style.backgroundImage = 'url(' + x.large + ')';
    $('#shName').textContent = x.name; $('#shSci').textContent = x.sci;
    $('#shProof').innerHTML = '✓ ' + esc(proof(x)) + ' <a href="https://www.inaturalist.org/observations/' + x.id + '" target="_blank" rel="noopener">See the record ›</a>';
    $('#shMeta').innerHTML = (x.hidden ? 'Place hidden to protect the animal' : esc(x.place)) + ' · Photograph by <b>' + esc(x.by) + '</b> · ' + LIC[x.lic] + ' · ' + fmt(x.w) + ' × ' + fmt(x.h) + ' pixels';
    Array.prototype.forEach.call(document.querySelectorAll('#shView .art'), function (e) { e.style.backgroundImage = 'url(' + x.large + ')'; });
    Array.prototype.forEach.call(document.querySelectorAll('#shView .lbl'), function (e) { e.textContent = x.name; });
    setKind('file'); $('#shModal').hidden = false; document.body.classList.add('sh-open'); $('#shClose').focus();
  }
  function close() { $('#shModal').hidden = true; document.body.classList.remove('sh-open'); }
  /* the same photograph as a file, a T-shirt, a mug or a tote. The three printed things are previews: prices are examples. */
  var KIND = { file: ['Photograph', 0, 'The full-size photograph, yours to print. Choose what to give.'],
    tee: ['T-shirt', 39, 'Preview. Printed to order by a print partner once ACRES opens its own shop; example price.'],
    mug: ['Mug', 25, 'Preview. Printed to order by a print partner once ACRES opens its own shop; example price.'],
    tote: ['Tote bag', 29, 'Preview. Printed to order by a print partner once ACRES opens its own shop; example price.'],
    name: ['Name', 15, 'Give this very animal a name and get a naming certificate. The name is kept on your own device; no register exists, and the animal stays wild.'] }, kind = 'file';
  function price() { return KIND[kind][1] || amt; }
  function setKind(k) { kind = k; $('#shView').setAttribute('data-k', k); $('#shAmt').hidden = k !== 'file'; $('#shNmBox').hidden = k !== 'name'; $('#shKindNote').textContent = KIND[k][2];
    Array.prototype.forEach.call(document.querySelectorAll('#shKind button'), function (b) { b.setAttribute('aria-pressed', b.dataset.k === k); });
    $('#shAdd').innerHTML = 'Add to basket · $' + fmt(price()) + ' <span>›</span>'; }
  function pick(a) { amt = a; Array.prototype.forEach.call(document.querySelectorAll('#shAmt button'), function (b) { b.setAttribute('aria-pressed', +b.dataset.a === a); });
    $('#shAdd').innerHTML = 'Add to basket · $' + fmt(price()) + ' <span>›</span>'; }
  function basket(x, k, a, nm) { var named = k === 'name';
    window.BEV_BASKET.add({ id: k + '-' + x.id, title: x.name + (k === 'file' ? '' : named ? ' · named “' + nm + '”' : ' · ' + KIND[k][0]), sub: (k === 'file' ? 'Full-size photograph' : named ? 'Naming certificate' : KIND[k][0] + ' artwork (preview)') + ' · photo ' + x.by + ', ' + LIC[x.lic], amount: a, thumb: x.img,
      get: function () { if (named) certificate(x, '', a, nm); else window.open(x.orig, '_blank', 'noopener'); }, cert: function (name) { certificate(x, name, a, nm); }, certLabel: named ? 'With my name' : 'Certificate' }); }

  /* the drop: one photograph on a T-shirt, with a clock running to the end of the month (Singapore time) */
  function drop() {
    var x = D.items[0]; if (!x || !$('#dropArt')) return;
    $('#dropArt').style.backgroundImage = 'url(' + x.large + ')'; $('#dropName').textContent = 'The ' + x.name; if ($('#dropLbl')) $('#dropLbl').textContent = x.name;
    var now = new Date(), sg = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000), end = new Date(sg.getFullYear(), sg.getMonth() + 1, 1).getTime() - (sg.getTime() - now.getTime()), cells = document.querySelectorAll('#dropClock b');
    function tick() { var s = Math.max(0, Math.floor((end - Date.now()) / 1000)), v = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60];
      for (var i = 0; i < 4; i++) cells[i].textContent = (v[i] < 10 ? '0' : '') + v[i];
      if ($('#saleLeft')) $('#saleLeft').textContent = v[0] + (v[0] === 1 ? ' day ' : ' days ') + v[1] + (v[1] === 1 ? ' hour' : ' hours'); }
    tick(); setInterval(tick, 1000);
    $('#dropJoin').addEventListener('click', function () { basket(x, 'tee', 39); });
  }

  /* the certificate: the photograph full-size with a small band of words; drawn here, nothing is uploaded */
  function certificate(x, name, a, nm) {
    name = name || 'A friend of wildlife';
    var c = document.createElement('canvas'), W = 1600, H = 1000, g = c.getContext('2d'), F = 'Inter, "Segoe UI", system-ui, sans-serif'; c.width = W; c.height = H;
    function text() {
      var gr = g.createLinearGradient(0, H - 300, 0, H); gr.addColorStop(0, 'rgba(8,13,10,0)'); gr.addColorStop(.45, 'rgba(8,13,10,.72)'); gr.addColorStop(1, 'rgba(8,13,10,.94)'); g.fillStyle = gr; g.fillRect(0, H - 300, W, 300);
      if (nm) { var g2 = g.createLinearGradient(0, H - 460, 0, H - 280); g2.addColorStop(0, 'rgba(8,13,10,0)'); g2.addColorStop(1, 'rgba(8,13,10,.5)'); g.fillStyle = g2; g.fillRect(0, H - 460, W, 180);
        g.fillStyle = '#ffffff'; var ns = 110; g.font = '800 ' + ns + 'px ' + F; while (g.measureText('“' + nm + '”').width > W - 112 && ns > 40) { ns -= 4; g.font = '800 ' + ns + 'px ' + F; } g.fillText('“' + nm + '”', 52, H - 190); }
      g.fillStyle = '#ffcf6b'; g.font = '700 17px ' + F; g.fillText((nm ? 'NAMING CERTIFICATE · ' : '') + 'BUILT ENVIRONMENT VOLUNTEER · FOR ACRES · PROTOTYPE DEMO', 56, H - 142);
      g.fillStyle = '#ffffff'; var size = 34, line = nm ? name + ' named this ' + x.name + ' and gave $' + fmt(a) + ' to ACRES.' : name + ' gave $' + fmt(a) + ' to ACRES for the ' + x.name + '.'; g.font = '600 ' + size + 'px ' + F;
      while (g.measureText(line).width > W - 112 && size > 22) { size -= 2; g.font = '600 ' + size + 'px ' + F; }
      g.fillText(line, 56, H - 96);
      g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '500 17px ' + F; g.fillText(proof(x) + ' · record ' + x.id + ' on iNaturalist', 56, H - 62);
      g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '500 15px ' + F;
      g.fillText('Photograph by ' + x.by + ', ' + LIC[x.lic] + ' · Self-declared by the giver · ' + new Date().toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' }), 56, H - 34);
      c.toBlob(function (b) { if (!b) return; var u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = 'acres-' + x.id + '-certificate.jpg'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }, 'image/jpeg', .9);
    }
    g.fillStyle = '#0d1711'; g.fillRect(0, 0, W, H);
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () { var s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s; g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); text(); };
    im.onerror = text; im.src = x.orig + '?cert=1';
  }

  grid.addEventListener('click', function (e) { var b = e.target.closest('.shc'); if (!b) return; var x = D.items.filter(function (i) { return i.id === +b.dataset.id; })[0]; if (x) open(x); });
  $('#shClose').addEventListener('click', close); $('#shModal').addEventListener('click', function (e) { if (e.target === this) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#shModal').hidden) close(); });
  $('#shAmt').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pick(+b.dataset.a); });
  $('#shKind').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setKind(b.dataset.k); });
  $('#shAdd').addEventListener('click', function () { var x = cur, k = kind, a = price(), nm = ($('#shNm').value || '').trim();
    if (k === 'name' && !nm) { $('#shKindNote').textContent = 'Type a name for it first.'; $('#shNm').focus(); return; } close(); basket(x, k, a, nm); });
  $('#shFilter').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; group = b.dataset.g; Array.prototype.forEach.call(this.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b); }); draw(); });

  fetch('assets/data/shop.json?t=' + Math.floor(Date.now() / 36e5)).then(function (r) { return r.json(); }).then(function (d) { D = d; $('#shN').textContent = fmt(d.items.length); $('#shPool').textContent = fmt(d.pool); $('#shBuilt').textContent = d.built; draw(); drop();
    var id = (location.hash.match(/^#p(\d+)/) || [])[1]; if (id) { var x = d.items.filter(function (i) { return i.id === +id; })[0]; if (x) open(x); } })
    .catch(function () { grid.innerHTML = '<p class="note">The photographs could not be loaded. Please reload.</p>'; });
})();
