/* From mid-November to Boxing Day (Singapore time), soft snow drifts over the dark opening screens of the shop pages.
   Nothing falls for visitors who ask for reduced motion, and it stops while the tab or the screen is out of view. */
(function () {
  'use strict';
  var now = new Date(), sg = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000);
  var xmas = (sg.getMonth() === 10 && sg.getDate() >= 15) || (sg.getMonth() === 11 && sg.getDate() <= 26);
  if (!xmas || /[?&]nosnow/.test(location.search)) return;
  document.documentElement.classList.add('xmas');
  if ((window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || document.documentElement.classList.contains('shot')) return;
  Array.prototype.forEach.call(document.querySelectorAll('section.shx:not(.ad-sea)'), function (host) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), flakes = [], W = 0, H = 0, seen = true, dpr = Math.min(2, window.devicePixelRatio || 1);
    c.className = 'snow'; c.setAttribute('aria-hidden', 'true'); host.appendChild(c);
    function size() { W = host.clientWidth; H = host.clientHeight; c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(140, W * H / 14000)); flakes = []; for (var i = 0; i < n; i++) flakes.push(make(true)); }
    function make(anywhere) { var z = Math.random(); return { x: Math.random() * W, y: anywhere ? Math.random() * H : -8, r: 0.8 + z * 2.4, v: 14 + z * 34, sway: Math.random() * 6.28, a: 0.25 + z * 0.55 }; }
    var last = performance.now();
    function tick(t) { var dt = Math.min(0.05, (t - last) / 1000); last = t;
      if (seen && !document.hidden) { g.clearRect(0, 0, W, H);
        for (var i = 0; i < flakes.length; i++) { var f = flakes[i]; f.y += f.v * dt; f.sway += dt * 0.9; f.x += Math.sin(f.sway) * 12 * dt;
          if (f.y > H + 8) flakes[i] = f = make(false);
          g.globalAlpha = f.a; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.2832); g.fill(); } }
      requestAnimationFrame(tick); }
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(host);
    window.addEventListener('resize', size); size(); requestAnimationFrame(tick);
  });
})();
