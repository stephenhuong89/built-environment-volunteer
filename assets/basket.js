/* The shop's basket (shop.html). It lives only in this page's memory: nothing is stored, sent or charged here.
   Checkout opens ACRES' own page on Giving.sg in a new tab; the visitor gives there, comes back, and takes the files.
   This page cannot see the gift, and says so. */
(function () {
  'use strict';
  var pill = document.getElementById('bkPill'); if (!pill) return;
  var $ = function (s) { return document.querySelector(s); };
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var GIVE = 'https://www.giving.sg/acres', items = [], stage = 0;   // stage 0 choosing, 1 gone to give, 2 files unlocked
  function total() { return items.reduce(function (a, i) { return a + i.amount; }, 0); }
  function draw() {
    var n = items.length, t = total();
    pill.hidden = !n; pill.innerHTML = '<i>' + n + '</i><span>Basket</span><b>$' + fmt(t) + '</b>';
    $('#bkList').innerHTML = n ? items.map(function (i, k) {
      return '<li><span class="th" style="background-image:url(' + esc(i.thumb) + ')"></span><div><b>' + esc(i.title) + '</b><small>' + esc(i.sub) + '</small>' +
        (stage === 2 ? '<span class="got"><button type="button" data-get="' + k + '">Download</button>' + (i.cert ? '<button type="button" data-cert="' + k + '">' + esc(i.certLabel || 'Certificate') + '</button>' : '') + '</span>' : '') + '</div>' +
        '<em>$' + fmt(i.amount) + '</em>' + (stage === 0 ? '<button type="button" class="rm" data-rm="' + k + '" aria-label="Remove">×</button>' : '') + '</li>'; }).join('') : '<li class="none">Your basket is empty.</li>';
    $('#bkTotal').textContent = '$' + fmt(t);
    $('#bkStep0').hidden = stage !== 0 || !n; $('#bkStep1').hidden = stage !== 1; $('#bkStep2').hidden = stage !== 2;
    $('#bkAmt').textContent = '$' + fmt(t); $('#bkGo').innerHTML = 'Check out: give $' + fmt(t) + ' to ACRES <span>›</span>';
  }
  function open(on) { $('#bk').hidden = !on; document.body.classList.toggle('bk-open', on); }
  window.BEV_BASKET = { add: function (item) { if (stage === 2) { items = []; stage = 0; } items = items.filter(function (i) { return i.id !== item.id; }); items.push(item); draw(); open(true);
    pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump'); } };
  pill.addEventListener('click', function () { open(true); });
  $('#bkClose').addEventListener('click', function () { open(false); });
  $('#bk').addEventListener('click', function (e) { if (e.target === this) open(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#bk').hidden) open(false); });
  $('#bkGo').addEventListener('click', function () { window.open(GIVE, '_blank', 'noopener'); stage = 1; draw(); });
  $('#bkBack').addEventListener('click', function () { stage = 0; draw(); });
  $('#bkDone').addEventListener('click', function () { stage = 2; draw(); });
  $('#bkList').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.rm != null) { items.splice(+b.dataset.rm, 1); draw(); }
    if (b.dataset.get != null) items[+b.dataset.get].get();
    if (b.dataset.cert != null) items[+b.dataset.cert].cert(($('#bkName').value || '').trim()); });
  draw();
})();
