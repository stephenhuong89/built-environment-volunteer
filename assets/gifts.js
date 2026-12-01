/* Gifts of rescue work (shop.html): a visitor picks an example gift, names who it is for, and gets a card to send after
   giving to ACRES. The card says only that a gift was made to ACRES in the person's name; what a sum pays for is ACRES' to say.
   Drawn in the browser; nothing is stored or sent. */
(function () {
  'use strict';
  var list = document.getElementById('grList'); if (!list) return;
  var $ = function (s) { return document.querySelector(s); }, F = 'Inter, "Segoe UI", system-ui, sans-serif';
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  var now = new Date(), sg = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000), XMAS = (sg.getMonth() === 10 && sg.getDate() >= 15) || (sg.getMonth() === 11 && sg.getDate() <= 26);
  function lines(g, text, x, y, maxW, lh) { var w = String(text).split(' '), l = ''; w.forEach(function (k) { var t = l ? l + ' ' + k : k; if (g.measureText(t).width > maxW && l) { g.fillText(l, x, y); y += lh; l = k; } else l = t; }); if (l) g.fillText(l, x, y); return y + lh; }
  function card(t, a, to, from) { var W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H;
    var gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#0c2f21'); gr.addColorStop(1, '#17503a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = XMAS ? '#a2302b' : '#ffb21a'; g.fillRect(0, 0, W, 18);
    g.fillStyle = '#ffcf6b'; g.font = '700 26px ' + F; g.fillText((XMAS ? 'C H R I S T M A S   ' + String(sg.getFullYear()).split('').join(' ') + '   ·   ' : '') + 'A   G I F T   I N   Y O U R   N A M E', 80, 150);
    g.fillStyle = '#ffffff'; g.font = '800 96px ' + F; var y = lines(g, to + ',', 80, 330, W - 160, 104);
    g.fillStyle = '#cfe89a'; g.font = '800 84px ' + F; y = lines(g, t + '.', 80, y + 30, W - 160, 94);
    g.fillStyle = '#ffffff'; g.font = '500 40px ' + F; y = lines(g, (from || 'Someone who cares about you') + ' gave $' + fmt(a) + ' to ACRES, Singapore’s wildlife rescue charity, in your name.', 80, Math.max(y + 60, 860), W - 160, 54);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '500 30px ' + F; lines(g, 'When a wild animal is hurt, trapped or in the wrong place, ACRES goes out to help it.', 80, y + 24, W - 160, 42);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '500 20px ' + F; g.fillText('Declared by the giver. The gift supports ACRES’ rescue work as a whole.', 80, H - 76);
    g.fillText('Built Environment Volunteer for ACRES · prototype demo', 80, H - 44);
    return new Promise(function (ok) { c.toBlob(function (b) { ok(b ? URL.createObjectURL(b) : ''); }, 'image/jpeg', .9); }); }
  list.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var to = ($('#grTo').value || '').trim(), from = ($('#grFrom').value || '').trim(), t = b.dataset.t, a = +b.dataset.a;
    if (!to) { $('#grErr').textContent = 'Type who the gift is for first.'; $('#grTo').focus(); return; } $('#grErr').textContent = '';
    var file = card(t, a, to, from);
    window.BEV_BASKET.add({ id: 'gift-' + t + '-' + to, title: t + ' · for ' + to, sub: 'A gift to ACRES in their name, with a card to send', amount: a, thumb: 'assets/img/mark-96.png',
      get: function () { file.then(function (u) { if (!u) return; var l = document.createElement('a'); l.href = u; l.download = 'gift-card.jpg'; document.body.appendChild(l); l.click(); l.parentNode.removeChild(l); }); } }); });
})();
