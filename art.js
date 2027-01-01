// Draws the treats and toppings. Everything is drawn in a 100 x 100 square.
(function (root) {
  'use strict';
  const LINE = '#4a2c2a';
  const COLORS = [['Pink', '#ff8fc0'], ['Chocolate', '#7a4528'], ['Vanilla', '#fff3d6'], ['Blue', '#6cc4f5'], ['Mint', '#8fe3bb'], ['Purple', '#b58cf0'], ['Yellow', '#ffdf5e'], ['Red', '#f0544f'], ['Orange', '#ffa548'], ['Green', '#7cc94f']];
  const SPRINKLE = ['#ff5b8d', '#ffd23f', '#4fc3f7', '#7ed957', '#b07bf5', '#ffffff'];

  function blob(p, cx, cy, r, bumps, wob) {   // a wobbly circle, for frosting
    for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2, q = r + Math.sin(a * bumps) * wob; p[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
    p.closePath();
  }
  const make = fn => { const p = new Path2D(); fn(p); return p; };
  // body: the baked part. ice: the frosting. on: where toppings can go
  const SHAPES = {
    cookie: { body: make(p => blob(p, 50, 50, 42, 11, 0.8)), ice: make(p => blob(p, 50, 50, 34, 8, 1.6)) },
    donut: { body: make(p => { p.arc(50, 50, 43, 0, 7); p.closePath(); p.moveTo(64, 50); p.arc(50, 50, 14, 0, 7); }), ice: make(p => { blob(p, 50, 50, 37, 9, 2); p.moveTo(69, 50); p.arc(50, 50, 19, 0, 7); }) },
    cupcake: {
      body: make(p => { p.moveTo(22, 58); p.quadraticCurveTo(14, 40, 32, 34); p.quadraticCurveTo(50, 20, 68, 34); p.quadraticCurveTo(86, 40, 78, 58); p.closePath(); }),
      ice: make(p => { p.moveTo(20, 62); p.bezierCurveTo(6, 58, 10, 44, 22, 44); p.bezierCurveTo(14, 34, 24, 28, 32, 28); p.bezierCurveTo(30, 16, 44, 14, 50, 6); p.bezierCurveTo(56, 14, 70, 16, 68, 28); p.bezierCurveTo(76, 28, 86, 34, 78, 44); p.bezierCurveTo(90, 44, 94, 58, 80, 62); p.closePath(); })
    },
  };
  // Cakes are made of layers: [x, y, width, height]
  const LAYERS = { cake: [[26, 20, 48, 32], [10, 50, 80, 40]], wedding: [[38, 13, 24, 19], [28, 31, 44, 19], [18, 49, 64, 20], [8, 68, 84, 22]] };
  Object.keys(LAYERS).forEach(k => { const all = make(p => LAYERS[k].forEach(l => p.rect(...l))); SHAPES[k] = { body: all, ice: all }; });


  // Cinnamon roll: a spiral of dough. The end of the dough sticks out a little on the side.
  const curl = (p, from, to, turns, cx, cy) => { for (let i = 0; i <= 120; i++) { const t = i / 120, a = t * turns * Math.PI * 2, r = from + (to - from) * t; p[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); } };
  SHAPES.roll = { body: make(p => { for (let i = 0; i <= 80; i++) { const t = i / 80, a = t * Math.PI * 2, r = 38 + 6 * t; p[i ? 'lineTo' : 'moveTo'](50 + Math.cos(a) * r, 50 + Math.sin(a) * r); } p.quadraticCurveTo(96, 44, 88, 50); p.closePath(); }), ice: make(p => blob(p, 50, 50, 32, 7, 2.6)), glaze: make(p => blob(p, 50, 50, 36, 6, 1.6)), curl: make(p => curl(p, 2, 38, 3, 50, 50)) };

  // Turnover: a square of pastry folded into a puffy triangle. The two slanted sides are squashed shut with a fork.
  const fold = (p, top, side, low) => { p.moveTo(50 - 6, top + 4); p.quadraticCurveTo(50, top - 3, 56, top + 4); p.quadraticCurveTo(78, top + 22, 100 - side, low - 9); p.quadraticCurveTo(103 - side, low, 92 - side, low); p.quadraticCurveTo(50, low + 7, side + 8, low); p.quadraticCurveTo(side - 3, low, side, low - 9); p.quadraticCurveTo(22, top + 22, 44, top + 4); p.closePath(); };
  SHAPES.turnover = {
    body: make(p => fold(p, 15, 4, 80)), ice: make(p => { p.moveTo(50, 33); p.bezierCurveTo(60, 32, 62, 43, 69, 49); p.bezierCurveTo(78, 53, 84, 66, 78, 72); p.bezierCurveTo(70, 79, 62, 73, 50, 77); p.bezierCurveTo(38, 73, 30, 79, 22, 72); p.bezierCurveTo(16, 66, 22, 53, 31, 49); p.bezierCurveTo(38, 43, 40, 32, 50, 33); p.closePath(); }),
    fork: make(p => { for (let i = 0; i < 8; i++) { const t = 0.1 + i * 0.115, x = 44 - 37 * t - 2 * Math.sin(t * Math.PI), y = 21 + 50 * t; for (const m of [1, -1]) { const at = v => 50 + (v - 50) * m; p.moveTo(at(x + 1.5), y + 1); p.lineTo(at(x + 7), y + 5); } } })
  };

  // Glaze is smooth and drips down the sides.
  const drip = (p, x0, x1, y, drops) => { const w = (x1 - x0) / drops.length; p.lineTo(x1, y); drops.forEach((d, i) => { const x = x1 - i * w; p.bezierCurveTo(x, y + d * 1.3, x - w, y + d * 1.3, x - w, y); }); };
  SHAPES.cookie.glaze = make(p => blob(p, 50, 50, 38, 5, 1.5));
  SHAPES.donut.glaze = make(p => { blob(p, 50, 50, 39.5, 6, 1.8); p.moveTo(67, 50); p.arc(50, 50, 17, 0, 7); });
  SHAPES.cupcake.glaze = make(p => { p.moveTo(20, 46); p.quadraticCurveTo(20, 37, 32, 34); p.quadraticCurveTo(50, 20, 68, 34); p.quadraticCurveTo(80, 37, 80, 46); drip(p, 20, 80, 46, [7, 12, 6, 10, 8]); p.closePath(); });
  SHAPES.turnover.glaze = make(p => { p.moveTo(50, 26); p.quadraticCurveTo(70, 42, 84, 64); drip(p, 16, 84, 66, [10, 16, 8, 14, 9]); p.quadraticCurveTo(30, 42, 50, 26); p.closePath(); });
  SHAPES.cake.glaze = make(p => { p.moveTo(26, 20); p.lineTo(74, 20); drip(p, 26, 74, 28, [9, 15, 8, 13]); p.closePath(); p.moveTo(10, 50); p.lineTo(90, 50); drip(p, 10, 90, 59, [12, 20, 10, 17, 22, 11]); p.closePath(); });
  SHAPES.wedding.glaze = make(p => LAYERS.wedding.forEach(([x, y, w], i) => { p.moveTo(x, y); p.lineTo(x + w, y); drip(p, x, x + w, y + 5, [[6, 9, 5], [8, 5, 10, 6], [6, 11, 7, 9, 5], [10, 6, 12, 8, 13, 7]][i]); p.closePath(); }));

  const TOPS = {
    glaze(c) { c.fillStyle = '#ff9fd0'; c.strokeStyle = LINE; c.lineWidth = 1; c.beginPath(); c.moveTo(-9, -4); c.quadraticCurveTo(0, -10, 9, -4); c.bezierCurveTo(9, 4, 5, 4, 5, 0); c.bezierCurveTo(5, 11, 0, 11, 0, 1); c.bezierCurveTo(0, 6, -4, 6, -4, 0); c.bezierCurveTo(-4, 8, -9, 8, -9, -4); c.fill(); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6, -4.5); c.quadraticCurveTo(-2, -7, 2, -6.5); c.stroke(); },
    sprinkles(c, seed, color) { for (let i = 0; i < 6; i++) { const a = seed + i * 137.5, d = 2 + (i * 53 % 7); c.save(); c.rotate(a * Math.PI / 180); c.translate(d, 0); c.rotate(a * 2.3); c.lineCap = 'round'; c.strokeStyle = LINE; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-1.6, 0); c.lineTo(1.6, 0); c.stroke(); c.strokeStyle = color ? COLORS[color - 1][1] : SPRINKLE[(seed + i) % 6]; c.lineWidth = 2.2; c.stroke(); c.restore(); } },
    chips(c) { c.fillStyle = '#4b2513'; c.beginPath(); c.moveTo(0, -5); c.quadraticCurveTo(2, -1, 5, 3); c.quadraticCurveTo(0, 7, -5, 3); c.quadraticCurveTo(-2, -1, 0, -5); c.fill(); c.fillStyle = '#8a5436'; c.beginPath(); c.arc(-1.5, 1, 1.1, 0, 7); c.fill(); },
    cherry(c) { c.strokeStyle = '#3f8f2e'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -4); c.quadraticCurveTo(1, -11, 6, -13); c.stroke(); c.fillStyle = '#e0142f'; c.strokeStyle = LINE; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 6, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#ffb3bd'; c.beginPath(); c.arc(-2, -2, 1.5, 0, 7); c.fill(); },
    berry(c) { c.fillStyle = '#f0344a'; c.strokeStyle = LINE; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-11, 1, -8, -6, 0, -5); c.bezierCurveTo(8, -6, 11, 1, 0, 9); c.fill(); c.stroke(); c.fillStyle = '#ffe08a'; [[-3, -1], [3, -1], [0, 2], [-2, 4.5], [2, 4.5]].forEach(([x, y]) => c.fillRect(x - .5, y - .8, 1, 1.6)); c.fillStyle = '#4caf50'; c.beginPath(); c.moveTo(-6, -7); c.lineTo(0, -3); c.lineTo(6, -7); c.lineTo(1.5, -6); c.lineTo(0, -10); c.lineTo(-1.5, -6); c.fill(); },
    banana(c) { c.fillStyle = '#ffe135'; c.strokeStyle = LINE; c.lineWidth = 1; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-8.5, -4.5); c.quadraticCurveTo(-5, 9, 8.5, 2.5); c.lineTo(8, .2); c.quadraticCurveTo(-1, 2.5, -6, -6); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#d9a400'; c.beginPath(); c.moveTo(-6, -2.5); c.quadraticCurveTo(-2, 5, 6, 2.4); c.stroke(); c.fillStyle = '#6b3f12'; [[-7.3, -5.4], [8.3, 1.4]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 1.5, 0, 7); c.fill(); }); },
    cream(c) { c.fillStyle = '#fff'; c.strokeStyle = '#b9a7a0'; c.lineWidth = 1; [[0, 4, 8, 4], [0, 0, 6, 3.6], [0, -4, 3.6, 3]].forEach(([x, y, w, h]) => { c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill(); c.stroke(); }); c.beginPath(); c.moveTo(-2, -6); c.quadraticCurveTo(0, -12, 2, -11); c.lineTo(2.5, -6); c.fill(); },
    mallow(c) { c.fillStyle = '#ffd9e8'; c.strokeStyle = LINE; c.lineWidth = 1; c.beginPath(); c.roundRect(-5, -4.5, 10, 10, 3); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, -3.6, 5, 2.3, 0, 0, 7); c.fill(); c.stroke(); },
    star(c) { c.fillStyle = '#ffd21f'; c.strokeStyle = LINE; c.lineWidth = 1; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 3.4 : 7.5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); },
    candle(c) { c.fillStyle = '#7ecbff'; c.strokeStyle = LINE; c.lineWidth = 1; c.beginPath(); c.rect(-2.2, -9, 4.4, 14); c.fill(); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1.4; [-5, -1, 3].forEach(y => { c.beginPath(); c.moveTo(-2, y + 1.5); c.lineTo(2, y - 1.5); c.stroke(); }); c.fillStyle = '#ff9d1f'; c.beginPath(); c.moveTo(0, -18); c.quadraticCurveTo(5, -11, 0, -9.5); c.quadraticCurveTo(-5, -11, 0, -18); c.fill(); c.fillStyle = '#ffe66b'; c.beginPath(); c.arc(0, -11.5, 1.4, 0, 7); c.fill(); },
    gem(c) { c.fillStyle = '#5ff0e0'; c.strokeStyle = LINE; c.lineWidth = 1; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-7, -2); c.lineTo(-4, -6); c.lineTo(4, -6); c.lineTo(7, -2); c.lineTo(0, 7); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(-7, -2); c.lineTo(7, -2); c.moveTo(-2.5, -2); c.lineTo(0, 6); c.lineTo(2.5, -2); c.stroke(); },
    gold(c) { c.fillStyle = '#f5b800'; c.strokeStyle = '#8a5a00'; c.lineWidth = 1; c.lineJoin = 'round'; c.beginPath(); [[-7, -2], [-3, -6], [1, -4], [5, -7], [8, -1], [4, 2], [6, 6], [0, 5], [-4, 7], [-5, 2]].forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff2a8'; c.beginPath(); [[-4, -1], [-2, -4], [2, -2], [0, 2]].forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); },
    diamond(c, seed) { for (let i = 0; i < 5; i++) { const a = (seed + i * 137.5) * Math.PI / 180, d = i ? 5.5 : 0; c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.rotate(a); c.fillStyle = i % 2 ? '#ffffff' : '#bdf3ff'; c.strokeStyle = '#33688f'; c.lineWidth = 0.9; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -3.4); c.lineTo(2.5, 0); c.lineTo(0, 3.4); c.lineTo(-2.5, 0); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-2.5, 0); c.lineTo(2.5, 0); c.stroke(); c.restore(); } },
    goo(c) { c.fillStyle = 'rgba(120,255,60,.35)'; c.beginPath(); c.arc(0, 1, 10, 0, 7); c.fill(); c.fillStyle = '#6fe32b'; c.strokeStyle = '#24600c'; c.lineWidth = 1; c.beginPath(); c.moveTo(-7, 0); c.bezierCurveTo(-7, -8, 7, -8, 7, 0); c.bezierCurveTo(7, 7, 4, 7, 4, 3); c.bezierCurveTo(4, 11, -1, 11, -1, 4); c.bezierCurveTo(-1, 8, -7, 8, -7, 0); c.fill(); c.stroke(); c.fillStyle = '#111'; [-2.8, 2.8].forEach(x => { c.beginPath(); c.ellipse(x, -1.5, 1.4, 2.1, x > 0 ? 0.4 : -0.4, 0, 7); c.fill(); }); },
    dough(c) { c.fillStyle = '#f3d6a2'; c.strokeStyle = LINE; c.lineWidth = 1; c.beginPath(); c.ellipse(0, 1, 9, 6.5, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-4, -1); c.quadraticCurveTo(0, -3.5, 3, 0); c.stroke(); },
    frosting(c) { c.fillStyle = '#ff8fc0'; c.strokeStyle = LINE; c.lineWidth = 1; [[0, 5, 8.5, 3.6], [0, 0, 6.2, 3.4], [0, -4.5, 3.6, 3]].forEach(([x, y, w, h]) => { c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill(); c.stroke(); }); }
  };
  const TURNS = { chips: 1, star: 1, gem: 1, mallow: 1, banana: 1 };

  function top(c, [kind, x, y, turn, color], big) { c.save(); c.translate(x, y); if (big) c.scale(big, big); if (TURNS[kind]) c.rotate((turn % 60 - 30) * Math.PI / 180); TOPS[kind](c, turn, color); c.restore(); }
  function treat(c, r) {
    const s = SHAPES[r.base], ice = r.frosting == null ? null : COLORS[r.frosting][1], layers = LAYERS[r.base], cake = !!layers;
    c.lineJoin = 'round'; c.strokeStyle = LINE; c.lineWidth = 2.4;
    if (cake) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(50, 90, 48, 6, 0, 0, 7); c.fill(); c.stroke(); }
    if (r.base === 'cupcake') {
      c.fillStyle = '#e8b06a'; c.fill(s.body); c.stroke(s.body);
      c.fillStyle = '#58c4c0'; c.beginPath(); c.moveTo(18, 56); c.lineTo(82, 56); c.lineTo(73, 95); c.lineTo(27, 95); c.closePath(); c.fill(); c.stroke(); c.lineWidth = 1.2; [30, 40, 50, 60, 70].forEach(x => { c.beginPath(); c.moveTo(x, 58); c.lineTo(50 + (x - 50) * 0.75, 94); c.stroke(); }); c.lineWidth = 2.4;
    } else { c.fillStyle = cake ? '#edbd78' : '#dda05b'; c.fill(s.body, 'evenodd'); c.stroke(s.body); if (r.base === 'cookie' && !ice) { c.fillStyle = 'rgba(120,70,30,.35)'; [[34, 36], [62, 30], [70, 58], [42, 66], [52, 48], [28, 56]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); }); } }
    if (r.base === 'roll') { c.save(); c.lineCap = 'round'; c.strokeStyle = '#8a4a1f'; c.lineWidth = 4.5; c.stroke(s.curl); c.strokeStyle = '#b8692f'; c.lineWidth = 1.6; c.stroke(s.curl); c.restore(); }
    if (r.base === 'turnover') { c.save(); c.lineCap = 'round'; c.strokeStyle = '#a5672c'; c.lineWidth = 2; c.stroke(s.fork); if (!ice) { c.lineWidth = 3; [[40, 52], [50, 50], [60, 52]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x, y); c.lineTo(50 + (x - 50) * 1.25, y + 13); c.stroke(); }); } c.restore(); }
    if (cake && !ice) { c.fillStyle = '#c98b48'; layers.forEach(([x, y, w, h]) => c.fillRect(x + 1, y + h * 0.43, w - 2, h * 0.13)); }
    if (ice && r.glaze) {
      c.save(); c.globalAlpha = 0.86; c.fillStyle = ice; c.fill(s.glaze, 'evenodd'); c.restore(); c.lineWidth = 1.4; c.stroke(s.glaze);
      c.save(); c.clip(s.glaze, 'evenodd'); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineCap = 'round'; c.lineWidth = 4;   // extra shiny
      const shine = { cookie: [[50, 50, 30, 3.5, 4.5], [50, 50, 30, 4.75, 4.9]], donut: [[50, 50, 32, 3.4, 4.5], [50, 50, 32, 4.75, 4.9], [50, 50, 32, 0.5, 1]], roll: [[50, 50, 30, 3.5, 4.4], [50, 50, 30, 4.65, 4.8]], cupcake: [[50, 58, 27, 3.9, 4.7], [50, 58, 27, 4.95, 5.05]], turnover: [[92, 92, 72, 3.5, 3.82], [92, 92, 72, 3.92, 3.97]] }[r.base];
      if (r.base === 'roll') { c.save(); c.globalAlpha = 0.35; c.strokeStyle = '#6b3512'; c.lineWidth = 3; c.stroke(s.curl); c.restore(); }   // the swirl shows through
      if (shine) shine.forEach(a => { c.beginPath(); c.arc(...a); c.stroke(); }); else layers.flatMap(([x, y, w]) => [[x + 5, y + 4, x + w * 0.42], [x + w * 0.52, y + 4, x + w * 0.57]]).forEach(([x, y, x2]) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y); c.stroke(); });
      c.restore();
    } else if (ice) {
      c.fillStyle = ice; c.fill(s.ice, 'evenodd'); c.lineWidth = 1.8; c.stroke(s.ice);
      c.save(); c.clip(s.ice, 'evenodd'); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath();
      if (r.base === 'roll') { c.save(); c.globalAlpha = 0.3; c.strokeStyle = '#6b3512'; c.lineWidth = 2.6; c.stroke(s.curl); c.restore(); c.arc(50, 50, 26, 3.5, 4.4); }
      else if (r.base === 'cookie') c.arc(50, 50, 27, 3.5, 4.5); else if (r.base === 'donut') c.arc(50, 50, 31, 3.5, 4.6); else if (r.base === 'turnover') c.arc(92, 96, 72, 3.45, 3.85);
      else if (r.base === 'cupcake') { c.moveTo(24, 50); c.quadraticCurveTo(50, 58, 74, 48); c.moveTo(35, 33); c.quadraticCurveTo(50, 39, 64, 32); }
      c.stroke();
      if (cake) { c.fillStyle = 'rgba(255,255,255,.45)'; layers.map(([x, y, w]) => [x, y, w / 8]).forEach(([x, y, n]) => { for (let i = 0; i < n; i++) { c.beginPath(); c.arc(x + 4 + i * 8, y, 5 + (i % 3) * 1.4, 0, 7); c.fill(); } }); }
      c.restore();
    }
    if (r.base === 'wedding') { c.fillStyle = '#ff4f7b'; c.strokeStyle = LINE; c.lineWidth = 1.2; [[46.5, 7], [53.5, 7]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x, y + 5); c.bezierCurveTo(x - 7, y, x - 3.5, y - 5, x, y - 1.5); c.bezierCurveTo(x + 3.5, y - 5, x + 7, y, x, y + 5); c.fill(); c.stroke(); }); }   // two hearts on top
    r.tops.forEach(t => top(c, t));
  }
  const tester = document.createElement('canvas').getContext('2d');
  // Can a topping go here?
  const fits = (r, x, y) => { const s = SHAPES[r.base]; return tester.isPointInPath(s.body, x, y, 'evenodd') || (r.frosting != null && tester.isPointInPath(r.glaze ? s.glaze : s.ice, x, y, 'evenodd')); };

  const kept = new Map();   // finished pictures, so they're only drawn once
  function picture(key, draw) {
    if (!kept.has(key)) {
      if (kept.size > 300) kept.clear();
      const cv = document.createElement('canvas'); cv.width = cv.height = 160; const c = cv.getContext('2d'); c.scale(1.6, 1.6); draw(c); kept.set(key, cv.toDataURL());
    }
    const i = new Image(); i.src = kept.get(key); i.alt = ''; i.draggable = false; return i;
  }
  root.Art = {
    COLORS, treat, fits,
    treatPic: r => picture(JSON.stringify([r.base, r.frosting, r.glaze, r.tops]), c => treat(c, r)),
    sprinklePic: color => picture('sprinkles' + color, c => top(c, ['sprinkles', 50, 52, 30, color], 4)),
    supplyPic: k => picture(k, c => top(c, [k, 50, k === 'candle' ? 66 : k === 'cherry' ? 60 : 52, 30], 4))
  };
})(this);
