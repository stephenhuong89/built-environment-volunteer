/* Spotter's guide: renders assets/data/guide.json (built by build_guide.py). */
(function () {
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var date = function (s) { if (!s) return 'unknown'; var a = s.split('-'); return (+a[2]) + ' ' + mon[+a[1] - 1] + ' ' + a[0]; };
  var fmt = function (n) { return Number(n || 0).toLocaleString('en-SG'); };
  var list = $('#gList'); if (!list) return;
  fetch('assets/data/guide.json?t=' + Math.floor(Date.now() / 36e5)).then(function (r) { return r.json(); }).then(function (d) {
    $('#gJump').innerHTML = d.species.map(function (s) { return '<a href="#t' + s.id + '"><i style="background-image:url(' + esc(s.photos[0][1]) + ')"></i>' + esc(s.name) + '</a>'; }).join('');
    list.innerHTML = d.species.map(function (s) {
      var GEN = { Mam: 'Stop work at that spot and keep people and vehicles back. Do not touch, feed or corner it. Call ACRES if it is injured, trapped, on the ground when it belongs in the trees, or in the way of works.',
        Ave: 'A healthy bird needs nothing from you. If it is rare, log it but keep the exact spot to yourself. Call ACRES if it is hurt, grounded or caught.',
        Rep: 'Do not pick it up, and do not move it to a pond or canal. Call ACRES if it is injured, stuck in a trench or drain, or on a road.',
        x: 'Leave it where it is and do not collect it. On a project, what protects it is clean water: keep silt, cement wash and fuel out of drains and streams.' };
      var p = s.photos, look = (s.look || []).map(function (x, i) { return '<li><i>' + (i + 1) + '</i>' + esc(x) + '</li>'; }).join('');
      return '<article class="gs" id="t' + s.id + '">' +
        '<div class="gs-pics"><button type="button" class="gs-main" style="background-image:url(' + esc(p[0][0]) + ')" data-full="' + esc(p[0][0]) + '" data-cr="' + esc(p[0][2]) + '" aria-label="Enlarge this photo of the ' + esc(s.name) + '"><span class="pill ' + s.st + '">' + esc(s.status) + '</span><em>' + esc(p[0][2]) + '</em></button>' +
        (p.length > 1 ? '<div class="gs-th">' + p.map(function (x, i) { return '<button type="button" style="background-image:url(' + esc(x[1]) + ')" data-full="' + esc(x[0]) + '" data-cr="' + esc(x[2]) + '" aria-pressed="' + (i === 0) + '" aria-label="Photo ' + (i + 1) + '"></button>'; }).join('') + '</div>' : '') + '</div>' +
        '<div class="gs-tx"><h2>' + esc(s.name) + '</h2><span class="sci">' + esc(s.sci) + (s.size ? ' · ' + esc(s.size) : '') + '</span>' +
        '<div class="gs-n"><div><b>' + fmt(s.year) + '</b><span>logged here in ' + d.year + '</span></div><div><b>' + fmt(s.all) + '</b><span>on record in all</span></div><div><b>' + date(s.last) + '</b><span>last logged</span></div></div>' +
        (look ? '<h4>Look for</h4><ol class="gs-look">' + look + '</ol>' : '') +
        (s.where || s.mix ? '<div class="gs-two">' + (s.where ? '<div><h4>Where and when</h4><p>' + esc(s.where) + '</p></div>' : '') + (s.mix ? '<div><h4>Easily mistaken for</h4><p>' + esc(s.mix) + '</p></div>' : '') + '</div>' : '') +
        (s.do ? '<div class="gs-do"><h4>If you meet one on site</h4><p>' + esc(s.do) + '</p><div><a class="btn wa" href="index.html#report">Report one in trouble <span>›</span></a><a class="link" href="https://www.inaturalist.org/taxa/' + s.id + '" target="_blank" rel="noopener">Records on iNaturalist <span>›</span></a></div></div>' : '') +
        (!s.do ? (s.wiki ? '<h4>About it</h4><p class="gs-about">' + esc(s.wiki) + (s.wiki_url ? ' <a href="' + esc(s.wiki_url) + '" target="_blank" rel="noopener">Wikipedia</a>, CC BY-SA.' : '') + '</p>' : '') +
          '<div class="gs-do"><h4>If you meet one on site</h4><p>' + GEN[s.g === 'Mam' ? 'Mam' : s.g === 'Ave' ? 'Ave' : s.g === 'Rep' ? 'Rep' : 'x'] + '</p><div><a class="btn wa" href="index.html#report">Report one in trouble <span>›</span></a><a class="link" href="https://www.inaturalist.org/taxa/' + s.id + '" target="_blank" rel="noopener">Records on iNaturalist <span>›</span></a></div></div>' +
          '<p class="gs-gen">General advice for this kind of animal. Field notes for this one are still to be written.</p>' : '') +
        (s.wiki && s.do ? '<details><summary>More about it</summary><p>' + esc(s.wiki) + (s.wiki_url ? ' <a href="' + esc(s.wiki_url) + '" target="_blank" rel="noopener">Wikipedia</a>, CC BY-SA.' : '') + '</p></details>' : '') +
        '<span class="cr">Status: ' + esc(String(s.auth).replace(/^THE SINGAPORE RED DATA BOOK$/, 'Singapore Red Data Book')) + '</span></div></article>';
    }).join('');
    $('#gFine').innerHTML = '<b>About this guide.</b> Photographs and counts are from iNaturalist and its contributors, each credited on the photo; the short background text is from Wikipedia. The notes on what to look for and what to do were written by CVC Engineers for this page and are for ACRES or a naturalist to correct. Snapshot of ' + date(d.built) + '.';
    if (location.hash && $(location.hash)) setTimeout(function () { $(location.hash).scrollIntoView(); }, 60);
  }).catch(function () { list.innerHTML = '<p class="note">The guide could not be loaded. Please reload the page.</p>'; });
  var lb = $('#lb');
  function close() { lb.hidden = true; document.body.style.overflow = ''; }
  document.addEventListener('click', function (e) {
    var th = e.target.closest('.gs-th button'), main = e.target.closest('.gs-main');
    if (th) { var g = th.closest('.gs-pics'), m = $('.gs-main', g); m.style.backgroundImage = 'url(' + th.dataset.full + ')'; m.dataset.full = th.dataset.full; m.dataset.cr = th.dataset.cr; $('em', m).textContent = th.dataset.cr;
      Array.prototype.forEach.call(g.querySelectorAll('.gs-th button'), function (b) { b.setAttribute('aria-pressed', b === th); }); return; }
    if (main) { $('img', lb).src = main.dataset.full; $('span', lb).textContent = main.dataset.cr; lb.hidden = false; document.body.style.overflow = 'hidden'; return; }
    if (e.target.closest('#lb')) close();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) close(); });
})();
