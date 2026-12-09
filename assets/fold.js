/* One line per idea until it is asked for (index.html). Each listed section keeps its headline and hides the rest behind
   a button; a click on the headline, or any link that points into the section, opens it. Without this script the
   sections are simply open. Nothing is stored beyond the visit (sessionStorage). */
(function () {
  'use strict';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CFG = [
    { id: 'rare', keep: '.rare-head > div:first-child', open: 'Open' },
    { id: 'report', open: 'What to do', bar: '<span class="eyebrow">If it happens on your site</span><h2>Found an animal on site? <span class="grad">Stop. Step back. Tell ACRES.</span></h2><p>ACRES rescue hotline <b>9783 7782</b>, 7am to 1am.</p>' },
    { id: 'spot', keep: '.pw-head > div:first-child', open: 'Open' },
    { id: 'life', keep: '.rare-head > div:first-child', open: 'Open' }];
  var mem = {}; try { mem = JSON.parse(sessionStorage.getItem('bevFold') || '{}'); } catch (e) { mem = {}; }
  var secs = {};

  function set(id, on, jump) { var s = secs[id]; if (!s) return; var was = !s.el.classList.contains('folded');
    s.el.classList.toggle('folded', !on); s.btn.setAttribute('aria-expanded', on ? 'true' : 'false'); s.btn.firstElementChild.textContent = on ? 'Close' : s.open;
    if (on && !was && !RM) { s.el.classList.remove('fold-zoom'); void s.el.offsetWidth; s.el.classList.add('fold-zoom'); }
    mem[id] = on ? 1 : 0; try { sessionStorage.setItem('bevFold', JSON.stringify(mem)); } catch (e) {}
    if (jump) setTimeout(function () { var t = document.getElementById(jump) || s.el; t.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); }, 60); }
  window.BEV_UNFOLD = function (id) { set(id, true); };

  CFG.forEach(function (c) { var el = document.getElementById(c.id); if (!el) return; var wrap = el.querySelector('.wrap') || el, keep;
    if (c.bar) { keep = document.createElement('div'); keep.className = 'fold-bar'; keep.innerHTML = c.bar; wrap.insertBefore(keep, wrap.firstChild); }
    else keep = el.querySelector(c.keep);
    if (!keep) return;
    /* everything that is not on the path from the section down to the headline is what the fold hides */
    for (var n = keep; n && n !== el; n = n.parentElement) Array.prototype.forEach.call(n.parentElement.children, function (sib) { if (sib !== n) sib.classList.add('fold-x'); });
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'fold-btn'; btn.setAttribute('aria-expanded', 'false'); btn.innerHTML = '<span>' + c.open + '</span><i aria-hidden="true"></i>';
    keep.classList.add('fold-keep'); keep.appendChild(btn);
    keep.addEventListener('click', function (e) { if (e.target.closest('a')) return; set(c.id, el.classList.contains('folded')); });
    secs[c.id] = { el: el, btn: btn, open: c.open }; el.classList.add('folded');
    if (mem[c.id]) set(c.id, true); });

  /* a link or an address that points into a folded section opens it first */
  function owner(hash) { if (!hash || hash.length < 2) return null; var t; try { t = document.getElementById(decodeURIComponent(hash.slice(1))); } catch (e) { return null; }
    for (var id in secs) if (t && (t === secs[id].el || secs[id].el.contains(t))) return id; return null; }
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href*="#"]'); if (!a || a.closest('.fold-keep')) return;
    var u; try { u = new URL(a.href, location.href); } catch (err) { return; } if (u.pathname !== location.pathname) return; var id = owner(u.hash); if (id) set(id, true); }, true);
  function byHash() { var id = owner(location.hash); if (id) set(id, true, location.hash.slice(1)); }
  window.addEventListener('hashchange', byHash); byHash();
})();
