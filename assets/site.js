/* Built Environment Volunteer · an appeal for ACRES.
   No tracking, no cookies, no storage. The only network call this file makes is the form post to the email relay below. */
(function () {
  'use strict';

  /* ── configuration ─────────────────────────────────────────── */
  var ACRES_EMAIL = 'comms.executive@acres.org.sg';            // Ram Velu, ACRES
  var RELAY = 'https://formsubmit.co/ajax/' + ACRES_EMAIL;     // emails ACRES directly; no CVC inbox or dashboard
  var WHATSAPP = '6592324570';                                 // +65 9232 4570
  var OPEX_MONTH = 100000;                                     // ACRES: about $100,000 a month
  var CALLS_MONTH = 1200, RESCUES_MONTH = 260;                 // ACRES: each month
  var SPEND_3Y = 3961289, RESCUED_3Y = 10748;                  // ACRES FYE 2023 to 2025
  var VOL_HOURS_MONTH = 53273 / 36;                            // ACRES: 53,273 volunteer hours over 36 months
  var HOURS_MONTH = 365 * 24 / 12;                             // 730 hours in an average month
  var OPEN_FROM = 7, OPEN_HOURS = 18;                          // hotline 7am to 1am daily
  var TAX = 0.17, DEDUCTION = 2.5;                             // 17% corporate rate, 250% deduction
  var RATIO_LO = 15, RATIO_HI = 25, DAY_HOURS = 8;             // CVC estimate: one skilled day = 15 to 25 volunteer-days

  var doc = document, root = doc.documentElement;
  var SHOT = root.classList.contains('shot');
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var fmt = function (n, d) { return n.toLocaleString('en-SG', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };

  /* ── people glyphs ─────────────────────────────────────────── */
  function people(el, n, hi, dim) {
    var h = '';
    for (var i = 0; i < n; i++) h += '<i class="' + (i < hi ? 'hi' : (i >= n - dim ? 'dim' : '')) + '" style="--i:' + i + '"></i>';
    el.innerHTML = h;
  }
  $$('[data-ppl]').forEach(function (el) {
    people(el, +el.dataset.ppl, +(el.dataset.hi || 0), +(el.dataset.dim || 0));
    el.setAttribute('aria-hidden', 'true');
  });

  /* ── reveal on scroll + count-up ───────────────────────────── */
  function countUp(el) {
    var to = +el.dataset.count, t0 = null, dur = 1400;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(to * e));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (SHOT || reduce || !('IntersectionObserver' in window)) {
    $$('.rv,.ppl').forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        $$('[data-count]', e.target).forEach(countUp);
        io.unobserve(e.target);
      });
    }, { threshold: 0.16, rootMargin: '0px 0px -6% 0px' });
    $$('.rv,.ppl').forEach(function (el) { io.observe(el); });
  }

  /* ── nav state, progress, mobile CTA ───────────────────────── */
  var nav = $('#nav'), prog = $('#prog'), mcta = $('#mcta'), hero = $('#top'), join = $('#join');
  function onScroll() {
    var y = window.scrollY, past = !hero || y > hero.offsetHeight - 120;
    var atForm = !!join && join.getBoundingClientRect().top < window.innerHeight * 0.7;
    nav.classList.toggle('on', past);
    mcta.classList.toggle('on', past && !atForm);
    prog.style.setProperty('--p', Math.min(1, y / Math.max(1, doc.body.scrollHeight - window.innerHeight)));
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var menuBtn = $('#menuBtn');
  if (menuBtn) menuBtn.addEventListener('click', function () { var o = nav.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', o); menuBtn.textContent = o ? 'Close' : 'Menu'; });
  $$('.qc').forEach(function (b) { b.addEventListener('click', function () { b.classList.toggle('open'); }); });

  /* ── the radar: Singapore clock + ACRES' averages ──────────── */
  (function () { if (!$('#dialSvg')) return;
  function sgtHours() {
    if (SHOT) return 14 + 32 / 60;
    try {
      var p = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'Asia/Singapore' }).formatToParts(new Date());
      var v = {}; p.forEach(function (x) { v[x.type] = +x.value; });
      return (v.hour % 24) + v.minute / 60 + v.second / 3600;
    } catch (e) { var d = new Date(); return d.getHours() + d.getMinutes() / 60; }
  }
  var CALL_GAP = OPEN_HOURS * (HOURS_MONTH / 24) / CALLS_MONTH;   // hours between calls while open: about 0.456 h (27 min)
  var RESC_GAP = HOURS_MONTH / RESCUES_MONTH;                      // about 2.81 h
  var callTimes = [], rescTimes = [], i;
  for (i = 0; (i + 0.5) * CALL_GAP < OPEN_HOURS; i++) {           // open 00:00–01:00 and 07:00–24:00
    var o = (i + 0.5) * CALL_GAP; callTimes.push(o < 1 ? o : o + 6);
  }
  for (i = 0; (i + 0.5) * RESC_GAP < 24; i++) rescTimes.push((i + 0.5) * RESC_GAP);
  function pt(r, h) { var a = (h / 24) * 2 * Math.PI - Math.PI / 2; return [200 + r * Math.cos(a), 200 + r * Math.sin(a)]; }
  function arc(r, h0, h1) {
    var a = pt(r, h0), b = pt(r, h1), large = (h1 - h0) > 12 ? 1 : 0;
    return 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1);
  }
  function radar() {
    var h = sgtHours(), s = '', last = null;
    s += '<circle class="ring" cx="200" cy="200" r="160"/><circle class="ring" cx="200" cy="200" r="124"/><circle class="ring" cx="200" cy="200" r="96"/>';
    s += '<path class="shut" d="' + arc(184, 1.25, 6.75) + '"/><path class="open" d="' + arc(184, 7, 23.99) + '"/><path class="open" d="' + arc(184, 0.01, 1) + '"/>';
    [0, 6, 12, 18].forEach(function (x) { var p = pt(199, x); s += '<text x="' + p[0].toFixed(1) + '" y="' + p[1].toFixed(1) + '">' + (x < 10 ? '0' + x : x) + '</text>'; });
    for (var k = 0; k < 24; k++) { var a = pt(170, k), b = pt(175, k); s += '<line class="tick" x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '"/>'; }
    var sa = s; s = '';
    var nc = 0, nr = 0;
    callTimes.forEach(function (t) {
      var p = pt(160, t), past = t <= h; if (past) { nc++; if (!last || t > last.t) last = { t: t, p: p }; }
      s += '<circle class="call' + (past ? '' : ' next') + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.4"/>';
    });
    rescTimes.forEach(function (t) {
      var p = pt(124, t), past = t <= h; if (past) nr++;
      s += '<circle class="resc' + (past ? '' : ' next') + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="5"/>';
    });
    var sb = s; s = '';
    if (last) s += '<circle class="ping" cx="' + last.p[0].toFixed(1) + '" cy="' + last.p[1].toFixed(1) + '" r="4"/>';
    var h0 = pt(98, h), h1 = pt(178, h);
    s += '<line class="hand" x1="' + h0[0].toFixed(1) + '" y1="' + h0[1].toFixed(1) + '" x2="' + h1[0].toFixed(1) + '" y2="' + h1[1].toFixed(1) + '"/>';
    $('#dialA').innerHTML = sa; $('#dialB').innerHTML = sb; $('#dialSvg').innerHTML = s;
    var hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    $('#sgt').textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
    $('#nCalls').textContent = nc; $('#nResc').textContent = nr;
    $('#nCost').textContent = '$' + fmt(h * OPEX_MONTH / HOURS_MONTH);
    var open = h >= OPEN_FROM || h < 1;
    $('#live').classList.toggle('off', !open);
    $('#liveTxt').textContent = open ? 'open now' : 'closed, opens 7am';
  }
  radar(); if (!SHOT) setInterval(radar, 20000);

  var clock = $('#clock'), burn = $('#burn'), t0 = Date.now(), perSec = OPEX_MONTH / (HOURS_MONTH * 3600);
  function tick() {
    var s = SHOT ? 134 : Math.floor((Date.now() - t0) / 1000);
    clock.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    burn.textContent = '$' + fmt(s * perSec, 2);
  }
  tick(); if (!SHOT) setInterval(tick, 1000);

  var d3 = $('#dial3d'), dcard = d3 && d3.closest('.radar');
  if (dcard && !SHOT && !reduce) {
    dcard.addEventListener('pointermove', function (e) { var r = dcard.getBoundingClientRect(); d3.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.4) * 34 + 'deg'); d3.style.setProperty('--rx', (20 - ((e.clientY - r.top) / r.height - 0.5) * 30) + 'deg'); });
    dcard.addEventListener('pointerleave', function () { d3.style.removeProperty('--rx'); d3.style.removeProperty('--ry'); });
  }
  })();

  /* ── impact calculator ─────────────────────────────────────── */
  (function () { if (!$('#cDays')) return;
  var who = 'eng', cDays = $('#cDays'), cCrew = $('#cCrew');
  function range(lo, hi, f) { return f(lo) + ' to ' + f(hi); }
  function calc() {
    var days = +cDays.value, crew = +cCrew.value, lo = RATIO_LO * days * crew, hi = RATIO_HI * days * crew;
    $('#vDays').textContent = days; $('#vCrew').textContent = crew;
    $('#rVol').textContent = range(lo, hi, function (n) { return fmt(n); });
    $('#rVolL').textContent = 'volunteer-days of work every month, from ' + (crew === 1 ? 'one ' + (who === 'eng' ? 'engineer' : 'skilled worker') : crew + ' skilled people') + ', ' + days + (days === 1 ? ' day' : ' days') + ' a month';
    $('#rHrs').textContent = range(lo * DAY_HOURS * 12, hi * DAY_HOURS * 12, function (n) { return fmt(n); });
    var pl = lo * DAY_HOURS / VOL_HOURS_MONTH, ph = hi * DAY_HOURS / VOL_HOURS_MONTH;
    $('#rPct').textContent = ph > 2 ? range(pl, ph, function (n) { return fmt(n, 1) + '×'; }) : range(pl, ph, function (n) { return fmt(n * 100) + '%'; });
    var shown = Math.min(hi, 120), el = $('#rPpl');
    people(el, shown, Math.min(lo, shown), 0);
    $$('i', el).forEach(function (x, ix) { x.className = ix < lo ? '' : 'dim'; x.style.setProperty('--i', 0); });
    if (hi > shown) el.insertAdjacentHTML('beforeend', '<span style="font-size:13px;color:rgba(255,255,255,.7);align-self:center;margin-left:8px">+ ' + fmt(hi - shown) + ' more</span>');
  }
  $$('.seg button').forEach(function (b) {
    b.addEventListener('click', function () {
      who = b.dataset.who;
      $$('.seg button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      cCrew.value = who === 'con' ? 10 : 1;
      calc();
    });
  });
  cDays.addEventListener('input', calc); cCrew.addEventListener('input', calc); calc();

  })();

  /* ── what a dollar does ────────────────────────────────────── */
  (function () { if (!$('#o1')) return;
  var perAnimal = SPEND_3Y / RESCUED_3Y;                        // $368.56 average across everything ACRES does
  function dur(min) {
    if (min < 1) return Math.round(min * 60) + ' sec';
    if (min < 90) return (min < 10 ? fmt(min, 1) : fmt(min)) + ' min';
    return fmt(min / 60, 1) + ' hours';
  }
  function dollar(a) {
    var min = a / (OPEX_MONTH / (HOURS_MONTH * 60)), share = a / perAnimal, net = a * (1 - TAX * DEDUCTION);
    $('#o1').textContent = dur(min);
    $('#w1').textContent = 'Working: $100,000 a month ÷ 730 hours = $137 an hour, or $2.28 a minute. $' + fmt(a) + ' ÷ $2.28 = ' + dur(min) + '.';
    if (share >= 1) { $('#o2').textContent = fmt(share, 1) + '×'; $('#t2').innerHTML = 'the <b>average cost per animal rescued</b>.'; }
    else { $('#o2').textContent = (share < 0.1 ? fmt(share * 100, 1) : fmt(share * 100)) + '%'; $('#t2').innerHTML = 'of the <b>average cost per animal rescued</b>.'; }
    $('#w2').textContent = 'Working: $3,961,289 spent ÷ 10,748 animals rescued = $369 per animal, counting everything ACRES does. $' + fmt(a) + ' ÷ $369.';
    $('#o3').textContent = '$' + fmt(net, net % 1 ? 2 : 0);
    $('#w3').textContent = 'Working: 250% deduction × 17% corporate tax = 42.5% back. $' + fmt(a) + ' × 57.5% = $' + fmt(net, 2) + '.';
  }
  $$('.pick button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.pick button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      dollar(+b.dataset.amt);
    });
  });
  dollar(100);

  })();

  /* ── directors' page: size a gift to a project or a headcount, and a note to send on ──
     The note opens in the visitor's own email or WhatsApp. Nothing is sent or kept by this page. */
  (function () { if (!$('#coAmt')) return;
  var SUMS = [1, 2, 5, 10, 20, 50, 100, 200], RATES = [0.01, 0.02, 0.05, 0.1];       // contract sum in $ million; share in %
  var HEADS = [10, 20, 50, 100, 200, 300, 500, 1000], PER = [1, 2, 5, 10];            // people; $ per person per month
  var SUBJECT = 'Five minutes: what our company could do for ACRES';
  var mode = 'job', a = $('#coA'), b = $('#coB'), text = $('#coText'), figure = '';
  var perAnimal = SPEND_3Y / RESCUED_3Y, perHour = OPEX_MONTH / HOURS_MONTH;
  var here = location.href.split(/[?#]/)[0];
  function money(n) { return '$' + fmt(n, n % 1 ? 2 : 0); }
  function calc() {
    var i = +a.value, j = +b.value, gift, how, line;
    if (mode === 'job') {
      gift = Math.round(SUMS[i] * 1e6 * RATES[j] / 100);
      $('#coAL').textContent = 'Contract sum'; $('#coAV').textContent = '$' + SUMS[i] + ' million';
      $('#coBL').textContent = 'Share of the contract'; $('#coBV').textContent = RATES[j] + '%';
      how = 'once for the project: $1 in every $' + fmt(100 / RATES[j]) + ' of a $' + SUMS[i] + ' million contract';
      line = RATES[j] + '% of a $' + SUMS[i] + ' million contract is ' + money(gift);
    } else {
      gift = HEADS[i] * PER[j] * 12;
      $('#coAL').textContent = 'People on the payroll or the site'; $('#coAV').textContent = fmt(HEADS[i]);
      $('#coBL').textContent = 'Per person, per month'; $('#coBV').textContent = '$' + PER[j];
      how = 'a year: $' + PER[j] + ' a month for each of ' + fmt(HEADS[i]) + ' people';
      line = '$' + PER[j] + ' a month for each of our ' + fmt(HEADS[i]) + ' people is ' + money(gift) + ' a year';
    }
    var net = gift * (1 - TAX * DEDUCTION), hours = gift / perHour, share = gift / perAnimal;
    $('#coAmt').textContent = money(gift); $('#coAmtL').textContent = how;
    $('#coNet').textContent = money(Math.round(net));
    $('#coOps').textContent = hours < 48 ? fmt(hours, 1) + ' hours' : fmt(hours / 24, 1) + ' days';
    $('#coAni').textContent = fmt(share, share < 10 ? 1 : 0) + '×';
    figure = 'One option I worked out: ' + line + ', about ' + money(Math.round(net)) + ' after tax with the 250% deduction.';
  }
  function note(withFigure) {
    return ['Hi,', '',
      'Wild animals turn up on building sites, and ACRES, the wildlife rescue charity, is asking our industry for help. There is a one-page summary for directors here:',
      here, '',
      'Four things a company can do, from free upwards:',
      '1. Put the rescue hotline poster on our hoarding (free).',
      '2. Lend skilled staff time to the sanctuary’s building works.',
      '3. Donate to ACRES (250% tax deduction).',
      '4. Book an ACRES talk or volunteering day ($1,000 to $5,000).', '']
      .concat(withFigure ? [figure, ''] : [])
      .concat(['Could we talk about it this week?', '', 'Thanks']).join('\n');
  }
  $$('#size .seg button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      mode = btn.dataset.mode;
      $$('#size .seg button').forEach(function (x) { x.setAttribute('aria-pressed', x === btn); });
      a.value = 4; b.value = 0; calc();
    });
  });
  a.addEventListener('input', calc); b.addEventListener('input', calc); calc();
  text.value = note(false);
  $('#coUse').addEventListener('click', function () {
    text.value = note(true);
    $('#send').scrollIntoView({ behavior: SHOT ? 'auto' : 'smooth', block: 'center' });
  });
  $('#coMail').addEventListener('click', function () { this.href = 'mailto:?subject=' + encodeURIComponent(SUBJECT) + '&body=' + encodeURIComponent(text.value); });
  $('#coWa').addEventListener('click', function () { this.href = 'https://wa.me/?text=' + encodeURIComponent(text.value); });
  $('#coCopy').addEventListener('click', function () {
    var btn = this, done = function () { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'Copy the note'; }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text.value).then(done, function () { text.select(); });
    else { text.select(); try { doc.execCommand('copy'); done(); } catch (e) {} }
  });

  })();

  /* ── on-site report: three taps, then ACRES' own WhatsApp hotline ── */
  /* ── open-and-close tiles (engineers, by discipline): one open at a time, morphing where the browser can ── */
  (function () { var px = $('#px'); if (!px) return;
    px.addEventListener('click', function (e) { var face = e.target.closest('.px-face'); if (!face) return;
      var t = face.parentNode, was = t.classList.contains('open');
      var run = function () { $$('.px-t', px).forEach(function (x) { x.classList.remove('open'); $('.px-face', x).setAttribute('aria-expanded', false); });
        if (!was) { t.classList.add('open'); face.setAttribute('aria-expanded', true); } px.classList.toggle('has-open', !was); };
      if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) { var vt = document.startViewTransition(run); ['ready', 'finished'].forEach(function (k) { if (vt[k]) vt[k].catch(function () {}); }); } else run();
    });
  })();

  (function () { var card = $('#repCard'); if (!card) return;
    var HOT = '6597837782', INAT = 'https://www.inaturalist.org', st = { a: '', ak: '', s: '', sk: '', loc: '', ls: 'loc' }, lang = 'en';
    // what ACRES rescued in FY2024-25 (its annual report), so the advice matches what it actually handles
    var NOTE = {
      snake: "ACRES' FY2024-25 report lists 16 kinds of native snake among its rescues, from the reticulated python to the king cobra.",
      lizard: "Clouded and Malayan water monitor lizards are both on ACRES' FY2024-25 rescue list.",
      pangolin: "Critically endangered. ACRES' FY2024-25 report describes one found severely injured, possibly by concertina wire.",
      civet: "Common palm civets are on ACRES' rescue list. The young often need weeks or months of rehabilitation.",
      monkey: "Long-tailed macaques are on ACRES' FY2024-25 rescue list.",
      bat: "Three kinds of bat are on ACRES' FY2024-25 rescue list.",
      bird: "Crows, pigeons and mynas make up a large share of the birds ACRES rescues.",
      turtle: "A hawksbill turtle hatchling is on ACRES' FY2024-25 rescue list.", other: ''
    };
    /* The card speaks the crew's language; the WhatsApp message to ACRES is always written in English.
       Translations were drafted for this page and must be checked by a native speaker before launch. */
    var L = {
      en: { title: 'Found an animal on site?', motto: 'Stop. Step back. Tell ACRES.',
        sub: "Three taps tell you what to do. Then call ACRES' rescue hotline.",
        hot: 'ACRES wildlife rescue hotline, 7am to 1am daily', q1: 'What is it?', q2: 'How is it?', q3: 'Where?',
        a: { snake: 'Snake', lizard: 'Monitor lizard', pangolin: 'Pangolin', civet: 'Civet', monkey: 'Monkey', bat: 'Bat', bird: 'Bird', turtle: 'Turtle', other: 'Not sure' },
        s: { hurt: 'Injured or weak', trapped: 'Trapped or stuck', inway: 'In the way of works', young: 'Young and alone', fine: 'Healthy, passing through' },
        site: 'Site or project name', loc: 'Add my location', finding: 'Finding you…', added: 'Location added ✓', siteadded: 'Site location added ✓', noloc: 'Location not available',
        pick: 'Pick what you see and how it is. You will get the right next step.',
        fine: '<b>No call needed.</b> Leave it be, keep people back and give it a clear way out. Do not feed it.',
        young: '<b>Do not pick it up.</b> Its parents are often nearby. Keep people back, send ACRES a photo and let them judge.',
        stop: '<b>Stop work at that spot and keep people back.</b> Do not touch, chase or corner it.', nopull: 'Do not pull it free yourself.',
        plan: 'If your site has a wildlife response plan, follow it first.', call: 'Call ACRES now: 9783 7782', btn: 'Then send the details on WhatsApp',
        after: 'ACRES says a call is fastest; messages can be slower. Attach your photo in the chat. Hotline 7am to 1am. Outside those hours: NParks Animal Response Centre, 1800-476-1600.',
        log: 'Log the sighting on iNaturalist', ask: 'Still there next shift, or not sure? Ask ACRES on WhatsApp', eng: '' },
      bn: { title: 'সাইটে কোনো বন্য প্রাণী পেয়েছেন?', motto: 'থামুন। সরে দাঁড়ান। ACRES-কে জানান।',
        sub: 'তিনটি ধাপে জানুন কী করতে হবে। তারপর ACRES-এর উদ্ধার হটলাইনে ফোন করুন।',
        hot: 'ACRES বন্যপ্রাণী উদ্ধার হটলাইন, প্রতিদিন সকাল ৭টা থেকে রাত ১টা', q1: 'এটা কী?', q2: 'এর অবস্থা কেমন?', q3: 'কোথায়?',
        a: { snake: 'সাপ', lizard: 'গুইসাপ', pangolin: 'বনরুই', civet: 'গন্ধগোকুল', monkey: 'বানর', bat: 'বাদুড়', bird: 'পাখি', turtle: 'কচ্ছপ', other: 'নিশ্চিত নই' },
        s: { hurt: 'আহত বা দুর্বল', trapped: 'আটকে পড়েছে', inway: 'কাজের জায়গায় আছে', young: 'বাচ্চা, একা', fine: 'সুস্থ, চলে যাচ্ছে' },
        site: 'সাইট বা প্রকল্পের নাম', loc: 'আমার অবস্থান যোগ করুন', finding: 'অবস্থান খোঁজা হচ্ছে…', added: 'অবস্থান যোগ হয়েছে ✓', siteadded: 'সাইটের অবস্থান যোগ হয়েছে ✓', noloc: 'অবস্থান পাওয়া যায়নি',
        pick: 'কী দেখছেন এবং তার অবস্থা কেমন, বেছে নিন। এরপর কী করতে হবে তা দেখানো হবে।',
        fine: '<b>ফোন করার দরকার নেই।</b> ওকে ছেড়ে দিন, লোকজনকে দূরে রাখুন এবং চলে যাওয়ার পথ খোলা রাখুন। খাবার দেবেন না।',
        young: '<b>ওকে তুলবেন না।</b> মা-বাবা প্রায়ই কাছাকাছি থাকে। লোকজনকে দূরে রাখুন, ACRES-কে একটি ছবি পাঠান, তারা সিদ্ধান্ত নেবে।',
        stop: '<b>ওই জায়গায় কাজ বন্ধ করুন এবং লোকজনকে দূরে রাখুন।</b> ছোঁবেন না, তাড়াবেন না, কোণঠাসা করবেন না।', nopull: 'নিজে টেনে ছাড়ানোর চেষ্টা করবেন না।',
        plan: 'আপনার সাইটের নিজস্ব বন্যপ্রাণী নির্দেশনা থাকলে আগে সেটি মেনে চলুন।', call: 'এখনই ACRES-কে ফোন করুন: 9783 7782', btn: 'এরপর হোয়াটসঅ্যাপে বিস্তারিত পাঠান',
        after: 'এরপর চ্যাটে ছবি পাঠান। ACRES উদ্ধার হটলাইন 9783 7782, সকাল ৭টা থেকে রাত ১টা। অন্য সময়ে: NParks Animal Response Centre, 1800-476-1600।',
        log: 'iNaturalist-এ দেখাটি নথিভুক্ত করুন', ask: 'পরের শিফটেও আছে, বা নিশ্চিত নন? হোয়াটসঅ্যাপে ACRES-কে জিজ্ঞাসা করুন', eng: 'ACRES-এর কাছে আপনার বার্তা ইংরেজিতে যাবে।' },
      ta: { title: 'தளத்தில் ஒரு காட்டு விலங்கைக் கண்டீர்களா?', motto: 'நிறுத்துங்கள். விலகி நில்லுங்கள். ACRES-க்குத் தெரிவியுங்கள்.',
        sub: 'மூன்று படிகளில் என்ன செய்ய வேண்டும் என்று தெரிந்துகொள்ளுங்கள். பிறகு ACRES மீட்பு உதவி எண்ணை அழையுங்கள்.',
        hot: 'ACRES வனவிலங்கு மீட்பு உதவி எண், தினமும் காலை 7 முதல் இரவு 1 வரை', q1: 'அது என்ன?', q2: 'அது எப்படி இருக்கிறது?', q3: 'எங்கே?',
        a: { snake: 'பாம்பு', lizard: 'உடும்பு', pangolin: 'எறும்புத்தின்னி', civet: 'புனுகுப்பூனை', monkey: 'குரங்கு', bat: 'வௌவால்', bird: 'பறவை', turtle: 'ஆமை', other: 'தெரியவில்லை' },
        s: { hurt: 'காயம் அல்லது பலவீனம்', trapped: 'சிக்கிக்கொண்டது', inway: 'வேலை நடக்கும் இடத்தில் உள்ளது', young: 'குட்டி, தனியாக உள்ளது', fine: 'நலமாக உள்ளது, கடந்து செல்கிறது' },
        site: 'தளம் அல்லது திட்டத்தின் பெயர்', loc: 'என் இருப்பிடத்தைச் சேர்', finding: 'இருப்பிடம் தேடப்படுகிறது…', added: 'இருப்பிடம் சேர்க்கப்பட்டது ✓', siteadded: 'தளத்தின் இருப்பிடம் சேர்க்கப்பட்டது ✓', noloc: 'இருப்பிடம் கிடைக்கவில்லை',
        pick: 'என்ன பார்க்கிறீர்கள், அது எப்படி இருக்கிறது என்பதைத் தேர்ந்தெடுங்கள். அடுத்து என்ன செய்வது என்று காட்டப்படும்.',
        fine: '<b>அழைக்கத் தேவையில்லை.</b> அதை விட்டுவிடுங்கள், ஆட்களைத் தள்ளி நிறுத்துங்கள், அது வெளியேற வழி விடுங்கள். உணவு கொடுக்காதீர்கள்.',
        young: '<b>அதைத் தூக்காதீர்கள்.</b> அதன் பெற்றோர் பெரும்பாலும் அருகில் இருக்கும். ஆட்களைத் தள்ளி நிறுத்துங்கள், ACRES-க்கு ஒரு புகைப்படம் அனுப்புங்கள், அவர்கள் முடிவு செய்வார்கள்.',
        stop: '<b>அந்த இடத்தில் வேலையை நிறுத்துங்கள், ஆட்களைத் தள்ளி நிறுத்துங்கள்.</b> தொடாதீர்கள், துரத்தாதீர்கள், மூலையில் மடக்காதீர்கள்.', nopull: 'நீங்களே இழுத்து விடுவிக்க முயலாதீர்கள்.',
        plan: 'உங்கள் தளத்தில் வனவிலங்கு நடைமுறை இருந்தால், முதலில் அதைப் பின்பற்றுங்கள்.', call: 'இப்போதே ACRES-ஐ அழையுங்கள்: 9783 7782', btn: 'பிறகு வாட்ஸ்அப்பில் விவரங்களை அனுப்புங்கள்',
        after: 'பிறகு அரட்டையில் புகைப்படத்தை இணைக்கவும். ACRES மீட்பு உதவி எண் 9783 7782, காலை 7 முதல் இரவு 1 வரை. மற்ற நேரங்களில்: NParks Animal Response Centre, 1800-476-1600.',
        log: 'iNaturalist-இல் பதிவு செய்யுங்கள்', ask: 'அடுத்த ஷிஃப்டிலும் இருக்கிறதா, அல்லது உறுதியில்லையா? வாட்ஸ்அப்பில் ACRES-ஐக் கேளுங்கள்', eng: 'ACRES-க்கு உங்கள் செய்தி ஆங்கிலத்தில் அனுப்பப்படும்.' },
      zh: { title: '工地上发现野生动物？', motto: '停工。退后。通知 ACRES。',
        sub: '三步告诉您该怎么做，然后请拨打 ACRES 救援热线。',
        hot: 'ACRES 野生动物救援热线，每天早上 7 点至凌晨 1 点', q1: '是什么动物？', q2: '它的情况如何？', q3: '在哪里？',
        a: { snake: '蛇', lizard: '巨蜥', pangolin: '穿山甲', civet: '麝香猫', monkey: '猴子', bat: '蝙蝠', bird: '鸟', turtle: '龟', other: '不确定' },
        s: { hurt: '受伤或虚弱', trapped: '被困或卡住', inway: '挡住施工', young: '幼崽，独自一只', fine: '健康，只是路过' },
        site: '工地或项目名称', loc: '添加我的位置', finding: '正在定位…', added: '已添加位置 ✓', siteadded: '已添加工地位置 ✓', noloc: '无法获取位置',
        pick: '请选择您看到的动物和它的情况，我们会告诉您下一步怎么做。',
        fine: '<b>不需要报告。</b>不要打扰它，让大家退后，给它留一条出路。不要喂食。',
        young: '<b>不要把它捡起来。</b>它的父母通常就在附近。让大家退后，拍张照片发给 ACRES，由他们判断。',
        stop: '<b>停止该处的施工，让大家退后。</b>不要触摸、追赶或围堵它。', nopull: '不要自己动手把它拉出来。',
        plan: '如果工地有野生动物应对计划，请先按计划执行。', call: '立即致电 ACRES：9783 7782', btn: '然后通过 WhatsApp 发送详情',
        after: '然后在聊天中附上照片。ACRES 救援热线 9783 7782，每天早上 7 点至凌晨 1 点。其他时间：NParks 动物应对中心，1800-476-1600。',
        log: '在 iNaturalist 上记录这次目击', ask: '下一班还在，或者不确定？在 WhatsApp 上问问 ACRES', eng: '发给 ACRES 的信息将以英文发送。' },
      my: { title: 'လုပ်ငန်းခွင်မှာ တောရိုင်းတိရစ္ဆာန် တွေ့သလား။', motto: 'ရပ်ပါ။ နောက်ဆုတ်ပါ။ ACRES ကို အကြောင်းကြားပါ။',
        sub: 'အဆင့် သုံးဆင့်ဖြင့် ဘာလုပ်ရမည်ကို သိနိုင်ပါသည်။ ထို့နောက် ACRES ကယ်ဆယ်ရေး ဟော့လိုင်းသို့ ဖုန်းဆက်ပါ။',
        hot: 'ACRES တောရိုင်းတိရစ္ဆာန် ကယ်ဆယ်ရေး ဟော့လိုင်း၊ နေ့စဉ် မနက် ၇ နာရီမှ ည ၁ နာရီအထိ', q1: 'ဘာကောင်လဲ။', q2: 'အခြေအနေ ဘယ်လိုလဲ။', q3: 'ဘယ်နေရာလဲ။',
        a: { snake: 'မြွေ', lizard: 'ဖွတ်', pangolin: 'သင်းခွေချပ်', civet: 'ကြောင်ကတိုး', monkey: 'မျောက်', bat: 'လင်းနို့', bird: 'ငှက်', turtle: 'လိပ်', other: 'မသေချာပါ' },
        s: { hurt: 'ဒဏ်ရာရ သို့မဟုတ် အားနည်းနေ', trapped: 'ပိတ်မိ သို့မဟုတ် ညပ်နေ', inway: 'အလုပ်လုပ်မည့်နေရာတွင် ရှိနေ', young: 'အကောင်ငယ်၊ တစ်ကောင်တည်း', fine: 'ကျန်းမာသည်၊ ဖြတ်သွားနေ' },
        site: 'လုပ်ငန်းခွင် သို့မဟုတ် ပရောဂျက်အမည်', loc: 'ကျွန်ုပ်၏တည်နေရာ ထည့်ရန်', finding: 'တည်နေရာ ရှာနေသည်…', added: 'တည်နေရာ ထည့်ပြီး ✓', siteadded: 'လုပ်ငန်းခွင်တည်နေရာ ထည့်ပြီး ✓', noloc: 'တည်နေရာ မရနိုင်ပါ',
        pick: 'ဘာကောင်တွေ့သလဲ၊ အခြေအနေ ဘယ်လိုလဲ ရွေးပါ။ နောက်တစ်ဆင့် ဘာလုပ်ရမလဲ ပြပေးပါမည်။',
        fine: '<b>ဖုန်းခေါ်ရန် မလိုပါ။</b> သူ့ဘာသာ ထားလိုက်ပါ၊ လူများကို ဝေးဝေးနေခိုင်းပါ၊ ထွက်သွားရန် လမ်းဖွင့်ပေးပါ။ အစာ မကျွေးပါနှင့်။',
        young: '<b>မကောက်ယူပါနှင့်။</b> မိဘများ အနီးအနားတွင် ရှိတတ်သည်။ လူများကို ဝေးဝေးနေခိုင်းပြီး ACRES သို့ ဓာတ်ပုံပို့ပါ။ သူတို့ ဆုံးဖြတ်ပါလိမ့်မည်။',
        stop: '<b>ထိုနေရာတွင် အလုပ်ရပ်ပြီး လူများကို ဝေးဝေးနေခိုင်းပါ။</b> မထိပါနှင့်၊ မလိုက်ပါနှင့်၊ ထောင့်မပိတ်ပါနှင့်။', nopull: 'ကိုယ်တိုင် ဆွဲမထုတ်ပါနှင့်။',
        plan: 'သင့်လုပ်ငန်းခွင်တွင် တောရိုင်းတိရစ္ဆာန်ဆိုင်ရာ လုပ်ထုံးလုပ်နည်း ရှိပါက ၎င်းကို ဦးစွာ လိုက်နာပါ။', call: 'ACRES ကို ယခုပင် ဖုန်းခေါ်ပါ - 9783 7782', btn: 'ထို့နောက် WhatsApp ဖြင့် အသေးစိတ် ပို့ပါ',
        after: 'ထို့နောက် ချတ်ထဲတွင် ဓာတ်ပုံ ထည့်ပို့ပါ။ ACRES ကယ်ဆယ်ရေး ဟော့လိုင်း 9783 7782၊ မနက် ၇ နာရီမှ ည ၁ နာရီအထိ။ အခြားအချိန်များတွင် NParks Animal Response Centre, 1800-476-1600။',
        log: 'iNaturalist တွင် မှတ်တမ်းတင်ရန်', ask: 'နောက်အဆိုင်းတွင်လည်း ရှိနေသေးသလား၊ မသေချာဘူးလား။ WhatsApp ဖြင့် ACRES ကို မေးပါ', eng: 'ACRES သို့ သင့်စာကို အင်္ဂလိပ်ဘာသာဖြင့် ပို့ပါမည်။' }
    };
    function T(k) { return (L[lang] && L[lang][k]) || L.en[k]; }
    try { lang = localStorage.getItem('bevLang') || ''; } catch (e) { lang = ''; }
    if (!L[lang]) { var nl = (navigator.language || 'en').slice(0, 2).toLowerCase(); lang = L[nl] ? nl : 'en'; }
    function paint() {
      card.setAttribute('lang', lang);
      $$('[data-t]', card).forEach(function (e) { e.textContent = T(e.dataset.t); });
      $$('#rAnimal button').forEach(function (b) { b.textContent = T('a')[b.dataset.k]; });
      $$('#rState button').forEach(function (b) { b.textContent = T('s')[b.dataset.k]; });
      $('#rSite').placeholder = T('site'); $('#rSite').setAttribute('aria-label', T('site'));
      $('#rLoc').textContent = T(st.ls);
      $$('#rLang button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.l === lang); });
      out();
    }
    $$('#rLang button').forEach(function (b) { b.addEventListener('click', function () { lang = b.dataset.l; try { localStorage.setItem('bevLang', lang); } catch (e) {} paint(); }); });
    function group(id, vk, kk) { $$('#' + id + ' button').forEach(function (b) { b.setAttribute('aria-pressed', false);
      b.addEventListener('click', function () { $$('#' + id + ' button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); st[vk] = b.dataset.v; st[kk] = b.dataset.k; out(); }); }); }
    group('rAnimal', 'a', 'ak'); group('rState', 's', 'sk');
    $('#rSite').addEventListener('input', out);
    $('#rLoc').addEventListener('click', function () { var b = this;
      if (!navigator.geolocation) { st.ls = 'noloc'; b.textContent = T('noloc'); return; }
      st.ls = 'finding'; b.textContent = T('finding');
      navigator.geolocation.getCurrentPosition(function (p) { st.loc = 'https://maps.google.com/?q=' + p.coords.latitude.toFixed(5) + ',' + p.coords.longitude.toFixed(5); st.ls = 'added'; b.textContent = T('added'); b.setAttribute('aria-pressed', true); out(); },
        function () { st.ls = 'noloc'; b.textContent = T('noloc'); }, { enableHighAccuracy: true, timeout: 10000 });
    });
    function wa() {   // always in English: ACRES reads it
      var t = ['Wildlife report from a work site', 'Animal: ' + (st.a || 'not sure'), 'Condition: ' + (st.s || 'not sure'),
        'Site: ' + ($('#rSite').value.trim() || 'not given'), st.loc ? 'Location: ' + st.loc : '', 'Photo: I will attach it next.', '(Sent from the Built Environment Volunteer page)'].filter(Boolean).join('\n');
      return 'https://wa.me/' + HOT + '?text=' + encodeURIComponent(t);
    }
    function out() {
      var o = $('#rOut'), en = lang === 'en', eng = T('eng') ? '<p class="note">' + T('eng') + '</p>' : '',
        note = en ? ((NOTE[st.ak] || '') + (st.sk === 'trapped' ? ' In 2024 ACRES rescued 294 animals from glue traps.' : '')).trim() : '';
      if (!st.sk) { o.innerHTML = '<div class="radv">' + T('pick') + '</div>'; return; }
      if (st.sk === 'fine') {
        o.innerHTML = '<div class="radv ok">' + T('fine') + '</div>' + (note ? '<p class="rnote">' + note + '</p>' : '') +
          '<a class="btn light" href="' + INAT + '" target="_blank" rel="noopener">' + T('log') + ' <span>›</span></a>' +
          '<a class="link" href="' + wa() + '" target="_blank" rel="noopener">' + T('ask') + ' <span>›</span></a>' + eng;
        return;
      }
      var adv = st.sk === 'young' ? T('young') : T('stop') + (st.sk === 'trapped' ? ' ' + T('nopull') : '');
      o.innerHTML = '<div class="radv help">' + adv + ' ' + T('plan') + '</div>' + (note ? '<p class="rnote">' + note + '</p>' : '') +
        (window.bevAfterHours && window.bevAfterHours()
          ? '<a class="btn call" href="tel:18004761600">' + ({ bn: 'এখনই NParks-কে ফোন করুন: 1800-476-1600', ta: 'இப்போதே NParks-ஐ அழையுங்கள்: 1800-476-1600', zh: '立即致电 NParks：1800-476-1600', my: 'NParks ကို ယခုပင် ဖုန်းခေါ်ပါ - 1800-476-1600' }[lang] || 'ACRES is closed until 7am. Call NParks now: 1800-476-1600') + '</a>'
          : '<a class="btn call" href="tel:+6597837782">' + T('call') + '</a>') +
        '<a class="btn wa" href="' + wa() + '" target="_blank" rel="noopener">' + T('btn') + ' <span>›</span></a>' +
        '<p class="note">' + T('after') + '</p>' + eng;
    }
    window.addEventListener('bev:site', function (e) { var ll = String(e.detail).split(','); st.loc = 'https://maps.google.com/?q=' + (+ll[0]).toFixed(5) + ',' + (+ll[1]).toFixed(5);
      var b = $('#rLoc'); st.ls = 'siteadded'; b.textContent = T('siteadded'); b.setAttribute('aria-pressed', true); out(); });
    paint();
  })();

  /* ── the site pledge: its own short form, emailed to ACRES like the volunteer form ── */
  (function () { var pf = $('#pledgeForm'); if (!pf) return;
    var pm = $('#pMsg'), pb = $('#pBtn');
    pf.addEventListener('submit', function (ev) { ev.preventDefault();
      var bad = $$('input[required]', pf).filter(function (x) { return x.type === 'checkbox' ? !x.checked : !x.checkValidity(); })[0];
      if (bad) { bad.focus(); if (bad.reportValidity) bad.reportValidity(); return; }
      if ($('input[name=_honey]', pf).value) return;
      var d = { company: $('#pCompany').value.trim(), name: $('#pName').value.trim(), email: $('#pEmail').value.trim(),
        pledge: $$('input[name=pledge]:checked', pf).map(function (x) { return x.value; }) };
      if (!d.pledge.length) { $$('input[name=pledge]', pf)[0].focus(); return; }
      var text = ['Site pledge for ACRES', 'Company: ' + d.company, 'From: ' + d.name, 'Email: ' + d.email, 'We pledge: ' + d.pledge.join('; '), '(Sent from the Built Environment Volunteer page)'].join('\n');
      $('#pWa').href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text);
      pb.disabled = true; pb.firstChild.textContent = 'Sending ';
      var mock = (location.search.match(/[?&]mock=(ok|fail)/) || [])[1];
      var send = mock ? new Promise(function (res, rej) { setTimeout(mock === 'ok' ? function () { res({ success: 'true' }); } : rej, 500); })
        : fetch(RELAY, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ _subject: 'Site pledge: ' + d.company, _template: 'table', _captcha: 'false', _url: location.href.split('?')[0],
              Company: d.company, Name: d.name, email: d.email, 'Site pledge': d.pledge.join('; '), Consent: 'Agreed to ACRES recording the pledge',
              Source: 'Built Environment Volunteer page, carried by CVC Engineers as agent and advocate (not an ACRES representative; CVC holds no copy)' }) })
            .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
      function done(ok) {
        pm.classList.add('show'); pm.classList.toggle('err', !ok);
        $('#pMsgH').textContent = ok ? 'Pledged. Thank you.' : 'The email did not go through.';
        $('#pMsgP').textContent = ok ? 'ACRES has your pledge. Now put the hotline where your crew will see it.' : 'Nothing was lost. Send the pledge to ACRES on WhatsApp instead; it is already filled in.';
        if (ok) { $$('input,button[type=submit]', pf).forEach(function (x) { x.disabled = true; }); pb.firstChild.textContent = 'Pledged '; }
        else { pb.disabled = false; pb.firstChild.textContent = 'Try again '; }
      }
      send.then(function (j) { done(j && (j.success === true || j.success === 'true')); }).catch(function () { done(false); });
    });
  })();

  /* ── submit: email ACRES, then offer WhatsApp; WhatsApp is also the fallback ── */
  if (!$('#form')) return;
  var form = $('#form'), nameIn = $('#name'), roleIn = $('#role'), msg = $('#msg'), btn = $('#sendBtn');
  function collect() {
    var offers = $$('input[name=offer]:checked', form).map(function (x) { return x.value; });
    return {
      name: nameIn.value.trim(), company: $('#company').value.trim(), role: roleIn.value,
      email: $('#email').value.trim(), mobile: $('#mobile').value.trim(),
      offers: offers, note: $('#note').value.trim()
    };
  }
  function summary(d) {
    return ['Built Environment Volunteer: offer of help for ACRES',
      'Name: ' + d.name, 'Company: ' + d.company, 'Role: ' + d.role,
      'Email: ' + d.email, 'Mobile: ' + d.mobile,
      'Can offer: ' + (d.offers.join('; ') || 'not specified'),
      d.note ? 'Note: ' + d.note : '',
      '(Sent from the Built Environment Volunteer page)'].filter(Boolean).join('\n');
  }
  function show(ok, d) {
    var text = summary(d);
    $('#waBtn').href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text);
    $('#mailBtn').href = 'mailto:' + ACRES_EMAIL + '?subject=' + encodeURIComponent('Built Environment Volunteer: ' + d.name + ', ' + d.role) + '&body=' + encodeURIComponent(text);
    msg.classList.add('show'); msg.classList.toggle('err', !ok);
    $('#msgH').textContent = ok ? 'Thank you. ACRES has your details.' : 'The email did not go through.';
    $('#msgP').textContent = ok
      ? 'Ram Velu at ACRES will follow up. If you would like a faster reply, send the same summary on WhatsApp.'
      : 'Nothing was lost. Send the same summary to ACRES on WhatsApp instead; it is already filled in for you.';
    $('#mailBtn').style.display = ok ? 'none' : '';
    msg.scrollIntoView({ behavior: SHOT ? 'auto' : 'smooth', block: 'center' });
  }
  function validate() {
    var bad = $$('input[required],select[required]', form).filter(function (x) { return x.type === 'checkbox' ? !x.checked : !x.checkValidity(); })[0];
    if (bad) { bad.focus(); if (bad.reportValidity) bad.reportValidity(); return false; }
    return true;
  }
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!validate()) return;
    if ($('input[name=_honey]', form).value) return;            // bots only
    var d = collect();
    btn.disabled = true; btn.firstChild.textContent = 'Sending ';
    var mock = (location.search.match(/[?&]mock=(ok|fail)/) || [])[1];   // ?mock=ok / ?mock=fail: test without sending anything
    var send = mock
      ? new Promise(function (res, rej) { setTimeout(mock === 'ok' ? function () { res({ success: 'true' }); } : rej, 500); })
      : fetch(RELAY, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({
            _subject: 'Built Environment Volunteer: ' + d.name + ' (' + d.role + ')',
            _template: 'table', _captcha: 'false', _url: location.href.split('?')[0],
            Name: d.name, Company: d.company, Role: d.role, email: d.email, Mobile: d.mobile,
            'Can offer': d.offers.join('; ') || 'not specified', Note: d.note || '-',
            Consent: 'Agreed to be contacted by ACRES',
            Source: 'Built Environment Volunteer page, carried by CVC Engineers as agent and advocate (not an ACRES representative; CVC holds no copy)'
          })
        }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    send.then(function (j) {
      var ok = j && (j.success === true || j.success === 'true');
      show(ok, d);
      if (ok) { $$('input,select,textarea,button[type=submit]', form).forEach(function (x) { x.disabled = true; }); btn.firstChild.textContent = 'Sent to ACRES '; }
      else { btn.disabled = false; btn.firstChild.textContent = 'Try the email again '; }
    }).catch(function () {
      show(false, d); btn.disabled = false; btn.firstChild.textContent = 'Try the email again ';
    });
  });
})();


