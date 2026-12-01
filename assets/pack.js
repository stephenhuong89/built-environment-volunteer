/* The pack (shop.html): pay what you want for wallpapers and a poster made from the shop's catalogue of real, verified
   photographs. The files are drawn and zipped in the visitor's own browser after checkout; this page takes no money
   and uploads nothing. Giving more unlocks more, the way pay-what-you-want bundles work. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var host = $('#pack'); if (!host) return;
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  var LIC = { 'cc0': 'CC0', 'cc-by': 'CC BY 4.0' }, F = 'Inter, "Segoe UI", system-ui, sans-serif', items = [], amt = 15;
  function load(url) { return new Promise(function (ok) { var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = url + '?pack=1'; }); }
  function fit(g, text, x, y, maxW, size, weight) { g.font = weight + ' ' + size + 'px ' + F; while (g.measureText(text).width > maxW && size > 14) { size -= 2; g.font = weight + ' ' + size + 'px ' + F; } g.fillText(text, x, y); }
  function cover(g, im, x, y, w, h, fy) { if (!im) return; var s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s; g.drawImage(im, (im.width - sw) / 2, (im.height - sh) * (fy == null ? 0.4 : fy), sw, sh, x, y, w, h); }
  function credit(x) { return 'Photo: ' + x.by + ', ' + LIC[x.lic] + ' · iNaturalist'; }

  /* a phone wallpaper: the photograph up top, a calm dark foot for the clock and the name */
  function phone(x, im, W, H) { var c = document.createElement('canvas'), g = c.getContext('2d'), k = W / 1080; c.width = W; c.height = H;
    g.fillStyle = '#0b100d'; g.fillRect(0, 0, W, H); cover(g, im, 0, 0, W, H * 0.66);
    var gr = g.createLinearGradient(0, H * 0.4, 0, H * 0.68); gr.addColorStop(0, 'rgba(11,16,13,0)'); gr.addColorStop(1, '#0b100d'); g.fillStyle = gr; g.fillRect(0, H * 0.4, W, H * 0.29);
    g.fillStyle = '#ffcf6b'; g.font = '700 ' + 26 * k + 'px ' + F; g.fillText('W I L D   I N   S I N G A P O R E', 70 * k, H * 0.745);
    g.fillStyle = '#ffffff'; fit(g, x.name, 70 * k, H * 0.745 + 96 * k, W - 140 * k, 84 * k, 800);
    g.fillStyle = 'rgba(255,255,255,.7)'; g.font = 'italic 500 ' + 34 * k + 'px ' + F; g.fillText(x.sci || '', 70 * k, H * 0.745 + 150 * k);
    g.fillStyle = 'rgba(255,255,255,.5)'; fit(g, credit(x), 70 * k, H - 70 * k, W - 140 * k, 22 * k, 500); return c; }
  function desk(x, im) { var W = 1920, H = 1080, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
    g.fillStyle = '#0b100d'; g.fillRect(0, 0, W, H); cover(g, im, 0, 0, W, H);
    var gr = g.createLinearGradient(0, H - 300, 0, H); gr.addColorStop(0, 'rgba(8,13,10,0)'); gr.addColorStop(1, 'rgba(8,13,10,.88)'); g.fillStyle = gr; g.fillRect(0, H - 300, W, 300);
    g.fillStyle = '#ffffff'; g.font = '800 54px ' + F; g.fillText(x.name, 60, H - 86); g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '500 22px ' + F; g.fillText('Wild in Singapore · ' + credit(x), 60, H - 48); return c; }
  /* the poster: thirty animals, A3 at 300 dpi */
  function poster(list, ims) { var W = 3508, H = 4961, M = 180, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
    g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#1d6540'; g.font = '700 58px ' + F; g.fillText('W I L D   N E I G H B O U R S   O F', M, 300);
    g.fillStyle = '#0d1711'; g.font = '800 300px ' + F; g.fillText('Singapore', M, 560);
    g.fillStyle = '#3b463e'; g.font = '500 62px ' + F; g.fillText(list.length + ' real wild animals, each photographed here and confirmed by naturalists', M, 680);
    var cols = 5, gap = 50, tw = (W - 2 * M - gap * (cols - 1)) / cols, top = 800;
    list.forEach(function (x, i) { var px = M + (i % cols) * (tw + gap), py = top + Math.floor(i / cols) * (tw + 130); g.fillStyle = '#dcd8cb'; g.fillRect(px, py, tw, tw); cover(g, ims[i], px, py, tw, tw);
      g.fillStyle = '#0d1711'; fit(g, x.name, px, py + tw + 52, tw, 40, 700); g.fillStyle = '#8a9288'; fit(g, 'Photo: ' + x.by + ', ' + LIC[x.lic], px, py + tw + 92, tw, 24, 500); });
    g.fillStyle = '#8a9288'; g.font = '500 34px ' + F; g.fillText('Made for ACRES, Singapore’s wildlife rescue charity · photographs from iNaturalist · prototype demo', M, H - 130); return c; }
  function blob(c, q) { return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', q || .9); }); }
  function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function script(src) { return new Promise(function (ok, no) { if (window.JSZip) return ok(); var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  function toast(t) { var e = $('#pkToast'); e.textContent = t; e.hidden = !t; }

  /* what an amount unlocks */
  function tiers(a) { return { phones: a >= 15 ? 12 : 6, desks: a >= 15 ? 6 : 0, poster: a >= 30 }; }
  function what(a) { var t = tiers(a); return t.phones + ' phone wallpapers' + (t.desks ? ', ' + t.desks + ' desktop wallpapers' : '') + (t.poster ? ' and the poster' : ''); }
  function show() { $('#pkAdd').innerHTML = 'Add the pack · $' + fmt(amt) + ' <span>›</span>'; $('#pkGets').textContent = 'At $' + fmt(amt) + ' you get ' + what(amt) + '.';
    Array.prototype.forEach.call(document.querySelectorAll('#pkAmt button'), function (b) { b.setAttribute('aria-pressed', +b.dataset.a === amt); });
    Array.prototype.forEach.call(document.querySelectorAll('#pkTiers li'), function (l) { l.className = amt >= +l.dataset.min ? 'on' : ''; }); }
  $('#pkAmt').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; amt = +b.dataset.a; $('#pkOwn').value = ''; show(); });
  $('#pkOwn').addEventListener('input', function () { var v = Math.floor(+this.value.replace(/[^\d.]/g, '')); if (v >= 5 && v <= 100000) { amt = v; show(); } });

  function build(a) {
    var t = tiers(a), ph = items.slice(0, t.phones), ds = items.slice(12, 12 + t.desks), total = ph.length + ds.length + (t.poster ? 1 : 0), n = 0;
    toast('Making your pack… 0 of ' + total);
    return script('https://unpkg.com/jszip@3.10.1/dist/jszip.min.js').then(function () {
      var zip = new window.JSZip(), chain = Promise.resolve(), tick = function () { toast('Making your pack… ' + (++n) + ' of ' + total); };
      ph.forEach(function (x) { chain = chain.then(function () { return load(x.orig); }).then(function (im) { return blob(phone(x, im, 1170, 2532)); }).then(function (b) { zip.file('phone/' + slug(x.name) + '.jpg', b); tick(); }); });
      ds.forEach(function (x) { chain = chain.then(function () { return load(x.orig); }).then(function (im) { return blob(desk(x, im)); }).then(function (b) { zip.file('desktop/' + slug(x.name) + '.jpg', b); tick(); }); });
      if (t.poster) chain = chain.then(function () { return Promise.all(items.map(function (x) { return load(x.large); })); }).then(function (ims) { return blob(poster(items, ims), .88); }).then(function (b) { zip.file('poster-wild-neighbours-of-singapore-A3.jpg', b); tick(); });
      return chain.then(function () {
        zip.file('CREDITS.txt', 'Wild Singapore pack · made for ACRES, Singapore\'s wildlife rescue charity · prototype demo\r\n\r\nEvery photograph is a real wild animal in Singapore, logged on iNaturalist and released by its photographer under the licence shown.\r\n\r\n' +
          items.map(function (x) { return x.name + ' · ' + x.by + ' · ' + LIC[x.lic] + ' · https://www.inaturalist.org/observations/' + x.id; }).join('\r\n') + '\r\n');
        return zip.generateAsync({ type: 'blob' }); });
    }).then(function (z) { var u = URL.createObjectURL(z), l = document.createElement('a'); l.href = u; l.download = 'wild-singapore-pack.zip'; document.body.appendChild(l); l.click(); l.parentNode.removeChild(l); toast(''); setTimeout(function () { URL.revokeObjectURL(u); }, 8000); })
      .catch(function () { toast('The pack could not be made just now. Please try again.'); setTimeout(function () { toast(''); }, 5000); });
  }
  $('#pkAdd').addEventListener('click', function () { var a = amt, thumb = ($('#pkShow img') || {}).src || '';
    window.BEV_BASKET.add({ id: 'pack', title: 'Wild Singapore pack', sub: what(a) + ' · real photographs, credited', amount: a, thumb: thumb, get: function () { build(a); } }); });

  fetch('assets/data/shop.json?t=' + Math.floor(Date.now() / 36e5)).then(function (r) { return r.json(); }).then(function (d) {
    items = d.items; show();
    Array.prototype.forEach.call(document.querySelectorAll('#gfPack span'), function (e, i) { if (items[i]) e.style.backgroundImage = 'url(' + items[i].img + ')'; });
    /* three real wallpapers in the phones, drawn small */
    [0, 1, 2].forEach(function (i) { var x = items[i]; if (!x) return; load(x.large).then(function (im) { var im2 = document.querySelectorAll('#pkShow img')[i]; if (im2) im2.src = phone(x, im, 360, 780).toDataURL('image/jpeg', .85); }); });
  }).catch(function () {});
})();
