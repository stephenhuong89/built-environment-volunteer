/* One line per idea until it is asked for (index.html). A folded part keeps its headline and hides the rest behind a
   button; a click on the headline, or any link that points into it, opens it. Folded pictures are not downloaded until
   then. Without this script everything is simply open. Nothing is stored beyond the visit (sessionStorage).
   Also here: pictures below the first screen are fetched only when the reader gets near them. */
(function () {
  'use strict';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CFG = [
    { id: 'rare', keep: '.rare-head > div:first-child', open: 'Open' },
    { id: 'report', open: 'What to do', bar: '<span class="eyebrow">If it happens on your site</span><h2>Found an animal on site? <span class="grad">Stop. Step back. Tell ACRES.</span></h2><p>ACRES rescue hotline <b>9783 7782</b>, 7am to 1am.</p>' },
    { each: '#doors .door', host: 'doors', open: 'Open' },          /* each door folds on its own: its line is its own eyebrow and headline */
    { id: 'spot', keep: '.pw-head > div:first-child', open: 'Open' },
    { id: 'life', keep: '.rare-head > div:first-child', open: 'Open' }];
  var mem = {}; try { mem = JSON.parse(sessionStorage.getItem('bevFold') || '{}'); } catch (e) { mem = {}; }
  var units = {};

  function set(id, on, jump) { var u = units[id]; if (!u) return; var was = u.el.classList.contains('unfolded');
    u.el.classList.toggle('folded', !on); u.el.classList.toggle('unfolded', on); u.btn.setAttribute('aria-expanded', on ? 'true' : 'false'); u.btn.firstElementChild.textContent = on ? 'Close' : u.open;
    if (on && !was && !RM) { u.el.classList.remove('fold-zoom'); void u.el.offsetWidth; u.el.classList.add('fold-zoom'); }
    mem[id] = on ? 1 : 0; try { sessionStorage.setItem('bevFold', JSON.stringify(mem)); } catch (e) {}
    if (on) Array.prototype.forEach.call(u.el.querySelectorAll('.lazybg'), function (x) { x.classList.add('in-bg'); });   // an opened part shows its pictures at once
    if (on) Array.prototype.forEach.call(u.el.querySelectorAll('.rv'), function (x) { x.classList.add('in'); });        // and does not wait for the scroll-reveal
    if (jump) setTimeout(function () { var t = document.getElementById(jump) || u.el; t.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); }, 60); }
  window.BEV_UNFOLD = function (id) { set(id, true); };

  function button(label) { var b = document.createElement('button'); b.type = 'button'; b.className = 'fold-btn'; b.setAttribute('aria-expanded', 'false'); b.innerHTML = '<span>' + label + '</span><i aria-hidden="true"></i>'; return b; }
  function arm(id, el, keep, open) { var btn = button(open); keep.classList.add('fold-keep'); keep.appendChild(btn);
    keep.addEventListener('click', function (e) { if (e.target.closest('a')) return; set(id, el.classList.contains('folded')); });
    units[id] = { el: el, btn: btn, open: open }; el.classList.add('folded'); if (mem[id]) set(id, true); }

  CFG.forEach(function (c) {
    if (c.each) { var host = document.getElementById(c.host); if (host) host.classList.add('fold-host');
      Array.prototype.forEach.call(document.querySelectorAll(c.each), function (card, n) { var eye = card.querySelector('.eyebrow'), h = card.querySelector('h2'); if (!h) return;
        var unit = document.createElement('div'); unit.className = 'fold-unit'; card.parentNode.insertBefore(unit, card);
        var bar = document.createElement('div'); bar.className = 'fold-bar';
        if (eye) { var e2 = document.createElement('span'); e2.className = 'eyebrow'; e2.textContent = eye.textContent; bar.appendChild(e2); }
        var h2 = document.createElement('h2'); h2.innerHTML = h.innerHTML; var sp = h2.querySelector('span'); if (sp) sp.className = 'grad'; bar.appendChild(h2);
        unit.appendChild(bar); unit.appendChild(card); card.classList.add('fold-x'); arm(c.host + '-' + n, unit, bar, c.open); });
      return; }
    var el = document.getElementById(c.id); if (!el) return; var wrap = el.querySelector('.wrap') || el, keep;
    if (c.bar) { keep = document.createElement('div'); keep.className = 'fold-bar'; keep.innerHTML = c.bar; wrap.insertBefore(keep, wrap.firstChild); }
    else keep = el.querySelector(c.keep);
    if (!keep) return;
    /* everything that is not on the path from the section down to the headline is what the fold hides */
    for (var n = keep; n && n !== el; n = n.parentElement) Array.prototype.forEach.call(n.parentElement.children, function (sib) { if (sib !== n) sib.classList.add('fold-x'); });
    arm(c.id, el, keep, c.open); });

  /* a link or an address that points into a folded part opens it first */
  function owner(hash) { if (!hash || hash.length < 2) return null; var t; try { t = document.getElementById(decodeURIComponent(hash.slice(1))); } catch (e) { return null; }
    for (var id in units) if (t && (t === units[id].el || units[id].el.contains(t))) return id; return null; }
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href*="#"]'); if (!a || a.closest('.fold-keep')) return;
    var u; try { u = new URL(a.href, location.href); } catch (err) { return; } if (u.pathname !== location.pathname) return; var id = owner(u.hash); if (id) set(id, true); }, true);
  function byHash() { var id = owner(location.hash); if (id) set(id, true, location.hash.slice(1)); }
  window.addEventListener('hashchange', byHash); byHash();

  /* pictures set as backgrounds wait until the reader is within a screen of them */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in-bg'); io.unobserve(e.target); } }); }, { rootMargin: '700px 0px' }) : null;
  function lazy(root) { Array.prototype.forEach.call((root || document).querySelectorAll('.lazybg:not(.in-bg)'), function (el) { if (io) io.observe(el); else el.classList.add('in-bg'); }); }
  lazy(document);
})();
