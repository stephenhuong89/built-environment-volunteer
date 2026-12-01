/* Built Different (sitewear.html): the station explorer and the gate check. Everything shown is an example programme for
   a concept; no session, yard or booking exists. Nothing is stored. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var tabs = $('#swTabs'); if (!tabs) return;
  var ST = [
    { n: 'Hammer and tyre', img: 'gym-hammer.jpg', alt: 'a man in a hard hat, safety glasses, vest and gloves swings a sledgehammer onto a tractor tyre while a worker counts his swings', cap: 'Coach has fifteen years of formwork. He is counting, and he does not round up.', line: 'Fifty swings a side. Coach counts. Coach does not round up.',
      spec: [['Copies', 'Striking formwork loose after a pour'], ['Trains', 'Shoulders, core, grip'], ['Load', 'A 4 kg sledgehammer and a tractor tyre'], ['Rounds', '50 swings a side'], ['Coached by', 'A formwork carpenter'], ['Site rule', 'Safety glasses on, and nobody inside the swing']] },
    { n: 'Sandbag carry', img: 'gym-carry.jpg', alt: 'a woman in a hard hat, vest, gloves and boots carries a sandbag on her shoulder beside a worker who points the way; three more workers carry cement bags behind', cap: 'Coach says one more lap.', line: 'Twenty kilos, one lap of the yard. Their cement bags weigh more than double.',
      spec: [['Copies', 'Carrying cement to the mixer'], ['Trains', 'Legs, back, lungs'], ['Load', 'A 20 kg sandbag'], ['Rounds', '4 laps of 40 metres'], ['Coached by', 'A general worker'], ['Site rule', 'Lift with the legs. Coach checks the lift before you move']] },
    { n: 'Rebar walk', img: 'gym-look2.jpg', alt: 'a woman in a hard hat, vest, gloves and boots walks with a bundle of steel bars in each hand while a worker behind her watches her grip', cap: 'Thirty metres. No putting down.', line: 'A bundle in each hand, thirty metres, no putting down.',
      spec: [['Copies', 'Carrying bar from the stack to the fixers'], ['Trains', 'Grip, forearms, shoulders'], ['Load', 'Two bundles of short bar, 10 kg each'], ['Rounds', '3 walks of 30 metres'], ['Coached by', 'A rebar fixer'], ['Site rule', 'Gloves stay on: bar is rough, and sharp at the ends']] },
    { n: 'Wheelbarrow sprint', img: 'gym-look1.jpg', alt: 'a man in a hard hat, vest, gloves and boots sprints with a wheelbarrow of sand while a worker runs beside him with a stopwatch', cap: 'Eyes on the ground. Coach has the stopwatch.', line: 'Loaded, across the yard, against the clock.',
      spec: [['Copies', 'Moving sand and stone across a slab'], ['Trains', 'Legs, core, balance'], ['Load', '40 kg of sand'], ['Rounds', '3 sprints of 30 metres, timed'], ['Coached by', 'A concreter'], ['Site rule', 'Load low, path clear, one barrow on the run at a time']] },
    { n: 'Plank press', img: 'gym-look3.jpg', alt: 'a man in a hard hat and vest presses a timber plank overhead while two workers stand either side ready to catch it', cap: 'Two spotters. One plank. No mirror.', line: 'One plank, overhead, eight times. Then again.',
      spec: [['Copies', 'Passing planks up to the scaffolders'], ['Trains', 'Shoulders, arms, core'], ['Load', 'One timber plank, about 15 kg'], ['Rounds', '3 sets of 8'], ['Coached by', 'A scaffolder'], ['Site rule', 'Two spotters, always']] }
  ];
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function show(i) { var s = ST[i]; Array.prototype.forEach.call(tabs.children, function (b, k) { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    $('#swImg').src = 'assets/img/' + s.img; $('#swImg').alt = 'Illustration: ' + s.alt; $('#swCap').textContent = s.cap; $('#swNo').textContent = '0' + (i + 1); $('#swName').textContent = s.n; $('#swLine').textContent = s.line;
    $('#swSpec').innerHTML = s.spec.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join(''); }
  tabs.innerHTML = ST.map(function (s, i) { return '<button type="button" role="tab" aria-selected="false"><i>0' + (i + 1) + '</i>' + s.n + '</button>'; }).join('');
  Array.prototype.forEach.call(tabs.children, function (b, i) { b.addEventListener('click', function () { show(i); }); });
  show(0);

  /* the gate check: tick everything and the gate opens */
  var gate = $('#swGate'); if (!gate) return;
  var items = gate.querySelectorAll('.sw-chk');
  function count() { var n = gate.querySelectorAll('.sw-chk[aria-pressed=true]').length, all = items.length; $('#swGateBar').style.width = (n / all * 100) + '%'; gate.classList.toggle('sw-open', n === all);
    $('#swGateSay').textContent = n === all ? 'All ' + all + '. Gate open. Coach is waiting.' : n + ' of ' + all + '. Gate closed.'; }
  Array.prototype.forEach.call(items, function (b) { b.addEventListener('click', function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); count(); }); });
  count();
})();
