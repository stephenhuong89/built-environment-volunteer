/* Shopres (market.html): one grid of everything the shop pages offer. Each listing opens the page where that thing is
   made, bid for or given. The photographs come from the shop's catalogue of real, verified sightings; the rest are fixed
   listings. Search, categories and sorting work in the browser. Nothing is sold on this page. */
(function () {
  'use strict';
  var grid = document.getElementById('mkGrid'); if (!grid) return;
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var I = 'assets/img/', all = [], cat = 'all', q = '', sort = 'pop';
  var FIXED = [
    { t: 'Wild neighbours of your street: a poster made from your postal code', p: 25, c: 'poster', img: I + 'scene-home.jpg', href: 'shop.html', tag: 'Made to order', k: 'poster street home print christmas gift' },
    { t: 'Your own square of Singapore for a year, with a guardian’s certificate', p: 100, c: 'square', sq: 1, href: 'square.html', tag: 'New', k: 'square my square guardian sponsor christmas gift' },
    { t: 'Wild Singapore pack: 12 phone wallpapers, 6 desktop, 1 poster. Pay what you want', p: 5, from: 1, c: 'pack', img: I + 'mock-mug.jpg', pick: 0, href: 'shop.html#pack', k: 'wallpaper phone pack bundle' },
    { t: 'Adopt a wild neighbour until it is home', p: 50, c: 'adopt', pick: 1, href: 'wayhome.html', k: 'adopt home otter christmas gift' },
    { t: 'Hoarding panel artwork with your firm’s name, by the metre', p: 10, unit: ' a metre', c: 'poster', img: I + 'scene-site.jpg', href: 'shop.html#hang', tag: 'For contractors', g: 1, k: 'hoarding site contractor' },
    { t: 'Office wall: your site’s wild neighbours, print file to A0', p: 250, c: 'poster', img: I + 'scene-office.jpg', href: 'shop.html#hang', k: 'office poster' },
    { t: 'Site square: your firm’s name on the square your site sits in', p: 1000, c: 'square', sq: 1, href: 'square.html', tag: 'For contractors', g: 1, k: 'site square contractor' },
    { t: 'Mall square, with the “Not an ad” loop for your screens', p: 5000, c: 'square', sq: 1, href: 'square.html', tag: 'For malls', g: 1, k: 'mall screen' },
    { t: 'Gift of rescue work: a night on the rescue hotline', p: 50, c: 'gift', img: I + 'lot-rescue.jpg', href: 'shop.html#gifts', tag: 'Example', s: 1, k: 'gift christmas gift rescue hotline' },
    { t: 'Gift of rescue work: a snake call-out', p: 30, c: 'gift', img: I + 'lot-rescue.jpg', href: 'shop.html#gifts', tag: 'Example', s: 1, k: 'gift christmas gift snake' },
    { t: 'Pangolin, papier-mâché, by a Primary 4 pupil', p: 60, c: 'kids', img: I + 'kidart-pangolin.jpg', href: 'kids.html#shelf', tag: 'Sample', s: 1, k: 'kids art school' },
    { t: 'Otter family, poster paint, by a Primary 3 pupil', p: 35, c: 'kids', img: I + 'kidart-otters.jpg', href: 'kids.html#shelf', tag: 'Sample', s: 1, k: 'kids art school otter' },
    { t: 'Hornbill on a branch, painted clay, by a Primary 5 pupil', p: 45, c: 'kids', img: I + 'kidart-hornbill.jpg', href: 'kids.html#shelf', tag: 'Sample', s: 1, k: 'kids art school' },
    { t: 'Kingfisher, torn-paper collage, by a Primary 2 pupil', p: 30, c: 'kids', img: I + 'kidart-kingfisher.jpg', href: 'kids.html#shelf', tag: 'Sample', s: 1, k: 'kids art school' },
    { t: 'Auction: a guitar signed on tour', p: 2000, from: 1, c: 'auction', img: I + 'lot-guitar.jpg', href: 'auction.html', tag: 'Bid', k: 'auction bid guitar' },
    { t: 'Auction: dinner for six, cooked by a well-known chef', p: 800, from: 1, c: 'auction', img: I + 'lot-dinner.jpg', href: 'auction.html', tag: 'Bid', k: 'auction bid dinner' },
    { t: 'Auction: a match-worn jersey, framed', p: 300, from: 1, c: 'auction', img: I + 'lot-jersey.jpg', href: 'auction.html', tag: 'Bid', k: 'auction bid jersey' },
    { t: 'T-shirt with a real wild neighbour on it', p: 35, c: 'merch', img: I + 'mock-tee.jpg', href: 'shop.html#room', tag: 'Preview', s: 1, k: 't-shirt tee shirt wear' },
    { t: 'Mug with a real wild neighbour on it', p: 25, c: 'merch', img: I + 'mock-mug.jpg', href: 'shop.html#room', tag: 'Preview', s: 1, k: 'mug cup' },
    { t: 'Tote bag with a real wild neighbour on it', p: 29, c: 'merch', img: I + 'mock-tote.jpg', href: 'shop.html#room', tag: 'Preview', s: 1, k: 'tote bag' }
  ];
  var BLOCKS = [2, 5, 3, 7, 4, 6, 9, 4, 3, 5].map(function (h) { return '<i style="--h:' + h + '"></i>'; }).join('');
  function card(x) { return '<a class="mk-p" href="' + esc(x.href) + '">' + (x.sq ? '<div class="mk-im sq">' + BLOCKS + '</div>' : '<div class="mk-im" style="background-image:url(' + esc(x.img) + ')"></div>') +
      (x.tag ? '<span class="mk-tag' + (x.g ? ' g' : x.s ? ' s' : '') + '">' + esc(x.tag) + '</span>' : '') + '<div class="mk-t">' + esc(x.t) + '</div><div class="mk-pr">' + (x.from ? '<span>from </span>' : '') + '<small>$</small><b>' + Number(x.p).toLocaleString('en-SG') + '</b>' + (x.unit ? '<span>' + esc(x.unit) + '</span>' : '') + '</div><div class="mk-f"><span>' + (x.f || 'To ACRES') + '</span><span>Singapore</span></div></a>'; }
  function draw() { var list = all.filter(function (x) { return (cat === 'all' || x.c === cat) && (!q || (x.t + ' ' + (x.k || '')).toLowerCase().indexOf(q) >= 0); });
    if (sort !== 'pop') list = list.slice().sort(function (a, b) { return sort === 'lo' ? a.p - b.p : b.p - a.p; });
    grid.innerHTML = list.map(card).join(''); $('#mkNone').hidden = !!list.length; }
  $('#mkCats').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; cat = b.dataset.c; Array.prototype.forEach.call(this.children, function (c) { c.setAttribute('aria-pressed', c === b); }); draw(); });
  $('#mkSort').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; sort = b.dataset.s; Array.prototype.forEach.call(this.children, function (c) { c.setAttribute('aria-pressed', c === b); }); draw(); });
  function find(v) { q = String(v || '').trim().toLowerCase(); $('#mkQ').value = v || ''; draw(); $('#mkGrid').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  $('#mkSearch').addEventListener('submit', function (e) { e.preventDefault(); find($('#mkQ').value); });
  $('#mkQ').addEventListener('input', function () { q = this.value.trim().toLowerCase(); draw(); });
  $('#mkHot').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) find(b.textContent); });
  /* the sale clock: to the end of the month, Singapore time */
  var now = new Date(), sg = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000), end = new Date(sg.getFullYear(), sg.getMonth() + 1, 1).getTime() - (sg.getTime() - now.getTime()), cells = document.querySelectorAll('#mkClock i');
  function tick() { var s = Math.max(0, Math.floor((end - Date.now()) / 1000)), v = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60]; for (var i = 0; i < 4; i++) cells[i].textContent = (v[i] < 10 ? '0' : '') + v[i]; }
  tick(); setInterval(tick, 1000);

  fetch('assets/data/shop.json?t=' + Math.floor(Date.now() / 36e5)).then(function (r) { return r.json(); }).then(function (d) {
    var photos = d.items.map(function (x) { return { t: x.name + ': full-size photograph by ' + x.by, p: 10, from: 1, c: 'photo', img: x.img, href: 'shop.html#p' + x.id, f: 'Verified wild', k: 'photo photograph print ' + x.sci + ' ' + x.g }; });
    FIXED.forEach(function (x) { if (x.pick != null && d.items[x.pick]) x.img = d.items[x.pick].img; });
    all = []; var fi = 0, pi = 0;                       // mix the fixed listings among the photographs, the way a marketplace feed reads
    while (fi < FIXED.length || pi < photos.length) { if (fi < FIXED.length) all.push(FIXED[fi++]); if (pi < photos.length) all.push(photos[pi++]); if (pi < photos.length && fi % 2 === 0) all.push(photos[pi++]); }
    $('#mkDeal').innerHTML = photos.slice(0, 6).map(card).join(''); draw();
  }).catch(function () { all = FIXED; draw(); });
})();
