// The Bakery's screen. The rules are in rules.js, the drawings are in art.js and playing with friends is in online.js.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), R = Rules, SAVE = 'bakery-save';
  const FACES = ['👧', '👦', '👵', '👴', '👩', '👨', '🧔', '👱', '🧕', '👳', '👮', '👷', '🦸', '🧙', '🧛', '🧟', '🤠', '🤡', '👽', '🤖', '🧑‍🚀', '🕵️', '🧜', '🐻'];
  const CARS = ['🚗', '🚙', '🚕', '🛻', '🚌', '🚓', '🏎️', '🚜', '🚒', '🚚', '🛵', '🛸'];
  const WORKERS = ['👩‍🍳', '👨‍🍳', '🧑‍🍳', '👵', '🧔', '🦝', '🤖', '🐸'];
  const PLAYERS = ['#f04438', '#3b82f6', '#9b51e0', '#ff8a1f', '#ff7ac0', '#14b8a6', '#2e9e3f', '#ffd21f'];
  const PLURAL = { sprinkles: 'Sprinkle', chips: 'Choc Chip', cherry: 'Cherry', berry: 'Strawberry', banana: 'Banana', cream: 'Creamy', mallow: 'Marshmallow', star: 'Star', candle: 'Birthday', gem: 'Gem', gold: 'Golden', diamond: 'Diamond', goo: 'Alien' };

  let G = null, mode = '', tab = 'recipes', last = 0, timer = 0, saved = 0;   // mode: 'solo', 'host' or 'guest'
  let toasts = [], toastId = 0, heard = 0, players = {}, seen = {};

  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, fn, cls) { const b = el('button', cls, text); b.onclick = fn; return b; }
  const oven = () => G.ovens[mode === 'guest' ? Online.myId : 'me'] || { queue: [], bake: null };
  // Recipes without a name (friends never see typed names) are called after what's on them.
  function title(r) {
    if (r.name) return r.name;
    const n = R.needs(r), most = Object.keys(n).filter(k => PLURAL[k]).sort((a, b) => n[b] - n[a])[0];
    return [r.frosting == null ? (most ? '' : 'Plain') : Art.COLORS[r.frosting][0], r.glaze && 'Glazed', most && PLURAL[most], R.BASES[r.base].name].filter(Boolean).join(' ');
  }

  // ---------- Doing things ----------
  function go(what, ...args) {
    if (mode === 'guest') { Online.send(JSON.stringify([what, args])); return true; }
    const ok = R.act(G, what, args, 'me'); after(what, ok); draw(); return ok;
  }
  function after(what, ok) {
    if (!ok) return;
    if (what === 'serve') toast(`Sold! +$${ok.paid}${ok.tip ? ` and a $${ok.tip} tip!` : ''}${ok.goo ? ` 🛸 The aliens left you ${ok.goo} alien goo!` : ''}`);
    if (what === 'hire') toast(`${ok.name} works here now! Give them a job.`);
    if (what === 'wake') toast(`⏰ ${ok.name} woke up!`);
    if (what === 'star') toast(`⭐ ${ok.name} is the Employee of the Month!`);
    if (what === 'delivery' && G.delivery === 'open') toast('Ring ring! Delivery is open!');
    if (what === 'openshop') toast('🎉 You opened a new shop! Pick what it sells and hire somebody.');
    if (what === 'shophire') toast(`${ok.name} works at your new shop now!`);
    if (what === 'send') toast(`🛵 Off to ${R.PLACES[ok.place][0]}!`);
    if (what === 'drive' && G.drive === 'open') toast('Beep beep! Your drive-through is open!');
    if (what === 'invent' && G.recipes.length === 1) toast('Your first recipe! Customers are on their way.');
    share(true);
  }
  const cap = t => t[0].toUpperCase() + t.slice(1);
  function toast(text) { toasts.push({ id: ++toastId, text }); toasts = toasts.slice(-4); $('news').textContent = text; }
  function tell(n) {
    if (n.type === 'sale') { if (n.goo) toast(`🛸 The aliens left you ${n.goo} alien goo!`); }
    else if (n.type === 'oops') toast(`Oops! ${n.w.name} ${n.text}.`);
    else if (n.type === 'nap') toast(n.w.job === 'wake' ? `💤 Uh oh! ${n.w.name} is supposed to wake everybody up, but fell asleep!` : `💤 ${n.w.name} fell asleep! Go to Workers to wake them up.`);
    else if (n.type === 'ring') toast(`📞 Ring ring! ${cap(R.PLACES[n.place][0])} wants a delivery!`);
    else if (n.type === 'home') toast(`🛵 ${n.w ? n.w.name + ' delivered to' : 'Delivered to'} ${R.PLACES[n.place][0]}! +$${n.pay}${n.goo ? ` and ${n.goo} alien goo!` : ''}`);
    else if (n.type === 'hungup') toast(`${cap(R.PLACES[n.place][0])} got tired of waiting for a delivery.`);
    else if (n.type === 'statue') toast('🎁 SECRET PRIZE! You got every trophy, so here is a golden statue of your first treat!');
    else if (n.type === 'woke') toast(`⏰ ${n.w.name} woke up ${n.other.name}!`);
    else if (n.type === 'trophy') toast(n.won.includes('xmas') ? '🎄🎶 FIIIVE GOLDEN LEEEAVES! New trophy: Merry Christmas!' : n.won.length === 1 ? `🏆 New trophy: ${R.TROPHIES[n.won[0]].name}!` : `🏆 You got ${n.won.length} trophies! Tap the cup to see them.`);
    else if (n.type === 'level') toast(`${n.w.name} got better! Level ${n.w.level}!`);
    else if (n.type === 'payday') toast(`Pay day! You paid your workers $${n.paid}.`);
    else if (n.type === 'shops') toast(`🏪 Your other shops sent you $${n.money}${n.goo ? ` and ${n.goo} alien goo` : ''}!`);
    else if (n.type === 'strike') toast(`You couldn't pay ${n.w.name}, so they stopped working!`);
    else if (n.type === 'left') toast('A customer got tired of waiting and left.');
    else if (n.type === 'gift') toast('You ran out of everything! Grandma dropped off some supplies.');
  }

  // ---------- Starting, saving and stopping ----------
  const load = () => { try { return R.load(localStorage.getItem(SAVE)); } catch (e) { return null; } };
  function save() { if (mode === 'solo' || mode === 'host') try { localStorage.setItem(SAVE, JSON.stringify(G)); } catch (e) { /* no saving here */ } }
  // Only one tab can have the bakery open, or the tabs would save on top of each other. The browser lets go by itself if the tab closes.
  const TWICE = 'Your bakery is already open in another tab! Use that one, or press Menu there first.';
  let letGo = null, warned = false;
  const claim = () => new Promise(yes => {
    if (letGo || !navigator.locks) return yes(true);
    navigator.locks.request('bakery-open', { ifAvailable: true }, lock => { if (!lock) return yes(false); return new Promise(done => { letGo = done; yes(true); }); }).catch(() => yes(true));   // can't check here, so just play
  });
  const release = () => { if (letGo) letGo(); letGo = null; };
  // A tab that still has an old version of the game doesn't know about that, so tell the player if one is saving too.
  addEventListener('storage', e => { if (e.key === SAVE && e.newValue && (mode === 'solo' || mode === 'host') && !warned) { warned = true; toast('⚠️ Your bakery is open in another tab too! Close that one, or it will save on top of this one.'); } });
  function start(how, g) {
    mode = how; G = g; toasts = []; heard = 0; last = performance.now(); saved = last; seen = {}; tab = 'recipes';
    $('menu').hidden = true; $('game').hidden = false; $('news').textContent = ''; $('neterror').textContent = '';
    $('leave').textContent = how === 'solo' ? 'Menu' : how === 'host' ? 'Close to friends' : 'Leave';
    clearInterval(timer); timer = setInterval(tick, 200); draw();
    if (!G.recipes.length && how !== 'guest') openMaker();
  }
  function menu(error) {
    save(); release(); warned = false; clearInterval(timer);
    if (mode === 'host' || mode === 'guest') Online.leave();
    mode = ''; G = null; players = {};
    $('menu').hidden = false; $('game').hidden = true; $('makerbox').hidden = true; $('neterror').textContent = typeof error === 'string' ? error : '';
    newest();   // back at the menu is a good time to get a new version
    const g = load(); $('open').textContent = g ? `Open my bakery (day ${g.day}, $${g.money})` : 'Start my bakery!';
    $('reset').hidden = !g; $('reset').textContent = 'Start over with a new bakery';
  }
  function tick() {
    const now = performance.now(); let dt = Math.min(3, (now - last) / 1000); last = now;
    if (mode === 'guest') { coast(dt); draw(); return; }
    while (dt > 0) { R.step(G, Math.min(0.25, dt)).forEach(tell); dt -= 0.25; }
    if (now - saved > 5000) { saved = now; save(); }
    share(); draw();
  }

  // ---------- Friends ----------
  let sent = 0, sentRecipes = '';
  function share(soon) {
    const now = performance.now();
    if (mode !== 'host' || now - sent < (soon ? 150 : 700)) return;
    sent = now;
    const recipes = JSON.stringify(G.recipes.map(r => Object.assign({}, r, { name: '' })));
    if (recipes !== sentRecipes) { sentRecipes = recipes; Online.share('recipes', recipes); }
    const { recipes: _, ...rest } = G; Online.share('state', JSON.stringify(Object.assign(rest, { toasts, first: G.first && Object.assign({}, G.first, { name: '' }) })));
  }
  let friendRecipes = null, friendState = null;
  function guestUpdate() {
    if (!friendRecipes || !friendState) return;
    let g; try { g = Object.assign(JSON.parse(friendState), { recipes: JSON.parse(friendRecipes) }); } catch (e) { return; }
    // The two parts can come at slightly different times. Leave out anything that isn't in the recipe book yet.
    const ok = id => g.recipes.some(r => r.id === id);
    g.customers = g.customers.filter(c => ok(c.id)); g.orders = (g.orders || []).filter(o => ok(o.id)); g.workers.forEach(w => { if (w.making && !ok(w.making)) w.making = null; }); Object.keys(g.case).forEach(id => { if (!ok(+id)) delete g.case[id]; });
    Object.values(g.ovens).forEach(o => { o.queue = o.queue.filter(ok); if (o.bake && !ok(o.bake.id)) o.bake = null; });
    const first = !G; if (first) start('guest', g); else G = g;
    g.toasts.forEach(t => { if (t.id > heard) { if (!first) $('news').textContent = t.text; heard = t.id; } });
    draw();
  }
  // Friends only guess how the bars move until the next real update.
  function coast(dt) {
    G.time += dt; G.customers.forEach(c => { c.left = Math.max(0, c.left - dt); });
    Object.values(G.ovens).forEach(o => { if (o.bake) o.bake.t = Math.min(1, o.bake.t + dt / R.bakeTime(G, R.recipe(G, o.bake.id))); });
    G.orders.forEach(o => { o.left = Math.max(0, o.left - dt); }); G.scooters.forEach(o => { o.t = Math.min(1, o.t + dt / R.tripTime(o)); });
    G.workers.forEach(w => { if (w.order && !w.strike) w.t = Math.min(1, w.t + dt * R.speed(w) / R.tripTime(w.order)); });
    G.workers.forEach(w => { if (w.making && !w.strike && !(w.nap > 0)) w.t = Math.min(1, w.t + dt * R.speed(w) / R.bakeTime(G, R.recipe(G, w.making))); });
  }
  async function connect(how) {
    const buttons = [...$('menu').querySelectorAll('button')]; buttons.forEach(b => { b.disabled = true; }); $('neterror').textContent = 'Connecting...';
    try { await how(); } catch (e) { $('neterror').textContent = e.message; }
    buttons.forEach(b => { b.disabled = false; });
  }
  $('make').onclick = () => connect(async () => {
    if (!await claim()) throw new Error(TWICE);
    const g = load() || R.create(); sent = 0; sentRecipes = '';
    try { await Online.create({
      closed() {},
      players(p) {
        players = p;
        if (!G || mode !== 'host') return;
        const ids = Object.keys(p).filter(id => id !== Online.myId);
        ids.forEach(id => { if (!G.ovens[id]) { G.ovens[id] = { queue: [], bake: null }; toast('A friend came to help!'); } });
        Object.keys(G.ovens).forEach(id => { if (id !== 'me' && !ids.includes(id)) { delete G.ovens[id]; toast('A friend went home.'); } });
      },
      act(id, text) {
        if (mode !== 'host' || id === 'me' || !G.ovens[id]) return;
        let m; try { m = JSON.parse(text); } catch (e) { return; }
        if (Array.isArray(m)) after(m[0], R.act(G, m[0], m[1], id));
      }
    }); } catch (e) { release(); throw e; }
    start('host', g); share(true);
  });
  $('joinform').onsubmit = e => {
    e.preventDefault(); const code = $('joincode').value.trim().toUpperCase();
    if (!/^[A-Z2-9]{4}$/.test(code)) { $('neterror').textContent = 'Type the 4-letter code first.'; return; }
    friendRecipes = friendState = null; G = null;
    connect(async () => {
      await Online.join(code, { players(p) { players = p; }, closed() { menu('The bakery closed.'); }, recipes(t) { friendRecipes = t; guestUpdate(); }, state(t) { friendState = t; guestUpdate(); } });
      if (!G) $('neterror').textContent = "You're in! Opening the bakery...";
    });
  };

  // ---------- Drawing ----------
  // Each part is only rebuilt when something in it changed, so buttons don't disappear while you tap them.
  function part(id, key, build) { const k = JSON.stringify(key); if (seen[id] === k) return; seen[id] = k; const box = $(id), at = box.scrollLeft; box.replaceChildren(...build()); box.scrollLeft = at; }
  function bar() { const b = el('span', 'bar'); b.append(el('i')); return b; }
  const setBar = (e, v) => { const i = e && e.querySelector('.bar i'); if (i) i.style.width = Math.max(0, Math.min(1, v)) * 100 + '%'; };

  function draw() {
    if (!G) return;
    const wages = R.wages(G), left = Math.max(0, Math.ceil(G.day * R.DAY - G.time));
    $('money').textContent = `$${G.money}`; $('day').textContent = `Day ${G.day} · ${wages ? `pay $${wages} in` : 'ends in'} ${left}`; $('day').classList.toggle('low', wages > G.money);
    $('friends').hidden = mode === 'solo';
    if (mode !== 'solo') part('friends', [players, Online.code()], () => [el('span', '', Online.code()), ...Object.entries(players).map(([id, c]) => { const d = el('span', 'dot'); d.style.background = PLAYERS[c] || '#fff'; d.title = id === Online.myId ? 'You' : 'Friend'; return d; })]);

    const lineUp = (id, list, none) => {
    const all = list(G);
    part(id, [all.map(c => [c.face, c.id, c.n, R.canServe(G, c)]), none], () => all.length ? all.map((c, i) => {
      const r = R.recipe(G, c.id), ok = R.canServe(G, c), b = btn('', () => { const now = list(G)[i]; if (now) go('serve', now.face, now.id, now.left); }, 'cust'), say = el('span', 'bubble'); b.disabled = !ok;
      say.append(Art.treatPic(r)); if (c.n > 1) say.append(el('b', '', '×' + c.n));
      b.append(say, el('span', 'face', c.car ? CARS[c.face % CARS.length] : FACES[c.face]), bar(), el('span', 'tag', ok ? 'Tap to sell!' : 'Waiting...')); b.setAttribute('aria-label', `${c.car ? 'Car' : 'Customer'} wants ${c.n} ${title(r)}`); return b;
    }) : [el('div', 'empty', none)]);
    $(id).querySelectorAll('.cust').forEach((e, i) => { if (all[i]) setBar(e, all[i].left / all[i].max); });
    };
    lineUp('line', R.walkers, R.menu(G).length ? 'Customers are on their way...' : 'Make a recipe so customers have something to order!');
    $('drive').hidden = G.drive !== 'open' && !R.cars(G).length;
    if (!$('drive').hidden) lineUp('cars', R.cars, 'No cars right now...');

    $('casetitle').textContent = `Display case: ${R.inCase(G)} of ${R.room(G)}`;
    part('case', G.recipes.map(r => [r.id, G.case[r.id] || 0]), () => G.recipes.filter(r => G.case[r.id]).map(r => { const s = el('div', 'slot'); s.title = title(r); s.append(Art.treatPic(r), el('b', '', G.case[r.id])); return s; }));

    $('cups').textContent = `🏆 ${G.trophies.length}`; $('cups').classList.toggle('on', tab === 'trophies');
    const trips = G.scooters.map(o => ['🛵', o, () => o.t]).concat(G.workers.map((w, i) => w.order && [WORKERS[w.face] || WORKERS[0], w.order, () => G.workers[i] && G.workers[i].t]).filter(Boolean));
    $('deliver').hidden = G.delivery !== 'open' && !G.orders.length && !trips.length;
    if (!$('deliver').hidden) {
      const total = R.scooters(G); $('delivtitle').textContent = `Delivery · 🛵 ${Math.max(0, total - G.scooters.length)} of ${total} ready`;
      part('orders', [G.orders.map(o => [o.place, o.id, o.n, R.canSend(G, o)]), R.scooterFree(G)], () => G.orders.length ? G.orders.map((o, i) => {
        const r = R.recipe(G, o.id), ok = R.canSend(G, o) && R.scooterFree(G), b = btn('', () => { const now = G.orders[i]; if (now) go('send', now.place, now.id, now.left); }, 'cust'), say = el('span', 'bubble'); b.disabled = !ok;
        say.append(Art.treatPic(r)); if (o.n > 1) say.append(el('b', '', '×' + o.n));
        b.append(say, el('span', 'face', R.PLACES[o.place][1]), bar(), el('span', 'tag', ok ? 'Tap to send!' : R.canSend(G, o) ? (R.scooters(G) > 1 ? 'Scooters are out' : 'Scooter is out') : 'Waiting...')); b.setAttribute('aria-label', `${cap(R.PLACES[o.place][0])} wants ${o.n} ${title(r)} delivered`); return b;
      }) : [el('div', 'empty', 'Nobody is calling right now...')]);
      $('orders').querySelectorAll('.cust').forEach((e, i) => { if (G.orders[i]) setBar(e, G.orders[i].left / G.orders[i].max); });
      part('trips', trips.map(([who, o]) => [who, o.place, o.pay]), () => trips.map(([who, o]) => { const s = el('span', 'trip'); s.append(el('span', '', who), bar(), el('span', '', `${R.PLACES[o.place][1]} $${o.pay}`)); return s; }));
      $('trips').querySelectorAll('.trip').forEach((e, i) => { if (trips[i]) setBar(e, trips[i][2]()); });
    }
    $('statue').hidden = !(G.statue && G.first);
    if (G.statue && G.first) part('statue', [G.first], () => { const pic = Art.treatPic(G.first), base = el('div', 'plaque'); pic.alt = 'Golden statue'; base.append(el('b', '', 'My first treat'), el('span', '', title(G.first))); return [pic, base]; });
    const upset = G.workers.some(w => w.strike), naps = R.asleep(G) > 0;
    part('tabs', [tab, upset, naps], () => [['recipes', 'Recipes'], ['supplies', 'Supplies'], ['workers', 'Workers'], ['upgrades', 'Upgrades'], ['shops', 'Shops']].map(([k, t]) => btn(t + (k !== 'workers' ? '' : upset ? ' ❗' : naps ? ' 💤' : ''), () => { tab = k; draw(); }, tab === k ? 'on' : '')));
    const busy = document.activeElement;   // don't close a list somebody is choosing from
    if (!(busy && busy.tagName === 'SELECT' && $('page').contains(busy))) part('page', [tab, pages[tab].key()], pages[tab].build);
    if (pages[tab].bars) pages[tab].bars();
  }

  function needList(r) {
    const box = el('div', 'needs'), no = R.missing(G, r);
    Object.entries(R.needs(r)).forEach(([k, n]) => { const s = el('span', no.includes(k) ? 'no' : ''); s.append(Art.supplyPic(k), String(n)); s.title = R.SUPPLIES[k].name; box.append(s); });
    return box;
  }
  function shopCard(pic, name, about, low, ...buttons) {
    const c = el('div', 'card'), h = el('div', 'head'), t = el('div'), row = el('div', 'row');
    if (pic) h.append(pic); t.append(el('h3', '', name), el('div', low ? 'low' : '', about)); h.append(t); row.append(...buttons); c.append(h, row); return c;
  }
  const costBtn = (text, cost, fn) => { const b = btn(`${text} $${cost}`, fn); b.disabled = G.money < cost; return b; };
  const canPay = list => list.map(c => G.money >= c);
  // A button that asks once more before it does something you can't undo.
  function sure(text, fn) { const b = btn(text, () => { if (b.dataset.sure) fn(); else { b.dataset.sure = 1; b.textContent = 'Are you sure?'; setTimeout(() => { delete b.dataset.sure; b.textContent = text; }, 3000); } }, 'small'); return b; }

  const pages = {
    recipes: {
      key: () => [G.recipes.map(r => [r.id, r.off, r.name, R.price(G, r), R.missing(G, r)]), oven().queue, oven().bake && oven().bake.id, R.caseFull(G), mode],
      build() {
        const o = oven(), top = el('div'), next = o.queue.length ? R.recipe(G, o.queue[0]) : null; top.id = 'oven';
        top.append(el('b', '', 'Your oven:'));
        if (o.bake) top.append(Art.treatPic(R.recipe(G, o.bake.id)), bar());
        else top.append(el('span', '', !next ? 'Empty. Bake something!' : R.caseFull(G) ? 'Waiting for room in the case' : 'Waiting for ' + (R.missing(G, next).map(k => R.SUPPLIES[k].name.toLowerCase()).join(' and ') || 'the oven')));
        o.queue.forEach(id => top.append(Art.treatPic(R.recipe(G, id))));
        const grid = el('div', 'grid'), add = el('div', 'card'), b = btn('New recipe', openMaker, 'big'); add.append(el('h3', '', 'Make up a new treat!'), b); b.disabled = G.recipes.length >= R.MAX_RECIPES; grid.append(add);
        G.recipes.forEach(r => {
          const c = el('div', 'card' + (r.off ? ' off' : '')), h = el('div', 'head'), t = el('div'); t.append(el('h3', '', title(r)), el('div', '', `Sells for $${R.price(G, r)}`)); h.append(Art.treatPic(r), t);
          const row = el('div', 'row'), bk = btn('Bake', () => go('bake', r.id)); bk.disabled = o.queue.length >= R.QUEUE; row.append(bk, btn(r.off ? 'Put on menu' : 'Take off menu', () => go('menu', r.id, !r.off), 'small'));
          if (mode !== 'guest') row.append(sure('Delete', () => go('forget', r.id)));
          c.append(h, needList(r), row); grid.append(c);
        });
        return [top, grid];
      },
      bars() { const o = oven(); if (o.bake) setBar($('oven'), o.bake.t); }
    },
    supplies: {
      key: () => [G.supplies, G.tops, G.bases, canPay(Object.values(R.SUPPLIES).flatMap(s => [s.price, s.price * 5, s.unlock])), canPay(Object.values(R.BASES).map(b => b.unlock))],
      build() {
        const grid = el('div', 'grid'), locked = ([k, s]) => s.top && !G.tops.includes(k), all = Object.entries(R.SUPPLIES);
        all.filter(e => !locked(e)).forEach(([k, s]) => { const n = G.supplies[k] || 0; if (s.alien) { grid.append(shopCard(Art.supplyPic(k), s.name, `You have ${n}. Sell to aliens to get more!`, false)); return; } grid.append(shopCard(Art.supplyPic(k), s.name, `You have ${n}`, n < 5, costBtn('10 for', s.price, () => go('buy', k, 1)), costBtn('50 for', s.price * 5, () => go('buy', k, 5)))); });
        all.filter(locked).forEach(([k, s]) => grid.append(s.alien ? shopCard(Art.supplyPic(k), s.name, 'You can\'t buy this. Only aliens have it!', false) : shopCard(Art.supplyPic(k), s.name, s.coat ? 'New shiny coating!' : 'New topping!', false, costBtn('Unlock', s.unlock, () => go('unlock', k)))));
        Object.entries(R.BASES).forEach(([k, s]) => { if (!G.bases.includes(k)) grid.append(shopCard(Art.treatPic({ base: k, frosting: null, tops: [] }), s.name + 's', 'New kind of treat!', false, costBtn('Unlock', s.unlock, () => go('unlock', k)))); });
        return [grid];
      }
    },
    workers: {
      key: () => [G.delivery, G.workers.map(w => [w.name, w.face, w.level, w.job, w.star, w.nap > 0, w.strike, w.strike && G.money >= R.wage(w)]), G.recipes.map(r => [r.id, r.name]), G.money >= R.hireCost(G), R.maxWorkers(G), mode],
      build() {
        const grid = el('div', 'grid'), hire = el('div', 'card');
        hire.append(el('h3', '', `Workers: ${G.workers.length} of ${R.maxWorkers(G)}`), G.workers.length >= R.maxWorkers(G) ? el('div', '', 'Get a bigger kitchen in Upgrades to hire more.') : costBtn('Hire somebody', R.hireCost(G), () => go('hire'))); grid.append(hire);
        G.workers.forEach((w, i) => {
          const c = el('div', 'card' + (w.star ? ' star' : '')), h = el('div', 'head'), t = el('div'), s = el('select'); t.append(el('h3', '', w.name), el('div', '', `Level ${w.level} · $${R.wage(w)} a day`)); h.append(el('span', 'face', WORKERS[w.face] || WORKERS[0]), t); if (w.nap > 0) c.classList.add('nap');
          if (w.star) t.append(el('b', '', '⭐ Employee of the Month'));
          s.setAttribute('aria-label', w.name + "'s job");
          [['rest', 'Have a rest'], ['serve', 'Serve customers'], ['shop', 'Buy supplies'], ['wake', 'Wake up workers'], ...(G.delivery === 'none' ? [] : [['deliver', 'Deliver treats']]), ...G.recipes.map(r => [r.id, 'Make ' + title(r)])].forEach(([v, text]) => { const o = el('option', '', text); o.value = v; s.append(o); });
          s.value = w.job; s.onchange = () => { const v = s.value; s.blur(); go('job', i, /^\d+$/.test(v) ? +v : v); };
          c.append(h, s);
          if (w.strike) c.append(el('b', 'low', 'Not working! Pay me!'), costBtn('Pay', R.wage(w), () => go('settle', i))); else if (w.nap > 0) c.append(btn('💤 Wake up!', () => go('wake', i))); else c.append(bar());
          const row = el('div', 'row'); if (!w.star) row.append(btn('⭐ Give star', () => go('star', i), 'small')); if (mode !== 'guest') row.append(sure('Say goodbye', () => go('fire', i))); c.append(row);
          c.dataset.i = i; grid.append(c);
        });
        return [grid];
      },
      bars() { $('page').querySelectorAll('[data-i]').forEach(c => { const w = G.workers[c.dataset.i]; if (w) setBar(c, w.job === 'rest' && !w.making && !w.order ? 0 : w.t); }); }
    },
    upgrades: {
      key: () => [G.up, canPay(Object.keys(R.UPGRADES).map(k => R.upCost(G, k)).concat(R.DRIVE.cost, R.DELIVERY.cost)), G.sold, G.drive, G.delivery],
      build() { const grid = el('div', 'grid'), d = G.drive, about = d === 'none' ? "Cars order 2 to 4 treats and pay more. Only if you want it!" : d === 'open' ? 'Open! Cars order 2 to 4 treats and pay more.' : 'Closed. No new cars will come.';
        grid.append(shopCard(el('span', 'face', '🚗'), 'Drive-through', about, false, d === 'none' ? costBtn('Unlock', R.DRIVE.cost, () => go('drive', 'buy')) : btn(d === 'open' ? 'Close it' : 'Open it', () => go('drive', d === 'open' ? 'closed' : 'open'))));
        const v = G.delivery, what = v === 'none' ? 'People far away order treats and pay 50% more. Only if you want it!' : v === 'open' ? 'Open! People far away order treats and pay 50% more.' : 'Closed. Nobody new will call.';
        grid.append(shopCard(el('span', 'face', '🛵'), 'Delivery', what, false, v === 'none' ? costBtn('Unlock', R.DELIVERY.cost, () => go('delivery', 'buy')) : btn(v === 'open' ? 'Close it' : 'Open it', () => go('delivery', v === 'open' ? 'closed' : 'open'))));
        Object.entries(R.UPGRADES).filter(([k]) => k !== 'scooter' || v !== 'none').forEach(([k, u]) => grid.append(shopCard(null, u.name + (G.up[k] ? ` (level ${G.up[k]})` : ''), u.about, false, costBtn('Upgrade', R.upCost(G, k), () => go('upgrade', k))))); return [el('b', '', `Treats sold: ${G.sold}`), grid]; }
    }
  };

  pages.shops = {
    key: () => [G.shops, G.recipes.map(r => [r.id, r.name]), Object.keys(R.SHOPS).map(k => G.shops[k] ? [R.shopDay(G, k), G.money >= R.shopHire(G, k), G.money >= R.shopGrow(G, k)] : G.money >= R.SHOPS[k].cost)],
    build() {
      const grid = el('div', 'grid');
      Object.entries(R.SHOPS).forEach(([k, p]) => {
        const s = G.shops[k], pic = el('span', 'face', p.pic);
        if (!s) { grid.append(shopCard(pic, p.name, p.about, false, costBtn('Open', p.cost, () => go('openshop', k)))); return; }
        const c = shopCard(pic, p.name, p.about, false), pick = el('select'), d = R.shopDay(G, k), r = R.recipe(G, s.id), room = R.shopRoom(s);
        pick.setAttribute('aria-label', 'What the ' + p.name + ' sells');
        [[0, 'Pick a treat to sell'], ...G.recipes.filter(r => R.canSell(k, r)).map(r => [r.id, 'Sells ' + title(r)])].forEach(([v, text]) => { const o = el('option', '', text); o.value = v; o.disabled = !v; pick.append(o); });
        pick.value = r ? s.id : 0; pick.onchange = () => { const v = +pick.value; pick.blur(); go('shopsell', k, v); };
        const say = d.n ? el('b', '', `Sells ${d.n} a day and sends you $${d.money}`) : el('b', 'low', !r ? 'Closed: pick a treat!' : 'Closed: hire somebody!'), row = el('div', 'row');
        if (s.staff.length < room) row.append(costBtn('Hire somebody', R.shopHire(G, k), () => go('shophire', k))); row.append(costBtn('Bigger shop', R.shopGrow(G, k), () => go('shopgrow', k)));
        c.append(pick, say, el('div', '', `Workers: ${s.staff.length} of ${room}`)); s.staff.forEach(w => c.append(el('div', '', `${WORKERS[w.face] || WORKERS[0]} ${w.name} · Level ${w.level}`))); c.append(row); grid.append(c);
      });
      return [el('div', '', 'These shops run by themselves and send you money at the end of every day.'), grid];
    }
  };
  pages.trophies = {
    key: () => [G.trophies],
    build() {
      const grid = el('div', 'grid'), all = Object.entries(R.TROPHIES);
      all.forEach(([k, t]) => { const got = G.trophies.includes(k), c = shopCard(el('span', 'face', got ? t.pic : '🔒'), t.name, t.about, false); c.classList.add(got ? 'star' : 'off'); grid.append(c); });
      return [el('b', '', `Trophies: ${G.trophies.length} of ${all.length}`), el('div', '', G.statue ? '🎁 You got them all! Go and look at your statue.' : '🎁 Get them all to win a secret prize!'), grid];
    }
  };
  $('cups').onclick = () => { tab = 'trophies'; draw(); };

  // ---------- Making up a recipe ----------
  let M = null, hand = 'sprinkles', sprinkle = 0;   // sprinkle: 0 is rainbow, then the same colours as frosting
  function openMaker() { M = { base: G.bases[0], frosting: 0, glaze: false, tops: [] }; if (!G.tops.includes(hand)) hand = G.tops[0]; $('mtext').value = ''; $('mname').hidden = mode === 'guest'; $('makerbox').hidden = false; drawMaker(); }
  const spare = k => (G.supplies[k] || 0) - (R.needs(M)[k] || 0);
  const tidy = () => { M.tops = M.tops.filter(t => Art.fits(M, t[1], t[2])); drawMaker(); };
  function swatch(name, color, on, fn) { const b = btn('', fn, 'sw' + (on ? ' on' : '')); b.style.background = color; b.title = name; b.setAttribute('aria-label', name); return b; }
  function drawMaker() {
    const c = $('plate').getContext('2d'); c.setTransform(6.4, 0, 0, 6.4, 0, 0); c.clearRect(0, 0, 100, 100); Art.treat(c, M);
    $('mbase').replaceChildren(el('b', '', 'Treat'), ...G.bases.map(k => btn(R.BASES[k].name, () => { M.base = k; tidy(); }, M.base === k ? 'on' : '')));
    const shiny = G.tops.includes('glaze'), coat = (text, on, fn) => btn(text, fn, on ? 'on small' : 'small'), glaze = coat(shiny ? 'Glaze' : `Glaze 🔒 unlock it in Supplies for $${R.SUPPLIES.glaze.unlock}`, M.frosting != null && M.glaze, () => { M.glaze = true; M.frosting = M.frosting || 0; tidy(); }); glaze.disabled = !shiny;
    $('mfrost').replaceChildren(el('b', '', 'Frosting or glaze'), coat('Frosting', M.frosting != null && !M.glaze, () => { M.glaze = false; M.frosting = M.frosting || 0; tidy(); }), glaze, coat('None', M.frosting == null, () => { M.frosting = null; M.glaze = false; tidy(); }), el('b', '', 'Colour'), ...Art.COLORS.map(([name, color], i) => swatch(name, color, M.frosting === i, () => { M.frosting = i; drawMaker(); })));
    $('mtops').replaceChildren(el('b', '', `Toppings: tap your treat! (${M.tops.length} of ${R.MAX_TOPS})`), ...G.tops.filter(k => !R.SUPPLIES[k].coat).map(k => { const b = btn('', () => { hand = k; drawMaker(); }, 'top' + (hand === k ? ' on' : '')); b.append(k === 'sprinkles' ? Art.sprinklePic(sprinkle) : Art.supplyPic(k), String(Math.max(0, spare(k)))); b.title = R.SUPPLIES[k].name; b.setAttribute('aria-label', `${R.SUPPLIES[k].name}, ${spare(k)} left`); return b; }));
    $('msprink').hidden = hand !== 'sprinkles';
    $('msprink').replaceChildren(el('b', '', 'Sprinkle colour'), swatch('Rainbow', 'conic-gradient(#ff5b8d,#ffd23f,#7ed957,#4fc3f7,#b07bf5,#ff5b8d)', sprinkle === 0, () => { sprinkle = 0; drawMaker(); }), ...Art.COLORS.map(([name, color], i) => swatch(name, color, sprinkle === i + 1, () => { sprinkle = i + 1; drawMaker(); })));
    const no = R.missing(G, M); $('mprice').replaceChildren(needList(M), el('div', no.length ? 'low' : '', no.length ? `You need more ${no.map(k => R.SUPPLIES[k].name.toLowerCase()).join(' and ')}!` : `Sells for $${R.price(G, M)}`));
    $('mbake').disabled = no.length > 0; $('undo').disabled = $('clear').disabled = !M.tops.length; $('mclose').hidden = !G.recipes.length && !no.length;
  }
  $('plate').addEventListener('pointerdown', e => {
    const b = $('plate').getBoundingClientRect(), x = Math.round((e.clientX - b.left - 4) / (b.width - 8) * 100), y = Math.round((e.clientY - b.top - 4) / (b.height - 8) * 100);
    if (M.tops.length >= R.MAX_TOPS || spare(hand) < 1 || x < 0 || y < 0 || x > 100 || y > 100 || !Art.fits(M, x, y)) return;
    M.tops.push([hand, x, y, Math.floor(Math.random() * 360), hand === 'sprinkles' ? sprinkle : 0]); drawMaker();
  });
  $('undo').onclick = () => { M.tops.pop(); drawMaker(); };
  $('clear').onclick = () => { M.tops = []; drawMaker(); };
  $('mclose').onclick = () => { $('makerbox').hidden = true; };
  $('mbake').onclick = () => { if (go('invent', Object.assign({}, M, { name: mode === 'guest' ? '' : $('mtext').value }))) { $('makerbox').hidden = true; tab = 'recipes'; draw(); } else drawMaker(); };

  $('open').onclick = async () => { if (!await claim()) { $('neterror').textContent = TWICE; return; } if (!mode) start('solo', load() || R.create()); };
  $('reset').onclick = async () => {
    const b = $('reset'), calm = 'Start over with a new bakery';
    if (b.dataset.sure) { delete b.dataset.sure; if (!await claim()) { b.textContent = calm; $('neterror').textContent = TWICE; return; } try { localStorage.removeItem(SAVE); } catch (e) { /* nothing saved */ } menu(); return; }
    b.dataset.sure = 1; b.textContent = 'Are you sure? Your old bakery will be gone!'; setTimeout(() => { if (b.dataset.sure) { delete b.dataset.sure; b.textContent = calm; } }, 4000);
  };
  $('leave').onclick = () => menu(); addEventListener('pagehide', save);
  menu();
})();