/* Phones: the volunteer form opens one step at a time and folds the rest away. On wider screens the wrappers are invisible
   (display:contents) and the form is the same two-column sheet as before. */
(function () {
  var form = document.getElementById('form'); if (!form) return;
  function box(id) { var el = document.getElementById(id); return el && el.closest('.f'); }
  var first = ['name', 'company', 'role'].map(box), second = ['email', 'mobile'].map(box), msg = document.getElementById('msg');
  var third = [].slice.call(form.children).filter(function (k) { return first.indexOf(k) < 0 && second.indexOf(k) < 0 && k !== msg && !k.classList.contains('hp'); });
  var defs = [['About you', first], ['How to reach you', second], ['What you can offer', third]], steps = [];
  defs.forEach(function (d, i) {
    var st = document.createElement('div'), h = document.createElement('button'), b = document.createElement('div');
    st.className = 'fstep'; b.className = 'fstep-b'; h.type = 'button'; h.className = 'fstep-h'; h.setAttribute('aria-expanded', 'false');
    h.innerHTML = '<i>' + (i + 1) + '</i><b>' + d[0] + '</b><em></em><span aria-hidden="true">+</span>';
    d[1].forEach(function (el) { if (el) b.appendChild(el); });
    if (i < 2) { var n = document.createElement('button'); n.type = 'button'; n.className = 'btn go fstep-next'; n.innerHTML = 'Next <span>›</span>'; b.appendChild(n);
      n.addEventListener('click', function () { if (ok(i, true)) open(i + 1, true); }); }
    st.appendChild(h); st.appendChild(b); form.insertBefore(st, msg);
    h.addEventListener('click', function () { open(st.classList.contains('open') ? -1 : i, false); });
    steps.push({ el: st, h: h, b: b });
  });
  function bad(i) { return [].slice.call(steps[i].b.querySelectorAll('input[required],select[required]')).filter(function (x) { return x.type === 'checkbox' ? !x.checked : !x.checkValidity(); })[0]; }
  function ok(i, say) { var x = bad(i); if (x && say) { x.focus(); if (x.reportValidity) x.reportValidity(); } return !x; }
  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }
  function sums() {
    var n = form.querySelectorAll('input[name=offer]:checked').length;
    var t = [[val('name'), val('company')].filter(Boolean).join(' · '), val('email'), n ? n + ' chosen' : ''];
    steps.forEach(function (s, i) { s.h.querySelector('em').textContent = t[i]; s.el.classList.toggle('done', !bad(i) && !!t[i]); });
  }
  function open(i, scroll) {
    steps.forEach(function (s, k) { var on = k === i; s.el.classList.toggle('open', on); s.h.setAttribute('aria-expanded', on ? 'true' : 'false'); s.h.querySelector('span').textContent = on ? '–' : '+'; });
    sums();
    if (scroll && i >= 0 && matchMedia('(max-width:640px)').matches) steps[i].el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  form.addEventListener('input', sums); form.addEventListener('change', sums);
  /* sending with something missing in a folded step: unfold that step first, so the message has somewhere to point */
  form.addEventListener('submit', function () { for (var i = 0; i < steps.length; i++) if (bad(i)) { open(i, false); break; } }, true);
  open(0, false);
})();


