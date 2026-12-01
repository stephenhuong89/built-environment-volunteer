/* The print room (shop.html). Real, verified photographs of wild animals in Singapore (assets/data/shop.json, build_shop.py).
   A visitor gives to ACRES on Giving.sg, then takes the full-size photograph and a certificate. This page takes no money,
   stores nothing and sends nothing: the certificate is drawn in the visitor's own browser from what they type. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var grid = $('#shGrid'); if (!grid) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  var GIVE = 'https://www.giving.sg/donate/campaign/together-for-wildlife-acres-wildlife-sanctuary-expansion';
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var LIC = { 'cc0': 'CC0', 'cc-by': 'CC BY 4.0' }, D = null, cur = null, amt = 25, group = 'all';
  function when(s) { var a = String(s || '').split('-'); return a.length === 3 ? (+a[2]) + ' ' + MON[+a[1] - 1] + ' ' + a[0] : ''; }
  function proof(x) { return 'Verified wild · logged ' + when(x.date) + ' · species confirmed by ' + (x.agree === 1 ? '1 naturalist' : fmt(x.agree) + ' naturalists'); }

  function draw() {
    var items = D.items.filter(function (x) { return group === 'all' || x.g === group; });
    grid.innerHTML = items.map(function (x) {
      return '<button type="button" class="shc" data-id="' + x.id + '"><span class="im" style="background-image:url(' + esc(x.img) + ')">' + (x.status ? '<i class="st">' + esc(x.status) + '</i>' : '') + '</span>' +
        '<b>' + esc(x.name) + '</b><span class="by">Photograph by ' + esc(x.by) + '</span><span class="ok">✓ ' + (x.agree === 1 ? '1 naturalist' : fmt(x.agree) + ' naturalists') + ' confirmed it</span><em>Give and take it home ›</em></button>'; }).join('');
  }

  function open(x) {
    cur = x; var m = $('#shModal');
    $('#shPic').style.backgroundImage = 'url(' + x.large + ')';
    $('#shName').textContent = x.name; $('#shSci').textContent = x.sci;
    $('#shProof').innerHTML = '✓ ' + esc(proof(x)) + ' <a href="https://www.inaturalist.org/observations/' + x.id + '" target="_blank" rel="noopener">See the record ›</a>';
    $('#shMeta').innerHTML = (x.hidden ? 'Place hidden to protect the animal' : esc(x.place)) + ' · Photograph by <b>' + esc(x.by) + '</b> · ' + LIC[x.lic] + ' · ' + fmt(x.w) + ' × ' + fmt(x.h) + ' pixels';
    $('#shStep2').hidden = true; $('#shCertOut').hidden = true; $('#shGo').href = GIVE; pick(amt);
    $('#shDl').href = x.orig; $('#shDl').setAttribute('download', x.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '-' + x.id + '.jpg');
    m.hidden = false; document.body.classList.add('sh-open'); $('#shClose').focus();
  }
  function close() { $('#shModal').hidden = true; document.body.classList.remove('sh-open'); }
  function pick(a) { amt = a; Array.prototype.forEach.call(document.querySelectorAll('#shAmt button'), function (b) { b.setAttribute('aria-pressed', +b.dataset.a === a); });
    $('#shGo').innerHTML = 'Give $' + fmt(a) + ' to ACRES on Giving.sg <span>›</span>'; }

  /* the certificate: drawn here, in the browser; nothing is uploaded */
  function wrap(ctx, text, x, y, maxW, lh) { var words = String(text).split(' '), line = ''; words.forEach(function (w) { var t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w; } else line = t; }); if (line) ctx.fillText(line, x, y); return y + lh; }
  function certificate() {
    var x = cur, name = ($('#shWho').value || '').trim() || 'A friend of wildlife', c = document.createElement('canvas'); c.width = 1200; c.height = 630;
    var g = c.getContext('2d'), F = 'Inter, "Segoe UI", system-ui, sans-serif';
    function text() {
      var gr = g.createLinearGradient(0, 0, 1200, 630); gr.addColorStop(0, 'rgba(13,23,17,.0)'); gr.addColorStop(.42, 'rgba(13,23,17,.0)'); gr.addColorStop(.5, '#0d1711'); gr.addColorStop(1, '#0d1711'); g.fillStyle = gr; g.fillRect(0, 0, 1200, 630);
      g.fillStyle = '#ffcf6b'; g.font = '700 20px ' + F; g.fillText('BUILT ENVIRONMENT VOLUNTEER · FOR ACRES', 640, 92);
      g.fillStyle = '#ffffff'; g.font = '700 44px ' + F; var y = wrap(g, name, 640, 160, 510, 50);
      g.fillStyle = 'rgba(255,255,255,.86)'; g.font = '500 26px ' + F; y = wrap(g, 'gave $' + fmt(amt) + ' to ACRES for the', 640, y + 8, 510, 34);
      g.fillStyle = '#cfe89a'; g.font = '700 40px ' + F; y = wrap(g, x.name, 640, y + 12, 510, 46);
      g.fillStyle = 'rgba(255,255,255,.72)'; g.font = '500 19px ' + F; y = wrap(g, proof(x) + '. Record ' + x.id + ' on iNaturalist.', 640, y + 14, 510, 27);
      wrap(g, 'Photograph by ' + x.by + ', ' + LIC[x.lic] + '.', 640, y + 4, 510, 27);
      g.fillStyle = 'rgba(255,255,255,.5)'; g.font = '500 15px ' + F; wrap(g, 'Prototype demo. Self-declared: the giver made this certificate. Gifts go straight to ACRES on Giving.sg. ' + new Date().toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' }), 640, 566, 510, 21);
      var out = $('#shCertOut'), url;
      try { url = c.toDataURL('image/png'); } catch (e) { url = ''; }
      if (url) { $('#shCertImg').src = url; $('#shCertDl').href = url; $('#shCertDl').setAttribute('download', 'acres-' + x.id + '-certificate.png'); out.hidden = false; }
    }
    g.fillStyle = '#0d1711'; g.fillRect(0, 0, 1200, 630);
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () { var s = Math.max(640 / im.width, 630 / im.height), w = im.width * s, h = im.height * s; g.drawImage(im, (600 - w) / 2, (630 - h) / 2, w, h); text(); };
    im.onerror = function () { text(); };
    im.src = x.large + '?cert=1';
  }

  grid.addEventListener('click', function (e) { var b = e.target.closest('.shc'); if (!b) return; var x = D.items.filter(function (i) { return i.id === +b.dataset.id; })[0]; if (x) open(x); });
  $('#shClose').addEventListener('click', close); $('#shModal').addEventListener('click', function (e) { if (e.target === this) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#shModal').hidden) close(); });
  $('#shAmt').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pick(+b.dataset.a); });
  $('#shGo').addEventListener('click', function () { $('#shStep2').hidden = false; setTimeout(function () { $('#shStep2').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 300); });
  $('#shCert').addEventListener('click', certificate);
  $('#shFilter').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; group = b.dataset.g; Array.prototype.forEach.call(this.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b); }); draw(); });

  fetch('assets/data/shop.json?t=' + Math.floor(Date.now() / 36e5)).then(function (r) { return r.json(); }).then(function (d) { D = d; $('#shN').textContent = fmt(d.items.length); $('#shPool').textContent = fmt(d.pool); $('#shBuilt').textContent = d.built; draw();
    var id = (location.hash.match(/^#p(\d+)/) || [])[1]; if (id) { var x = d.items.filter(function (i) { return i.id === +id; })[0]; if (x) open(x); } })
    .catch(function () { grid.innerHTML = '<p class="note">The photographs could not be loaded. Please reload.</p>'; });
})();
