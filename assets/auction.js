/* Auction Night (auction.html): how a timed charity auction for ACRES would look and feel.
   Every lot here is an example and every bid stays on the visitor's own device: a real auction needs bidders who can be
   identified, bids held somewhere all can see, and payment, which means an auction platform account owned by ACRES.
   This page takes no bids, no money and no details. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var room = $('#auLots'); if (!room) return;
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var LOTS = [
    { id: 'guitar', img: 'assets/img/lot-guitar.jpg', kind: 'Signed by an artist', by: 'A touring artist', title: 'A guitar signed on tour', text: 'The kind of lot a gala is remembered for. An artist, a band or their label gives it; ACRES confirms it is genuine before it is listed.', start: 2000, step: 100 },
    { id: 'square', img: '', kind: 'Naming', by: 'The live map', title: 'Name Singapore’s richest square for a year', text: 'The square kilometre with the most kinds of wild animal on record, under the winner’s name on the map for twelve months.', start: 1000, step: 100 },
    { id: 'dinner', img: 'assets/img/lot-dinner.jpg', kind: 'An evening', by: 'A well-known chef', title: 'Dinner for six, cooked by a well-known chef', text: 'A chef gives an evening. Six seats, one table, and a story the guests will tell for years.', start: 800, step: 50 },
    { id: 'rescue', img: 'assets/img/lot-rescue.jpg', kind: 'An experience', by: 'A rescue team', title: 'A morning with a wildlife rescue team', text: 'Only ACRES could offer this, and only if it is safe for the animals. Shown here as the sort of lot money cannot usually buy.', start: 500, step: 50 },
    { id: 'jersey', img: 'assets/img/lot-jersey.jpg', kind: 'Signed by an athlete', by: 'A national athlete', title: 'A match-worn jersey, framed', text: 'A national athlete gives the shirt off their back. Framed, with a letter saying which match it was worn in.', start: 300, step: 25 }
  ];
  /* closes at 9 pm Singapore time on the last day of this month */
  var now = new Date(), sg = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000);
  var END = new Date(sg.getFullYear(), sg.getMonth() + 1, 0, 21, 0, 0).getTime() - (sg.getTime() - now.getTime());
  if (END < Date.now() + 36e5) END += 30 * 864e5;
  var bids = {}, cur = LOTS[0]; try { bids = JSON.parse(sessionStorage.getItem('bevBids') || '{}'); } catch (e) { bids = {}; }
  function top(l) { var b = bids[l.id] || []; return b.length ? b[b.length - 1] : 0; }
  function next(l) { var t = top(l); return t ? t + l.step : l.start; }
  function pic(l) { return l.img ? '<div class="au-pic" style="background-image:url(' + l.img + ')"></div>' : '<div class="au-pic au-sq">' + [2, 5, 3, 7, 4, 6, 9, 4, 3, 5, 3, 6, 8, 5, 2].map(function (h) { return '<i style="--h:' + h + '"></i>'; }).join('') + '</div>'; }

  var bill = $('#auBill'), no = function (i) { return (i < 9 ? '0' : '') + (i + 1); };
  function list() { if (bill) bill.innerHTML = LOTS.map(function (l, i) { var t = top(l); return '<button type="button" class="au-act" data-id="' + l.id + '"><i>' + no(i) + '</i><b>' + esc(l.by) + '</b><span>' + esc(l.title) + '</span><em>' + (t ? 'Your bid $' + fmt(t) : 'Opens at $' + fmt(l.start)) + '</em></button>'; }).join('');
    room.innerHTML = LOTS.map(function (l, i) { var t = top(l);
      return '<button type="button" class="au-card" data-id="' + l.id + '" aria-pressed="' + (l === cur) + '">' + pic(l) + '<span class="au-n">Lot ' + no(i) + ' · ' + esc(l.by) + '</span><b>' + esc(l.title) + '</b><em>' + (t ? 'Your bid $' + fmt(t) : 'Opens at $' + fmt(l.start)) + '</em></button>'; }).join(''); total(); }
  function total() { var s = 0, n = 0; LOTS.forEach(function (l) { var t = top(l); if (t) { s += t; n++; } }); $('#auMine').textContent = n ? 'Paddle ' + pad + ', your bids on this device: $' + fmt(s) + ' across ' + n + (n === 1 ? ' lot' : ' lots') : 'Paddle ' + pad + ' has not bid yet on this device.'; }
  function show(l) { cur = l; var i = LOTS.indexOf(l), t = top(l), b = bids[l.id] || [];
    $('#auStage').innerHTML = pic(l); $('#auNo').textContent = 'Lot ' + no(i) + ' of ' + no(LOTS.length - 1) + ' · given by ' + l.by.charAt(0).toLowerCase() + l.by.slice(1); $('#auTitle').textContent = l.title; $('#auText').textContent = l.text;
    $('#auNow').textContent = '$' + fmt(t || l.start); $('#auNowLbl').textContent = t ? 'your bid, leading on this device' : 'opening bid';
    $('#auBid').value = next(l); $('#auBid').min = next(l); $('#auBid').step = l.step; $('#auMin').textContent = 'Next bid from $' + fmt(next(l)) + ', in steps of $' + fmt(l.step) + '.';
    $('#auHist').innerHTML = b.length ? b.slice().reverse().map(function (v, k) { return '<li><span>' + (k === 0 ? 'You, just now' : 'You, earlier') + '</span><b>$' + fmt(v) + '</b></li>'; }).join('') : '<li class="none">No bids yet. Be the first.</li>';
    $('#auErr').textContent = ''; Array.prototype.forEach.call(room.children, function (c) { c.setAttribute('aria-pressed', c.dataset.id === l.id); }); }
  function pick(e) { var b = e.target.closest('.au-card, .au-act'); if (!b) return; show(LOTS.filter(function (l) { return l.id === b.dataset.id; })[0]); $('#auFocus').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  room.addEventListener('click', pick); if (bill) bill.addEventListener('click', pick);
  /* a paddle number for this visit: decoration, kept in this tab only */
  var pad = 0; try { pad = +sessionStorage.getItem('bevPaddle') || 0; } catch (x) {} if (!pad) { pad = 11 + Math.floor(Math.random() * 88); try { sessionStorage.setItem('bevPaddle', pad); } catch (x) {} }
  if ($('#auPad')) $('#auPad').textContent = pad;
  $('#auForm').addEventListener('submit', function (e) { e.preventDefault(); var v = Math.floor(+$('#auBid').value), l = cur, min = next(l);
    if (!(v >= min)) { $('#auErr').textContent = 'The next bid is $' + fmt(min) + ' or more.'; return; }
    if (v > 1000000) { $('#auErr').textContent = 'That is more than this demo will take.'; return; }
    (bids[l.id] = bids[l.id] || []).push(v); try { sessionStorage.setItem('bevBids', JSON.stringify(bids)); } catch (x) {}
    list(); show(l); var n = $('#auNow'); n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop');
    $('#auErr').textContent = 'Bid noted on this device only. In a real auction it would go to ACRES’ auction platform, and you would hear at once if someone outbid you.'; });

  var cells = document.querySelectorAll('#auClock b');
  function tick() { var s = Math.max(0, Math.floor((END - Date.now()) / 1000)), v = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60];
    for (var i = 0; i < 4; i++) cells[i].textContent = (v[i] < 10 ? '0' : '') + v[i]; }
  $('#auEnds').textContent = new Date(END).toLocaleString('en-SG', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Singapore' });
  tick(); setInterval(tick, 1000); list(); show(cur);
})();
