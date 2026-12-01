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
  function wrap(ctx, text, x, y, maxW, lh) { /* kept for later use */ var words = String(text).split(' '), line = ''; words.forEach(function (w) { var t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w; } else line = t; }); if (line) ctx.fillText(line, x, y); return y + lh; }
  function certificate() {
    var x = cur, name = ($('#shWho').value || '').trim() || 'A friend of wildlife', c = document.createElement('canvas'); c.width = 1600; c.height = 1000;
    var g = c.getContext('2d'), F = 'Inter, "Segoe UI", system-ui, sans-serif', W = 1600, H = 1000;
    function text() {
      var gr = g.createLinearGradient(0, H - 300, 0, H); gr.addColorStop(0, 'rgba(8,13,10,0)'); gr.addColorStop(.45, 'rgba(8,13,10,.72)'); gr.addColorStop(1, 'rgba(8,13,10,.94)'); g.fillStyle = gr; g.fillRect(0, H - 300, W, 300);
      g.fillStyle = '#ffcf6b'; g.font = '700 17px ' + F; g.fillText('BUILT ENVIRONMENT VOLUNTEER · FOR ACRES · PROTOTYPE DEMO', 56, H - 142);
      g.fillStyle = '#ffffff'; g.font = '600 34px ' + F; var line = name + ' gave $' + fmt(amt) + ' to ACRES for the ' + x.name + '.';
      while (g.measureText(line).width > W - 112 && parseInt(g.font.split(' ')[1], 10) > 22) g.font = '600 ' + (parseInt(g.font.split(' ')[1], 10) - 2) + 'px ' + F;
      g.fillText(line, 56, H - 96);
      g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '500 17px ' + F;
      g.fillText(proof(x) + ' · record ' + x.id + ' on iNaturalist', 56, H - 62);
      g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '500 15px ' + F;
      g.fillText('Photograph by ' + x.by + ', ' + LIC[x.lic] + ' · Self-declared by the giver · ' + new Date().toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' }), 56, H - 34);
      var out = $('#shCertOut'), url;
      try { url = c.toDataURL('image/jpeg', .9); } catch (e) { url = ''; }
      if (url) { $('#shCertImg').src = url; $('#shCertDl').href = url; $('#shCertDl').setAttribute('download', 'acres-' + x.id + '-certificate.jpg'); out.hidden = false; out.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    }
    g.fillStyle = '#0d1711'; g.fillRect(0, 0, W, H);
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () { var s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s; g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); text(); };
    im.onerror = function () { text(); };
    im.src = x.orig + '?cert=1';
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
