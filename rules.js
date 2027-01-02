// How The Bakery works: supplies, recipes, customers, workers and money. No drawing in here.
(function (root) {
  'use strict';
  const DAY = 60;   // seconds in a bakery day. Workers get paid at the end
  // price is for a pack of 10. unlock is what it costs to start selling it (0: you have it from the start)
  const SUPPLIES = {
    dough: { name: 'Dough', price: 10, unlock: 0 }, frosting: { name: 'Frosting', price: 8, unlock: 0 }, sprinkles: { name: 'Sprinkles', price: 5, unlock: 0, top: true },
    glaze: { name: 'Glaze', price: 9, unlock: 50, top: true, coat: true },   // goes on instead of frosting
    chips: { name: 'Chocolate chips', price: 7, unlock: 0, top: true }, cherry: { name: 'Cherries', price: 11, unlock: 25, top: true }, berry: { name: 'Strawberries', price: 13, unlock: 45, top: true }, banana: { name: 'Bananas', price: 10, unlock: 0, top: true },
    cream: { name: 'Whipped cream', price: 12, unlock: 60, top: true }, mallow: { name: 'Marshmallows', price: 9, unlock: 80, top: true }, star: { name: 'Candy stars', price: 16, unlock: 120, top: true },
    candle: { name: 'Candles', price: 14, unlock: 160, top: true }, gem: { name: 'Sugar gems', price: 30, unlock: 400, top: true },
    gold: { name: 'Gold leaf', price: 60, unlock: 1000, top: true }, diamond: { name: 'Diamond sprinkles', price: 100, unlock: 2500, top: true }, goo: { name: 'Alien goo', price: 150, top: true, alien: true }   // nobody can buy goo, only aliens have it. The price is just how much it's worth
  };
  const BASES = { cookie: { name: 'Cookie', dough: 1, frosting: 1, unlock: 0 }, cupcake: { name: 'Cupcake', dough: 1, frosting: 1, unlock: 0 }, donut: { name: 'Donut', dough: 1, frosting: 1, unlock: 0 }, cake: { name: 'Cake', dough: 4, frosting: 3, unlock: 0 }, roll: { name: 'Cinnamon Roll', dough: 2, frosting: 1, unlock: 0 }, turnover: { name: 'Turnover', dough: 2, frosting: 1, unlock: 0 }, wedding: { name: 'Wedding Cake', dough: 10, frosting: 8, unlock: 800 } };
  const UPGRADES = {
    sign: { name: 'Bigger sign', about: 'More customers come', cost: 40, grow: 1.6 }, case: { name: 'Bigger display case', about: 'Holds 6 more treats', cost: 30, grow: 1.45 },
    oven: { name: 'Faster ovens', about: 'Everybody bakes faster', cost: 45, grow: 1.65 }, kitchen: { name: 'Bigger kitchen', about: 'Room for 1 more worker', cost: 80, grow: 1.6 },
    line: { name: 'Longer line', about: '1 more customer can wait', cost: 35, grow: 1.6 }, fancy: { name: 'Fancier shop', about: 'Everything sells for more', cost: 70, grow: 1.75 },
    alien: { name: 'Alien Attractor', about: 'More aliens and UFOs come', cost: 250, grow: 1.5 },
    scooter: { name: 'Another scooter', about: 'Send more deliveries at once, and more people call', cost: 300, grow: 1.6 }
  };
  const DRIVE = { cost: 200, more: 1.25 };   // the drive-through: what it costs, and how much more cars pay
  const DELIVERY = { cost: 500, more: 1.5, orders: 3, goo: 3 };   // delivery: what it costs, how much more people pay, how many orders can wait, and the goo you get from the moon
  // Where orders come from: [name, picture, seconds to go there and back]
  const PLACES = [['a house', '🏠', 10], ['the school', '🏫', 12], ['the beach', '🏖️', 14], ['the farm', '🚜', 14], ['the circus', '🎪', 16], ['a castle', '🏰', 18], ['a volcano', '🌋', 22], ['the moon', '🌙', 28]], MOON = 7;
  // More shops in other places. They run by themselves and send you money every day. size: how much each worker there sells
  const SHOPS = {
    beach: { name: 'Beach Shop', pic: '🏖️', about: 'Lots of hungry swimmers', cost: 25000, size: 0.25 },
    farm: { name: 'Farm Shop', pic: '🚜', about: 'Treats with cherries, strawberries or bananas sell for double', cost: 50000, size: 0.3, more: (g, r) => ['cherry', 'berry', 'banana'].some(k => needs(r)[k]) ? 2 : 1 },
    castle: { name: 'Castle Shop', pic: '🏰', about: 'Treats that cost $100 or more sell for 50% extra', cost: 75000, size: 0.35, more: (g, r) => price(g, r) >= 100 ? 1.5 : 1 },
    volcano: { name: 'Volcano Shop', pic: '🌋', about: 'Chocolate treats sell for double', cost: 200000, size: 0.5, more: (g, r) => r.frosting === 1 || needs(r).chips ? 2 : 1 },
    moon: { name: 'Moon Shop', pic: '🌙', about: 'Brings you alien goo every day, and it can sell goo treats', cost: 500000, size: 1, goo: 4 }
  };
  const MAX_TOPS = 14, MAX_RECIPES = 30, QUEUE = 5;
  const NAMES = ['Biscuit', 'Waffles', 'Pickle', 'Noodle', 'Crumbs', 'Butters', 'Muffin', 'Pretzel', 'Sprout', 'Bagel', 'Pudding', 'Tofu', 'Nacho', 'Mochi', 'Peanut', 'Dumpling', 'Churro', 'Turnip', 'Gravy', 'Beans',
    'Pancake', 'Meatball', 'Cupcake', 'Jellybean', 'Ravioli', 'Toast', 'Burrito', 'Popcorn', 'Spaghetti', 'Crouton', 'Taco', 'Potato', 'Cheddar', 'Ketchup', 'Mustard', 'Olive', 'Pepper', 'Ginger', 'Radish', 'Marshmallow', 'Fudge', 'Brownie', 'Truffle', 'Coconut', 'Kiwi', 'Mango', 'Wonton', 'Tater', 'Nugget', 'Sausage', 'Omelette', 'Sir Crumpet', 'Captain Crunchy', 'Granny Smith', 'Doctor Donut', 'Big Cheese', 'Professor Pie', 'Lady Marmalade', 'Soggy Cereal', 'Extra Sauce'];
  const OOPS = ['put the frosting on the bottom', 'baked an oven mitt', 'sneezed on it', 'dropped it, and a pigeon ate it', 'used salt instead of sugar', 'ate it', 'fell asleep on it', 'sat on it', 'put it in the washing machine', 'tried to juggle it'];
  const FACES = 24;

  function create() {
    return { v: 1, money: 40, time: 0, day: 1, sold: 0, supplies: { dough: 20, frosting: 20, sprinkles: 25, chips: 10 }, bases: ['cookie', 'cupcake', 'donut', 'cake', 'roll', 'turnover'], tops: ['sprinkles', 'chips', 'banana'],
      recipes: [], nextId: 1, case: {}, ovens: { me: { queue: [], bake: null } }, customers: [], nextCustomer: 4, workers: [], hired: 0, up: { sign: 0, case: 0, oven: 0, kitchen: 0, line: 0, fancy: 0, alien: 0, scooter: 0 }, sad: 0,
      drive: 'none', nextCar: 5, trophies: [], ufos: 0, woken: 0, leaves: 0, first: null, statue: false,
      delivery: 'none', orders: [], nextOrder: 4, scooters: [], shops: {} };   // drive: 'none' (not unlocked), 'open' or 'closed'
  }

  // ---------- Recipes ----------
  // A recipe is { id, name, base, frosting: colour or null, glaze: true if the colour is glaze and not frosting, tops: [[kind, x, y, turn, sprinkle colour]], off }
  function needs(r) {
    const n = { dough: BASES[r.base].dough };
    if (r.frosting != null) n[r.glaze ? 'glaze' : 'frosting'] = BASES[r.base].frosting;
    r.tops.forEach(([k]) => { n[k] = (n[k] || 0) + 1; });
    return n;
  }
  const cost = r => Object.entries(needs(r)).reduce((s, [k, n]) => s + SUPPLIES[k].price / 10 * n, 0);
  const price = (g, r) => Math.round((cost(r) * 2.1 + 2.5) * Math.pow(1.15, g.up.fancy));
  // Fancier treats take longer, but the super expensive ones don't take forever.
  const bakeTime = (g, r) => (4 + Math.min(40, cost(r)) * 0.45 + Math.max(0, cost(r) - 40) * 0.08) / Math.pow(1.12, g.up.oven);
  const has = (g, r) => Object.entries(needs(r)).every(([k, n]) => (g.supplies[k] || 0) >= n);
  const missing = (g, r) => Object.entries(needs(r)).filter(([k, n]) => (g.supplies[k] || 0) < n).map(([k]) => k);
  const recipe = (g, id) => g.recipes.find(r => r.id === id);
  const menu = g => g.recipes.filter(r => !r.off);
  const use = (g, r) => Object.entries(needs(r)).forEach(([k, n]) => { g.supplies[k] -= n; });

  const room = g => 8 + g.up.case * 6;
  const inCase = g => Object.values(g.case).reduce((a, b) => a + b, 0);
  const baking = g => Object.values(g.ovens).filter(o => o.bake).length + g.workers.filter(w => w.making).length;
  const caseFull = g => inCase(g) + baking(g) >= room(g);

  // Make up a new recipe. You bake the first one yourself, so it needs the supplies.
  const copy = r => JSON.parse(JSON.stringify({ name: r.name, base: r.base, frosting: r.frosting, glaze: !!r.glaze, tops: r.tops }));   // for the statue, so it stays even if you delete the recipe
  function invent(g, r) {
    if (g.recipes.length >= MAX_RECIPES || !g.bases.includes(r.base) || r.tops.length > MAX_TOPS || r.tops.some(t => !g.tops.includes(t[0]) || SUPPLIES[t[0]].coat) || (r.glaze && !g.tops.includes('glaze')) || !has(g, r)) return null;
    const made = { id: g.nextId++, name: (r.name || '').trim().slice(0, 20), base: r.base, frosting: r.frosting, glaze: !!r.glaze, tops: r.tops, off: false };
    use(g, made); g.recipes.push(made); g.case[made.id] = 1; if (!g.first) g.first = copy(made);
    return made;
  }
  function forget(g, id) {
    g.recipes = g.recipes.filter(r => r.id !== id); delete g.case[id]; 
    Object.values(g.ovens).forEach(o => { o.queue = o.queue.filter(q => q !== id); if (o.bake && o.bake.id === id) o.bake = null; });
    g.customers = g.customers.filter(c => c.id !== id); g.orders = g.orders.filter(o => o.id !== id);
    g.workers.forEach(w => { if (w.making === id) w.making = null; if (w.job === id) w.job = 'rest'; }); Object.values(g.shops).forEach(s => { if (s.id === id) s.id = null; });
  }
  // Every player has their own oven. The bakery's owner is 'me', and friends use their online number.
  function bake(g, id, who) { const o = g.ovens[who || 'me']; if (!o || !recipe(g, id) || o.queue.length >= QUEUE) return false; o.queue.push(id); return true; }

  // ---------- Money ----------
  function pay(g, n) { if (g.money < n) return false; g.money -= n; return true; }
  const buy = (g, k, packs) => { if (SUPPLIES[k].alien || (SUPPLIES[k].top && !g.tops.includes(k))) return false; if (!pay(g, SUPPLIES[k].price * packs)) return false; g.supplies[k] = (g.supplies[k] || 0) + 10 * packs; return true; };
  function unlock(g, k) {
    const base = BASES[k], list = base ? g.bases : g.tops;
    if (!base && SUPPLIES[k].alien) return false;
    if (list.includes(k) || !pay(g, (base || SUPPLIES[k]).unlock)) return false;
    list.push(k); if (!base) g.supplies[k] = (g.supplies[k] || 0) + 5;   // a few to try
    return true;
  }
  const upCost = (g, k) => Math.round(UPGRADES[k].cost * Math.pow(UPGRADES[k].grow, g.up[k]));
  function upgrade(g, k) { if (!pay(g, upCost(g, k))) return false; g.up[k]++; return true; }

  // ---------- Workers ----------
  // job: 'rest', 'serve', 'shop', 'wake' (wakes up the others), 'deliver' or the number of a recipe to keep making
  const maxWorkers = g => 2 + g.up.kitchen, hireCost = g => Math.round(30 * Math.pow(1.35, g.workers.length));
  const wage = w => 6 + 2 * w.level, wages = g => g.workers.reduce((s, w) => s + wage(w), 0);
  const STAR = 1.5;   // how much faster the Employee of the Month works
  const speed = w => (0.7 + 0.1 * w.level) * (w.star ? STAR : 1), oops = w => Math.max(0.02, 0.14 - 0.02 * w.level);
  // Workers fall asleep sometimes. Tap them to wake them up, or they wake up by themselves. Dumpling is the sleepiest, and the Employee of the Month never sleeps. Even the worker who wakes up the others falls asleep sometimes!
  const NAP = 25, sleepy = w => w.star || w.job === 'rest' ? 0 : (w.name === 'Dumpling' ? 4 : 1) / 500;   // the chance each second
  const asleep = g => g.workers.filter(w => w.nap > 0).length, maxAsleep = g => 1 + Math.floor(g.workers.length / 8);
  function wake(g, i) { const w = g.workers[i]; if (!(w.nap > 0)) return false; w.nap = 0; g.woken++; return w; }
  function newWorker(g, rng) {   // nobody in any of your shops has the same name, until every name is used
    const taken = g.workers.concat(...Object.values(g.shops).map(s => s.staff)).map(w => w.name), free = NAMES.filter(n => !taken.includes(n)), pool = free.length ? free : NAMES;
    return { name: pool[Math.floor((rng || Math.random)() * pool.length)], face: Math.floor((rng || Math.random)() * 8), level: 1, done: 0 };
  }
  function hire(g, rng) {
    if (g.workers.length >= maxWorkers(g) || !pay(g, hireCost(g))) return null;
    const w = { ...newWorker(g, rng), job: 'rest', making: null, t: 0, strike: false };
    g.hired++; g.workers.push(w); return w;
  }
  function fire(g, i) { const o = g.workers[i].order; if (o && recipe(g, o.id)) g.case[o.id] = (g.case[o.id] || 0) + o.n; g.workers.splice(i, 1); }   // a treat they were delivering comes back
  function setJob(g, i, job) { const w = g.workers[i]; w.job = job; if (!w.making && !w.order) w.t = 0; }
  const toLevel = w => 6 * w.level * w.level;   // jobs done to reach the next level
  function practice(w) { w.done++; if (w.level < 10 && w.done >= toLevel(w)) { w.level++; w.done = 0; return true; } return false; }

  // ---------- More shops ----------
  // g.shops: { beach: { level, id: the recipe it sells or null, staff: workers hired for that shop, spent } }
  const shopRoom = s => 1 + s.level, shopHire = (g, k) => Math.round(SHOPS[k].cost * 0.02 * Math.pow(1.35, g.shops[k].staff.length)), shopGrow = (g, k) => Math.round(SHOPS[k].cost * 0.3 * Math.pow(1.6, g.shops[k].level - 1));
  const canSell = (k, r) => !!SHOPS[k].goo || !needs(r).goo;   // only the moon has enough goo
  // What a shop sells in a day, and the money that's left after its supplies and its workers' pay.
  function shopDay(g, k) {
    const s = g.shops[k], r = s && recipe(g, s.id); if (!r || !s.staff.length) return { n: 0, money: 0 };
    const n = Math.max(1, Math.round(DAY * SHOPS[k].size * s.staff.reduce((a, w) => a + speed(w), 0) / bakeTime(g, r)));
    return { n, money: Math.max(0, Math.round(n * (price(g, r) * (SHOPS[k].more ? SHOPS[k].more(g, r) : 1) - cost(r)) - s.staff.reduce((a, w) => a + wage(w), 0))) };
  }
  function openShop(g, k) { if (g.shops[k] || !pay(g, SHOPS[k].cost)) return false; g.shops[k] = { level: 1, id: null, staff: [], spent: SHOPS[k].cost }; return true; }
  function shopPay(g, tell) {
    let money = 0, goo = 0;
    Object.keys(SHOPS).forEach(k => {
      const s = g.shops[k], d = shopDay(g, k); if (!d.n) return;
      money += d.money; g.sold += d.n; g.leaves += (needs(recipe(g, s.id)).gold || 0) * d.n; if (SHOPS[k].goo) goo += SHOPS[k].goo + s.staff.length;
      s.staff.forEach(w => { for (let i = 0; i < 4; i++) if (practice(w)) tell('level', { w }); });
    });
    g.money += money; if (goo) { if (!g.tops.includes('goo')) g.tops.push('goo'); g.supplies.goo = (g.supplies.goo || 0) + goo; }
    return { money, goo };
  }

  // ---------- Customers ----------
  const lineSize = g => 2 + g.up.line + Object.keys(g.ovens).length;
  // More friends helping means more customers.
  const gap = g => Math.max(0.5, 7.5 / (0.5 + 0.5 * Object.keys(g.ovens).length) * Math.pow(0.89, g.up.sign) / (1 + 0.05 * Math.min(12, menu(g).length - 1)));
  const walkers = g => g.customers.filter(c => !c.car), cars = g => g.customers.filter(c => c.car), carSize = g => 2 + Math.floor(g.up.line / 2);
  // How many of a treat could we sell? Treats with goo run out, so nobody orders more than we can make.
  const canMake = (g, r) => { const goo = needs(r).goo; return goo ? (g.case[r.id] || 0) + Math.floor((g.supplies.goo || 0) / goo) : Infinity; };
  const lure = g => 0.6 * (1 - Math.pow(0.88, g.up.alien));   // the Alien Attractor: 7% more aliens at level 1, and never more than 60%
  const patience = (g, r, n) => Math.max(45 + 5 * n, 30 + n * bakeTime(g, r) * 1.4);   // seconds. Long enough to bake the whole order, even for fancy treats
  function arrive(g, rng, car) {
    const all = menu(g).filter(r => canMake(g, r) > 0); if (!all.length) return;
    const ready = all.filter(r => g.case[r.id] > 0), pick = ready.length && rng() < 0.6 ? ready : all;
    const n = car ? 2 + Math.floor(rng() * 3) : 1 + Math.floor(rng() * (1 + g.up.sign / 4)), r = pick[Math.floor(rng() * pick.length)], many = Math.min(n, 6, canMake(g, r));
    const lured = rng() < lure(g), face = lured ? (car ? UFO : ALIEN) : Math.floor(rng() * FACES), wait = patience(g, r, many);
    g.customers.push({ face, id: r.id, n: many, left: wait, max: wait, car: !!car });
  }
  // Aliens leave alien goo: 3 from the UFO (the 12th kind of car) and 1 from an alien who walks in (face 18)
  const UFO = 11, ALIEN = 18, gooFrom = c => c.car ? (c.face % 12 === UFO ? 3 : 0) : c.face === ALIEN ? 1 : 0;
  const canServe = (g, c) => (g.case[c.id] || 0) >= c.n;
  function serve(g, i) {
    const c = g.customers[i]; if (!c || !canServe(g, c)) return null;
    const paid = Math.round(price(g, recipe(g, c.id)) * c.n * (c.car ? DRIVE.more : 1)), tip = c.left > c.max / 2 ? Math.ceil(paid * 0.12) : 0;
    g.case[c.id] -= c.n; g.customers.splice(i, 1); g.money += paid + tip; g.sold += c.n; g.leaves += (needs(recipe(g, c.id)).gold || 0) * c.n; if (c.car && c.face % 12 === UFO) g.ufos++;
    const goo = gooFrom(c); if (goo) { if (!g.tops.includes('goo')) g.tops.push('goo'); g.supplies.goo = (g.supplies.goo || 0) + goo; return { paid, tip, goo }; }
    return { paid, tip };
  }

  // ---------- Delivery ----------
  // Someone far away orders a treat. The scooter (which players send) or a worker takes it there, and the money comes when they get back.
  function phone(g, rng) {
    const all = menu(g).filter(r => canMake(g, r) > 0); if (!all.length) return false;
    const r = all[Math.floor(rng() * all.length)], n = Math.min(2 + Math.floor(rng() * 4), canMake(g, r)), wait = patience(g, r, n) + 30;
    g.orders.push({ place: rng() < lure(g) / 2 ? MOON : Math.floor(rng() * PLACES.length), id: r.id, n, left: wait, max: wait }); return true;
  }
  const scooters = g => 1 + g.up.scooter, scooterFree = g => g.scooters.length < scooters(g), maxOrders = g => DELIVERY.orders + Math.min(5, g.up.scooter);
  const canSend = (g, o) => (g.case[o.id] || 0) >= o.n;
  function pack(g, i) {
    const o = g.orders[i]; if (!o || !canSend(g, o)) return null;
    const r = recipe(g, o.id); g.case[o.id] -= o.n; g.orders.splice(i, 1);
    return { place: o.place, id: o.id, n: o.n, pay: Math.round(price(g, r) * o.n * DELIVERY.more), leaves: (needs(r).gold || 0) * o.n };
  }
  const tripTime = o => PLACES[o.place][2];
  function home(g, o) {
    g.money += o.pay; g.sold += o.n; g.leaves += o.leaves; if (o.place !== MOON) return { pay: o.pay, place: o.place };
    if (!g.tops.includes('goo')) g.tops.push('goo'); g.supplies.goo = (g.supplies.goo || 0) + DELIVERY.goo; return { pay: o.pay, place: o.place, goo: DELIVERY.goo };
  }

  // ---------- Trophies ----------
  const worth = g => g.money + Object.keys(UPGRADES).reduce((s, k) => { for (let i = 0; i < g.up[k]; i++) s += Math.round(UPGRADES[k].cost * Math.pow(UPGRADES[k].grow, i)); return s; }, 0) + Object.values(g.shops).reduce((s, o) => s + o.spent, 0);   // money you spent on upgrades and shops counts too
  const T = (pic, name, about, test) => ({ pic, name, about, test });
  const TROPHIES = {
    sale: T('🍪', 'First Treat', 'Sell 1 treat', g => g.sold >= 1), sold100: T('🧁', 'Busy Bakery', 'Sell 100 treats', g => g.sold >= 100), sold1000: T('🎂', 'Treat Machine', 'Sell 1000 treats', g => g.sold >= 1000), sold10000: T('🌍', 'Feed the World', 'Sell 10000 treats', g => g.sold >= 10000),
    day10: T('📅', 'Still Open', 'Get to day 10', g => g.day >= 10), day100: T('💯', 'Day 100', 'Get to day 100', g => g.day >= 100), day365: T('🎆', 'A Whole Year', 'Get to day 365', g => g.day >= 365),
    rich: T('💵', 'Piggy Bank', 'Be worth $1000. Upgrades count too', g => worth(g) >= 1000), richer: T('💰', 'Super Rich', 'Be worth $100000. Upgrades count too', g => worth(g) >= 100000), richest: T('🤑', 'A Million!', 'Be worth $1000000. Upgrades count too', g => worth(g) >= 1000000),
    book: T('📖', 'Recipe Book', 'Have 10 recipes', g => g.recipes.length >= 10), team: T('👩‍🍳', 'Big Team', 'Have 10 workers', g => g.workers.length >= 10), huge: T('🏭', 'Gigantic Team', 'Have 20 workers', g => g.workers.length >= 20), star: T('⭐', 'Gold Star', 'Pick an Employee of the Month', g => g.workers.some(w => w.star)),
    pro: T('🎓', 'Master Baker', 'Get a worker to level 10', g => g.workers.some(w => w.level >= 10)), wake: T('⏰', 'Wake Up!', 'Wake up 10 sleepy workers', g => g.woken >= 10),
    alien: T('👽', 'Hello, Alien', 'Get alien goo', g => g.tops.includes('goo')), ufo: T('🛸', 'First UFO', 'Sell to a UFO', g => g.ufos >= 1), ufos: T('🌌', 'Space Bakery', 'Sell to 50 UFOs', g => g.ufos >= 50),
    wedding: T('💒', 'Just Married', 'Make up a wedding cake', g => g.recipes.some(r => r.base === 'wedding')), goo: T('🟢', 'Goo Goo Goo', 'Make up a wedding cake with 14 alien goo', g => g.recipes.some(r => r.base === 'wedding' && needs(r).goo === MAX_TOPS)),
    xmas: T('🎄', 'Merry Christmas', 'Five golden leaves! Sell 5 gold leaves on your treats', g => g.leaves >= 5)
  };

  // ---------- Time ----------
  // Returns what happened, for the screen to show.
  function step(g, dt, rng) {
    rng = rng || Math.random;
    const news = [], tell = (type, o) => news.push(Object.assign({ type }, o));
    g.time += dt;
    // Players
    Object.values(g.ovens).forEach(o => {
      if (!o.bake && !caseFull(g)) { const k = o.queue.findIndex(id => has(g, recipe(g, id))); if (k >= 0) { const r = recipe(g, o.queue.splice(k, 1)[0]); use(g, r); o.bake = { id: r.id, t: 0 }; } }   // skip anything you don't have the supplies for
      if (o.bake) { const r = recipe(g, o.bake.id); o.bake.t += dt / bakeTime(g, r); if (o.bake.t >= 1) { g.case[r.id] = (g.case[r.id] || 0) + 1; o.bake = null; } }
    });
    for (let i = g.scooters.length - 1; i >= 0; i--) { const o = g.scooters[i]; o.t += dt / tripTime(o); if (o.t >= 1) { g.scooters.splice(i, 1); tell('home', home(g, o)); } }
    // Workers
    const each = Math.max(2, Math.floor(room(g) / Math.max(1, menu(g).length)));   // nobody fills the whole case with one thing
    g.workers.forEach((w, i) => {
      if (w.strike) return;
      if (w.nap > 0) { w.nap = w.star ? 0 : Math.max(0, w.nap - dt); return; }
      if (!w.order && asleep(g) < maxAsleep(g) && rng() < sleepy(w) * dt) { w.nap = NAP; tell('nap', { w, i }); return; }
      if (w.order) {
        w.t += dt * speed(w) / tripTime(w.order); if (w.t < 1) return;
        const o = w.order; w.order = null; w.t = 0; tell('home', Object.assign({ w }, home(g, o))); if (practice(w)) tell('level', { w, i });
      } else if (w.making) {
        const r = recipe(g, w.making); w.t += dt * speed(w) / bakeTime(g, r);
        if (w.t < 1) return;
        w.making = null; w.t = 0;
        if (rng() < oops(w)) tell('oops', { w, i, text: OOPS[Math.floor(rng() * OOPS.length)], r }); else g.case[r.id] = (g.case[r.id] || 0) + 1;
        if (practice(w)) tell('level', { w, i });
      } else if (['serve', 'shop', 'wake'].includes(w.job)) {
        w.t += dt * speed(w) / (w.job === 'serve' ? 2.2 : 2);
        if (w.t < 1) return;
        w.t = 1;
        if (w.job === 'serve') { const k = g.customers.findIndex(c => canServe(g, c)); if (k < 0) return; const s = serve(g, k); tell('sale', s); }
        else if (w.job === 'wake') { const k = g.workers.findIndex(o => o.nap > 0 && !o.strike); if (k < 0) return; tell('woke', { w, other: wake(g, k) }); }
        else {
          const want = {}; menu(g).forEach(r => Object.entries(needs(r)).forEach(([k, n]) => { want[k] = Math.max(want[k] || 0, n); }));
          const k = Object.keys(want).filter(k => !SUPPLIES[k].alien && (g.supplies[k] || 0) < want[k] * 3 + 6).sort((a, b) => (g.supplies[a] || 0) / want[a] - (g.supplies[b] || 0) / want[b])[0];
          if (!k || !buy(g, k, g.money > 450 + SUPPLIES[k].price * 5 ? 5 : 1)) return;
        }
        w.t = 0; if (practice(w)) tell('level', { w, i });
      } else if (w.job === 'deliver') {
        const k = g.orders.findIndex(o => canSend(g, o)); w.t = 0; if (k >= 0) w.order = pack(g, k);
      } else if (typeof w.job === 'number') {
        const r = recipe(g, w.job), onWay = (g.case[w.job] || 0) + g.workers.filter(o => o.making === w.job).length;
        if (r && has(g, r) && !caseFull(g) && (onWay < each || g.customers.concat(g.orders).some(c => c.id === r.id && c.n > (g.case[r.id] || 0)))) { use(g, r); w.making = r.id; w.t = 0; }
      }
    });
    // Customers
    for (let i = g.customers.length - 1; i >= 0; i--) { const c = g.customers[i]; c.left -= dt; if (c.left <= 0) { g.customers.splice(i, 1); g.sad++; tell('left', { c }); } }
    if (menu(g).length && walkers(g).length < lineSize(g)) { g.nextCustomer -= dt; if (g.nextCustomer <= 0) { arrive(g, rng); g.nextCustomer = gap(g) * (0.7 + rng() * 0.6); tell('hello', {}); } }
    if (g.drive === 'open' && menu(g).length && cars(g).length < carSize(g)) { g.nextCar -= dt; if (g.nextCar <= 0) { arrive(g, rng, true); g.nextCar = gap(g) * (1.8 + rng()); tell('car', {}); } }
    for (let i = g.orders.length - 1; i >= 0; i--) { const o = g.orders[i]; o.left -= dt; if (o.left <= 0) { g.orders.splice(i, 1); tell('hungup', { place: o.place }); } }
    if (g.delivery === 'open' && g.orders.length < maxOrders(g)) { g.nextOrder -= dt; if (g.nextOrder <= 0) { if (phone(g, rng)) tell('ring', { place: g.orders[g.orders.length - 1].place }); g.nextOrder = Math.max(6, gap(g) * 2.5) / (1 + 0.3 * Math.min(10, g.up.scooter)) * (0.8 + rng() * 0.6); } }
    // Pay day
    if (g.time >= g.day * DAY) {
      g.day++; let paid = 0; const shops = shopPay(g, tell);
      g.workers.forEach((w, i) => { const c = wage(w); if (pay(g, c)) { paid += c; w.strike = false; } else { w.strike = true; tell('strike', { w, i }); } });
      if (paid) tell('payday', { paid }); if (shops.money || shops.goo) tell('shops', shops);
    }
    // Totally stuck? Grandma brings what you need for your cheapest recipe.
    if (g.recipes.length ? !inCase(g) && !baking(g) && !g.recipes.some(r => has(g, r)) : (g.supplies.dough || 0) < 1) {
      const r = g.recipes.filter(r => !needs(r).goo).sort((a, b) => cost(a) - cost(b))[0], n = r ? needs(r) : { dough: 1 };
      const short = Object.keys(n).filter(k => (g.supplies[k] || 0) < n[k]), packs = short.reduce((s, k) => s + SUPPLIES[k].price * Math.ceil((n[k] - (g.supplies[k] || 0)) / 10), 0);
      if (g.money < packs) { short.forEach(k => { g.supplies[k] = n[k] * 3; }); tell('gift', {}); }
    }
    const won = Object.keys(TROPHIES).filter(k => !g.trophies.includes(k) && TROPHIES[k].test(g));
    if (won.length) { g.trophies.push(...won); tell('trophy', { won }); }
    if (!g.statue && g.first && Object.keys(TROPHIES).every(k => g.trophies.includes(k))) { g.statue = true; tell('statue', {}); }   // the secret prize: a golden statue of your first treat
    return news;
  }
  // Pay a worker who stopped because there wasn't any money.
  function settle(g, i) { const w = g.workers[i]; if (!w.strike || !pay(g, wage(w))) return false; w.strike = false; return true; }

  // ---------- Things a player can do ----------
  // Friends' taps come from other devices, so everything is checked. They can't throw away recipes or workers.
  const count = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
  const own = (o, k) => typeof k === 'string' && Object.keys(o).includes(k);
  const DO = {
    bake: (g, [id], who) => bake(g, id, who), serve: (g, [face, id, left]) => {   // finds that customer again, because the line may have moved
      const i = g.customers.map((c, k) => [k, c]).filter(([, c]) => c.face === face && c.id === id).sort((a, b) => Math.abs(a[1].left - left) - Math.abs(b[1].left - left))[0]; return i ? serve(g, i[0]) : null; },
    buy: (g, [k, packs]) => own(SUPPLIES, k) && [1, 5].includes(packs) && buy(g, k, packs), unlock: (g, [k]) => (own(BASES, k) || (own(SUPPLIES, k) && !!SUPPLIES[k].top)) && unlock(g, k),
    openshop: (g, [k]) => own(SHOPS, k) && openShop(g, k),
    shopsell: (g, [k, id]) => { const s = own(SHOPS, k) && g.shops[k], r = recipe(g, id); if (!s || !r || !canSell(k, r)) return false; s.id = id; return true; },
    shophire: (g, [k]) => { const s = own(SHOPS, k) && g.shops[k]; if (!s || s.staff.length >= shopRoom(s)) return false; const c = shopHire(g, k); if (!pay(g, c)) return false; const w = newWorker(g); s.spent += c; s.staff.push(w); return w; },
    shopgrow: (g, [k]) => { const s = own(SHOPS, k) && g.shops[k]; if (!s) return false; const c = shopGrow(g, k); if (!pay(g, c)) return false; s.spent += c; s.level++; return true; },
    drive: (g, [to]) => {
      if (to === 'buy') { if (g.drive !== 'none' || !pay(g, DRIVE.cost)) return false; g.drive = 'open'; return true; }
      if (g.drive === 'none' || !['open', 'closed'].includes(to)) return false; g.drive = to; return true;   // cars that are already here can still be served
    },
    delivery: (g, [to]) => {
      if (to === 'buy') { if (g.delivery !== 'none' || !pay(g, DELIVERY.cost)) return false; g.delivery = 'open'; return true; }
      if (g.delivery === 'none' || !['open', 'closed'].includes(to)) return false; g.delivery = to; return true;   // orders that already came can still be sent
    },
    send: (g, [place, id, left]) => {   // finds that order again, because the list may have moved
      if (!scooterFree(g)) return false;
      const i = g.orders.map((o, k) => [k, o]).filter(([, o]) => o.place === place && o.id === id).sort((a, b) => Math.abs(a[1].left - left) - Math.abs(b[1].left - left))[0], o = i && pack(g, i[0]);
      if (!o) return false; g.scooters.push(Object.assign(o, { t: 0 })); return o;
    },
    upgrade: (g, [k]) => own(UPGRADES, k) && (k !== 'scooter' || g.delivery !== 'none') && upgrade(g, k), hire: g => hire(g), settle: (g, [i]) => count(i, g.workers.length) && settle(g, i),
    job: (g, [i, job]) => { if (!count(i, g.workers.length) || !((['rest', 'serve', 'shop', 'wake'].includes(job) || (job === 'deliver' && g.delivery !== 'none')) || recipe(g, job))) return false; setJob(g, i, job); return true; },
    wake: (g, [i]) => count(i, g.workers.length) && wake(g, i),
    star: (g, [i]) => { if (!count(i, g.workers.length) || g.workers[i].star) return false; g.workers.forEach((w, k) => { w.star = k === i; }); return g.workers[i]; },
    menu: (g, [id, off]) => { const r = recipe(g, id); if (!r) return false; r.off = !!off; if (r.off) { g.customers = g.customers.filter(c => c.id !== id); g.orders = g.orders.filter(o => o.id !== id); } return true; },
    invent: (g, [r], who) => {
      if (!r || !Object.keys(BASES).includes(r.base) || !(r.frosting == null || count(r.frosting, 10)) || !Array.isArray(r.tops || [])) return null;
      const tops = r.tops || []; if (!tops.every(t => Array.isArray(t) && Object.keys(SUPPLIES).includes(t[0]) && count(t[1], 101) && count(t[2], 101) && count(t[3], 360) && count(t[4] || 0, 11))) return null;
      return invent(g, { base: r.base, frosting: r.frosting == null ? null : r.frosting, glaze: r.frosting != null && r.glaze === true, tops: tops.map(t => [t[0], t[1], t[2], t[3], t[4] || 0]), name: who === 'me' ? String(r.name || '') : '' });
    },
    forget: (g, [id], who) => { if (who !== 'me' || !recipe(g, id)) return false; forget(g, id); return true; }, fire: (g, [i], who) => { if (who !== 'me' || !count(i, g.workers.length)) return false; fire(g, i); return true; }
  };
  const act = (g, what, args, who) => Object.keys(DO).includes(what) && Array.isArray(args) ? DO[what](g, args, who || 'me') : false;

  // ---------- Saving ----------
  function load(text) {
    try {
      const g = JSON.parse(text), fresh = create();
      if (!g || g.v !== 1 || !Number.isFinite(g.money) || !Array.isArray(g.recipes)) return null;
      const all = Object.assign(fresh, g, { up: Object.assign(fresh.up, g.up) });
      all.ovens = { me: (g.ovens && g.ovens.me) || { queue: [], bake: null } };   // friends aren't saved
      fresh.bases.concat(Object.keys(BASES).filter(k => !BASES[k].unlock)).forEach(k => { if (!all.bases.includes(k)) all.bases.push(k); });   // older bakeries get new free treats too
      Object.keys(SUPPLIES).filter(k => SUPPLIES[k].top && SUPPLIES[k].unlock === 0).forEach(k => { if (!all.tops.includes(k)) all.tops.push(k); });   // and new free toppings
      if (all.scooter) all.scooters.push(all.scooter); delete all.scooter;   // there used to be only one
      all.recipes.forEach(needs); if (!all.first && all.recipes.length) all.first = copy(all.recipes.reduce((a, b) => (b.id < a.id ? b : a)));   // the oldest recipe an older bakery still has
      return all;
    } catch (e) { return null; }
  }

  const api = { SHOPS, shopRoom, shopHire, shopGrow, canSell, shopDay, scooters, scooterFree, DELIVERY, PLACES, canSend, tripTime, fire, TROPHIES, worth, wake, asleep, patience, DAY, NAMES, DRIVE, walkers, cars, SUPPLIES, BASES, UPGRADES, MAX_TOPS, MAX_RECIPES, QUEUE, FACES, create, needs, cost, price, bakeTime, has, missing, recipe, menu, room, inCase, caseFull, invent, forget, bake, buy, unlock, upCost, upgrade,
    maxWorkers, hireCost, speed, wage, wages, hire, setJob, settle, act, toLevel, lineSize, gap, canServe, serve, step, load };
  if (typeof module !== 'undefined') module.exports = api; else root.Rules = api;
})(this);
