/* Wild Ang Bao (angbao.html): a red packet whose gift goes to ACRES in somebody's name. The visitor picks a wild
   neighbour, a lucky amount and two names; the basket opens ACRES' own page on Giving.sg; afterwards two pictures and a
   link are unlocked. The link carries the names in its # part, which browsers never send to a server, so the packet
   opens for the person it is for without anything being stored. This page cannot see or check any gift. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  if (!$('#abMake')) return;
  function each(sel, f) { Array.prototype.forEach.call(document.querySelectorAll(sel), f); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(n) { return (+n).toLocaleString('en-SG'); }
  var CJK = '"Noto Serif SC","Songti SC","STSong","Microsoft YaHei","PingFang SC",serif', F = 'Inter, system-ui, sans-serif';
  var A = { otter: { w: '团圆', e: 'Reunion', f: 'Otters live and hunt as one family.' },
            hornbill: { w: '成双', e: 'Good things in pairs', f: 'A hornbill pair raises its chicks as a team.' },
            pangolin: { w: '平安', e: 'Peace and safety', f: 'In doubt, it curls into a ball. May your year need no armour.' },
            kingfisher: { w: '大吉', e: 'Great luck', f: 'A flash of blue by the canal: a good sign in anyone’s book.' } };
  var G = [['恭喜发财', 'Gong xi fa cai', 'Wishing you prosperity'], ['新年快乐', 'Xin nian kuai le', 'Happy New Year'], ['身体健康', 'Shen ti jian kang', 'Good health'],
           ['年年有余', 'Nian nian you yu', 'Abundance every year'], ['万事如意', 'Wan shi ru yi', 'May all go as you wish'], ['发啊', 'Huat ah', 'Prosper!']];
  var S = { k: 'otter', amt: 88, to: '', from: '', g: 0, n: 0, co: '' }, got = false;

  /* days to go */
  (function () { var d = Math.ceil((Date.UTC(2027, 1, 5, 16) - Date.now()) / 864e5), e = $('#abDays'); if (!e) return; if (d > 0) e.textContent = d; else e.parentNode.textContent = 'Chinese New Year · Year of the Goat'; })();

  /* a packet somebody sent: the names ride in the # part of the link */
  function pack(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unpack(t) { try { var o = JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/'))))); return o && A[o.k] ? o : null; } catch (e) { return null; } }
  var m = /^#p=([\w-]+)/.exec(location.hash), sent = m && unpack(m[1]);
  if (sent) { S.k = sent.k; S.amt = Math.max(1, Math.min(99999, +sent.a || 8)); S.to = String(sent.t || '').slice(0, 30); S.from = String(sent.f || '').slice(0, 30); S.g = Math.max(0, Math.min(G.length - 1, +sent.g || 0)); S.n = Math.max(0, Math.min(5000, +sent.n || 0)); got = true;
    document.body.classList.add('ab-got'); $('#abH').innerHTML = esc(S.to || 'Someone') + ', <span>this one is yours.</span>';
    $('#abSub').textContent = (S.from || 'Somebody') + ' sent you an ang bao with a rescue inside. Tap it.'; $('#abCta').innerHTML = '<a class="btn gold" href="#make">Send one back <span>↓</span></a>'; }

  function line() { return S.n ? fmt(S.n) + ' gifts of $' + fmt(S.amt) + ' have been given to ACRES in your name.' : '$' + fmt(S.amt) + ' has been given to ACRES in your name.'; }
  function paint() { var a = A[S.k], g = G[S.g];
    each('.ab-pkt', function (p) { p.querySelector('.ab-medal').style.backgroundImage = 'url(assets/img/ab-' + S.k + '.jpg)'; p.querySelector('.ab-word').textContent = a.w; p.querySelector('.ab-for').textContent = S.to ? 'For ' + S.to : a.e;
      p.querySelector('.ab-card').innerHTML = '<i>' + g[0] + '</i><small>' + g[2] + '</small><b>' + esc(S.to || 'You') + ',</b><span>' + (S.n ? '<u>' + fmt(S.n) + ' × $' + fmt(S.amt) + '</u>' : '<u>$' + fmt(S.amt) + '</u>') + (S.n ? 'given to ACRES in your name.' : 'has been given to ACRES in your name.') + '</span><em>' + (S.from ? 'From ' + esc(S.from) : '') + '</em>'; });
    each('#abPick button', function (b) { b.setAttribute('aria-pressed', b.dataset.k === S.k ? 'true' : 'false'); });
    each('#abAmt button', function (b) { b.setAttribute('aria-pressed', +b.dataset.a === S.amt && !S.n ? 'true' : 'false'); });
    if ($('#abAdd')) $('#abAdd').innerHTML = 'Add to basket · $' + fmt(S.amt) + ' <span>›</span>'; if ($('#abFact')) $('#abFact').textContent = a.w + ' · ' + a.e + '. ' + a.f; }

  each('.ab-pkt', function (p) { p.addEventListener('click', function () { p.classList.toggle('open'); var t = p.parentNode.querySelector('.ab-tap'); if (t) t.textContent = p.classList.contains('open') ? 'Tap to close' : 'Tap the packet'; }); });
  $('#abPick').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; S.k = b.dataset.k; paint(); });
  $('#abAmt').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; S.amt = +b.dataset.a; S.n = 0; paint(); });
  ['abTo', 'abFrom'].forEach(function (id) { $('#' + id).addEventListener('input', function () { if (got) { got = false; } S.n = 0; S[id === 'abTo' ? 'to' : 'from'] = this.value.trim().replace(/[<>]/g, '').slice(0, 24); paint(); }); });
  $('#abGreet').innerHTML = G.map(function (g, i) { return '<option value="' + i + '">' + g[0] + ' · ' + g[1] + '</option>'; }).join('');
  $('#abGreet').addEventListener('change', function () { S.g = +this.value; paint(); });

  /* ---- the two pictures ---- */
  function img(src) { return new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = src; }); }
  function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  function wrap(g, t, x, y, maxW, lh) { var cur = '', n = 0; String(t).split(' ').forEach(function (w) { var nx = cur ? cur + ' ' + w : w; if (g.measureText(nx).width > maxW && cur) { g.fillText(cur, x, y + n * lh); n++; cur = w; } else cur = nx; }); if (cur) { g.fillText(cur, x, y + n * lh); n++; } return y + n * lh; }
  function draw(st) { var W = 1080, H = 1920, a = A[st.k], gr = G[st.g];
    return img('assets/img/ab-' + st.k + '.jpg').then(function (im) { var out = [], c, g, k;
      /* the packet */
      c = document.createElement('canvas'); c.width = W; c.height = H; g = c.getContext('2d'); var bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#d0142f'); bg.addColorStop(1, '#8f0b1f'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(246,211,122,.16)'; g.lineWidth = 3; for (k = 0; k < 14; k++) { g.beginPath(); g.arc(W / 2, 760, 120 + k * 90, 0, 7); g.stroke(); }
      g.fillStyle = '#f6d37a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, 150); g.quadraticCurveTo(W / 2, 430, 0, 150); g.closePath(); g.globalAlpha = .16; g.fill(); g.globalAlpha = 1;
      g.save(); g.beginPath(); g.arc(W / 2, 760, 350, 0, 7); g.clip(); if (im) g.drawImage(im, W / 2 - 350, 410, 700, 700); else { g.fillStyle = '#a80f26'; g.fillRect(190, 410, 700, 700); } g.restore();
      g.strokeStyle = '#f6d37a'; g.lineWidth = 12; g.beginPath(); g.arc(W / 2, 760, 356, 0, 7); g.stroke();
      g.fillStyle = '#f6d37a'; g.textAlign = 'center'; g.font = '700 230px ' + CJK; g.fillText(a.w, W / 2, 1420); g.font = '600 52px ' + F; g.fillText(a.e.toUpperCase().split('').join(' '), W / 2, 1510);
      g.fillStyle = '#fff3d6'; g.font = '700 70px ' + F; g.fillText(st.to ? 'For ' + st.to : '', W / 2, 1660); g.fillStyle = 'rgba(255,243,214,.75)'; g.font = '500 32px ' + F; g.fillText('WILD ANG BAO · a gift to ACRES inside', W / 2, 1830); out.push(c);
      /* the card inside */
      c = document.createElement('canvas'); c.width = W; c.height = H; g = c.getContext('2d'); g.fillStyle = '#b30f25'; g.fillRect(0, 0, W, H); g.fillStyle = '#fbf3df'; rr(g, 50, 50, W - 100, H - 100, 46); g.fill(); g.strokeStyle = '#d9b56a'; g.lineWidth = 6; rr(g, 84, 84, W - 168, H - 168, 30); g.stroke();
      g.textAlign = 'center'; g.fillStyle = '#b30f25'; g.font = '700 170px ' + CJK; g.fillText(gr[0], W / 2, 400); g.fillStyle = '#8a6a2a'; g.font = '600 44px ' + F; g.fillText(gr[1] + ' · ' + gr[2], W / 2, 480);
      g.save(); g.beginPath(); g.arc(W / 2, 700, 150, 0, 7); g.clip(); if (im) g.drawImage(im, W / 2 - 150, 550, 300, 300); g.restore(); g.strokeStyle = '#d9b56a'; g.lineWidth = 8; g.beginPath(); g.arc(W / 2, 700, 154, 0, 7); g.stroke();
      g.fillStyle = '#2a1410'; g.font = '700 84px ' + F; g.fillText((st.to || 'You') + ',', W / 2, 1010);
      g.fillStyle = '#b30f25'; g.font = '800 ' + (st.n ? 150 : 250) + 'px ' + F; g.fillText(st.n ? fmt(st.n) + ' × $' + fmt(st.amt) : '$' + fmt(st.amt), W / 2, st.n ? 1220 : 1270);
      g.fillStyle = '#2a1410'; g.font = '600 62px ' + F; var y = wrap(g, st.n ? 'given to ACRES in your name.' : 'has been given to ACRES in your name.', W / 2, 1380, 820, 76);
      g.fillStyle = '#5a4a3a'; g.font = '500 38px ' + F; y = wrap(g, 'It helps rescue Singapore’s wild neighbours. ' + a.f, W / 2, y + 24, 860, 50);
      g.fillStyle = '#b30f25'; g.font = '700 64px ' + F; if (st.from) g.fillText('From ' + st.from, W / 2, Math.min(1735, Math.max(1690, y + 56)));
      g.fillStyle = '#8a7a64'; g.font = '500 28px ' + F; g.fillText('Declared by the giver. ACRES’ receipt goes to the giver, from Giving.sg.', W / 2, 1790); g.fillText('Wildlife rescue hotline 9783 7782 · acres.org.sg', W / 2, 1830); out.push(c);
      return out; }); }
  function save(c, name) { c.toBlob(function (b) { if (!b) return; var u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.parentNode.removeChild(l); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }, 'image/jpeg', .92); }
  function unlock(st, box) { draw(st).then(function (cs) { save(cs[0], 'wild-ang-bao-packet.jpg'); setTimeout(function () { save(cs[1], 'wild-ang-bao-card.jpg'); }, 400); });
    var u = location.href.split('#')[0].split('?')[0] + '#p=' + pack({ k: st.k, a: st.amt, t: st.to, f: st.from, g: st.g, n: st.n || undefined });
    box.hidden = false; box.querySelector('input').value = u; box.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  each('.ab-link button', function (b) { b.addEventListener('click', function () { var i = b.parentNode.querySelector('input'); i.select(); if (navigator.clipboard) navigator.clipboard.writeText(i.value).then(function () { b.textContent = 'Copied'; }, function () {}); else { try { document.execCommand('copy'); b.textContent = 'Copied'; } catch (e) {} } }); });

  $('#abAdd').addEventListener('click', function () { var say = $('#abSay'); if (!S.to || !S.from) { say.textContent = 'Type both names first: theirs and yours.'; $(S.to ? '#abFrom' : '#abTo').focus(); return; } if (!window.BEV_BASKET) return;
    var st = { k: S.k, amt: S.amt, to: S.to, from: S.from, g: S.g, n: 0 };
    window.BEV_BASKET.add({ id: 'angbao-' + st.to.toLowerCase().replace(/\W+/g, '-'), title: 'Wild Ang Bao · $' + fmt(st.amt), sub: 'For ' + st.to + ', from ' + st.from + ' · ' + A[st.k].e, amount: st.amt, thumb: 'assets/img/ab-' + st.k + '.jpg', get: function () { unlock(st, $('#abLink')); say.textContent = 'Unlocked. Two pictures saved, and a link they can open.'; } });
    say.textContent = 'In your basket. Add another for someone else, or check out.'; });

  /* ---- the office ---- */
  function office() { var n = Math.max(2, Math.min(5000, Math.round(+$('#abN').value || 0))), a = +($('#abOAmt').value || 18); $('#abTotal').textContent = '$' + fmt(n * a); $('#abOAdd').innerHTML = 'Add to basket · $' + fmt(n * a) + ' <span>›</span>'; return { n: n, a: a }; }
  ['abN', 'abOAmt'].forEach(function (id) { $('#' + id).addEventListener('input', office); $('#' + id).addEventListener('change', office); }); office();
  $('#abOAdd').addEventListener('click', function () { var o = office(), co = ($('#abCo').value || '').trim().replace(/[<>]/g, '').slice(0, 30), say = $('#abOSay'); if (!co) { say.textContent = 'Type the company name first.'; $('#abCo').focus(); return; } if (!window.BEV_BASKET) return;
    var st = { k: S.k, amt: o.a, to: 'Everyone at ' + co, from: co, g: S.g, n: o.n };
    window.BEV_BASKET.add({ id: 'angbao-office', title: 'Office ang bao · ' + fmt(o.n) + ' × $' + fmt(o.a), sub: 'For everyone at ' + co + ' · ' + A[st.k].e, amount: o.n * o.a, thumb: 'assets/img/ab-' + st.k + '.jpg', get: function () { unlock(st, $('#abOLink')); say.textContent = 'Unlocked. One packet for the whole office, and a link for the staff chat.'; } });
    say.textContent = 'In your basket. Check out when you are ready.'; });

  paint();
  if (sent) setTimeout(function () { var p = $('#abPkt'); if (p && !p.classList.contains('open')) { p.classList.add('wiggle'); } }, 900);
})();
