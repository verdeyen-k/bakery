const test = require('node:test'), assert = require('node:assert');
const R = require('../rules.js');
const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const simple = { name: 'Dot', base: 'cookie', frosting: 1, tops: [['sprinkles', 0, 0, 0], ['sprinkles', 1, 1, 0]] };
const plain = { name: 'Plain', base: 'cookie', frosting: null, tops: [] };

test('inventing a recipe uses supplies and puts the first one in the case', () => {
  const g = R.create(), had = { ...g.supplies }, r = R.invent(g, simple);
  assert.equal(g.supplies.dough, had.dough - 1); assert.equal(g.supplies.frosting, had.frosting - 1); assert.equal(g.supplies.sprinkles, had.sprinkles - 2); assert.equal(g.case[r.id], 1);
  assert.equal(R.invent(g, { ...plain, base: 'pie' }), null); assert.equal(R.invent(g, { ...plain, tops: [['gem', 0, 0, 0]] }), null);
});
test('every recipe sells for more than its supplies cost', () => {
  const g = R.create();
  Object.keys(R.BASES).forEach(base => [0, 7, 14].forEach(n => { const r = { base, frosting: 0, tops: Array(n).fill(['gem', 0, 0, 0]) }; assert.ok(R.price(g, r) > R.cost(r) * 1.5); }));
});
test('customers only order your recipes, and pay when you serve them', () => {
  const g = R.create(), rng = seeded(5); const r = R.invent(g, plain);
  for (let i = 0; i < 100 && !g.customers.length; i++) R.step(g, 0.2, rng);
  assert.equal(g.customers[0].id, r.id); const before = g.money, s = R.serve(g, 0);
  assert.equal(g.money, before + s.paid + s.tip); assert.equal(R.serve(g, 0), null);
});
test('everybody has donuts, cakes, cinnamon rolls and turnovers, even in older bakeries', () => {
  const g = R.create(); const all = Object.keys(R.BASES).filter(k => !R.BASES[k].unlock); assert.ok(all.includes('turnover')); assert.deepEqual(g.bases, all); g.bases = ['cookie', 'cupcake']; assert.deepEqual(R.load(JSON.stringify(g)).bases, all);
});
test('glaze has to be unlocked, and is used instead of frosting', () => {
  const g = R.create(), shiny = { base: 'donut', frosting: 2, glaze: true, tops: [] }; g.money = 100;
  assert.ok(!R.act(g, 'invent', [shiny])); assert.ok(!R.act(g, 'buy', ['glaze', 1])); assert.ok(R.act(g, 'unlock', ['glaze'])); assert.equal(g.money, 50); assert.ok(R.act(g, 'buy', ['glaze', 1]));
  const had = { ...g.supplies }, r = R.act(g, 'invent', [shiny]); assert.ok(r.glaze); assert.equal(g.supplies.glaze, had.glaze - 1); assert.equal(g.supplies.frosting, had.frosting);
  assert.ok(!R.act(g, 'invent', [{ base: 'donut', frosting: 2, tops: [['glaze', 50, 20, 0, 0]] }]));
});
test('the drive-through is only there if you unlock it, and you can close it', () => {
  const g = R.create(), rng = seeded(8); delete g.drive; delete g.nextCar; R.invent(g, plain); const old = R.load(JSON.stringify(g)); old.money = 300;
  const run = () => { for (let i = 0; i < 400; i++) R.step(old, 0.2, rng); };
  assert.equal(old.drive, 'none'); run(); assert.equal(R.cars(old).length, 0); assert.ok(!R.act(old, 'drive', ['open']));
  const had = old.money; assert.ok(R.act(old, 'drive', ['buy'])); assert.equal(old.money, had - R.DRIVE.cost); assert.ok(!R.act(old, 'drive', ['buy']));
  for (let i = 0; i < 400 && !R.cars(old).length; i++) R.step(old, 0.2, rng);
  const c = R.cars(old)[0]; assert.ok(c.n >= 2); old.case[c.id] = 6; const s = R.act(old, 'serve', [c.face, c.id, c.left]); assert.equal(s.paid, Math.round(R.price(old, old.recipes[0]) * c.n * R.DRIVE.more));
  assert.ok(R.act(old, 'drive', ['closed'])); run(); assert.equal(R.cars(old).length, 0); assert.ok(R.act(old, 'drive', ['open'])); assert.equal(R.load(JSON.stringify(old)).drive, 'open');
});
test('nobody has the same name until every name is used', () => {
  const g = R.create(), rng = seeded(6); g.money = 1e12; g.up.kitchen = R.NAMES.length; while (g.workers.length < R.NAMES.length) R.hire(g, rng) || assert.fail();
  assert.equal(new Set(g.workers.map(w => w.name)).size, R.NAMES.length); assert.equal(new Set(R.NAMES).size, R.NAMES.length); console.log('# names: ' + R.NAMES.length);
});
test('only one worker is the Employee of the Month, and they are faster', () => {
  const g = R.create(), rng = seeded(3); g.money = 1000; R.hire(g, rng); R.hire(g, rng); const slow = R.speed(g.workers[0]);
  assert.ok(R.act(g, 'star', [0])); assert.ok(R.speed(g.workers[0]) > slow * 1.4); assert.ok(!R.act(g, 'star', [0])); assert.ok(!R.act(g, 'star', [5]));
  assert.ok(R.act(g, 'star', [1])); assert.deepEqual(R.load(JSON.stringify(g)).workers.map(w => w.star), [false, true]);
});
test('aliens unlock alien goo and leave some every time', () => {
  const g = R.create(), r = R.invent(g, plain), ufo = { face: 23, id: r.id, n: 1, left: 9, max: 9, car: true }; g.case[r.id] = 9;
  g.customers = [{ ...ufo, car: false }]; assert.ok(!R.serve(g, 0).goo); assert.ok(!g.tops.includes('goo'));
  g.customers = [{ ...ufo }]; assert.equal(R.serve(g, 0).goo, 3); g.customers = [{ ...ufo }]; R.serve(g, 0); assert.equal(g.supplies.goo, 6); g.customers = [{ ...ufo, face: 18, car: false }]; assert.equal(R.serve(g, 0).goo, 1); assert.equal(g.supplies.goo, 7); g.customers = [{ ...ufo, face: 18 }]; assert.ok(!R.serve(g, 0).goo); assert.equal(g.tops.filter(t => t === 'goo').length, 1);
});
test('a shopper can keep up with the most expensive treat', () => {
  const g = R.create(), rng = seeded(7); g.money = 6000; g.bases.push('wedding'); g.tops.push('diamond'); Object.assign(g.supplies, { dough: 10, diamond: 14 });
  const r = R.invent(g, { base: 'wedding', frosting: 0, tops: Array(14).fill(['diamond', 0, 0, 0]) }); assert.ok(r); g.money = 700; R.hire(g, rng); R.setJob(g, 0, 'shop'); g.recipes[0].off = false;
  for (let i = 0; i < 100; i++) R.step(g, 0.2, rng); assert.ok(g.supplies.diamond >= 10, String(g.supplies.diamond)); assert.ok(R.bakeTime(g, r) < 45);
});
test('nobody can buy alien goo, and customers only order goo treats you can make', () => {
  const g = R.create(), rng = seeded(4); g.money = 99999; assert.ok(!R.act(g, 'unlock', ['goo'])); g.tops.push('goo'); assert.ok(!R.act(g, 'buy', ['goo', 1])); assert.equal(g.money, 99999);
  g.supplies.goo = 4; const r = R.invent(g, { base: 'cookie', frosting: null, tops: [['goo', 50, 50, 0], ['goo', 40, 40, 0]] }); assert.ok(r); g.up.sign = 8;
  R.hire(g, rng); R.setJob(g, 0, 'shop'); let most = 0; for (let i = 0; i < 1500; i++) { R.step(g, 0.2, rng); g.customers.forEach(c => { most = Math.max(most, c.n); }); }
  assert.ok(most >= 1 && most <= 2, String(most)); assert.equal(g.supplies.goo, 2); g.supplies.goo = 0; g.case = {}; g.customers = []; for (let i = 0; i < 500; i++) R.step(g, 0.2, rng); assert.equal(g.customers.length, 0); assert.equal(g.supplies.goo, 0);
});
test('the Alien Attractor brings more aliens and UFOs, even to old bakeries', () => {
  const seen = level => { const g = R.create(), rng = seeded(9); R.invent(g, plain); delete g.up.alien; const old = R.load(JSON.stringify(g)); assert.equal(old.up.alien, 0); old.drive = 'open'; old.money = 1e12; for (let i = 0; i < level; i++) assert.ok(R.act(old, 'upgrade', ['alien']));
    const n = { all: 0, line: 0, ufo: 0 }; for (let i = 0; i < 40000; i++) { R.step(old, 0.2, rng); old.customers.forEach(c => { n.all++; if (c.car ? c.face % 12 === 11 : c.face === 18) n[c.car ? 'ufo' : 'line']++; }); old.customers = []; } console.log(`# level ${level}: ${n.line} aliens, ${n.ufo} UFOs, out of ${n.all}`); return n; };
  const a = seen(0), b = seen(5), c = seen(30); assert.ok(b.line > a.line * 2 && b.ufo > a.ufo * 1.5); assert.ok(c.line + c.ufo > b.line + b.ufo && c.line + c.ufo < c.all * 0.75);
});
test('workers fall asleep and wake up, Dumpling most of all, but never the star', () => {
  const g = R.create(), rng = seeded(11); g.money = 1e9; g.up.kitchen = 9; for (let i = 0; i < 9; i++) R.hire(g, rng); g.workers.forEach((w, i) => { w.name = i === 1 ? 'Dumpling' : 'W' + i; w.job = 'serve'; }); R.act(g, 'star', [0]);
  const naps = Array(9).fill(0); let most = 0; for (let i = 0; i < 60000; i++) { R.step(g, 0.2, rng).forEach(n => { if (n.type === 'nap') naps[n.i]++; }); most = Math.max(most, R.asleep(g)); }
  console.log('# naps in 200 minutes: ' + naps.join(' ')); assert.equal(naps[0], 0); assert.ok(naps[1] > Math.max(...naps.slice(2))); assert.ok(naps.slice(2).every(n => n > 0)); assert.equal(most, 2);
  g.workers.forEach(w => { w.nap = 0; }); assert.ok(!R.act(g, 'wake', [2])); g.workers[2].nap = 20; assert.ok(R.act(g, 'wake', [2])); assert.equal(R.asleep(g), 0); assert.equal(g.woken, 1); assert.ok(!R.act(g, 'wake', [99]));
});
test('customers wait long enough for fancy orders', () => {
  const g = R.create(), cake = { base: 'wedding', frosting: 0, glaze: true, tops: Array(14).fill(['goo', 0, 0, 0]) };
  assert.equal(R.patience(g, plain, 1), 50); assert.ok(R.patience(g, cake, 3) > 3 * R.bakeTime(g, cake)); console.log('# 3 goo cakes: ' + Math.round(R.patience(g, cake, 3)) + ' seconds');
});
test('trophies come once, and old bakeries get the ones they earned', () => {
  const g = R.create(); R.invent(g, plain); delete g.trophies; delete g.ufos; delete g.woken; Object.assign(g, { day: 156, time: 155.5 * 60, sold: 1200, money: 9000 }); g.up.alien = 15;
  const old = R.load(JSON.stringify(g)), n = R.step(old, 0.2, seeded(1)).filter(n => n.type === 'trophy'); assert.equal(n.length, 1); ['day100', 'sold1000', 'richer'].forEach(k => assert.ok(old.trophies.includes(k), k)); assert.ok(!old.trophies.includes('ufo'));
  assert.ok(!R.step(old, 0.2, seeded(1)).some(n => n.type === 'trophy')); old.customers = [{ face: 23, id: 1, n: 1, left: 9, max: 9, car: true }]; old.case[1] = 3; R.serve(old, 0); assert.deepEqual(R.step(old, 0.2, seeded(1)).find(n => n.type === 'trophy').won, ['alien', 'ufo']); assert.equal(Object.keys(R.TROPHIES).length, 22);
});
test('a worker can have the job of waking up the others', () => {
  const g = R.create(), rng = seeded(12); g.money = 1e9; g.up.kitchen = 16; for (let i = 0; i < 18; i++) R.hire(g, rng); g.workers.forEach(w => { w.job = 'serve'; }); assert.ok(R.act(g, 'job', [0, 'wake']));
  let naps = 0; const run = () => { let s = 0; naps = 0; for (let i = 0; i < 30000; i++) { R.step(g, 0.2, rng).forEach(n => { if (n.type === 'nap' && n.i === 0) naps++; }); s += R.asleep(g) * 0.2; } return Math.round(s); };
  const helped = run(); assert.ok(naps > 0); R.act(g, 'job', [0, 'serve']); const alone = run(); console.log(`# seconds asleep in 100 minutes: ${helped} with a waker, ${alone} without`); assert.ok(helped * 2 < alone);
  g.workers.forEach(w => { w.nap = 0; }); g.workers[3].nap = 20; R.act(g, 'job', [0, 'wake']); for (let i = 0; i < 20; i++) R.step(g, 0.2, () => 0.99); assert.equal(R.asleep(g), 0);
});
test('everybody has bananas, even in older bakeries', () => {
  assert.ok(R.create().tops.includes('banana'));
  const old = R.create(); old.tops = ['sprinkles', 'chips', 'goo']; old.money = 50; const g = R.load(JSON.stringify(old));
  assert.deepEqual(g.tops, ['sprinkles', 'chips', 'goo', 'banana']);
  const r = { base: 'cake', frosting: 2, tops: Array(5).fill(['banana', 50, 50, 0, 0]), name: 'Banana' };
  assert.ok(!R.act(g, 'unlock', ['banana']) && R.act(g, 'buy', ['banana', 1]) && g.supplies.banana === 10 && g.money === 40);
  assert.ok(R.act(g, 'invent', [r])); assert.equal(R.load(JSON.stringify(g)).tops.filter(k => k === 'banana').length, 1);
});
test('selling 5 gold leaves is a Merry Christmas', () => {
  const g = R.create(); g.tops.push('gold'); g.supplies.gold = 9; R.invent(g, { base: 'cookie', frosting: null, tops: [['gold', 50, 50, 0], ['gold', 40, 40, 0]] }); delete g.leaves; const old = R.load(JSON.stringify(g)), rng = () => 0.99;
  const sell = n => { old.case[1] = n; old.customers = [{ face: 1, id: 1, n, left: 9, max: 9 }]; assert.ok(R.serve(old, 0)); R.step(old, 0.01, rng); }; sell(2); assert.equal(old.leaves, 4); assert.ok(!old.trophies.includes('xmas')); sell(1); assert.ok(old.trophies.includes('xmas'));
});
test('every trophy wins a statue of your first treat, even if you deleted the recipe', () => {
  const g = R.create(), rng = () => 0.99; R.invent(g, { ...plain, name: 'Number One' }); R.invent(g, { ...plain, base: 'donut' }); R.forget(g, 1); assert.equal(g.first.name, 'Number One'); assert.equal(g.first.base, 'cookie');
  g.trophies = Object.keys(R.TROPHIES).filter(k => k !== 'day365'); assert.ok(!R.step(g, 0.1, rng).some(n => n.type === 'statue')); g.trophies.push('day365'); assert.ok(R.step(g, 0.1, rng).some(n => n.type === 'statue')); assert.ok(!R.step(g, 0.1, rng).some(n => n.type === 'statue'));
  const kept = R.load(JSON.stringify(g)); assert.ok(kept.statue); assert.equal(kept.first.name, 'Number One'); delete g.first; delete g.statue; assert.equal(R.load(JSON.stringify(g)).first.base, 'donut');
});
test('delivery is only there if you unlock it, and the scooter brings back the money', () => {
  const g = R.create(), rng = seeded(21); R.invent(g, plain); delete g.delivery; delete g.orders; delete g.scooter; const old = R.load(JSON.stringify(g)); old.money = 600;
  for (let i = 0; i < 500; i++) R.step(old, 0.2, rng); assert.equal(old.orders.length, 0); assert.ok(!R.act(old, 'delivery', ['open'])); old.money = 600; assert.ok(R.act(old, 'delivery', ['buy'])); assert.equal(old.money, 100); assert.ok(!R.act(old, 'delivery', ['buy']));
  for (let i = 0; i < 300 && !old.orders.length; i++) R.step(old, 0.2, rng); const o = old.orders[0]; assert.ok(o.n >= 2 && o.n <= 5); old.case[1] = 0; assert.ok(!R.act(old, 'send', [o.place, o.id, o.left]));
  old.orders = [{ ...o, place: 7, n: 3 }, { ...o, place: 0 }]; old.customers = []; old.nextCustomer = 1e9; old.nextOrder = 1e9; old.case[1] = 8; old.delivery = 'closed'; const had = old.money, sold = old.sold, trip = R.act(old, 'send', [7, 1, o.left]); assert.ok(trip); assert.equal(old.case[1], 5); assert.equal(old.money, had);
  assert.ok(!R.act(old, 'send', [0, 1, o.left])); R.forget(old, 1); assert.equal(old.orders.length, 0); R.invent(old, plain); old.day = 99; const news = []; for (let i = 0; i < 145; i++) news.push(...R.step(old, 0.2, rng)); assert.equal(old.scooters.length, 0);
  assert.equal(news.find(n => n.type === 'home').goo, 3); assert.equal(old.supplies.goo, 3); assert.equal(old.money, had + Math.round(R.price(old, plain) * 3 * R.DELIVERY.more)); assert.equal(old.sold, sold + 3);
});
test('workers deliver too, and nothing is lost when one leaves', () => {
  const g = R.create(), rng = seeded(5); g.money = 5000; R.invent(g, plain); R.hire(g, rng); assert.ok(!R.act(g, 'job', [0, 'deliver'])); R.act(g, 'delivery', ['buy']); assert.ok(R.act(g, 'job', [0, 'deliver']));
  let done = 0, away = 0; for (let i = 0; i < 6000; i++) { g.case[1] = 8; g.money = Math.max(g.money, 100); const was = g.workers[0].order; R.step(g, 0.2, rng).forEach(n => { if (n.type === 'home' && n.w) done++; }); if (g.workers[0].order) { away++; assert.ok(!(g.workers[0].nap > 0)); } }
  assert.ok(done > 10 && away > 100, done + ' ' + away); g.workers[0].order = { place: 0, id: 1, n: 3, pay: 9, leaves: 0 }; g.case[1] = 1; R.act(g, 'fire', [0]); assert.equal(g.case[1], 4);
});
test('you can buy more scooters, and a trip from an older bakery still comes home', () => {
  const g = R.create(), rng = () => 0.99, o = { place: 0, id: 1, n: 2, left: 99, max: 99 }; R.invent(g, plain); g.money = 5000; assert.ok(!R.act(g, 'upgrade', ['scooter'])); R.act(g, 'delivery', ['buy']); g.nextOrder = 1e9; g.case[1] = 9;
  const send = () => { g.orders = [{ ...o }]; return !!R.act(g, 'send', [0, 1, 99]); }; assert.ok(send()); assert.ok(!send()); assert.ok(R.act(g, 'upgrade', ['scooter'])); assert.ok(R.act(g, 'upgrade', ['scooter'])); assert.ok(send()); assert.ok(send()); assert.ok(!send()); assert.equal(g.scooters.length, 3);
  g.customers = []; g.nextCustomer = 1e9; const had = g.sold; for (let i = 0; i < 60; i++) R.step(g, 0.2, rng); assert.equal(g.scooters.length, 0); assert.equal(g.sold, had + 6);
  const before = JSON.parse(JSON.stringify(g)); delete before.scooters; delete before.up.scooter; before.scooter = { place: 0, id: 1, n: 2, pay: 50, leaves: 0, t: 0.5 }; const old = R.load(JSON.stringify(before)), cash = old.money; assert.equal(old.scooters.length, 1); assert.equal(old.up.scooter, 0); for (let i = 0; i < 40; i++) R.step(old, 0.2, rng); assert.equal(old.money, cash + 50); assert.equal(old.scooters.length, 0);
});
test('more shops run by themselves with their own workers', () => {
  const old = R.create(); delete old.shops; old.money = 1e6; old.up.fancy = 8; const g = R.load(JSON.stringify(old)); assert.deepEqual(g.shops, {});
  Object.assign(g.supplies, { dough: 99, frosting: 99, goo: 99, chips: 99, gem: 99 }); g.tops.push('goo', 'gem');
  const plain = R.invent(g, { base: 'cookie', frosting: 0, tops: [] }), choc = R.invent(g, { base: 'cookie', frosting: 1, tops: [] }), goo = R.invent(g, { base: 'cake', frosting: 0, tops: [['goo', 50, 50, 0, 0]] }), rich = R.invent(g, { base: 'cake', frosting: 0, tops: Array(9).fill(['gem', 50, 50, 0, 0]) });
  assert.ok(!R.act(g, 'shophire', ['beach']) && !R.act(g, 'shopsell', ['beach', plain.id]) && !R.act(g, 'openshop', ['nowhere']) && !R.act(g, 'openshop', ['toString']));
  const worth = R.worth(g); ['beach', 'castle', 'volcano', 'moon'].forEach(k => assert.ok(R.act(g, 'openshop', [k]))); assert.equal(g.money, 200000); assert.ok(!R.act(g, 'openshop', ['beach']));
  assert.ok(R.act(g, 'shophire', ['beach']) && R.act(g, 'shophire', ['beach']) && !R.act(g, 'shophire', ['beach'])); assert.ok(R.act(g, 'shopgrow', ['beach']) && R.act(g, 'shophire', ['beach']));
  assert.equal(R.worth(g), worth); assert.equal(g.workers.length, 0); assert.equal(new Set(g.shops.beach.staff.map(w => w.name)).size, 3);
  assert.equal(R.shopDay(g, 'beach').n, 0); assert.ok(!R.act(g, 'shopsell', ['beach', goo.id]) && !R.act(g, 'shopsell', ['beach', 999]) && R.act(g, 'shopsell', ['beach', rich.id]) && R.act(g, 'shopsell', ['moon', goo.id]) && R.act(g, 'shophire', ['moon']));
  const per = (k, id) => { g.shops[k].staff = [{ name: 'A', face: 0, level: 5, done: 0 }]; R.act(g, 'shopsell', [k, id]); const d = R.shopDay(g, k); return (d.money + 16) / d.n; };
  assert.ok(per('volcano', choc.id) > per('volcano', plain.id) * 1.8); assert.ok(per('castle', rich.id) > R.price(g, rich) * 1.2);
  const had = g.supplies.goo, due = ['beach', 'castle', 'volcano', 'moon'].reduce((s, k) => s + R.shopDay(g, k).money, 0), money = g.money; g.customers = []; g.nextCustomer = 999; g.time = g.day * R.DAY - 0.1;
  const news = R.step(g, 0.2, seeded(5)); assert.equal(g.money, money + due); assert.equal(g.supplies.goo, had + 5); assert.ok(news.some(n => n.type === 'shops' && n.money === due)); assert.ok(g.sold > 0);
  assert.deepEqual(R.load(JSON.stringify(g)).shops, g.shops); R.forget(g, rich.id); assert.equal(g.shops.beach.id, null); assert.equal(R.shopDay(g, 'beach').money, 0);
});
test('the farm shop pays double for fruit, and older chains can open it too', () => {
  const g = R.create(); Object.assign(g, { money: 1e6, statue: true, trophies: Object.keys(R.TROPHIES) }); Object.assign(g.supplies, { banana: 9 }); assert.ok(R.act(g, 'openshop', ['beach']));
  const fruit = R.invent(g, { base: 'cookie', frosting: 0, tops: [['banana', 50, 50, 0, 0]] }), plain = R.invent(g, { base: 'cookie', frosting: 0, tops: [['chips', 50, 50, 0, 0]] }), old = R.load(JSON.stringify(g));
  assert.ok(old.shops.beach && old.statue && R.act(old, 'openshop', ['farm'])); assert.equal(old.money, g.money - 50000); old.shops.farm.staff = Array.from({ length: 9 }, () => ({ name: 'A', face: 0, level: 10, done: 0 }));
  const each = r => { R.act(old, 'shopsell', ['farm', r.id]); const d = R.shopDay(old, 'farm'); return (d.money + 9 * 26) / d.n; }; assert.ok(Math.abs(each(fruit) - (2 * R.price(old, fruit) - R.cost(fruit))) < 0.1); assert.ok(Math.abs(each(plain) - (R.price(old, plain) - R.cost(plain))) < 0.1);
});
test('the version number is the same everywhere', () => {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), v = read('version.txt').trim(), html = read('index.html');
  assert.ok(html.includes(`const VERSION = '${v}'`)); assert.equal(html.split(`.js?v=${v}"`).length - 1, 4);
});
test('nobody comes when there is nothing on the menu', () => { const g = R.create(); for (let i = 0; i < 300; i++) R.step(g, 0.2, seeded(3)); assert.equal(g.customers.length, 0); });
test('workers remake recipes, get paid each day, and stop when there is no money', () => {
  const g = R.create(), rng = seeded(9); g.money = 60; const r = R.invent(g, plain); const w = R.hire(g, rng);
  assert.equal(g.money, 30); R.setJob(g, 0, r.id); g.recipes[0].off = true;   // no customers
  const paid = [];
  for (let i = 0; i < 305; i++) R.step(g, 0.2, rng).forEach(n => { if (n.type === 'payday') paid.push(n.paid); });
  assert.ok(g.case[r.id] >= 3); assert.equal(paid.length, 1); assert.equal(paid[0], R.wage(w)); assert.equal(g.money, 30 - paid[0]);
  g.money = 0; let news = []; for (let i = 0; i < 300; i++) news = news.concat(R.step(g, 0.2, rng));
  assert.ok(news.some(n => n.type === 'strike')); assert.ok(g.workers[0].strike); g.money = 50; assert.ok(R.settle(g, 0)); assert.ok(!g.workers[0].strike);
});
test('you can never get totally stuck', () => {
  const g = R.create(), r = R.invent(g, simple); g.money = 0; g.supplies = {}; g.case = {};
  assert.ok(R.step(g, 0.1, seeded(1)).some(n => n.type === 'gift')); assert.ok(R.has(g, r));
});
test('forgetting a recipe cleans up everything', () => {
  const g = R.create(), rng = seeded(2); g.money = 500; const r = R.invent(g, plain); R.hire(g, rng); R.setJob(g, 0, r.id); R.bake(g, r.id);
  for (let i = 0; i < 40; i++) R.step(g, 0.2, rng);
  R.forget(g, r.id); assert.equal(g.workers[0].job, 'rest'); for (let i = 0; i < 100; i++) R.step(g, 0.2, rng);
});
test('saving and loading', () => { const g = R.create(); R.invent(g, simple); assert.deepEqual(R.load(JSON.stringify(g)), g); assert.equal(R.load('nope'), null); assert.equal(R.load('{}'), null); });