/* Sound. On by default; the button turns it off. Two themes:
   piano and strings on the pages, drums while the Beyond Singapore globe is open (the map adds the class "beyond" to the body).
   Tracks are from Pixabay under its Content License; see assets/audio/SOURCES.md. */
(function () {
  if (document.documentElement.classList.contains('shot') || !window.Audio) return;
  var VOL = 0.45, on = false, tracks = null, timer = null;
  var btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'sndBtn'; btn.className = 'snd'; btn.setAttribute('aria-pressed', 'false');
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6L12.5 19V5L7.6 9.5z" fill="currentColor"/><path class="w" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path class="x" d="M16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg><span>Play music</span>';
  function label() { btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); btn.querySelector('span').textContent = on ? 'Music on' : 'Play music'; }
  function make(src) { var a = new Audio(); a.preload = 'none'; a.loop = true; a.volume = 0; a.src = src; return a; }
  function want() { return document.body.classList.contains('beyond') ? 1 : 0; }
  function mix() {                                   // fade each track towards its target, a step every 60 ms
    clearInterval(timer);
    timer = setInterval(function () {
      var w = want(), busy = false;
      tracks.forEach(function (a, i) {
        var goal = on && i === w ? VOL : 0, v = a.volume, step = 0.03;
        if (goal > 0 && a.paused) { var p = a.play(); if (p && p.catch) p.catch(function () {}); }
        if (Math.abs(v - goal) > step) { a.volume = v + (goal > v ? step : -step); busy = true; }
        else { a.volume = goal; if (!goal && !a.paused) a.pause(); }
      });
      btn.dataset.now = tracks.filter(function (a) { return !a.paused && a.volume > 0; }).map(function (a) { return a.src.split('/').pop(); }).join(',');
      if (!busy) clearInterval(timer);
    }, 60);
  }
  /* each page has its own piece; the globe on the home page keeps its drums */
  var PAGE = { 'why.html': 'warm-guitar', 'volunteer.html': 'energetic-drums', 'heroes.html': 'heartwarming', 'impact.html': 'chill-lofi',
               'give.html': 'corporate-ambient', 'company.html': 'corporate-ambient', 'radar.html': 'warm-guitar', 'duty.html': 'chill-lofi', 'spot.html': 'warm-guitar' };
  /* from mid-November to Boxing Day (Singapore time) the shop pages play a Christmas piece */
  var sgNow = new Date(Date.now() + (new Date().getTimezoneOffset() + 480) * 60000), XMAS = (sgNow.getMonth() === 10 && sgNow.getDate() >= 15) || (sgNow.getMonth() === 11 && sgNow.getDate() <= 26);
  var page = location.pathname.split('/').pop();
  var mine = XMAS && /^(shop|square)\.html$/.test(page) ? 'jazzy-christmas' : PAGE[page] || 'piano-and-strings';
  function ensure() { if (!tracks) tracks = [make('assets/audio/' + mine + '.mp3'), make('assets/audio/jungle-drums.mp3')]; }
  function saved() { try { return localStorage.getItem('bevSound'); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem('bevSound', v); } catch (e) {} }
  function silent() { return !tracks || tracks.every(function (a) { return a.paused; }); }
  btn.addEventListener('click', function () {
    ensure();
    if (on && silent()) { label(); mix(); return; }     // on, but the browser has not let it start yet: this press starts it
    on = !on; save(on ? 'on' : 'off'); label(); mix();
  });
  /* On by default, until the visitor turns it off (remembered on every page, and on later visits). Browsers refuse sound before the
     visitor has touched the page, so when the first try is refused the music starts on their first click, tap or key. */
  function arm() {
    btn.querySelector('span').textContent = 'Tap for music';
    var go = function (e) {
      if (e.target && e.target.closest && e.target.closest('#sndBtn')) return;
      label();
      ['pointerdown', 'keydown', 'touchend'].forEach(function (k) { document.removeEventListener(k, go, true); });
      if (on) mix();
    };
    ['pointerdown', 'keydown', 'touchend'].forEach(function (k) { document.addEventListener(k, go, true); });
  }
  function boot() {
    if (saved() === 'off') return;
    ensure(); on = true; label();
    var p; try { p = tracks[want()].play(); } catch (e) { arm(); return; }
    if (p && p.then) p.then(mix, arm); else mix();
  }
  if (window.MutationObserver) new MutationObserver(function () { if (on && tracks) mix(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', function () { if (!tracks || !on) return; if (document.hidden) tracks.forEach(function (a) { a.pause(); }); else mix(); });
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    if (saved() === 'off') { on = false; label(); if (tracks) mix(); return; }
    ensure(); on = true; label();
    var p; try { p = tracks[want()].play(); } catch (err) { arm(); return; }
    if (p && p.then) p.then(mix, arm); else mix();
  });
  label(); document.body.appendChild(btn); boot();
})();


