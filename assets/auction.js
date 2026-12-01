/* Auction Night (auction.html): how a timed charity auction for ACRES would look and feel.
   Every lot here is an example and every bid stays on the visitor's own device: a real auction needs bidders who can be
   identified, bids held somewhere all can see, and payment, which means an auction platform account owned by ACRES.
   This page takes no bids, no money and no details.
   The rehearsal is a practice round against made-up paddles, so a visitor can feel how a room moves: outbid, going once,
   going twice, sold. It is labelled as practice on screen and nothing from it is kept. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var room = $('#auLots'); if (!room) return;
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  /* the catalogue: every line is an example of what a real entry would say */
  var LOTS = [
    { id: 'guitar', img: 'assets/img/lot-guitar.jpg', kind: 'Signed by an artist', by: 'A touring artist', title: 'A guitar signed on tour', text: 'The kind of lot a gala is remembered for. An artist, a band or their label gives it; ACRES confirms it is genuine before it is listed.', start: 2000, step: 100, est: [2000, 5000],
      gets: ['The guitar, signed on the body', 'A letter from the artist or their label', 'A photograph of the signing, if one was taken'], hand: 'Collected from ACRES, or delivered in Singapore.', check: 'ACRES confirms the signature with the giver before listing.' },
    { id: 'square', img: '', kind: 'Naming', by: 'The live map', title: 'Name Singapore’s richest square for a year', text: 'The square kilometre with the most kinds of wild animal on record, under the winner’s name on the map for twelve months.', start: 1000, step: 100, est: [1000, 3000],
      gets: ['Your name on the square for twelve months', 'A framed certificate', 'A line in that square’s screen loop'], hand: 'Goes live on the map within a week.', check: 'The count behind “richest” is public and dated.' },
    { id: 'dinner', img: 'assets/img/lot-dinner.jpg', kind: 'An evening', by: 'A well-known chef', title: 'Dinner for six, cooked by a well-known chef', text: 'A chef gives an evening. Six seats, one table, and a story the guests will tell for years.', start: 800, step: 50, est: [800, 2400],
      gets: ['Six seats at one table', 'A menu written for the night', 'The chef at the table for one course'], hand: 'A date agreed between the winner and the chef, within six months.', check: 'The chef states what can and cannot be catered for before bidding opens.' },
    { id: 'rescue', img: 'assets/img/lot-rescue.jpg', kind: 'An experience', by: 'A rescue team', title: 'A morning with a wildlife rescue team', text: 'Only ACRES could offer this, and only if it is safe for the animals. Shown here as the sort of lot money cannot usually buy.', start: 500, step: 50, est: [500, 1500],
      gets: ['A morning alongside a rescue team, for two', 'A safety briefing first', 'Watching only: no handling of animals'], hand: 'A date set by ACRES. It can be called off on the day if the animals need it.', check: 'Offered only if ACRES judges it safe for the animals.' },
    { id: 'jersey', img: 'assets/img/lot-jersey.jpg', kind: 'Signed by an athlete', by: 'A national athlete', title: 'A match-worn jersey, framed', text: 'A national athlete gives the shirt off their back. Framed, with a letter saying which match it was worn in.', start: 300, step: 25, est: [300, 900],
      gets: ['The shirt, framed', 'A signed letter naming the match'], hand: 'Collected from ACRES, or delivered in Singapore.', check: 'ACRES confirms the match with the athlete or their association.' }
  ];
  LOTS.forEach(function (l) { l.reserve = Math.round(l.est[0] * 1.2 / l.step) * l.step; });
  /* closes at 9 pm Singapore time on the last day of this month */
  var now = new Date(), sg = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000);
  var END = new Date(sg.getFullYear(), sg.getMonth() + 1, 0, 21, 0, 0).getTime() - (sg.getTime() - now.getTime());
  if (END < Date.now() + 36e5) END += 30 * 864e5;
  var bids = {}, cur = LOTS[0], R = null; try { bids = JSON.parse(sessionStorage.getItem('bevBids2') || '{}'); } catch (e) { bids = {}; }
  /* a paddle number for this visit: decoration, kept in this tab only */
  var pad = 0; try { pad = +sessionStorage.getItem('bevPaddle') || 0; } catch (x) {} if (!pad) { pad = 11 + Math.floor(Math.random() * 88); try { sessionStorage.setItem('bevPaddle', pad); } catch (x) {} }
  if ($('#auPad')) $('#auPad').textContent = pad;

  function top(l) { var b = bids[l.id] || []; return b.length ? b[b.length - 1].v : 0; }
  function next(l) { var t = R ? R.price : top(l); return t ? t + l.step : l.start; }
  function clock(t) { return new Date(t).toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit' }); }
  function pic(l) { return l.img ? '<div class="au-pic" style="background-image:url(' + l.img + ')"></div>' : '<div class="au-pic au-sq">' + [2, 5, 3, 7, 4, 6, 9, 4, 3, 5, 3, 6, 8, 5, 2].map(function (h) { return '<i style="--h:' + h + '"></i>'; }).join('') + '</div>'; }

  /* the running order: an example of how the last hour would be called, working back from the close */
  var bill = $('#auBill'), no = function (i) { return (i < 9 ? '0' : '') + (i + 1); };
  function slot(mins) { return new Date(END - mins * 60000).toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Singapore' }); }
  function list() {
    if (bill) bill.innerHTML = '<div class="au-slot"><i>' + slot(120) + '</i><b>Doors</b><span>Viewing, drinks, paddles handed out</span></div>' +
      LOTS.map(function (l, i) { var t = top(l); return '<button type="button" class="au-act" data-id="' + l.id + '"><i>' + slot(60 - i * 12) + '<small>Lot ' + no(i) + '</small></i><b>' + esc(l.by) + '</b><span>' + esc(l.title) + '</span><em>' + (t ? 'Your bid $' + fmt(t) : 'Opens at $' + fmt(l.start)) + '</em></button>'; }).join('') +
      '<div class="au-slot"><i>' + slot(0) + '</i><b>The hammer falls</b><span>Bidding closes on every lot still open</span></div>';
    room.innerHTML = LOTS.map(function (l, i) { var t = top(l);
      return '<button type="button" class="au-card" data-id="' + l.id + '" aria-pressed="' + (l === cur) + '">' + pic(l) + '<span class="au-n">Lot ' + no(i) + ' · ' + esc(l.by) + '</span><b>' + esc(l.title) + '</b><em>' + (t ? 'Your bid $' + fmt(t) : 'Opens at $' + fmt(l.start)) + '</em></button>'; }).join(''); total(); }
  function total() { var s = 0, n = 0; LOTS.forEach(function (l) { var t = top(l); if (t) { s += t; n++; } }); $('#auMine').textContent = n ? 'Paddle ' + pad + ', your bids on this device: $' + fmt(s) + ' across ' + n + (n === 1 ? ' lot' : ' lots') : 'Paddle ' + pad + ' has not bid yet on this device.'; }

  function history(b) { var more = Math.max(0, b.length - 6); return b.length ? b.slice(-6).reverse().map(function (x, k) { return '<li' + (k === 0 ? ' class="lead"' : '') + '><span>' + (x.p === pad ? 'Paddle ' + pad + ' · you' : 'Paddle ' + x.p) + (x.t ? ' · ' + clock(x.t) : '') + '</span><b>$' + fmt(x.v) + '</b></li>'; }).join('') + (more ? '<li class="none">and ' + more + ' earlier ' + (more === 1 ? 'bid' : 'bids') + '</li>' : '') : '<li class="none">No bids yet. Be the first.</li>'; }
  function figures(l) { var t = R ? R.price : top(l), b = R ? R.bids : (bids[l.id] || []), lead = b.length ? b[b.length - 1].p : 0;
    $('#auNow').textContent = '$' + fmt(t || l.start);
    $('#auNowLbl').textContent = R ? (lead ? (lead === pad ? 'you lead · practice' : 'paddle ' + lead + ' leads · practice') : 'opening bid · practice') : (t ? 'your bid, leading on this device' : 'opening bid');
    $('#auBid').value = next(l); $('#auBid').min = next(l); $('#auBid').step = l.step; $('#auMin').textContent = 'Next bid from $' + fmt(next(l)) + ', in steps of $' + fmt(l.step) + '.';
    $('#auHist').innerHTML = history(b);
    var res = $('#auRes'); if (res) { var met = t >= l.reserve; res.textContent = met ? 'Reserve met' : 'Reserve not yet met'; res.className = 'au-res' + (met ? ' on' : ''); } }
  function show(l) { cur = l; var i = LOTS.indexOf(l);
    $('#auStage').innerHTML = pic(l) + '<div class="au-call" id="auCall" hidden></div>'; $('#auNo').textContent = 'Lot ' + no(i) + ' of ' + no(LOTS.length - 1) + ' · given by ' + l.by.charAt(0).toLowerCase() + l.by.slice(1); $('#auTitle').textContent = l.title; $('#auText').textContent = l.text;
    $('#auCat').innerHTML = '<div><dt>Estimate</dt><dd>$' + fmt(l.est[0]) + ' to $' + fmt(l.est[1]) + ' <span id="auRes" class="au-res"></span></dd></div>' +
      '<div><dt>The winner gets</dt><dd><ul>' + l.gets.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></dd></div>' +
      '<div><dt>Handover</dt><dd>' + esc(l.hand) + '</dd></div><div><dt>Checked</dt><dd>' + esc(l.check) + '</dd></div>';
    figures(l); $('#auErr').textContent = ''; Array.prototype.forEach.call(room.children, function (c) { c.setAttribute('aria-pressed', c.dataset.id === l.id); }); }
  function pick(e) { var b = e.target.closest('.au-card, .au-act'); if (!b) return; if (R) end(true); show(LOTS.filter(function (l) { return l.id === b.dataset.id; })[0]); $('#auFocus').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  room.addEventListener('click', pick); if (bill) bill.addEventListener('click', pick);

  $('#auForm').addEventListener('submit', function (e) { e.preventDefault(); var v = Math.floor(+$('#auBid').value), l = cur, min = next(l);
    if (!(v >= min)) { $('#auErr').textContent = 'The next bid is $' + fmt(min) + ' or more.'; return; }
    if (v > 1000000) { $('#auErr').textContent = 'That is more than this demo will take.'; return; }
    if (R) { R.bids.push({ v: v, p: pad, t: Date.now() }); R.price = v; R.idle = 0; call(''); figures(l); pop(); $('#auErr').textContent = 'You lead. Wait for the room.'; return; }
    (bids[l.id] = bids[l.id] || []).push({ v: v, p: pad, t: Date.now() }); try { sessionStorage.setItem('bevBids2', JSON.stringify(bids)); } catch (x) {}
    list(); show(l); pop();
    $('#auErr').textContent = 'Bid noted on this device only. In a real auction it would go to ACRES’ auction platform, and you would hear at once if someone outbid you.'; });
  function pop() { var n = $('#auNow'); n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); }

  /* ── the rehearsal: one lot, called live against made-up paddles ── */
  function call(t, sold) { var c = $('#auCall'); if (!c) return; c.hidden = !t; c.textContent = t; c.className = 'au-call' + (sold ? ' sold' : ''); if (t) { void c.offsetWidth; c.classList.add('in'); } }
  function end(quiet) { if (!R) return; clearInterval(R.timer); var l = R.l; R = null; $('#auRun').textContent = 'Rehearse this lot · about 40 seconds'; $('#auFocus').classList.remove('au-on'); if (!quiet) show(l); }
  function rehearse() { if (R) { end(); $('#auPracSay').textContent = 'Rehearsal stopped. Nothing was kept.'; return; }
    var l = cur, rivals = [], ceil = Math.round((l.est[0] + (l.est[1] - l.est[0]) * (0.3 + Math.random() * 0.55)) / l.step) * l.step;
    while (rivals.length < 3) { var p = 11 + Math.floor(Math.random() * 88); if (p !== pad && rivals.indexOf(p) < 0) rivals.push(p); }
    R = { l: l, price: 0, bids: [], idle: 0, wait: 2, ceil: ceil };
    $('#auRun').textContent = 'Stop the rehearsal'; $('#auFocus').classList.add('au-on'); $('#auPracSay').textContent = 'Practice round. Paddles ' + rivals.join(', ') + ' are made up. Bid when you like.'; $('#auErr').textContent = ''; call('Lot open'); figures(l);
    R.timer = setInterval(function () { if (!R) return; R.idle++; var lead = R.bids.length ? R.bids[R.bids.length - 1].p : 0, nx = R.price ? Math.min(R.ceil, R.price + l.step * (1 + Math.floor(Math.random() * 3))) : l.start; if (nx <= R.price) nx = R.price + l.step;
      if (nx <= R.ceil && R.idle >= R.wait) { var who = rivals.filter(function (x) { return x !== lead; }); who = who[Math.floor(Math.random() * who.length)];
        R.bids.push({ v: nx, p: who, t: Date.now() }); R.price = nx; R.idle = 0; R.wait = 1 + Math.floor(Math.random() * 3); call(lead === pad ? 'Outbid' : ''); figures(l); pop(); if (lead === pad) $('#auErr').textContent = 'Paddle ' + who + ' has outbid you.'; return; }
      if (R.idle === 4) call('Going once'); else if (R.idle === 6) call('Going twice');
      else if (R.idle >= 8) { var w = R.bids.length ? R.bids[R.bids.length - 1] : null; clearInterval(R.timer); call(w ? 'Sold' : 'Passed', true);
        $('#auPracSay').textContent = !w ? 'No bids, so the lot is passed. Try again and open the bidding yourself.' : w.p === pad ? 'Sold to you, paddle ' + pad + ', for $' + fmt(w.v) + '. Practice only: nothing is owed and nothing was kept.' : 'Sold to paddle ' + w.p + ' for $' + fmt(w.v) + (w.v < l.reserve ? ', under the reserve, so in a real room it would not have sold.' : '. In a real room that is $' + fmt(w.v) + ' for ACRES.');
        setTimeout(function () { if (R && R.l === l) end(); }, 5000); } }, 1000); }
  $('#auRun').addEventListener('click', rehearse);

  var cells = document.querySelectorAll('#auClock b');
  function tick() { var s = Math.max(0, Math.floor((END - Date.now()) / 1000)), v = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60];
    for (var i = 0; i < 4; i++) cells[i].textContent = (v[i] < 10 ? '0' : '') + v[i]; }
  $('#auEnds').textContent = new Date(END).toLocaleString('en-SG', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Singapore' });
  tick(); setInterval(tick, 1000); list(); show(cur);
})();
