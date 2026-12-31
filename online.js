// Online rooms for The Bakery. The room maker's device runs the bakery and sends out how it looks. Friends send what they tap.
// Players are only colours, and the names people type for recipes are never sent.
(function (root) {
  'use strict';
  const VERSION = 10, ROOMS = 'bakery/rooms', MAX = 4, COLORS = 8;
  const NO_SERVER = "Can't reach the game server. Check the internet connection.";
  const db = root.firebase ? (firebase.initializeApp({
    apiKey: 'AIzaSyAsJboNGVuESMhkivllUD0o8MUB5LUCMRQ',
    authDomain: 'kvgames.firebaseapp.com',
    databaseURL: 'https://kvgames-default-rtdb.firebaseio.com',
    projectId: 'kvgames',
    storageBucket: 'kvgames.firebasestorage.app',
    messagingSenderId: '463308384695',
    appId: '1:463308384695:web:5d57623ebd52101ad26032'
  }), firebase.database()) : null;
  const myId = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  let room = null;   // { code, ref, host, color, stop }

  const freeColor = used => { for (let c = 0; c < COLORS; c++) if (!used.includes(c)) return c; return 0; };
  function genCode() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)];
    return s;
  }
  // Firebase can wait forever when there's no internet, so give up after a while.
  const soon = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(NO_SERVER)), 12000))]);
  function friendly(e) {
    if (/permission/i.test(e.message + e.code)) return "Online play isn't turned on yet. A parent has to turn on the Bakery database rule.";
    return e.nice ? e.message : NO_SERVER;
  }
  const nice = text => Object.assign(new Error(text), { nice: true });

  async function create(on) {
    if (!db) throw new Error(NO_SERVER);
    try {
      let code, ref;
      for (let i = 0; i < 10; i++) {
        code = genCode(); ref = db.ref(`${ROOMS}/${code}`);
        if (!(await soon(ref.get())).exists()) break;
      }
      await soon(ref.set({ host: myId, v: VERSION, created: firebase.database.ServerValue.TIMESTAMP, players: { [myId]: 0 } }));
      ref.onDisconnect().remove();
      enter(code, ref, true, on);
    } catch (e) { throw new Error(friendly(e)); }
  }

  async function join(code, on) {
    if (!db) throw new Error(NO_SERVER);
    try {
      const ref = db.ref(`${ROOMS}/${code}`), st = (await soon(ref.get())).val();
      if (!st || !st.host) throw nice(`There's no bakery ${code}.`);
      if (st.v !== VERSION) throw nice('That bakery has a different version. Everybody needs to refresh the page.');
      const res = await soon(ref.child('players').transaction(p => {
        if (!p) return p;   // Firebase tries with an empty guess first
        if (Object.keys(p).length >= MAX) return;
        p[myId] = freeColor(Object.values(p));
        return p;
      }));
      if (!res.committed || !res.snapshot.exists()) throw nice('That bakery is full.');
      ref.child(`players/${myId}`).onDisconnect().remove();
      enter(code, ref, false, on);
    } catch (e) { throw new Error(friendly(e)); }
  }

  // on: { players(p), closed(), and for friends: recipes(text), state(text), or for the room maker: act(id, what) }
  function enter(code, ref, host, on) {
    const r = room = { code, ref, host, color: 0, stop: [] };
    const hear = (what, event, fn) => { const c = ref.child(what), cb = c.on(event, snap => { if (room === r) fn(snap); }); r.stop.push(() => c.off(event, cb)); };
    hear('players', 'value', s => { const p = s.val() || {}; if (myId in p) r.color = p[myId]; on.players(p); });
    if (host) hear('acts', 'child_added', s => { const a = s.val(); ref.child(`acts/${s.key}`).remove(); if (a && typeof a.by === 'string' && typeof a.do === 'string') on.act(a.by, a.do); });
    else {
      hear('host', 'value', s => { if (!s.exists()) { leave(); on.closed(); } });
      hear('recipes', 'value', s => { if (s.exists()) on.recipes(s.val()); });
      hear('state', 'value', s => { if (s.exists()) on.state(s.val()); });
      // If a friend's internet blinks off and on, put them back in.
      const link = db.ref('.info/connected'); let first = true;
      const linked = link.on('value', snap => {
        if (room !== r || !snap.val()) return;
        if (first) { first = false; return; }
        const mine = ref.child(`players/${myId}`); mine.onDisconnect().remove(); mine.set(r.color);
      });
      r.stop.push(() => link.off('value', linked));
    }
  }

  function leave() {
    const r = room;
    if (!r) return;
    room = null; r.stop.forEach(f => f());
    const gone = r.host ? r.ref : r.ref.child(`players/${myId}`);
    gone.onDisconnect().cancel(); gone.remove();
  }

  root.Online = {
    myId, create, join, leave,
    code: () => room && room.code, isHost: () => !!room && room.host,
    send: text => room && room.ref.child('acts').push({ by: myId, do: text }),
    share: (what, text) => room && room.ref.child(what).set(text)
  };
})(this);