/* After hours. ACRES' rescue hotline runs 7am to 1am. From 1am to 7am Singapore time the pages put NParks' 24-hour
   Animal Response Centre first, and switch back by themselves at 7am. Nothing is sent anywhere; it only reads the clock. */
(function () {
  var NP = '1800-476-1600', TEL = 'tel:18004761600', kept = [], state = null;
  function sgHour() { try { return +new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Singapore' }).format(new Date()) % 24; } catch (e) { return (new Date().getUTCHours() + 8) % 24; } }
  var force = /[?&]hours=(night|day)/.exec(location.search);
  window.bevAfterHours = function () { if (force) return force[1] === 'night'; var h = sgHour(); return h >= 1 && h < 7; };
  function put(el, html) { if (!el) return; kept.push([el, el.innerHTML, el.getAttribute('href')]); el.innerHTML = html; }
  function apply() {
    var c = window.bevAfterHours(); if (c === state) return; state = c;
    document.body.classList.toggle('after-hours', c);
    if (!c) { kept.forEach(function (k) { k[0].innerHTML = k[1]; if (k[2]) k[0].setAttribute('href', k[2]); }); kept = []; return; }
    var q = function (s) { return document.querySelector(s); };
    put(q('.wm-foot .hot'), 'Found a wild animal in trouble on site? ACRES’ hotline reopens at 7am. <b>Call NParks now: ' + NP + '</b>, 24 hours. <a href="duty.html">Rescue team? Open the duty board ›</a>');
    put(q('.rhot'), '<a href="' + TEL + '">' + NP + '</a><span>NParks Animal Response Centre, 24 hours. ACRES’ hotline reopens at 7am.</span>');
    var f = document.querySelector('footer a[href="tel:+6597837782"]');
    if (f) put(f.parentNode, 'ACRES’ rescue hotline (9783 7782) is closed until 7am. Right now call NParks’ Animal Response Centre: <a href="' + TEL + '">' + NP + '</a>, 24 hours.');
    var b = q('.b4 a[href="tel:+6597837782"]');
    if (b) { put(b, b.innerHTML.replace('Call ACRES.', 'Call NParks until 7am.')); b.setAttribute('href', TEL); }
  }
  apply(); setInterval(apply, 60000);
})();