test('friends can help, but bad messages and throwing things away do nothing', () => {
  const g = R.create(), rng = seeded(4); g.ovens.f1 = { queue: [], bake: null }; const r = R.act(g, 'invent', [{ ...simple, name: 'typed words' }], 'f1');
  assert.equal(r.name, ''); assert.ok(R.act(g, 'bake', [r.id], 'f1')); for (let i = 0; i < 60; i++) R.step(g, 0.2, rng); assert.ok(g.case[r.id] >= 2);
  const before = JSON.stringify(g);
  [['forget', [r.id]], ['fire', [0]], ['constructor', []], ['buy', ['toString', 1]], ['buy', ['dough', -5]], ['buy', ['gem', 1]], ['unlock', ['dough']], ['job', [7, 'rest']], ['upgrade', ['__proto__']], ['invent', [{ base: 'cookie', tops: [['chips', 'x', 1, 1]] }]], ['invent', [null]], ['serve', []], ['bake', [99]], ['nope', 3]]
    .forEach(([w, a]) => assert.ok(!R.act(g, w, a, 'f1'), w)); assert.equal(JSON.stringify(g), before);
});

// A pretend player who bakes, serves, shops, hires and upgrades
function play(minutes, seed) {
  const g = R.create(), rng = seeded(seed), log = []; R.invent(g, simple); R.invent(g, { name: 'Choc', base: 'cupcake', frosting: 2, tops: [['chips', 0, 0, 0], ['chips', 0, 0, 0], ['sprinkles', 0, 0, 0]] });
  for (let t = 0; t < minutes * 60 * 5; t++) {
    R.step(g, 0.2, rng);
    if (t % 10 === 0) { const k = g.customers.findIndex(c => R.canServe(g, c)); if (k >= 0) R.serve(g, k); }
    if (t % 15 === 0) {
      if (g.ovens.me.queue.length < 2 && !R.caseFull(g)) R.bake(g, g.recipes.slice().sort((a, b) => (g.case[a.id] || 0) - (g.case[b.id] || 0))[0].id);
      ['dough', 'frosting', 'sprinkles', 'chips'].forEach(k => { if (g.supplies[k] < 8 + 3 * g.workers.length) R.buy(g, k, 1); });
      const spare = g.money - 25 - R.wages(g);
      if (g.workers.length < R.maxWorkers(g) && spare > R.hireCost(g)) { R.hire(g, rng); const i = g.workers.length - 1; R.setJob(g, i, i === 1 ? 'serve' : i === 3 ? 'shop' : g.recipes[i % 2].id); }
      const u = Object.keys(R.UPGRADES).sort((a, b) => R.upCost(g, a) - R.upCost(g, b))[0]; if (spare > R.upCost(g, u) * 1.3) R.upgrade(g, u);
    }
    if (t % 1500 === 1499) log.push(`${Math.round((t + 1) / 300)}min $${g.money} workers ${g.workers.length} up ${Object.values(g.up).join('/')} sold ${g.sold} sad ${g.sad}`);
  }
  return { g, log };
}
test('a normal player keeps growing', () => {
  for (const seed of [11, 12, 13]) { const { g, log } = play(40, seed); if (process.env.SHOW) console.log(log.join('\n')); assert.ok(g.workers.length >= 3, log.join(' | ')); assert.ok(g.sold > 300, String(g.sold)); assert.ok(Object.values(g.up).reduce((a, b) => a + b) >= 10); }
});
