/* =====================================================================
   IL TAXI DEL SOLE E DELLA LUNA
   Funzione allenata: flessibilità cognitiva (lasciare una regola che
   funzionava e usarne un'altra sulla stessa cosa); dal livello 7 anche
   memoria di lavoro (ricordare quale regola vale quando il cielo è coperto).

   Il cucciolo ha imparato a volare e porta in groppa gli animali del bosco.
   Con il Sole si mangia: conta il cibo che l'animale ha con sé. Con la Luna si
   dorme: conta quanto è grande, a ognuno il letto della sua misura.
   Lo stesso topo gigante di giorno va alla casa con il formaggio, di notte a
   quella con il letto grande. Il cielo dice che cosa conta, mai dove andare.
   L'errore è piccolo e sempre uguale: l'animale resta in groppa e si tocca la
   pancia o sbadiglia. Una partita = 15 consegne = 3 gemme. Non si perde mai.

   Livelli (il bambino non li vede), una novità per livello:
   1  due case, un cambio dopo la prima gemma (lo chiama lui toccando il Sole)
   2  due case, si torna al primo cielo
   3  tre case
   4  il cambio arriva dentro la gemma, sempre chiamato da lui
   5  il primo cambio è suo, gli altri due sono del bosco
   6  due cambi per gemma
   7  dopo la prima consegna una nuvola copre il cielo (un tocco la sposta)
   8  a volte torna lo stesso cielo
   9  ogni partita è uno dei livelli 5-8
   ===================================================================== */
(function () {
  const ID = 'bosco', LAND = 'bosco';
  const NS = 'http://www.w3.org/2000/svg';
  const PER_GEM = 5, GEMS = 3, TOTAL = PER_GEM * GEMS;

  /* ---------------- motore: radure, animali, cambi del cielo ----------------
     Separato dai disegni: la prova automatica (strumenti/prove/bosco-radure.js) usa queste stesse funzioni. */
  const FOODS = ['formaggio', 'carota', 'noci'], SIZES = ['p', 'm', 'g'];
  /* slot = un cambio previsto. lo: da quante consegne si può; hi: da quante consegne si aspetta solo lui; end: oltre, salta.
     border: tra una gemma e l'altra (c'è la festa in mezzo) */
  const LEVELS = {
    1: { houses: 2, border: [5] },
    2: { houses: 2, border: [5, 10] },
    3: { houses: 3, border: [5, 10] },
    4: { houses: 3, per: 1 },
    5: { houses: 3, per: 1, wood: true },
    6: { houses: 3, per: 2, wood: true },
    7: { houses: 3, per: 2, wood: true, cloud: true },
    8: { houses: 3, per: 2, wood: true, cloud: true, same: true },
    9: { mix: [5, 6, 7, 8] }
  };
  const ONE = [2, 3], TWO = [[1, 3], [1, 4], [2, 4]];               // dopo quale consegna della gemma
  const SAME = [[1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 5]];    // quali discese su 6 riportano lo stesso cielo: mai la prima, mai due di fila

  const other = sky => (sky === 'sole' ? 'luna' : 'sole');
  const perms = a => (a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map(r => [x, ...r])));
  /* tutte le radure possibili: ogni casa ha un cibo e un letto, nessuno si ripete */
  function allClearings(n) {
    if (n === 2) {
      const out = [];
      FOODS.forEach(a => FOODS.forEach(b => { if (a !== b) [['p', 'g'], ['g', 'p']].forEach(k => out.push([{ f: a, k: k[0] }, { f: b, k: k[1] }])); }));
      return out;
    }
    return perms(FOODS).flatMap(fs => perms(SIZES).map(ks => fs.map((f, i) => ({ f, k: ks[i] }))));
  }
  const homeOf = (c, it, sky) => c.findIndex(h => (sky === 'sole' ? h.f === it.f : h.k === it.k));
  const itemsOf = c => c.flatMap(a => c.map(b => ({ f: a.f, k: b.k })));
  const moves = (c, it) => homeOf(c, it, 'sole') !== homeOf(c, it, 'luna');   // cambia casa con il cielo?
  const same = (a, b) => !!a && !!b && a.f === b.f && a.k === b.k;
  const FIRST = {
    clearing: [{ f: 'formaggio', k: 'p' }, { f: 'carota', k: 'g' }],
    items: ['Tp', 'Cg', 'Tp', 'Tg', 'Cp', 'Tg', 'Cp', 'Cg', 'Tg', 'Cp', 'Tg', 'Cp', 'Tp', 'Tg', 'Cp']
      .map(s => ({ f: s[0] === 'T' ? 'formaggio' : 'carota', k: s[1] })),
    lit: [3, 4, 5]    // consegne (da 0) con la casa già illuminata
  };
  const SAFE3 = [{ f: 'formaggio', k: 'p' }, { f: 'carota', k: 'g' }, { f: 'noci', k: 'm' }];

  /* i cambi di una partita. pattern: per la prova automatica, le scelte già fatte */
  function buildSlots(cfg, o = {}) {
    const lv = LEVELS[cfg], rnd = o.rnd || Math.random, pk = a => a[Math.floor(rnd() * a.length)];
    if (lv.border) return lv.border.map(n => ({ lo: n, hi: n, end: n, border: true }));
    const out = [];
    for (let g = 0; g < GEMS; g++) {
      const b = g * PER_GEM, end = b + PER_GEM - 1;
      if (lv.per === 1) {
        const at = o.pattern ? o.pattern[g] : lv.wood && o.firstWood ? 3 : pk(ONE);
        // quando chiama lui: può dalla seconda consegna, dopo la terza lo si aspetta
        out.push(!lv.wood || g === 0 ? { lo: b + 2, hi: b + 3, end } : { lo: b + at, hi: b + at, end });
      } else {
        const p = o.pattern ? o.pattern[g] : pk(TWO);
        out.push(g === 0 ? { lo: 1, hi: 2, end } : { lo: b + p[0], hi: b + p[0], end });
        out.push({ lo: b + p[1], hi: b + p[1], end });
      }
    }
    return out;
  }

  /* una partita: chi arriva, quale cielo, quando si cambia, com'è andata. Nessun disegno e nessun tempo qui dentro. */
  function newRun(o) {
    const lv = LEVELS[o.cfg], rnd = o.rnd || Math.random, c = o.clearing, two = c.length === 2;
    const pk = a => a[Math.floor(rnd() * a.length)];
    const R = {
      cfg: o.cfg, lv, c, sky: o.sky, first: !!o.first, n: 0, cur: null, wait: null, pair: null, errs: 0, clean: true, badRun: 0, covered: false, fallback: 0,
      slots: buildSlots(o.cfg, o), changes: [], lastChange: -9, lastBack: false, skipped: 0, booked: false,
      sameAt: lv.same ? (o.same || pk(SAME)) : [], hist: [], still: [], rec: null
    };
    // livelli 1-2: cinque animali che non cambiano casa (uno nella prima gemma, due nelle altre), mai tra i primi due di una gemma
    if (two && !R.first) {
      const three = [2, 3, 4], b = pk(three), d = pk(three);
      R.still = [pk(three)].concat(three.filter(x => x !== b).map(x => PER_GEM + x), three.filter(x => x !== d).map(x => 2 * PER_GEM + x));
    }
    const slot = () => { while (R.slots.length && R.n > R.slots[0].end) { R.slots.shift(); R.skipped++; } return R.slots[0]; };
    const mine = () => !lv.wood || !R.changes.length;   // il prossimo cambio lo chiama il bambino?
    /* il cambio che può arrivare adesso (tra una consegna e l'altra, o prima che il passeggero parta).
       must: il passeggero aspetta finché il cielo non cambia. Tra due cambi almeno due consegne.
       Quelli del bosco mai dopo una consegna con un errore; quello chiamato da lui parte comunque */
    R.gate = () => {
      const s = slot();
      if (!s || R.n < s.lo || R.n - R.lastChange < 2) return null;
      const by = mine() ? 'lui' : 'bosco';
      if (by === 'bosco' && !R.clean) return null;
      return { by, must: by === 'bosco' || R.n >= s.hi || R.booked };
    };
    /* un tocco sull'astro quando non può partire subito: si prenota? (dal livello 5 solo se il cambio è possibile) */
    R.canBook = () => !!slot() && mine() && (!lv.wood || !!R.gate());
    const nextBack = () => R.sameAt.includes(R.changes.length);
    R.change = how => {
      const back = nextBack();   // livello 8: torna lo stesso cielo
      R.slots.shift(); R.booked = false; R.covered = false;
      if (!back) R.sky = other(R.sky);
      R.lastChange = R.n; R.lastBack = back;
      R.changes.push({ after: R.n, how, sky: R.sky, back, err: R.n > 0 && !R.clean });   // err: chiamato con un errore nell'ultima consegna
      return { back, sky: R.sky };
    };
    /* quante consegne di fila nella stessa casa, alla fine dell'elenco */
    const run = hs => { let k = 0; for (let i = hs.length - 1; i >= 0 && hs[i] === hs[hs.length - 1]; i--) k++; return k; };
    const houses = () => R.hist.map(x => x.house);
    const prevItem = () => (R.hist.length ? R.hist[R.hist.length - 1].it : null);
    /* mai più di tre volte di fila la stessa casa (con due case, mai più di due alla fine di una gemma: dopo si offrono i due animali) */
    const okItem = (it, n, skies, hs) => skies.every(s => {
      const h = homeOf(c, it, s);
      return h >= 0 && run(hs.concat(h)) <= (two && n % PER_GEM === PER_GEM - 1 ? 2 : 3);
    });
    const kindOk = (it, n) => (two ? moves(c, it) !== R.still.includes(n) : moves(c, it));
    const safe = () => { R.fallback++; const l = itemsOf(c).filter(it => moves(c, it)); return pk(l.filter(it => !same(it, prevItem()))) || l[0]; };
    /* i due che si offrono all'inizio di una gemma: diversi per cibo e per misura, buoni in tutti e due gli ordini.
       Dopo un cambio, metà delle volte uno dei due è l'ultimo passeggero */
    R.offer = () => {
      if (R.first && R.n < 2 * PER_GEM) return null;
      if (R.first) { R.pair = [FIRST.items[R.n], FIRST.items[R.n + 1]]; return R.pair; }
      const hs = houses(), prev = prevItem();
      const later = lv.per === 2 ? ['sole', 'luna'] : [R.sky];     // il secondo può trovare già l'altro cielo
      const l = itemsOf(c).filter(it => kindOk(it, R.n)), out = [];
      l.forEach(a => l.forEach(b => {
        if (a.f === b.f || a.k === b.k) return;
        const fits = (x, y) => okItem(x, R.n, [R.sky], hs) && kindOk(y, R.n + 1) && okItem(y, R.n + 1, later, hs.concat(homeOf(c, x, R.sky)));
        if (fits(a, b) && fits(b, a)) out.push([a, b]);
      }));
      const three = p => R.n > 1 && same(prev, R.hist[R.n - 2].it) && (same(p[0], prev) || same(p[1], prev));
      const has = p => same(p[0], prev) || same(p[1], prev);
      const again = R.lastChange === R.n && rnd() < 0.5;
      const good = out.filter(p => has(p) === again && !three(p));
      if (good.length || out.length) { R.pair = pk(good.length ? good : out); return R.pair; }
      const a = safe();
      R.pair = [a, itemsOf(c).find(it => moves(c, it) && it.f !== a.f && it.k !== a.k) || a];
      return R.pair;
    };
    /* il prossimo passeggero. choice: 0 o 1, quale dei due offerti; change: il cielo sta per cambiare, prima che lui parta */
    R.next = (choice, change) => {
      const take = it => {
        R.errs = 0; R.cur = it;
        // dopo tre consegne di fila con un errore la casa è già illuminata: così riesce, e il cambio può arrivare
        R.lit = R.first && FIRST.lit.includes(R.n) ? 'prima' : R.badRun >= 3 ? 'gioco' : null;
        R.rec = { it, first: null, kind: null, errs: 0, lit: R.lit, head: 0, cloud: 0 };
        return it;
      };
      if (R.pair && R.n % PER_GEM === 0) { const p = R.pair; R.pair = null; R.wait = p[choice ? 0 : 1]; return take(p[choice || 0]); }
      if (R.wait) { const w = R.wait; R.wait = null; return take(w); }
      if (R.first) return take(FIRST.items[R.n]);
      const g = R.gate(), prev = prevItem(), down = change || R.lastChange === R.n;
      const skies = change ? [nextBack() ? R.sky : other(R.sky)] : g && !g.must ? ['sole', 'luna'] : [R.sky];
      // mai tre volte di fila lo stesso animale (con due case, mai due volte alla fine di una gemma: dopo si offrono tutti e due)
      const tired = it => same(it, prev) && ((R.n > 1 && same(it, R.hist[R.n - 2].it)) || (two && R.n % PER_GEM === PER_GEM - 1));
      const l = itemsOf(c).filter(it => kindOk(it, R.n) && !tired(it) && okItem(it, R.n, skies, houses()));
      // subito dopo una discesa: metà delle volte lo stesso animale di prima, che il cielo sia cambiato o no
      if (down && l.some(it => same(it, prev)) && rnd() < 0.5) return take(l.find(it => same(it, prev)));
      // con due case, un po' più spesso di nuovo nella stessa casa: così "una volta di qua e una di là" non funziona
      if (two && !down && rnd() < 0.4) {
        const stay = l.filter(it => homeOf(c, it, R.sky) === R.hist[R.n - 1].house);
        if (stay.length) return take(pk(stay));
      }
      const l2 = two && !down ? l : l.filter(it => !same(it, prev));
      return take(l2.length ? pk(l2) : l.length ? pk(l) : safe());
    };
    R.target = () => homeOf(c, R.cur, R.sky);
    /* aiuto chiesto due volte: la casa si illumina, e questa consegna non è né giusta né sbagliata */
    R.help = () => { R.rec.head++; R.covered = false; if (R.rec.head >= 2 && !R.lit) { R.lit = 'aiuto'; if (R.rec.first === null) R.rec.lit = 'aiuto'; } return R.rec.head; };
    /* consegna: { ok } oppure { ok: false, kind }: 'altra' = la casa dell'altro cielo, 'nessuna' = una casa che non va mai bene */
    R.deliver = h => {
      const t = R.target(), r = R.rec;
      const kind = h === t ? null : h === homeOf(c, R.cur, other(R.sky)) ? 'altra' : 'nessuna';
      if (r.first === null) { r.first = h; r.kind = kind; }
      if (kind) {
        R.errs++; r.errs++; R.covered = false;
        if (R.errs >= 2 && !R.lit) R.lit = 'errore';
        return { ok: false, kind, errs: R.errs };
      }
      R.clean = R.errs === 0; R.badRun = R.clean ? 0 : R.badRun + 1;
      r.sky = R.sky; r.house = h; r.moves = moves(c, R.cur);
      r.after = R.lastChange === R.n ? (R.lastBack ? 'stesso' : 'vero') : null;
      r.afterErr = !!r.after && R.changes[R.changes.length - 1].err;
      R.hist.push(r); R.n++; R.lit = null;
      if (lv.cloud && R.changes.length) R.covered = true;
      return { ok: true };
    };
    return R;
  }

  /* ---------------- misure e livello (regole del neuropsicologo, 23/12/2026) ----------------
     Giusta al primo colpo: la prima casa è quella giusta e non era già illuminata. Riaprire la nuvola o chiedere una volta
     alla testa del drago non toglie niente. Illuminata su richiesta (o dopo tre consegne con errore): né giusta né sbagliata.
     Quelle illuminate nella primissima partita contano per il livello ma restano fuori dalle misure. */
  function statsOf(hist, changes) {
    const right = r => r.kind === null && (!r.lit || r.lit === 'prima');
    const cnt = (l, f) => l.filter(f).length, free = hist.filter(r => !r.lit);
    const pair = l => ({ n: l.length, ok: cnt(l, r => r.kind === null) });
    const errs = s => { const l = free.filter(r => r.sky === s); return { n: l.length, err: cnt(l, r => r.kind !== null) }; };
    return {
      right: cnt(hist, right), helped: cnt(hist, r => r.lit === 'aiuto' || r.lit === 'gioco'),
      afterTrue: pair(free.filter(r => r.after === 'vero')), afterSame: pair(free.filter(r => r.after === 'stesso')), others: pair(free.filter(r => !r.after)),
      errOther: cnt(free, r => r.kind === 'altra'), errNone: cnt(free, r => r.kind === 'nessuna'),
      sun: errs('sole'), moon: errs('luna'), cloud: hist.reduce((a, r) => a + (r.cloud || 0), 0),
      changes: cnt(changes, x => !x.back), sameSky: cnt(changes, x => x.back)
    };
  }
  /* per salire: in tutto nelle due partite. ch: cambi veri; t: prima scelta dopo un cambio vero; same: anche dopo lo stesso cielo; days: giorni di gioco */
  const UP = {
    1: { days: 1 }, 2: { ch: 4, t: 3 / 4, days: 1 }, 3: { ch: 4, t: 3 / 4, days: 1 }, 4: { ch: 5, t: 2 / 3, days: 1 }, 5: { ch: 5, t: 2 / 3, days: 2 },
    6: { ch: 8, t: 2 / 3, days: 2 }, 7: { ch: 8, t: 2 / 3, days: 2 }, 8: { ch: 6, t: 2 / 3, same: 3, days: 2 }
  };
  const valid = s => s.completed && !s.easyAccepted;
  /* le ultime partite allo stesso livello, dalla più recente; chi è uscito a metà senza un errore non conta */
  function streakAt(sessions, level) {
    const out = [];
    for (let i = sessions.length - 1; i >= 0 && sessions[i].level === level; i--) if (!sessions[i].ignored) out.push(sessions[i]);
    return out;
  }
  function shouldRise(sessions, level) {
    const u = UP[level], all = streakAt(sessions, level), two = [];
    if (!u) return false;
    for (const s of all) {
      if (valid(s)) two.push(s);
      else if (s.easyAccepted || s.exitAfterFail) break;   // azzera la serie
      if (two.length === 2) break;
    }
    if (two.length < 2 || !two.every(s => s.right >= 12)) return false;
    if (new Set(all.filter(s => s.completed).map(s => s.day || s.date.slice(0, 10))).size < u.days) return false;
    const sum = (k, f) => two.reduce((a, s) => a + (s[k] ? s[k][f] : 0), 0);
    if (u.ch && two.reduce((a, s) => a + s.changes, 0) < u.ch) return false;
    if (u.t && !(sum('afterTrue', 'n') > 0 && sum('afterTrue', 'ok') / sum('afterTrue', 'n') >= u.t - 1e-9)) return false;
    if (u.same && !(sum('afterSame', 'n') >= u.same && sum('afterSame', 'ok') / sum('afterSame', 'n') >= 2 / 3 - 1e-9)) return false;
    return true;
  }
  /* si scende dopo due partite valide di fila con almeno 5 errori "altra regola". Le partite segnate "Apposta" non contano */
  function shouldDrop(sessions, level) {
    if (level <= 1) return false;
    const two = streakAt(sessions, level).filter(s => valid(s) && s.onPurpose !== 'si').slice(0, 2);
    return two.length === 2 && two.every(s => s.errOther >= 5);
  }

  /* radura della partita: abbinamento cibo-letto diverso da quello della partita prima */
  function pickClearing(cfg, last, rnd) {
    const n = LEVELS[cfg].houses, r = rnd || Math.random;
    const key = c => c.map(h => h.f + h.k).sort().join(',');
    let l = allClearings(n).filter(c => c.length === n && itemsOf(c).filter(it => moves(c, it)).length >= 2);
    const l2 = l.filter(c => key(c) !== last);
    if (l2.length) l = l2;
    return l.length ? l[Math.floor(r() * l.length)] : (n === 2 ? FIRST.clearing : SAFE3);
  }
  const clearingKey = c => c.map(h => h.f + h.k).sort().join(',');

  /* tutti gli schemi dei cambi di un livello, per la prova automatica */
  function allPatterns(cfg) {
    const lv = LEVELS[cfg];
    if (lv.border) return [{}];
    const one = lv.per === 1 ? ONE : TWO, out = [];
    one.forEach(a => one.forEach(b => one.forEach(d => (lv.same ? SAME : [null]).forEach(s => out.push({ pattern: [a, b, d], same: s })))));
    return out;
  }

  /* ---------------- misure della scena (1200 x 800) ---------------- */
  const HX = { 2: [370, 830], 3: [290, 600, 910] }, HY = 560;           // case: centro e pavimento
  const ASTRO = { x: 600, y: 118 }, HEAD = { x: 84, y: 232 }, START = { x: 600, y: 772 };
  const LOGS = [{ x: 215, y: 752 }, { x: 395, y: 752 }], NEST = { x: 1085, y: 742 };
  const SCALE = { p: 0.48, m: 0.79, g: 1.13 };                            // animali e incavi dei letti: stessa scala
  const CS = 1.2;                                                        // cucciolo
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const INK = '#3A2E4A';
  const HAND = 'M-10,-40 v60 m0,-30 c0,-10 18,-10 18,0 v20 m0,-14 c0,-10 16,-10 16,0 v16 m0,-10 c0,-8 14,-8 14,0 v24 c0,26 -18,40 -40,40 c-18,0 -26,-10 -34,-24 l-14,-26 c-6,-10 6,-16 14,-8 l10,10 v-48 c0,-12 26,-12 26,0';

  /* ---------------- suoni del bosco ---------------- */
  const t3 = (fs, gap, dur, vol, type) => fs.forEach((f, i) => Sound.tone(type || 'triangle', f, f, dur, vol, i * gap));
  const S = {
    hop() { Sound.tone('sine', 330, 440, 0.12, 0.1); },
    fly() { Sound.noise(0.35, 'lowpass', 700, 0.7, 0.045, 0.1); },
    gnam() { Sound.tone('triangle', 392, 392, 0.12, 0.11); Sound.tone('triangle', 523, 523, 0.18, 0.11, 0.14); Sound.noise(0.08, 'highpass', 1800, 1, 0.08); },
    ron() { Sound.tone('sine', 196, 262, 0.5, 0.11); Sound.noise(0.6, 'bandpass', 500, 1, 0.05, 0.2); },
    flower() { Sound.tone('sine', 1047, 1047, 0.3, 0.06); },
    err() { Sound.tone('triangle', 294, 294, 0.09, 0.09); Sound.tone('triangle', 247, 247, 0.12, 0.08, 0.12); },   // due colpetti di legno: mai una voce
    sole() { t3([523, 659, 784], 0.13, 0.28, 0.1); },
    luna() { t3([440, 523, 659], 0.24, 0.5, 0.08, 'sine'); },
    cart() { [0, 0.16, 0.32, 0.48].forEach(w => { Sound.tone('triangle', 520, 380, 0.05, 0.07, w); Sound.tone('sine', 2637, 2637, 0.12, 0.018, w); }); },
    book() { Sound.tone('sine', 1319, 1319, 0.5, 0.09); },
    stretch() { Sound.tone('sine', 262, 392, 1.2, 0.09); },
    ciao() { Sound.tone('sine', 880, 988, 0.15, 0.07); },
    cloud() { Sound.noise(0.5, 'lowpass', 900, 0.6, 0.06, 0.15); },
    lit() { Sound.tone('sine', 523, 523, 0.6, 0.06); Sound.tone('sine', 784, 784, 0.6, 0.05); },
    mm() { Sound.tone('sine', 200, 240, 0.2, 0.1); Sound.tone('sine', 240, 300, 0.25, 0.1, 0.22); },
    ting() { Sound.tone('sine', 2093, 2093, 0.5, 0.08); },
    chirp(k) { Sound.tone('sine', 1500 + 200 * k, 2100 + 200 * k, 0.08, 0.05); Sound.tone('sine', 1700 + 200 * k, 2300 + 200 * k, 0.08, 0.05, 0.12); }
  };

  /* ---------------- disegni ---------------- */
  const FOOD = {
    formaggio: `<path d="M-30,16 L-30,0 L22,-22 C30,-14 32,-6 32,0 L32,16 Z" fill="#F7CF4D" stroke="#A87A14" stroke-width="4" stroke-linejoin="round"/>
      <path d="M-30,0 L32,0" stroke="#A87A14" stroke-width="3.5"/><circle cx="-12" cy="8" r="5" fill="#D9A62A"/><circle cx="12" cy="7" r="4" fill="#D9A62A"/><circle cx="14" cy="-9" r="3.6" fill="#D9A62A"/>`,
    carota: `<path d="M-10,-24 q-10,-12 -2,-16 q4,4 4,12 q2,-14 10,-14 q2,8 -4,16 q10,-8 14,-2 q-4,8 -14,8" fill="#5FAF4A" stroke="#2F6B2A" stroke-width="3" stroke-linejoin="round" transform="translate(0,6)"/>
      <path d="M-14,-14 C-6,-22 10,-22 16,-14 C16,2 8,20 0,30 C-8,20 -16,2 -14,-14 Z" fill="#F08A2C" stroke="#A8500E" stroke-width="4" stroke-linejoin="round"/>
      <path d="M-10,-4 h9 M4,4 h8 M-7,12 h7" stroke="#A8500E" stroke-width="3" stroke-linecap="round"/>`,
    noci: `<g stroke="#5E3A1A" stroke-width="3.5"><ellipse cx="-15" cy="10" rx="15" ry="14" fill="#B57A42"/><ellipse cx="15" cy="10" rx="15" ry="14" fill="#B57A42"/><ellipse cx="0" cy="-11" rx="15" ry="14" fill="#C98D52"/></g>
      <g fill="none" stroke="#5E3A1A" stroke-width="2.5" stroke-linecap="round"><path d="M-15,-2 v24 M15,-2 v24 M0,-23 v24"/><path d="M-23,6 q4,4 0,9 M-7,6 q-4,4 0,9 M7,6 q4,4 0,9 M23,6 q-4,4 0,9"/></g>`
  };
  /* gli animali: seduti di fronte, corpo uguale per tutti; orecchie, coda e muso fanno la specie. food: il cibo della specie */
  const earsRound = (c, d) => `<g stroke="${d}" stroke-width="3.5"><circle cx="-24" cy="-83" r="15" fill="${c}"/><circle cx="24" cy="-83" r="15" fill="${c}"/></g>`;
  const SPEC = {
    topo: { food: 'formaggio', c: '#A7A3B8', d: '#77728C', b: '#E4E1EC',
      tail: `<path d="M22,-8 C46,-6 50,-28 40,-34" fill="none" stroke="#D99AA8" stroke-width="6" stroke-linecap="round"/>`,
      ears: earsRound('#A7A3B8', '#77728C') + `<circle cx="-24" cy="-83" r="8.5" fill="#F0B9C4"/><circle cx="24" cy="-83" r="8.5" fill="#F0B9C4"/>`,
      face: `<path d="M-24,-55 h-14 M-24,-50 l-13,5 M24,-55 h14 M24,-50 l13,5" stroke="#77728C" stroke-width="2" stroke-linecap="round"/>` },
    coniglio: { food: 'carota', c: '#F1E3CF', d: '#B59468', b: '#FFFAF0',
      tail: `<circle cx="27" cy="-14" r="10" fill="#fff" stroke="#B59468" stroke-width="3"/>`,
      ears: `<g class="earUp"><g stroke="#B59468" stroke-width="3.5"><ellipse cx="-12" cy="-92" rx="9" ry="21" fill="#F1E3CF" transform="rotate(-10 -12 -92)"/><ellipse cx="13" cy="-92" rx="9" ry="21" fill="#F1E3CF" transform="rotate(12 13 -92)"/></g>
        <ellipse cx="-12" cy="-92" rx="4" ry="13" fill="#F0B9C4" transform="rotate(-10 -12 -92)"/><ellipse cx="13" cy="-92" rx="4" ry="13" fill="#F0B9C4" transform="rotate(12 13 -92)"/></g>`,
      earsDown: `<g class="earDown" stroke="#B59468" stroke-width="3.5"><ellipse cx="-30" cy="-60" rx="9" ry="20" fill="#F1E3CF" transform="rotate(14 -30 -60)"/><ellipse cx="30" cy="-60" rx="9" ry="20" fill="#F1E3CF" transform="rotate(-14 30 -60)"/></g>`,
      face: `<rect x="-5" y="-45" width="10" height="8" rx="2" fill="#fff" stroke="#B59468" stroke-width="2"/>` },
    scoiattolo: { food: 'noci', c: '#C8703A', d: '#8A4418', b: '#F6D9B4',
      tail: `<path d="M18,-4 C58,0 62,-50 44,-72 C38,-82 22,-76 28,-64 C36,-48 30,-24 14,-18 Z" fill="#B45E2A" stroke="#8A4418" stroke-width="4" stroke-linejoin="round"/>`,
      ears: `<g fill="#C8703A" stroke="#8A4418" stroke-width="3.5" stroke-linejoin="round"><path d="M-27,-72 L-26,-98 L-9,-82 Z"/><path d="M27,-72 L26,-98 L9,-82 Z"/></g>`, face: '' },
    // ospiti: specie nuove con i cibi già noti
    asinello: { food: 'carota', c: '#8E93A6', d: '#5C6076', b: '#E9EAF0',
      tail: `<path d="M22,-10 q20,4 22,18" fill="none" stroke="#5C6076" stroke-width="5" stroke-linecap="round"/><circle cx="45" cy="10" r="6" fill="#4A4C60"/>`,
      ears: `<g class="earUp" stroke="#5C6076" stroke-width="3.5"><ellipse cx="-19" cy="-89" rx="8" ry="20" fill="#8E93A6" transform="rotate(-22 -19 -89)"/><ellipse cx="19" cy="-89" rx="8" ry="20" fill="#8E93A6" transform="rotate(22 19 -89)"/></g>`,
      earsDown: `<g class="earDown" stroke="#5C6076" stroke-width="3.5"><ellipse cx="-31" cy="-62" rx="8" ry="19" fill="#8E93A6" transform="rotate(16 -31 -62)"/><ellipse cx="31" cy="-62" rx="8" ry="19" fill="#8E93A6" transform="rotate(-16 31 -62)"/></g>`,
      face: `<path d="M-9,-87 q9,-12 18,0 l-3,10 h-12 z" fill="#4A4C60"/><ellipse cx="0" cy="-50" rx="18" ry="12" fill="#E9EAF0"/><circle cx="-6" cy="-53" r="2" fill="#5C6076"/><circle cx="6" cy="-53" r="2" fill="#5C6076"/>` },
    volpina: { food: 'formaggio', c: '#F2A24A', d: '#9A5A12', b: '#FFFFFF',
      tail: `<path d="M20,-6 C52,8 74,-14 66,-36 C56,-30 36,-30 16,-20 Z" fill="#F2A24A" stroke="#9A5A12" stroke-width="4" stroke-linejoin="round"/><path d="M66,-36 C56,-33 54,-22 60,-14 C68,-20 69,-28 66,-36 Z" fill="#fff" stroke="#9A5A12" stroke-width="3"/>`,
      ears: `<g stroke="#9A5A12" stroke-width="3.5" stroke-linejoin="round"><path d="M-31,-68 L-34,-104 L-6,-84 Z" fill="#4A3426"/><path d="M31,-68 L34,-104 L6,-84 Z" fill="#4A3426"/></g>`,
      face: `<path d="M-29,-60 C-20,-56 -10,-56 0,-62 C10,-56 20,-56 29,-60 C26,-46 14,-38 0,-37 C-14,-38 -26,-46 -29,-60 Z" fill="#fff"/><ellipse cx="0" cy="-55" rx="5" ry="4" fill="#3A2E4A"/><path d="M-6,-48 q3,4 6,0 q3,4 6,0" fill="none" stroke="#3A2E4A" stroke-width="2.5" stroke-linecap="round"/>` },
    riccio: { food: 'noci', c: '#E0BE94', d: '#6E5236', b: '#F8E9D2',
      tail: `<path d="M-40,-6 L-46,-22 L-38,-26 L-48,-42 L-37,-46 L-45,-64 L-33,-68 L-36,-86 L-22,-84 L-18,-100 L-6,-92 L2,-104 L10,-92 L22,-98 L25,-84 L38,-84 L34,-68 L46,-62 L37,-46 L48,-40 L38,-26 L46,-20 L40,-6 Z" fill="#8A6A48" stroke="#5E4428" stroke-width="4" stroke-linejoin="round"/>`,
      ears: `<g fill="#E0BE94" stroke="#6E5236" stroke-width="3"><circle cx="-22" cy="-78" r="7"/><circle cx="22" cy="-78" r="7"/></g>`, face: '', keepTail: true }
  };
  const speciesOf = f => Object.keys(SPEC).find(s => SPEC[s].food === f);
  /* copertine (variante di riserva, si accende nell'area genitori): tutti medi, con una mantellina uguale alla coperta del letto */
  const PAT = { p: 'url(#bPois)', m: 'url(#bRighe)', g: 'url(#bStelle)' };
  function animalSVG(sp, pose, cape) {
    const s = SPEC[sp];
    return `<g class="an" data-pose="${pose || 'sit'}"><g class="tail${s.keepTail ? ' keep' : ''}">${s.tail}</g>
      <g class="belly"><path d="M-27,-4 C-32,-30 -20,-46 0,-46 C20,-46 32,-30 27,-4 C20,2 -20,2 -27,-4 Z" fill="${s.c}" stroke="${s.d}" stroke-width="4"/>
      <ellipse cx="0" cy="-20" rx="16" ry="17" fill="${s.b}"/></g>
      <ellipse cx="-14" cy="-2" rx="10" ry="6" fill="${s.c}" stroke="${s.d}" stroke-width="3"/><ellipse cx="14" cy="-2" rx="10" ry="6" fill="${s.c}" stroke="${s.d}" stroke-width="3"/>
      ${cape ? `<path d="M-22,-42 C-40,-30 -38,-8 -34,-2 L34,-2 C38,-8 40,-30 22,-42 C10,-34 -10,-34 -22,-42 Z" fill="${PAT[cape]}" stroke="#5B3F86" stroke-width="3.5" stroke-linejoin="round"/>` : ''}
      <g class="head">${s.ears}${s.earsDown || ''}
      <ellipse cx="0" cy="-62" rx="30" ry="25" fill="${s.c}" stroke="${s.d}" stroke-width="4"/>
      <ellipse cx="0" cy="-52" rx="14" ry="10" fill="${s.b}"/>
      <g class="eyeO"><circle cx="-12" cy="-66" r="5" fill="${INK}"/><circle cx="12" cy="-66" r="5" fill="${INK}"/><circle cx="-10.5" cy="-68" r="1.7" fill="#fff"/><circle cx="13.5" cy="-68" r="1.7" fill="#fff"/></g>
      <g class="eyeC" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"><path d="M-18,-65 q6,5 12,0"/><path d="M6,-65 q6,5 12,0"/></g>
      <ellipse cx="0" cy="-57" rx="4.5" ry="3.2" fill="#D9687C"/>
      <path class="mouth" d="M-6,-50 q3,4 6,0 q3,4 6,0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
      ${s.face}
      <ellipse class="mouthO" cx="0" cy="-46" rx="9" ry="10" fill="#7A3A4A" stroke="${INK}" stroke-width="2"/></g>
      <g class="arms"><ellipse class="armL" cx="-20" cy="-30" rx="6" ry="11" fill="${s.c}" stroke="${s.d}" stroke-width="3" transform="rotate(24 -20 -30)"/><ellipse class="armR" cx="20" cy="-30" rx="6" ry="11" fill="${s.c}" stroke="${s.d}" stroke-width="3" transform="rotate(-24 20 -30)"/></g>
      <g class="pats" fill="${s.c}" stroke="${s.d}" stroke-width="3"><path d="M-8,-36 q-6,-7 0,-13 M8,-36 q6,-7 0,-13" fill="none" opacity="0"/><ellipse cx="-10" cy="-22" rx="12" ry="7"/><ellipse cx="10" cy="-14" rx="12" ry="7"/></g></g>`;
  }
  /* zainetto a rete con il cibo: 40 px per tutti, di fianco, uguale di giorno e di notte */
  const packSVG = f => `<g class="pack"><path d="M-9,-19 q9,-10 18,0" fill="none" stroke="#7A4E26" stroke-width="3.5"/><circle r="20" fill="#FFFDF6" stroke="#7A4E26" stroke-width="3"/>
    <g stroke="#CDB596" stroke-width="1.3"><path d="M-17,-9 L9,17 M-9,-17 L17,9 M17,-9 L-9,17 M9,-17 L-17,9"/></g><g transform="scale(.46)">${FOOD[f]}</g></g>`;
  const kOf = it => (state && state.covers ? 'm' : it.k);
  /* passeggero intero (animale + zainetto): origine ai piedi */
  function passenger(it, sp, pose) {
    const k = kOf(it), z = SCALE[k];
    return `<g class="passIn" data-k="${k}"><g transform="translate(${-(38 * z + 19).toFixed(1)},-20)">${packSVG(it.f)}</g>
      <g transform="scale(${z})">${animalSVG(sp, pose, state && state.covers ? it.k : null)}</g></g>`;
  }
  /* letto in piedi, visto dall'alto come in un disegno: grande quanto il suo incavo. L'incavo è la sagoma dell'animale rannicchiato */
  const HOLLOW = 'M-33,0 C-39,-30 -31,-40 -28,-44 C-50,-56 -50,-104 0,-106 C50,-104 50,-56 28,-44 C31,-40 39,-30 33,0 Z';
  function bedSVG(k, covers) {
    const z = SCALE[covers ? 'm' : k], w = 100 * z + 18, h = 108 * z + 24;
    const cover = covers ? `<path d="M${-w / 2 + 7},${-h * 0.46} H${w / 2 - 7} V-3 q0,-1 -4,-1 H${-w / 2 + 11} q-4,0 -4,1 Z" fill="${PAT[k]}" stroke="#5B3F86" stroke-width="3" class="blanket"/>` : '';
    return `<g class="bed" data-k="${k}"><path d="M${-w / 2 + 4},0 v9 M${w / 2 - 4},0 v9" stroke="#5B3F86" stroke-width="8" stroke-linecap="round"/>
      <rect x="${-w / 2}" y="${-h}" width="${w}" height="${h + 2}" rx="${(8 + 10 * z).toFixed(1)}" fill="#8E6BB8" stroke="#5B3F86" stroke-width="4"/>
      <rect x="${-w / 2 + 6}" y="${-h + 6}" width="${w - 12}" height="${h - 9}" rx="${(5 + 8 * z).toFixed(1)}" fill="#D9C6F2"/>
      <g transform="translate(0,-7) scale(${z})"><path d="${HOLLOW}" fill="#7B5BA6" stroke="#5B3F86" stroke-width="${(2.5 / z).toFixed(1)}"/></g>
      ${cover}<g class="inBed"></g></g>`;
  }
  const tableSVG = f => `<g class="table"><path d="M-40,-22 V9 M40,-22 V9" stroke="#7A4E26" stroke-width="9" stroke-linecap="round"/>
      <path d="M-52,-34 H52 V-22 H-52 Z" fill="#C08A54" stroke="#7A4E26" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="0" cy="-40" rx="46" ry="8" fill="#fff" stroke="#9A8A78" stroke-width="3"/>
      <g class="meal"><g transform="translate(0,-68) scale(1.15)">${FOOD[f]}</g></g><g class="onTable"></g></g>`;
  const WALL = ['#F9EBD0', '#E4F1E0', '#FBE3DC'], ROOF = ['#D2553A', '#4B8E8A', '#C98A2E'];
  /* le case, aperte davanti: a sinistra la tavola, a destra il letto. Origine al centro del pavimento */
  function houseSVG(i, h, x, covers) {
    return `<g class="house" data-i="${i}" transform="translate(${x},${HY})"><g class="hin">
      <path class="litGlow" d="M-160,-164 L0,-250 L160,-164 V24 H-160 Z" fill="#FFE68A" stroke="#FFE68A" stroke-width="26" stroke-linejoin="round"/>
      <path d="M-154,-172 L0,-244 L154,-172 Z" fill="${ROOF[i]}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      <g class="roofFl"></g>
      <rect x="-139" y="-174" width="278" height="188" fill="${WALL[i]}" stroke="${INK}" stroke-width="5"/>
      <path d="M0,-172 V12" stroke="${INK}" stroke-width="4" opacity=".35"/>
      <g transform="translate(-70,1)">${tableSVG(h.f)}</g><g transform="translate(69,1)">${bedSVG(h.k, covers)}</g>
      <rect x="-148" y="11" width="296" height="13" rx="6" fill="#8A6A44" stroke="${INK}" stroke-width="4"/>
      <g class="fx"></g></g></g>`;
  }
  const SUN = `<g class="rays" stroke="#F2A62E" stroke-width="9" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => `<path d="M0,-72 V-${i % 2 ? 86 : 93}" transform="rotate(${i * 30})"/>`).join('')}</g>
    <circle r="60" fill="#FFD34D" stroke="#E08A1E" stroke-width="5"/>
    <circle cx="-30" cy="10" r="10" fill="#FFB067" opacity=".8"/><circle cx="30" cy="10" r="10" fill="#FFB067" opacity=".8"/>
    <g class="look"><circle cx="-19" cy="-12" r="6.5" fill="#5A3210"/><circle cx="19" cy="-12" r="6.5" fill="#5A3210"/><circle cx="-17" cy="-15" r="2.2" fill="#fff"/><circle cx="21" cy="-15" r="2.2" fill="#fff"/></g>
    <path d="M-20,10 Q0,32 20,10 Z" fill="#8A3A1A" stroke="#5A3210" stroke-width="3" stroke-linejoin="round"/>
    <path class="tongue" d="M4,19 q14,-2 16,-9 q8,8 0,13 q-9,5 -16,-4 Z" fill="#F27A86"/>
    <path d="M-40,44 Q0,66 40,44 L30,84 Q0,98 -30,84 Z" fill="#fff" stroke="#C9584A" stroke-width="4" stroke-linejoin="round"/>
    <path d="M-34,64 Q0,82 34,64 M-14,56 L-11,90 M14,56 L11,90" fill="none" stroke="#E58A7E" stroke-width="4"/>`;
  const MOON = `<circle r="60" fill="#F4F0D8" stroke="#A9A6C8" stroke-width="5"/>
    <circle cx="26" cy="24" r="10" fill="#E2DDBE"/><circle cx="-32" cy="30" r="7" fill="#E2DDBE"/>
    <circle cx="-32" cy="8" r="9" fill="#F3C6CF" opacity=".8"/><circle cx="32" cy="2" r="9" fill="#F3C6CF" opacity=".8"/>
    <g class="look" fill="none" stroke="#4A4470" stroke-width="5" stroke-linecap="round"><path d="M-28,-8 q9,8 18,0"/><path d="M10,-8 q9,8 18,0"/></g>
    <ellipse class="yawnM" cx="0" cy="20" rx="11" ry="13" fill="#6A5A8E" stroke="#4A4470" stroke-width="3"/>
    <path d="M-54,-30 C-44,-86 20,-104 62,-70 C74,-60 84,-40 86,-22 C66,-38 56,-40 50,-34 C20,-52 -24,-50 -54,-30 Z" fill="#5C6FC2" stroke="#36428A" stroke-width="5" stroke-linejoin="round"/>
    <path d="M-60,-26 C-26,-52 24,-54 56,-32" fill="none" stroke="#DCE4FF" stroke-width="15" stroke-linecap="round"/><circle cx="87" cy="-14" r="11" fill="#DCE4FF" stroke="#36428A" stroke-width="4"/>
    <g fill="#FFE9A0"><circle cx="-6" cy="-70" r="4"/><circle cx="24" cy="-66" r="4"/><circle cx="50" cy="-58" r="3.5"/></g>`;
  /* il carro di Elio: guida sempre lui. Il cavallo va verso destra. Origine sotto l'astro */
  const horse = (c, d) => `<g class="horse"><path d="M-34,-30 C-58,-34 -60,-10 -54,-2" fill="none" stroke="${d}" stroke-width="8" stroke-linecap="round"/>
      <g class="hl hl1"><path d="M-22,-18 V8 M22,-18 V8" stroke="${c}" stroke-width="9" stroke-linecap="round"/></g><g class="hl hl2"><path d="M-12,-18 V8 M12,-18 V8" stroke="${d}" stroke-width="8" stroke-linecap="round"/></g>
      <ellipse cx="0" cy="-28" rx="35" ry="17" fill="${c}"/><g class="hh"><path d="M20,-32 L36,-66 L52,-58 L38,-22 Z" fill="${c}"/><ellipse cx="54" cy="-62" rx="19" ry="11" fill="${c}" transform="rotate(18 54 -62)"/>
      <path d="M40,-72 l2,-13 l8,11 z" fill="${c}"/><path d="M18,-34 C20,-54 28,-70 42,-74" fill="none" stroke="${d}" stroke-width="9" stroke-linecap="round"/><circle cx="52" cy="-65" r="3" fill="${INK}"/></g></g>`;
  const CART = `<g transform="translate(92,-6)">${horse('#FFFDF6', '#E3B85C')}</g><path d="M36,-24 H104" stroke="#8A5A1E" stroke-width="4"/>
    <path d="M-50,-34 H44 C44,-4 30,2 0,2 C-34,2 -50,-6 -50,-34 Z" fill="#F0B93A" stroke="#9A6A14" stroke-width="4" stroke-linejoin="round"/><path d="M-40,-20 H36" stroke="#FFE59A" stroke-width="5" stroke-linecap="round"/>
    <g class="wheel" transform="translate(-22,8)"><g class="wh"><circle r="15" fill="#FFF3CC" stroke="#9A6A14" stroke-width="5"/><path d="M-12,0 H12 M0,-12 V12" stroke="#9A6A14" stroke-width="3.5"/></g></g>
    <g class="wheel" transform="translate(20,8)"><g class="wh"><circle r="15" fill="#FFF3CC" stroke="#9A6A14" stroke-width="5"/><path d="M-12,0 H12 M0,-12 V12" stroke="#9A6A14" stroke-width="3.5"/></g></g>`;
  const ELIO = `<g class="elio"><path d="M-13,0 C-13,-26 13,-26 13,0 Z" fill="#fff" stroke="#C9A24A" stroke-width="3"/><path d="M10,-14 L34,-18" stroke="#F2C9A0" stroke-width="6" stroke-linecap="round"/>
    <g stroke="#F2A62E" stroke-width="4" stroke-linecap="round">${[-60, -30, 0, 30, 60].map(a => `<path d="M0,-49 V-56" transform="rotate(${a} 0 -34)"/>`).join('')}</g>
    <circle cx="0" cy="-34" r="13" fill="#F2C9A0" stroke="#A8743E" stroke-width="2.5"/><path d="M-13,-36 C-12,-52 12,-52 13,-36 C6,-42 -6,-42 -13,-36 Z" fill="#E8B23A"/><circle cx="5" cy="-34" r="2" fill="${INK}"/><path d="M2,-28 q4,3 7,0" fill="none" stroke="#A8743E" stroke-width="2" stroke-linecap="round"/></g>`;
  const CLOUD = `<g fill="#F4F0FA" stroke="#CFC4E2" stroke-width="4"><ellipse cx="-88" cy="14" rx="62" ry="46"/><ellipse cx="88" cy="14" rx="62" ry="46"/><ellipse cx="-34" cy="-34" rx="66" ry="52"/><ellipse cx="42" cy="-30" rx="64" ry="50"/></g>
    <ellipse cx="0" cy="16" rx="138" ry="58" fill="#F4F0FA"/><g fill="none" stroke="#9C8FB8" stroke-width="4.5" stroke-linecap="round"><path d="M-30,4 q8,7 16,0"/><path d="M14,4 q8,7 16,0"/><path d="M-9,20 q9,8 18,0"/></g>`;
  /* il cucciolo in volo: stesse forme degli altri giochi, con due ali */
  const CUB = pass => `<g class="wingB"><path d="M-10,-52 C-34,-104 14,-116 16,-62 Z" fill="#7CC06C" stroke="#4C9A48" stroke-width="3"/></g>
    <path d="M-26,-28 C-50,-26 -60,-14 -66,-4 l-8,-10 l2,16 l14,2 C-50,-10 -40,-14 -24,-16 Z" fill="#4C9A48"/>
    <ellipse cx="-14" cy="-4" rx="9" ry="7" fill="#4C9A48"/><ellipse cx="12" cy="-4" rx="9" ry="7" fill="#4C9A48"/>
    ${pass}
    <ellipse cx="0" cy="-32" rx="32" ry="25" fill="#5FAF5A"/><ellipse cx="8" cy="-25" rx="18" ry="15" fill="#CFE8A8"/>
    <g class="cubHead"><circle cx="32" cy="-62" r="24" fill="#5FAF5A"/><ellipse cx="52" cy="-55" rx="15" ry="11" fill="#5FAF5A"/><circle cx="60" cy="-58" r="2.5" fill="#2E5E2B"/>
    <path d="M20,-82 l4,-14 l8,12 z" fill="#F2C46D"/><path d="M34,-84 l6,-14 l6,14 z" fill="#F2C46D"/>
    <g class="cubEye"><circle cx="38" cy="-66" r="8" fill="#fff"/><circle cx="41" cy="-66" r="4.5" fill="#2B2440"/><circle cx="42.5" cy="-68" r="1.6" fill="#fff"/></g>
    <path class="cubEyeClosed" d="M31,-65 q7,6 14,0" fill="none" stroke="#2E5E2B" stroke-width="3" stroke-linecap="round"/>
    <path d="M48,-48 q6,4 12,0" fill="none" stroke="#2E5E2B" stroke-width="2.5" stroke-linecap="round"/></g>
    <g class="wingF"><path d="M-4,-36 C-20,-10 -70,-6 -78,-34 C-60,-32 -44,-58 -8,-46 Z" fill="#8FD07F" stroke="#4C9A48" stroke-width="3" stroke-linejoin="round"/></g>`;
  const GEMC = [['#FFCF5A', '#B07A12'], ['#8FC0F5', '#3E6CB0'], ['#D3A6F0', '#7A4AA8']];
  const gemSVG = (i, s) => `<g transform="scale(${s})"><path d="M0,-20 L17,-7 L11,18 L-11,18 L-17,-7 Z" fill="${GEMC[i % 3][0]}" stroke="${GEMC[i % 3][1]}" stroke-width="3.5" stroke-linejoin="round"/><path d="M-17,-7 H17 M-7,-7 L0,18 L7,-7 L0,-20 Z" fill="none" stroke="${GEMC[i % 3][1]}" stroke-width="2" opacity=".6"/><path d="M-9,-8 l5,-6" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`;
  const flowerSVG = (c, s) => `<g transform="scale(${s || 1})"><g fill="${c}" stroke="#fff" stroke-width="1.5">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-8" rx="5.5" ry="8" transform="rotate(${a})"/>`).join('')}</g><circle r="4.5" fill="#FFF3C4" stroke="#C99A2E" stroke-width="1.5"/></g>`;
  function torchSVG(x, y, i, out) {
    return `<g class="torch${out ? ' out' : ''}" data-i="${i}" transform="translate(${x},${y})"><circle class="glowT" r="24" fill="#FFD27A" opacity=".35"/>
      <rect x="-5" y="0" width="10" height="34" rx="3" fill="#7A5434"/><path d="M-11,2 h22 l-4,8 h-14 z" fill="#5A3E26"/>
      <g class="fire"><path d="M0,-26 C10,-14 12,-4 0,2 C-12,-4 -10,-14 0,-26 Z" fill="#F28A3B"/><path d="M0,-16 C5,-9 6,-3 0,1 C-6,-3 -5,-9 0,-16 Z" fill="#FFE08A"/></g>
      <g class="wisp"><circle cx="0" cy="-16" r="7" fill="#BDB6CC"/><circle cx="4" cy="-28" r="5" fill="#BDB6CC"/></g></g>`;
  }
  /* costellazioni della notte, una diversa a ogni partita: drago, lira, delfino, cigno */
  const STARS = [
    [[0, 0], [28, -14], [52, 6], [44, 34], [70, 52], [104, 44], [128, 64], [120, 92]],
    [[0, 0], [26, 24], [18, 62], [56, 72], [62, 34], [26, 24]],
    [[0, 0], [24, -20], [54, -14], [44, 14], [0, 0], [-34, 30]],
    [[0, 0], [34, 22], [68, 44], [104, 68], [68, 44], [92, 10], [68, 44], [40, 78]]
  ];
  const constel = i => { const p = STARS[i % STARS.length]; return `<polyline points="${p.map(q => q.join(',')).join(' ')}" fill="none" stroke="#C9D2FF" stroke-width="2" stroke-dasharray="3 5" opacity=".8"/>${p.map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="4.5" fill="#FFF6D0"/>`).join('')}`; };
  /* paesaggi: si aggiungono con il numero di partite, mai con la bravura */
  const pine = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-3,0 C-6,-40 6,-60 2,-96" fill="none" stroke="#8A5A34" stroke-width="10" stroke-linecap="round"/><ellipse cx="2" cy="-106" rx="52" ry="22" fill="#4E8A54"/><ellipse cx="-14" cy="-118" rx="32" ry="16" fill="#5E9E62"/></g>`;
  const shroom = (x, y, s, c) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-14,0 C-18,-40 -10,-60 -10,-72 H10 C10,-60 18,-40 14,0 Z" fill="#F6EBD6" stroke="#BCA37E" stroke-width="4"/><path d="M-62,-66 C-58,-126 58,-126 62,-66 C40,-56 -40,-56 -62,-66 Z" fill="${c}" stroke="#7A4A3A" stroke-width="4"/><g fill="#fff" opacity=".85"><circle cx="-28" cy="-88" r="8"/><circle cx="4" cy="-102" r="9"/><circle cx="32" cy="-82" r="7"/></g></g>`;
  const PLACES = {
    prato: '',
    cascata: `<path d="M1046,262 C1036,310 1040,360 1030,428 H1078 C1074,360 1072,310 1064,262 Z" fill="#DDF3FB"/><g class="fall" stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M1048,280 v40"/><path d="M1058,320 v44"/><path d="M1046,366 v40"/></g><ellipse cx="1054" cy="430" rx="46" ry="10" fill="#EAF8FD"/>`,
    funghi: shroom(212, 432, 1.05, '#D98A9E') + shroom(448, 420, 0.8, '#9C8FD0') + shroom(752, 420, 0.9, '#E0A85A') + shroom(1130, 440, 1.1, '#7FB3C8'),
    spiaggia: `<path d="M150,398 H1200 V440 H150 Z" fill="#6FBBD6"/><g class="sea" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".8"><path d="M210,412 h40"/><path d="M430,418 h34"/><path d="M738,410 h44"/><path d="M1070,416 h38"/></g>${pine(200, 446, 1)}${pine(446, 440, 0.85)}${pine(1140, 450, 1.1)}`
  };
  const FENCE = `<g transform="translate(905,752)"><path d="M-62,-26 H62 M-62,-8 H62" stroke="#A8794A" stroke-width="8" stroke-linecap="round"/><path d="M-48,8 V-40 M0,8 V-40 M48,8 V-40" stroke="#8A5E34" stroke-width="10" stroke-linecap="round"/>
    ${[-26, 26].map((x, i) => `<g class="bird" transform="translate(${x},-32)"><g class="bIn"><ellipse cx="0" cy="-12" rx="14" ry="12" fill="${i ? '#F7C948' : '#6FB7E0'}"/><circle cx="${i ? -6 : 6}" cy="-25" r="9" fill="${i ? '#F7C948' : '#6FB7E0'}"/><path d="M${i ? -14 : 14},-26 l${i ? -9 : 9},3 l${i ? 9 : -9},4 z" fill="#E8862E"/><circle cx="${i ? -8 : 8}" cy="-27" r="2" fill="${INK}"/></g></g>`).join('')}</g>`;

  const HILL = 'M-150,440 L0,430 Q300,378 600,418 T1200,408 L1350,404 V950 H-150 Z', MOUNT = 'M868,440 L1046,196 L1126,304 L1200,226 L1350,120 V440 Z';
  /* la sagoma di tutta la terra, montagna compresa (senza sovrapposizioni, così il velo è uniforme) */
  const LAND_ALL = 'M-150,440 L0,430 Q300,378 600,418 Q750,438 878,427 L1046,196 L1126,304 L1200,226 L1350,120 V950 H-150 Z';
  function sceneSVG(o) {
    const n = o.clearing.length;
    let stars = '', bugs = '', flies = '';
    for (let i = 0; i < 46; i++) stars += `<circle cx="${(i * 197 + 40) % 1200}" cy="${(i * 83 + 20) % 390}" r="${1.4 + i % 3 * 0.8}" fill="#FFF3C4" opacity="${0.5 + i % 4 * 0.12}"/>`;
    [[230, 300], [470, 250], [742, 270], [1010, 610], [180, 640]].forEach(([x, y], i) => { bugs += `<g transform="translate(${x},${y})"><g class="bug b${i % 3}"><g class="bw"><ellipse cx="-7" cy="-3" rx="8" ry="6" fill="${['#F7A8B8', '#FFFFFF', '#FFD58A'][i % 3]}" stroke="#8A6A8E" stroke-width="1.5"/><ellipse cx="7" cy="-3" rx="8" ry="6" fill="${['#F7A8B8', '#FFFFFF', '#FFD58A'][i % 3]}" stroke="#8A6A8E" stroke-width="1.5"/></g><ellipse rx="2" ry="7" fill="#5A4A6A"/></g></g>`; });
    [[205, 330], [450, 292], [748, 320], [1000, 620], [190, 640], [760, 690], [1130, 600]].forEach(([x, y], i) => { flies += `<g transform="translate(${x},${y})"><g class="lucc l${i % 3}"><circle r="13" fill="#F6FF9A" opacity=".35"/><circle r="4.5" fill="#FBFFC0"/></g></g>`; });
    return `
<svg class="stage" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid meet" xmlns="${NS}">
  <defs>
    <linearGradient id="bDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FD6F2"/><stop offset="1" stop-color="#E4F4FB"/></linearGradient>
    <linearGradient id="bNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26336E"/><stop offset="1" stop-color="#5A6AA8"/></linearGradient>
    <linearGradient id="bLil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B7A2DC"/><stop offset="1" stop-color="#E6D8F2"/></linearGradient>
    <linearGradient id="bDawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7B9B0"/><stop offset="1" stop-color="#FFE9C4"/></linearGradient>
    <radialGradient id="bGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF1B8" stop-opacity=".95"/><stop offset="1" stop-color="#FFF1B8" stop-opacity="0"/></radialGradient>
    <pattern id="bPois" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#FFF6E0"/><circle cx="8" cy="8" r="4.5" fill="#D2553A"/></pattern>
    <pattern id="bRighe" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#FFF6E0"/><rect width="7" height="14" fill="#3E8E8A"/></pattern>
    <pattern id="bStelle" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#3E4A8E"/><path d="M12,3 L14.4,9 L21,9.4 L16,13.6 L17.6,20 L12,16.4 L6.4,20 L8,13.6 L3,9.4 L9.6,9 Z" fill="#FFE08A"/></pattern>
  </defs>
  <rect x="-150" y="-150" width="1500" height="1100" fill="url(#bDay)"/>
  <rect class="sk skNight" x="-150" y="-150" width="1500" height="1100" fill="url(#bNight)"/>
  <rect class="sk skLil" x="-150" y="-150" width="1500" height="1100" fill="url(#bLil)"/>
  <rect class="sk skDawn" x="-150" y="-150" width="1500" height="1100" fill="url(#bDawn)"/>
  <g class="sk stars">${stars}<g transform="translate(${o.starsX},${o.starsX > 600 ? 120 : 110})">${constel(o.stars)}</g></g>
  <!-- l'astro e il carro: dietro la montagna e le colline -->
  <g id="astro" transform="translate(${ASTRO.x},${ASTRO.y})"><g class="astIn"><circle class="astGlow" r="104" fill="url(#bGlow)"/><g class="sun">${SUN}</g><g class="moon">${MOON}</g></g></g>
  <g id="cart" opacity="0">${o.foal ? `<g transform="translate(-112,6) scale(.6)">${horse('#F2DDC0', '#A8743E')}</g>` : ''}${CART}<g transform="translate(26,-34) scale(.9)">${ELIO}</g><g id="ride"></g></g>
  <path d="${MOUNT}" fill="#A9B8C8"/><path d="M1046,196 L1016,238 L1040,252 L1054,240 L1074,254 L1084,247 Z" fill="#fff" opacity=".9"/>
  <path d="${HILL}" fill="#A8D07F"/>
  ${PLACES[o.place] || ''}
  <path d="M-150,482 L0,470 Q320,430 620,462 T1200,450 L1350,446 V950 H-150 Z" fill="#9CCB74"/>
  <path d="M-150,676 L0,666 Q600,632 1200,666 L1350,676 V950 H-150 Z" fill="#8BBC62"/>
  <g fill="#fff" opacity=".8">${[[60, 640], [150, 700], [520, 640], [690, 652], [1010, 650], [1160, 690], [505, 745], [735, 742]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/><circle cx="${x + 7}" cy="${y - 4}" r="4"/><circle cx="${x + 4}" cy="${y + 4}" r="3" fill="#F7D24D"/>`).join('')}</g>
  <!-- velo di luce: sotto le case e gli animali, che tengono sempre gli stessi colori -->
  ${[['vNight', '#26336E'], ['vLil', '#B7A2DC'], ['vDawn', '#FFC9A0']].map(([k, f]) => `<g class="sk ${k}" fill="${f}"><path d="${LAND_ALL}"/></g>`).join('')}
  <g class="sk bugs">${bugs}</g><g class="sk flies">${flies}</g>
  <!-- la nuvola del livello 7 -->
  <g id="cloud" transform="translate(${ASTRO.x},${ASTRO.y})"><g class="clIn">${CLOUD}</g></g>
  <!-- il drago grande dietro la prima casa: la testa è l'aiuto -->
  <g id="bigD"><path d="M30,470 C-40,520 -10,600 60,590" stroke="#B8442C" stroke-width="26" fill="none" stroke-linecap="round"/><ellipse cx="50" cy="440" rx="82" ry="122" fill="#D2553A"/><ellipse cx="74" cy="456" rx="44" ry="84" fill="#F2B880"/>
    <path d="M58,340 C58,300 72,270 78,252" stroke="#D2553A" stroke-width="46" fill="none" stroke-linecap="round"/>
    <g id="dHead"><circle id="helpGlow" cx="${HEAD.x}" cy="${HEAD.y}" r="70" fill="url(#bGlow)"/><circle cx="${HEAD.x}" cy="${HEAD.y}" r="44" fill="#D2553A"/><ellipse cx="${HEAD.x + 42}" cy="${HEAD.y + 16}" rx="34" ry="23" fill="#D2553A"/>
      <circle cx="${HEAD.x + 66}" cy="${HEAD.y + 8}" r="3.5" fill="#5A1E12"/><path d="M${HEAD.x - 16},${HEAD.y - 38} l-6,-28 l18,22 z M${HEAD.x + 4},${HEAD.y - 42} l10,-28 l8,28 z" fill="#F2C46D"/>
      <g class="dEyeOpen"><circle cx="${HEAD.x + 10}" cy="${HEAD.y - 12}" r="10" fill="#fff"/><circle cx="${HEAD.x + 14}" cy="${HEAD.y - 11}" r="5" fill="#2B2440"/></g>
      <path class="dEyeClosed" d="M${HEAD.x + 2},${HEAD.y - 10} q8,7 16,0" fill="none" stroke="#5A1E12" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M${HEAD.x + 38},${HEAD.y + 31} q18,8 34,-4" fill="none" stroke="#5A1E12" stroke-width="4" stroke-linecap="round"/></g></g>
  <g id="houses">${o.clearing.map((h, i) => houseSVG(i, h, HX[n][i], o.covers)).join('')}</g>
  <!-- tronchi d'attesa, staccionata con due amici, nido -->
  ${LOGS.map(l => `<g transform="translate(${l.x},${l.y})"><rect x="-66" y="-4" width="132" height="24" rx="12" fill="#A8794A" stroke="#7A4E26" stroke-width="4"/><ellipse cx="60" cy="8" rx="8" ry="11" fill="#E2BE8A" stroke="#7A4E26" stroke-width="3"/></g>`).join('')}
  ${FENCE}
  <g id="nest" transform="translate(${NEST.x},${NEST.y}) scale(1.15)"><circle id="nestLight" cx="0" cy="-20" r="90" fill="url(#bGlow)" opacity="0"/><ellipse cx="0" cy="0" rx="58" ry="16" fill="#8A6A44"/><path d="M-56,-4 q56,-26 112,0" stroke="#6B4A2E" stroke-width="7" fill="none"/><g id="nestGems"></g><path d="M-58,2 q58,22 116,0" stroke="#A88458" stroke-width="7" fill="none"/></g>
  <g id="waiting"></g>
  <g id="trail"></g>
  <g id="cub" data-pose="idle"><ellipse class="shadow" cx="0" cy="4" rx="40" ry="8" fill="#2B2440" opacity=".18"/><g class="cubBob"><g class="cubFlip"><g transform="scale(${CS})">${o.lilla
    ? `<g class="pass" transform="translate(-16,-40) scale(${(1 / CS).toFixed(4)})"></g><g transform="scale(.8)">${Characters.heroParts('lilla')}</g>`
    : CUB(`<g class="pass" transform="translate(-16,-52) scale(${(1 / CS).toFixed(4)})"></g>`)}</g></g></g></g>
  ${o.torches}
  <g id="fly"></g><g id="sparks"></g>
  <g id="handHint" opacity="0"><g id="handHintInner"><path d="${HAND}" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/></g></g>
  <rect id="night" x="-150" y="-150" width="1500" height="1100" fill="#1E2346" opacity="0" pointer-events="none"/>
</svg>`;
  }

  const CSS = `
#g-bosco { position:absolute; inset:0; background: #8BBC62; overflow:hidden; }
#g-bosco .stage { overflow: visible; }
/* cielo e velo di luce: quattro momenti, sempre in dissolvenza */
#g-bosco .sk { opacity: 0; transition: opacity .8s linear; pointer-events: none; }
#g-bosco[data-sky="luna"] .skNight, #g-bosco[data-sky="luna"] .stars, #g-bosco[data-sky="luna"] .flies { opacity: 1; }
#g-bosco[data-sky="luna"] .vNight { opacity: .42; }
#g-bosco[data-sky="lilla"] .skLil { opacity: 1; } #g-bosco[data-sky="lilla"] .vLil { opacity: .3; }
#g-bosco[data-sky="alba"] .skDawn { opacity: 1; } #g-bosco[data-sky="alba"] .vDawn { opacity: .16; }
#g-bosco[data-sky="alba"] .sk { transition-duration: 2s; }
#g-bosco[data-sky="sole"] .bugs, #g-bosco[data-sky="alba"] .bugs { opacity: 1; }
#g-bosco .bug, #g-bosco .lucc, #g-bosco .bw { transform-box: fill-box; transform-origin: 50% 50%; }
#g-bosco .bug { animation: bFly 7s ease-in-out infinite; } #g-bosco .b1 { animation-delay: -2.4s; } #g-bosco .b2 { animation-delay: -4.9s; }
@keyframes bFly { 25% { transform: translate(26px,-18px) rotate(12deg); } 50% { transform: translate(44px,8px); } 75% { transform: translate(12px,22px) rotate(-10deg); } }
#g-bosco .bw { animation: bFlap .5s ease-in-out infinite alternate; } @keyframes bFlap { to { transform: scaleX(.4); } }
#g-bosco .lucc { animation: bFly 9s ease-in-out infinite, bBlink 2.2s ease-in-out infinite alternate; } #g-bosco .l1 { animation-delay: -3s, -.8s; } #g-bosco .l2 { animation-delay: -6s, -1.5s; }
@keyframes bBlink { from { opacity: .35; } to { opacity: 1; } }
#g-bosco .fall path { animation: bFall 1.4s linear infinite; } @keyframes bFall { from { transform: translateY(-14px); opacity: 0; } 40% { opacity: 1; } to { transform: translateY(26px); opacity: 0; } }
#g-bosco .sea path { animation: bSea 3s ease-in-out infinite alternate; } @keyframes bSea { to { transform: translateX(14px); } }
/* l'astro */
#g-bosco .astIn { transform-box: view-box; transform-origin: 0 0; }
#g-bosco #astro .sun, #g-bosco #astro .moon, #g-bosco #ride .sun, #g-bosco #ride .moon { display: none; }
#g-bosco #astro[data-k="sole"] .sun, #g-bosco #astro[data-k="luna"] .moon, #g-bosco #ride[data-k="sole"] .sun, #g-bosco #ride[data-k="luna"] .moon { display: inline; }
#g-bosco .astGlow { opacity: 0; transition: opacity .3s; }
#g-bosco #astro.sway .astIn { animation: aSway 1.8s ease-in-out infinite; } @keyframes aSway { 0%, 100% { transform: rotate(-9deg); } 50% { transform: rotate(9deg); } }
#g-bosco #astro.sway .astGlow { opacity: .75; }
#g-bosco #astro.pulse .astIn { animation: aPulse .9s ease-in-out 1; } @keyframes aPulse { 40% { transform: scale(1.18); } }
#g-bosco #astro.pulse .astGlow { opacity: 1; }
#g-bosco #astro.ciao .astIn { animation: aCiao .8s ease-in-out 1; } @keyframes aCiao { 25% { transform: rotate(14deg) translateY(4px); } 50% { transform: rotate(-10deg) translateY(4px); } 75% { transform: rotate(12deg) translateY(4px); } }
#g-bosco #astro.ciao .look { transform: translateY(7px); }
#g-bosco #astro.stretch .astIn { animation: aStretch var(--st, 3s) ease-in-out 1; } @keyframes aStretch { 0%, 100% { transform: scale(1); } 20% { transform: scale(1.14,.86); } 45%, 62% { transform: scale(.86,1.24) translateY(-8px); } 80% { transform: scale(1.1,.94) rotate(6deg); } }
#g-bosco #astro.stretch .astGlow { opacity: .9; }
#g-bosco #astro.licks .tongue { animation: aLick .45s ease-in-out 3 alternate; } @keyframes aLick { to { transform: translate(-14px,-4px); } }
/* carro */
#g-bosco .hl1 { animation: hLeg .22s ease-in-out infinite alternate; } #g-bosco .hl2 { animation: hLeg .22s ease-in-out infinite alternate-reverse; }
#g-bosco .hl { transform-box: fill-box; transform-origin: 50% 0; } @keyframes hLeg { from { transform: rotate(-9deg); } to { transform: rotate(9deg); } }
#g-bosco #cart.still .hl { animation: none; }
#g-bosco #cart.nod .hh { animation: hNod .5s ease-in-out 2; } #g-bosco .hh { transform-box: fill-box; transform-origin: 20% 90%; } @keyframes hNod { 50% { transform: rotate(16deg); } }
#g-bosco .wh { animation: bSpin .7s linear infinite; } #g-bosco #cart.still .wh { animation: none; } @keyframes bSpin { to { transform: rotate(360deg); } }
/* nuvola */
#g-bosco #cloud { pointer-events: none; }
#g-bosco .clIn { opacity: 0; transform: translateX(330px); transition: transform .8s ease-in-out, opacity .5s; }
#g-bosco #cloud.on .clIn { opacity: 1; transform: none; }
/* sotto la nuvola l'astro sparisce del tutto: niente che spunta */
#g-bosco.cov #astro { opacity: 0; transition: opacity .25s .35s; }
/* case */
#g-bosco .hin { transform-box: view-box; transform-origin: 0 0; transition: opacity .4s; }
#g-bosco .litGlow { opacity: 0; transition: opacity .35s; }
#g-bosco .house.lit .litGlow { animation: hLit 1s ease-in-out infinite alternate; } @keyframes hLit { from { opacity: .55; } to { opacity: 1; } }
#g-bosco .house.shut .hin { opacity: .38; }
#g-bosco .house.dance .hin { animation: hDance .45s ease-in-out 6 alternate; } @keyframes hDance { from { transform: rotate(-2.2deg); } to { transform: rotate(2.2deg) translateY(-8px); } }
#g-bosco .house.eat .meal { opacity: 0; } #g-bosco .meal { transition: opacity .25s; }
#g-bosco .roofFl > g > g { animation: bBloom .5s ease-out; transform-box: fill-box; transform-origin: 50% 50%; } @keyframes bBloom { from { transform: scale(0); } 70% { transform: scale(1.3); } }
#g-bosco .roofFl.open > g > g { animation: bOpen .5s ease-in-out 2 alternate; } @keyframes bOpen { to { transform: scale(1.6); } }
/* animali */
#g-bosco .eyeC, #g-bosco .mouthO, #g-bosco .pats, #g-bosco .earDown { display: none; }
#g-bosco .an[data-pose="yawn"] .mouthO, #g-bosco .an[data-pose="yawn"] .eyeC, #g-bosco .an[data-pose="sleep"] .eyeC, #g-bosco .an[data-pose="sleep"] .earDown, #g-bosco .an[data-pose="hungry"] .pats, #g-bosco .an[data-pose="eat"] .mouthO { display: inline; }
#g-bosco .an[data-pose="yawn"] .eyeO, #g-bosco .an[data-pose="yawn"] .mouth, #g-bosco .an[data-pose="sleep"] .eyeO, #g-bosco .an[data-pose="sleep"] .earUp, #g-bosco .an[data-pose="sleep"] .tail:not(.keep), #g-bosco .an[data-pose="sleep"] .arms, #g-bosco .an[data-pose="hungry"] .arms, #g-bosco .an[data-pose="eat"] .mouth { display: none; }
#g-bosco .belly, #g-bosco .head { transform-box: fill-box; transform-origin: 50% 100%; }
#g-bosco .an[data-pose="hungry"] .pats { animation: aRub .3s ease-in-out 3 alternate; }
#g-bosco .passBig { animation: passBig .9s ease-in-out 1; transform-box: fill-box; transform-origin: 50% 100%; } @keyframes passBig { 25%, 75% { transform: scale(1.22); } } @keyframes aRub { to { transform: translateX(7px); } }
#g-bosco .an[data-pose="yawn"] .head { animation: aYawn .9s ease-in-out 1; } @keyframes aYawn { 45% { transform: rotate(-7deg) translateY(-3px); } }
#g-bosco .hopA { animation: aHop .42s ease-out 1; } @keyframes aHop { 45% { transform: translateY(-30px); } }
#g-bosco .waitA .wIn { animation: aGreet 1.5s ease-in-out infinite; } #g-bosco .waitA:nth-child(2) .wIn { animation-delay: -.75s; } @keyframes aGreet { 0%, 60%, 100% { transform: translateY(0); } 78% { transform: translateY(-14px); } }
#g-bosco .waitA.calm .wIn { animation: none; }
#g-bosco .waitA.up .head { transform: rotate(8deg) translateY(-2px); }
/* scenette, 1,8 s */
#g-bosco .sc { pointer-events: none; }
#g-bosco .sc g, #g-bosco .sc path, #g-bosco .sc circle, #g-bosco .sc ellipse { transform-box: fill-box; transform-origin: 50% 50%; }
#g-bosco .sc .head, #g-bosco .sc .belly { transform-origin: 50% 100%; }
#g-bosco .s1 .bite { animation: s1a .8s ease-in both; } @keyframes s1a { 0%, 30% { transform: none; opacity: 1; } 100% { transform: translate(var(--mx), var(--my)) scale(.2); opacity: 0; } }
#g-bosco .s1 .belly { animation: s1b 1.8s ease-out both; } @keyframes s1b { 0%, 42% { transform: none; } 55%, 85% { transform: scale(1.4,1.06); } 100% { transform: scale(1.15,1); } }
#g-bosco .s2 .stk { animation: s2a .4s ease-in both; } @keyframes s2a { to { transform: translateY(26px) scale(.1); opacity: 0; } }
#g-bosco .s3 .all { animation: s3a 1.8s ease-in-out both; } @keyframes s3a { 0%, 15% { transform: none; } 50%, 70% { transform: translateY(-26px) rotate(5deg); } 100% { transform: none; } }
#g-bosco .s3 .nap { animation: s3b 1.8s ease-in-out both; } @keyframes s3b { 0% { transform: scale(.3); } 45%, 72% { transform: scale(1.25); } 100% { transform: scale(.3); } }
#g-bosco .s4 .cloth { animation: s4a .3s ease-in-out 6 alternate; } @keyframes s4a { from { transform: rotate(-12deg); } to { transform: rotate(14deg) translateY(-6px); } }
#g-bosco .s4 .crumb { animation: s4b 1.4s ease-out both; } @keyframes s4b { from { transform: none; opacity: 1; } to { transform: translate(var(--dx), -120px); opacity: 0; } }
#g-bosco .s5 .cup { animation: s5a 1.8s ease-in-out both; } @keyframes s5a { 0%, 10% { transform: none; } 40%, 60% { transform: translate(var(--cx), var(--cy)) rotate(-50deg); } 100% { transform: none; } }
#g-bosco .s5 .stache { animation: bShow 0s .95s both; } @keyframes bShow { from { opacity: 0; } to { opacity: 1; } }
#g-bosco .z1 .snore { animation: z1a .6s ease-in-out 3 alternate both; } @keyframes z1a { from { transform: scale(.4); } to { transform: scale(1.3); } }
#g-bosco .z2 .sock { animation: z2a .8s ease-out both; } @keyframes z2a { from { transform: translate(var(--dx), 90px) rotate(-200deg); opacity: 0; } 30% { opacity: 1; } to { transform: none; } }
#g-bosco .z3 .feather { animation: z3a 1.8s ease-in-out both; } @keyframes z3a { 0% { transform: translate(30px,-60px) rotate(40deg); } 30% { transform: translate(-22px,-38px) rotate(-30deg); } 60% { transform: translate(14px,-16px) rotate(20deg); } 100% { transform: none; } }
#g-bosco .z4 .spin { animation: z4a .9s ease-out both; } @keyframes z4a { from { transform: rotate(-1080deg); } to { transform: none; } }
#g-bosco .z4 .puff { animation: z4b .7s .85s ease-out both; } @keyframes z4b { from { transform: scale(.2); opacity: .9; } to { transform: scale(1.5); opacity: 0; } }
#g-bosco .z5 .dream { animation: z5a 1.8s ease-out both; } @keyframes z5a { 0% { transform: scale(0); } 30%, 90% { transform: scale(1); } 100% { transform: scale(.8); opacity: 0; } }
#g-bosco .bird .bIn { transform-box: fill-box; transform-origin: 50% 100%; }
#g-bosco .bird.hop .bIn { animation: bHop .4s ease-out 4; } @keyframes bHop { 45% { transform: translateY(-26px) scaleX(1.12); } }
/* cucciolo */
#g-bosco .cubBob, #g-bosco .wingF, #g-bosco .wingB, #g-bosco .cubHead { transform-box: fill-box; }
#g-bosco .wingF { transform-origin: 100% 40%; } #g-bosco .wingB { transform-origin: 40% 100%; } #g-bosco .cubHead { transform-origin: 30% 90%; transition: transform .3s; }
#g-bosco #cub[data-pose="fly"] .wingF { animation: wF .22s ease-in-out infinite alternate; } @keyframes wF { from { transform: rotate(26deg); } to { transform: rotate(-24deg); } }
#g-bosco #cub[data-pose="fly"] .wingB { animation: wB .22s ease-in-out infinite alternate; } @keyframes wB { from { transform: rotate(-18deg); } to { transform: rotate(20deg); } }
#g-bosco #cub[data-pose="fly"] .cubBob { animation: cBob .9s ease-in-out infinite; } @keyframes cBob { 50% { transform: translateY(-9px); } }
#g-bosco #cub[data-pose="fly"] .shadow { opacity: 0; } #g-bosco .shadow { transition: opacity .2s; }
#g-bosco #cub[data-pose="idle"] .cubBob { animation: cIdle 2.4s ease-in-out infinite; } @keyframes cIdle { 50% { transform: translateY(-3px); } }
#g-bosco #cub[data-pose="joy"] .cubBob { animation: cJoy .5s ease-out 3; } @keyframes cJoy { 45% { transform: translateY(-34px); } }
#g-bosco #cub.lookUp .cubHead { transform: rotate(-20deg); }
#g-bosco .cubEyeClosed, #g-bosco .cubYawn { display: none; }
#g-bosco #cub[data-pose="sleepy"] .cubEye { display: none; } #g-bosco #cub[data-pose="sleepy"] .cubEyeClosed { display: inline; }
#g-bosco #cub[data-pose="sleepy"] .cubHead { transform: rotate(14deg) translateY(5px); }
#g-bosco #helpGlow { animation: bhg 2.4s ease-in-out infinite alternate; } @keyframes bhg { from { opacity:.12; } to { opacity:.4; } }
#g-bosco #dHead { transform-box: fill-box; transform-origin: 30% 90%; transition: transform .4s; }
#g-bosco #dHead.up { transform: rotate(-16deg); }
#g-bosco .dEyeClosed { display:none; } #g-bosco.night .dEyeOpen { display:none; } #g-bosco.night .dEyeClosed { display:inline; }
#g-bosco #handHintInner { animation: bHand .8s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 50%; } @keyframes bHand { 50% { transform: scale(1.1); } }
#g-bosco .nestGem.new { animation: bBloom .5s ease-out; transform-box: fill-box; transform-origin: 50% 50%; }
/* torce */
#g-bosco .torch .fire { transform-box: fill-box; transform-origin: 50% 100%; animation: bFlick .4s ease-in-out infinite alternate; transition: opacity .9s; } @keyframes bFlick { to { transform: scale(1.06,.92); } }
#g-bosco .torch.out .fire, #g-bosco .torch.out .glowT { opacity:0; }
#g-bosco .torch.last .glowT { transform-box: fill-box; transform-origin: 50% 50%; animation: bLast 1.1s ease-in-out infinite alternate; } @keyframes bLast { from { transform: scale(.9); opacity: .3; } to { transform: scale(1.8); opacity: .8; } }
#g-bosco .torch .wisp { opacity:0; } #g-bosco .torch.going .wisp { animation: bWisp 1.8s ease-out forwards; transform-box: fill-box; } @keyframes bWisp { 0% { opacity:.9; transform: translateY(0); } 100% { opacity:0; transform: translateY(-40px); } }
/* pulsanti */
#g-bosco .corner { top: calc(16px + env(safe-area-inset-top)); left: calc(16px + env(safe-area-inset-left)); width: 80px; height: 80px; }
#g-bosco .startBox { position:absolute; left:50%; top:46%; transform: translate(-50%,-50%); display:flex; }
#g-bosco .startBox .kid-btn { position: static; width: 150px; height: 150px; } #g-bosco .startBox .kid-btn svg { width: 110px; height: 110px; }
#g-bosco .startBox .kid-btn.last, #g-bosco .askBox .easy { box-shadow: 0 0 0 8px #FFE08A, 0 6px 0 rgba(0,0,0,.25); }
#g-bosco .endBtns, #g-bosco .askBox { position:absolute; left:50%; top: 40%; transform: translateX(-50%); display:none; gap: 48px; }
#g-bosco .endBtns.show, #g-bosco .askBox.show { display:flex; }
#g-bosco .endBtns .kid-btn, #g-bosco .askBox .kid-btn, #g-bosco .bigMap { position: static; width: 120px; height: 120px; }
#g-bosco .endBtns .kid-btn svg, #g-bosco .askBox .kid-btn svg, #g-bosco .bigMap svg { width: 70px; height: 70px; }
#g-bosco .askBox .easy { animation: bEasy 1.2s ease-in-out infinite alternate; } @keyframes bEasy { to { box-shadow: 0 0 0 14px #FFE08A, 0 6px 0 rgba(0,0,0,.25); } }
#g-bosco .bigWrap { position:absolute; left:50%; top: 40%; transform: translateX(-50%); display:none; } #g-bosco .bigWrap.show { display:block; animation: bIn 1s ease-out; } @keyframes bIn { from { opacity:0; } to { opacity:1; } }
#g-bosco #night { transition: opacity 3s; }
/* frase per l'adulto: in basso, colori smorzati, non si tocca */
#g-bosco .perVoi { position:absolute; left:50%; bottom: calc(14px + env(safe-area-inset-bottom)); transform: translateX(-50%); max-width: 60%; padding: 8px 18px; border-radius: 12px;
  background: rgba(12,9,22,.72); color: #E6E0F0; font: 400 17px/1.35 -apple-system, system-ui, sans-serif; text-align: center; pointer-events: none; opacity: 0; transition: opacity .6s; }
#g-bosco .perVoi.show { opacity: 1; } #g-bosco .perVoi i { font-style: normal; color: #A99FC0; margin-right: 8px; }
/* note dell'adulto a fine partita: si cambiano tenendo premuto 1 secondo */
#g-bosco .notes { position:absolute; right: calc(16px + env(safe-area-inset-right)); top: calc(104px + env(safe-area-inset-top)); display:none; flex-direction:column; align-items:flex-end; gap:6px; padding:8px 10px; border-radius:12px;
  background: rgba(12,9,22,.66); color:#A99FC0; font: 400 14px/1.3 -apple-system, system-ui, sans-serif; }
#g-bosco .notes.show { display:flex; }
#g-bosco .notes button { font: inherit; font-size: 15px; color:#D9D2E6; background: transparent; padding: 8px 12px; border-radius: 10px; border: 1px solid rgba(169,159,192,.4); box-shadow: inset 0 0 0 calc(var(--k, 0) * 3px) #D9D2E6;
  touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
#g-bosco .notes b { font-weight: 600; margin-left: 8px; display:inline-block; min-width: 1.4em; text-align:center; }
`;

  const ICON_MAP = `<svg viewBox="0 0 64 64"><path d="M8,14 L24,8 L40,14 L56,8 V50 L40,56 L24,50 L8,56 Z" fill="#FFF7E0" stroke="#2B2440" stroke-width="4" stroke-linejoin="round"/><path d="M24,8 V50 M40,14 V56" stroke="#2B2440" stroke-width="4"/><circle cx="47" cy="28" r="5" fill="#D2553A"/></svg>`;
  const ICON_AGAIN = `<svg viewBox="0 0 64 64"><path d="M50,32 A18,18 0 1 1 40,16" fill="none" stroke="#2B2440" stroke-width="7" stroke-linecap="round"/><path d="M34,6 L46,16 L33,24 Z" fill="#2B2440"/></svg>`;
  const ICON_PLAY = `<svg viewBox="0 0 120 120"><path d="M70,30 L104,52 L70,74 Z" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/>
    <g transform="translate(42,76) scale(.42)"><path d="${HAND}" fill="#fff" stroke="#2B2440" stroke-width="10" stroke-linejoin="round"/></g></svg>`;
  const ICON_EASY = `<svg viewBox="0 0 64 64"><g transform="translate(32,33)">${gemSVG(0, 1.35)}</g></svg>`;

  /* ===================================================================== */
  let root, svg, els, state, onExit, timers = [], rafs = [];
  const later = (fn, ms) => { const t = setTimeout(() => { if (state) fn(); }, ms); timers.push(t); return t; };
  const store = () => Store.game(ID);
  const now = () => performance.now();
  function tween(dur, fn, done) {
    const t0 = now(), st = state;
    const step = () => {
      if (!state || state !== st) return;
      const k = Math.min(1, (now() - t0) / dur);
      fn(k);
      if (k < 1) rafs.push(requestAnimationFrame(step)); else if (done) done();
    };
    rafs.push(requestAnimationFrame(step));
    if (rafs.length > 400) rafs = rafs.slice(-60);
  }
  const ease = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  const again = (el, cls) => { el.classList.remove(cls); void el.getBBox(); el.classList.add(cls); };
  const topLevel = () => Object.keys(LEVELS).length;

  /* varietà: novità con il numero di partite, mai nella prima partita a un livello nuovo (slittano alla successiva) */
  const PLACE_FROM = [[1, 'prato'], [3, 'cascata'], [7, 'funghi'], [11, 'spiaggia']], GUEST_FROM = [[5, 'asinello'], [9, 'volpina'], [13, 'riccio']];
  const newest = (list, p) => { const l = list.filter(x => x[0] <= p); return l.length ? l[l.length - 1][1] : null; };
  function varietyFor(p) {
    return {
      place: p > 20 ? PLACE_FROM[p % 4][1] : newest(PLACE_FROM, p),       // dopo la ventesima i paesaggi ruotano
      guest: p > 16 ? GUEST_FROM[p % 3][1] : newest(GUEST_FROM, p),
      foal: p >= 16, ride: p >= 20
    };
  }

  /* ---------------- montaggio ---------------- */
  function mount(container, ctx) {
    onExit = ctx.exit;
    const g = store();
    if (!document.getElementById('css-bosco')) {
      const st = document.createElement('style'); st.id = 'css-bosco'; st.textContent = CSS; document.head.appendChild(st);
    }
    const ds = Games.day(LAND);
    if (!ds.asleep) levelAtStart(g);
    const lilla = Store.profile() === 'lilla';
    const level = LEVELS[g.level] ? +g.level : 1;
    const cfg = LEVELS[level].mix ? pick(LEVELS[level].mix.filter(n => n !== g.lastCfg)) : level;
    const atLevel = (g.sessions || []).filter(s => !s.ignored && s.level === level).length;
    const first = level === 1 && !g.firstDone && !Store.skipIntro();
    const plays = (g.sessions || []).filter(s => !s.ignored && s.completed).length + 1;
    const p = atLevel === 0 ? Math.min(plays, g.varP || 1) : plays;
    const V = varietyFor(g.tryPlays && Store.isTest() ? g.tryPlays : p);
    const covers = !!g.covers;
    const clearing = first ? FIRST.clearing : pickClearing(cfg, g.lastClearing);
    // il primo cielo è a caso, mai lo stesso in tre partite di fila
    const skies = g.lastSkies || [];
    const sky = first ? 'sole' : skies.length >= 2 && skies[0] === skies[1] ? other(skies[0]) : pick(['sole', 'luna']);
    const dbgTip = Store.isTest() ? g.tryTip : null;
    if (g.tryTip || g.tryPlays) { delete g.tryTip; delete g.tryPlays; Store.save(); }
    let torches = '';
    if (ds.limit > 0) {
      const w = 56, x0 = 1010 - (ds.limit - 1) * w / 2;
      for (let i = 0; i < ds.limit; i++) torches += torchSVG(x0 + i * w, 44, i, i < ds.done);
    }
    const run = newRun({ cfg, clearing, sky, first, firstWood: cfg === 5 && !g.woodDone });
    state = {
      phase: ds.asleep ? 'night' : 'ready', level, cfg, first, lilla, covers, V, run, plays: p, firstAtLevel: atLevel === 0,
      firstToday: Store.playedToday(LAND) === 0, lastKind: Games.lastGame(LAND),
      gems: 0, cub: { x: START.x, y: START.y }, drag: null, departed: false, guestGem: -1, lastScene: [],
      easyOffered: false, easyFinal: false, startedAt: Date.now(), logged: false, loggedDate: null,
      tips: [], tipKey: null, tipShown: null, tryTip: dbgTip || null,
      m: { changeTaps: 0, starTaps: 0, invites: 0, exitAfterFail: false, easyAccepted: false }, trail: 0
    };
    container.innerHTML = `<div id="g-bosco" data-sky="${sky}">${sceneSVG({ clearing, covers, torches, lilla, place: V.place, foal: V.foal, stars: plays, starsX: plays % 2 ? 250 : 800 })}
      <div class="perVoi" aria-hidden="true"></div>
      <button class="kid-btn corner" aria-label="Mappa">${ICON_MAP}</button>
      <div class="startBox"><button class="kid-btn start last" aria-label="Gioca">${ICON_PLAY}</button></div>
      <div class="askBox"><button class="kid-btn easy" aria-label="Ancora una">${ICON_EASY}</button><button class="kid-btn askMap" aria-label="Mappa">${ICON_MAP}</button></div>
      <div class="endBtns"><button class="kid-btn again" aria-label="Ancora">${ICON_AGAIN}</button><button class="kid-btn home" aria-label="Mappa">${ICON_MAP}</button></div>
      <div class="bigWrap"><button class="kid-btn bigMap" aria-label="Mappa">${ICON_MAP}</button></div>
      <div class="notes"></div>
    </div>`;
    root = container.querySelector('#g-bosco');
    svg = root.querySelector('svg.stage');
    const q = s => svg.querySelector(s);
    els = {
      astro: q('#astro'), cart: q('#cart'), ride: q('#ride'), cloud: q('#cloud'), houses: [...svg.querySelectorAll('.house')], dHead: q('#dHead'),
      waiting: q('#waiting'), cub: q('#cub'), flip: q('#cub .cubFlip'), pass: q('#cub .pass'), birds: [...svg.querySelectorAll('.bird')], trail: q('#trail'),
      nestGems: q('#nestGems'), nestLight: q('#nestLight'), fly: q('#fly'), sparks: q('#sparks'), hand: q('#handHint'), night: q('#night'),
      startBox: root.querySelector('.startBox'), askBox: root.querySelector('.askBox'), endBtns: root.querySelector('.endBtns'), bigWrap: root.querySelector('.bigWrap'),
      tip: root.querySelector('.perVoi'), notes: root.querySelector('.notes')
    };
    els.ride.innerHTML = `<g transform="translate(-22,-62) scale(.62)"><g class="sun">${SUN}</g><g class="moon">${MOON}</g></g>`;
    if (state.lastKind === 'day') { const t = svg.querySelector(`.torch[data-i="${ds.done}"]`); if (t) t.classList.add('last'); }
    setAstro(sky); placeCub(START.x, START.y); drawNest(0);

    root.querySelector('.corner').addEventListener('click', () => leave());
    els.endBtns.querySelector('.home').addEventListener('click', () => leave());
    root.querySelector('.bigMap').addEventListener('click', () => leave());
    els.endBtns.querySelector('.again').addEventListener('click', () => {
      Sound.tap(); const c = ctx; unmount(); mount(container, c);
      if (!state.tipShown) startGame();   // con una frase per voi resta la schermata di partenza: il tempo di leggerla
    });
    root.querySelector('.start').addEventListener('click', () => { Sound.unlock(); startGame(); });
    root.querySelector('.easy').addEventListener('click', () => acceptEasy());
    root.querySelector('.askMap').addEventListener('click', () => { Sound.tap(); exitNow(); });
    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerup', onUp);
    svg.addEventListener('pointercancel', e => { if (state && state.drag && state.drag.id === e.pointerId) state.drag = null; });
    svg.addEventListener('contextmenu', e => e.preventDefault());
    if (ds.asleep) showAsleep(ds.night); else tip('start');
  }

  /* ---------------- frasi per l'adulto sullo schermo ----------------
     Scelte dallo psicologo il 23/12/2026, in ordine di precedenza. Solo fuori dalla partita, una per partita; quelle di
     partenza (tranne "ultima") solo nella prima partita di taxi del giorno. Ognuna si accende o si spegne nell'area genitori. */
  const W = lilla => ({ lui: lilla ? 'lei' : 'lui', cucciolo: lilla ? 'la draghina' : 'il cucciolo' });
  const TIPS = [
    { key: 'ultima', at: 'start', max: 3, free: true, when: 'Prima di premere play, nell\'ultima partita della giornata.',
      ok: () => state.lastKind === 'day', text: w => `«Questa è l'ultima partita di oggi: poi ${w.cucciolo} va a nanna.»` },
    { key: 'ultimaT', at: 'start', max: 3, free: true, when: 'Prima di premere play, nell\'ultima partita di taxi di oggi, se non è l\'ultima della giornata.',
      ok: () => state.lastKind === 'land', text: () => '«Questa è l\'ultima partita del taxi, oggi: poi torniamo alla mappa.»' },
    { key: 'protesta', at: 'start', max: 3, when: 'Prima di premere play, dal livello 5.',
      ok: () => state.level >= 5, text: () => 'Il cielo ora può cambiare da solo. Se protesta, dite solo: «Dà fastidio quando cambia.»' },
    { key: 'silenzio', at: 'start', max: 3, when: 'Prima di premere play, a tutti i livelli.',
      ok: () => true, text: w => `Quando il cielo cambia, silenzio: se ne accorge ${w.lui}.` },
    { key: 'cambiato', def: false, at: 'end', max: 3, when: 'A fine partita, se il cielo è cambiato almeno 2 volte e la prima scelta dopo ogni cambio è riuscita da sola.', try: { level: 2 },
      ok: () => { const s = statsOf(state.run.hist, state.run.changes), l = state.run.hist.filter(r => r.after === 'vero'); return s.changes >= 2 && l.length >= 2 && l.every(r => r.kind === null && !r.lit && !r.head); },
      text: () => '«Il cielo è cambiato, e hai cambiato anche tu.»' },
    { key: 'spieghi', def: false, at: 'end', max: 2, when: 'A fine partita, se ci sono stati al massimo 3 errori.', try: { level: 1 },
      ok: () => state.run.hist.filter(r => r.kind !== null).length <= 3, text: () => '«Mi spieghi come funziona con la Luna?»' },
    { key: 'calzini', def: false, at: 'night', max: 2, free: true, when: 'Nella nanna, dopo l\'ultima partita della giornata.', try: { level: 1, dayLimit: 1 },
      ok: () => true, text: w => `Domani, con i calzini: a coppie per colore, poi ${w.lui} dice «Cambio!» e si va per grandezza.` }
  ];
  const tipN = k => ((store().tips || {})[k] || 0);
  function tip(at) {
    if (!state || !els || state.tipShown) return null;
    const force = state.tryTip;   // solo in debug: la frase scelta con "Prova", da sola
    let t;
    if (force) t = TIPS.find(x => x.key === force && x.at === at);
    else {
      if (!Store.tipsOn()) return null;
      if (at === 'end' && (state.tipKey || state.easyFinal)) return null;
      t = TIPS.find(x => x.at === at && tipN(x.key) < x.max && Store.tipOn(ID, x.key, x.def) && (at !== 'start' || x.free || state.firstToday) && x.ok());
    }
    if (!t) return null;
    els.tip.innerHTML = `<i>Per voi:</i>${t.text(W(state.lilla))}`;
    els.tip.classList.add('show');
    if (!t.free) state.tipKey = t.key;
    state.tips.push(t.key);
    if (state.loggedDate) Store.noteSession(ID, state.loggedDate, 'tips', state.tips.slice());
    state.tipShown = { key: t.key, at: now(), forced: !!force };
    return t.key;
  }
  function hideTip(full) {
    if (!state || !state.tipShown) return;
    const { key, at, forced } = state.tipShown;
    state.tipShown = null;
    els.tip.classList.remove('show');
    if (forced || (!full && now() - at < 3000)) return;   // sparita troppo presto: tornerà
    const g = store(); g.tips = g.tips || {}; g.tips[key] = (g.tips[key] || 0) + 1; Store.save();
  }

  /* ---------------- disegno dinamico ---------------- */
  const setPose = p => els.cub.setAttribute('data-pose', p);
  function placeCub(x, y) { state.cub = { x, y }; els.cub.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`); }
  const faceTo = dx => { if (Math.abs(dx) > 30) els.flip.setAttribute('transform', dx < 0 ? 'scale(-1,1)' : ''); };
  function setAstro(k) { els.astro.setAttribute('data-k', k); els.ride.setAttribute('data-k', k); }
  /* il cielo che si vede: con la nuvola tutto lilla, uguale per i due boschi */
  function showSky(v) { root.setAttribute('data-sky', v); }
  function syncSky() { showSky(state.run.covered ? 'lilla' : state.run.sky); els.cloud.classList.toggle('on', state.run.covered); root.classList.toggle('cov', state.run.covered); }
  /* l'astro dondola solo quando si può chiamare; il carro aspetta accanto se il cambio è prenotato */
  function syncAstro() {
    const R = state.run, g = R.gate();
    const can = !!g && g.by === 'lui' && !R.booked && (state.phase === 'call' || state.phase === 'go');
    els.astro.classList.toggle('sway', can);
    return can;
  }
  function flyCub(x, y, dur, done, arc) {
    const a = { x: state.cub.x, y: state.cub.y };
    setPose('fly'); faceTo(x - a.x);
    tween(dur, k => { const e = ease(k); placeCub(a.x + (x - a.x) * e, a.y + (y - a.y) * e - (arc || 0) * Math.sin(Math.PI * k)); }, done);
  }
  function drawNest(n) {
    els.nestGems.innerHTML = [-32, 0, 32].map((x, i) => `<g transform="translate(${x},-14)">` + (i < n ? `<g class="nestGem${i === n - 1 ? ' new' : ''}">${gemSVG(i, 0.75)}</g>`
      : `<path d="M0,-14 L12,-5 L8,13 L-8,13 L-12,-5 Z" fill="none" stroke="#C9A97A" stroke-width="3" stroke-dasharray="5 5" stroke-linejoin="round"/>`) + '</g>').join('');
    els.nestLight.setAttribute('opacity', n / GEMS);
  }
  function petals(x, y, n, c) {
    for (let i = 0; i < n; i++) {
      const p = document.createElementNS(NS, 'ellipse'), a = i / n * Math.PI * 2, r = 46 + Math.random() * 46;
      p.setAttribute('rx', 5); p.setAttribute('ry', 9); p.setAttribute('fill', c || ['#FFE08A', '#F7A8B8', '#A8E0C8', '#C9B8F0'][i % 4]);
      els.sparks.appendChild(p);
      tween(800, k => { p.setAttribute('transform', `translate(${(x + Math.cos(a) * r * k).toFixed(1)},${(y + Math.sin(a) * r * k + 40 * k * k).toFixed(1)}) rotate(${(i * 50 + 200 * k).toFixed(0)}) scale(${(1 - k * 0.6).toFixed(2)})`); p.setAttribute('opacity', (1 - k * k).toFixed(2)); }, () => p.remove());
    }
  }
  const showHand = (x, y) => { els.hand.setAttribute('transform', `translate(${x},${y}) scale(.9)`); els.hand.setAttribute('opacity', 1); };
  function hideHand() { state.handRun = 0; els.hand.setAttribute('opacity', 0); }
  /* prima partita: la mano va dal cucciolo alla casa, finché non tocca */
  function handDemo(x, y) {
    const id = state.handRun = (state.handRun || 0) + 1 + Math.floor(Math.random() * 1000);
    const go = () => {
      if (!state || state.handRun !== id) return;
      tween(1500, k => { if (state.handRun === id) showHand(START.x + 30 + (x - START.x) * ease(k), START.y - 20 + (y - START.y + 20) * ease(k)); }, () => later(go, 500));
    };
    go();
  }

  /* ---------------- animali ---------------- */
  /* di solito la specie del suo cibo; una volta per gemma un ospite, mai nelle prime due scelte dopo un cambio */
  function dress(it, n, plain) {
    if (plain || state.run.gate()) return speciesOf(it.f);
    const G = state.V.guest, R = state.run, gem = Math.floor(n / PER_GEM);
    if (G && !state.first && !state.firstAtLevel && SPEC[G].food === it.f && state.guestGem !== gem && n - R.lastChange >= 2) { state.guestGem = gem; return G; }
    return speciesOf(it.f);
  }
  function putOnLog(j, it, sp, cls) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'waitA ' + (cls || '')); g.setAttribute('transform', `translate(${LOGS[j].x},${LOGS[j].y - 2})`);
    g.innerHTML = `<g class="wIn">${passenger(it, sp)}</g>`;
    g._d = { it, sp, j };
    els.waiting.appendChild(g);
    return g;
  }
  /* sale in groppa: un salto, 0,6 s con l'arrivo */
  function board(from, it, sp, done) {
    state.phase = 'board';
    const g = document.createElementNS(NS, 'g');
    g.innerHTML = passenger(it, sp); els.fly.appendChild(g);
    const to = { x: state.cub.x - 16 * CS, y: state.cub.y - 52 * CS };
    S.hop();
    tween(420, k => g.setAttribute('transform', `translate(${(from.x + (to.x - from.x) * k).toFixed(1)},${(from.y + (to.y - from.y) * k - 90 * Math.sin(Math.PI * k)).toFixed(1)})`), () => {
      g.remove(); els.pass.innerHTML = passenger(it, sp); state.passSp = sp; done && done();
    });
  }
  const passPose = p => { const a = els.pass.querySelector('.an'); if (a) a.setAttribute('data-pose', p); };

  /* ---------------- partita ---------------- */
  function startGame() {
    if (!state || state.phase !== 'ready') return;
    hideTip(false);
    els.startBox.style.display = 'none';
    state.phase = 'intro';
    const g = store();
    g.lastClearing = clearingKey(state.run.c); g.lastSkies = [state.run.sky].concat(g.lastSkies || []).slice(0, 2); g.varP = state.plays;
    if (LEVELS[state.level].mix) g.lastCfg = state.cfg;
    Store.save();
    S[state.run.sky]();
    again(els.astro, state.run.sky === 'sole' ? 'licks' : 'pulse');
    later(advance, 900);
  }
  /* tra una consegna e l'altra: prima l'eventuale cambio, poi chi sale */
  function advance() {
    if (!state) return;
    if (state.pendingLeave) { exitNow(); return; }   // aveva chiesto la mappa durante il volo: ora la consegna è finita
    const R = state.run, g = R.gate(), start = R.n % PER_GEM === 0;
    state.departed = false; state.drag = null;
    if (start) {
      if (g && g.must) { callOrGo(g, () => offer()); return; }
      offer(); return;
    }
    if (g && g.must) {
      // il passeggero aspetta sul tronco finché il cielo non cambia
      const waiting = els.waiting.querySelector('.waitA');
      const it = R.next(0, true);
      let w = waiting;
      if (!w) { w = putOnLog(1, it, dress(it, R.n, true)); arrive(w); }
      w.classList.add('up', 'calm');
      els.cub.classList.add('lookUp');
      callOrGo(g, () => { els.cub.classList.remove('lookUp'); w.classList.remove('up'); boardFrom(w); });
      return;
    }
    const w = els.waiting.querySelector('.waitA');
    const it = R.next(0);
    if (w) boardFrom(w);
    else board({ x: -60, y: LOGS[0].y }, it, dress(it, R.n), go);
  }
  function arrive(w) {
    const d = w._d, from = -60;
    w.classList.add('calm');
    S.hop();
    tween(420, k => w.setAttribute('transform', `translate(${(from + (LOGS[d.j].x - from) * k).toFixed(1)},${(LOGS[d.j].y - 2 - 60 * Math.sin(Math.PI * k)).toFixed(1)})`));
  }
  function boardFrom(w) { const d = w._d; w.remove(); board(LOGS[d.j], d.it, d.sp, go); }
  /* due animali salutano: sceglie chi va per primo */
  function offer() {
    const R = state.run, pair = R.offer();
    if (!pair) { const it = R.next(0); board({ x: -60, y: LOGS[0].y }, it, dress(it, R.n, true), go); return; }
    pair.forEach((it, j) => putOnLog(j, it, dress(it, R.n, true)));
    state.phase = 'offer'; setPose('idle');
    S.hop(); later(S.hop, 180);
  }
  function chooseOffer(j) {
    const R = state.run, ws = [...els.waiting.querySelectorAll('.waitA')], w = ws.find(x => x._d.j === j);
    if (!w) return;
    state.phase = 'board'; hideHand();
    ws.forEach(x => x.classList.add('calm'));
    R.next(j);
    boardFrom(w);
  }
  /* si può volare */
  function go() {
    if (state.pendingLeave) { state.pendingLeave = false; exitNow(); return; }
    state.phase = 'go'; state.goAt = now(); state.departed = false;
    setPose('idle');
    const R = state.run;
    if (R.lit) light();
    if (state.first && R.n === 0) handDemo(HX[2][0], HY - 60);
    syncAstro();
    follow();
  }
  function light() { const t = state.run.target(); els.houses.forEach((h, i) => h.classList.toggle('lit', i === t)); S.lit(); }
  function unlight() { els.houses.forEach(h => h.classList.remove('lit', 'shut')); state.shut = false; }
  /* il cucciolo segue il dito, 70 px più in alto */
  function follow() {
    const st = state;
    const step = () => {
      if (!state || state !== st || state.phase !== 'go') return;
      if (state.drag) {
        const d = state.drag, tx = clamp(d.x, 40, 1160), ty = clamp(d.y - 30, 150, 790), c = state.cub;
        const dx = tx - c.x, dy = ty - c.y;
        if (Math.hypot(dx, dy) > 2) { faceTo(dx); placeCub(c.x + dx * 0.24, c.y + dy * 0.24); }
        if (Math.hypot(dx, dy) > 24 && now() - state.trail > 70) { state.trail = now(); puff(c.x - 20, c.y - 30); }
      }
      rafs.push(requestAnimationFrame(step));
      if (rafs.length > 400) rafs = rafs.slice(-60);
    };
    rafs.push(requestAnimationFrame(step));
  }
  function puff(x, y) {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('fill', '#fff'); els.trail.appendChild(c);
    tween(600, k => { c.setAttribute('r', 5 + 7 * k); c.setAttribute('opacity', (0.6 * (1 - k)).toFixed(2)); }, () => c.remove());
  }

  /* ---------------- tocchi ---------------- */
  function svgPt(e) { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
  function houseAt(p) { const xs = HX[state.run.c.length]; return xs.findIndex(x => Math.abs(p.x - x) <= 148 && p.y > HY - 262 && p.y < HY + 34); }
  const onAstro = p => Math.abs(p.x - ASTRO.x) < (state.run.covered ? 150 : 95) && Math.abs(p.y - ASTRO.y) < 95;
  const onHead = p => p.x < HEAD.x + 80 && Math.abs(p.y - HEAD.y) < 78 && houseAt(p) < 0;
  function onDown(e) {
    if (!state) return;
    Sound.unlock();
    const p = svgPt(e), ph = state.phase;
    if (state.drag) return;                                  // un dito solo
    if (ph === 'free') { freeTap(p); return; }
    if (ph === 'change') { state.m.changeTaps++; return; }
    if (ph === 'festa') { petals(p.x, p.y, 6); return; }
    if (ph === 'offer') {
      if (onAstro(p)) { starTap(); return; }
      const j = LOGS.findIndex(l => Math.abs(p.x - l.x) < 88 && p.y > l.y - 170 && p.y < l.y + 45);
      if (j >= 0) chooseOffer(j);
      else els.waiting.querySelectorAll('.waitA .passIn').forEach(x => again(x, 'hopA'));
      return;
    }
    if (ph === 'call' || ph === 'stretch') { if (onAstro(p)) starTap(); return; }
    if (ph !== 'go') return;
    if (onAstro(p)) { starTap(); return; }
    if (onHead(p)) { askHelp(); return; }
    hideHand();
    state.drag = { id: e.pointerId, x: p.x, y: p.y };
    if (state.firstMs === undefined) state.firstMs = Math.round(now() - state.goAt);
    state.departed = true;
    setPose('fly'); S.fly();
    syncAstro();
    try { svg.setPointerCapture(e.pointerId); } catch (_) { /* tocco simulato */ }
  }
  function onMove(e) { if (state && state.drag && state.drag.id === e.pointerId) { const p = svgPt(e); state.drag.x = p.x; state.drag.y = p.y; } }
  function onUp(e) {
    if (!state || !state.drag || state.drag.id !== e.pointerId) return;
    const p = svgPt(e); state.drag = null;
    if (state.phase !== 'go') return;
    const h = houseAt(p);
    if (h < 0 || (state.shut && h !== state.run.target())) return;   // fuori dalle case (o su una casa chiusa): resta in volo e aspetta
    land(h);
  }

  /* ---------------- il cambio ---------------- */
  function starTap() {
    const R = state.run, ph = state.phase;
    state.m.starTaps++;
    if (R.covered) { R.covered = false; if (R.rec) R.rec.cloud++; S.cloud(); syncSky(); return; }   // la nuvola si sposta
    if (ph === 'call') { hideHand(); change('lui'); return; }
    if (ph === 'stretch') { change('lui, prima'); return; }
    if (R.booked) { again(els.cart, 'nod'); S.ciao(); return; }
    const g = R.gate();
    if (ph === 'go' && g && g.by === 'lui' && !state.departed && R.errs === 0) { hideHand(); state.afterChange = go; change('lui'); return; }
    if (R.canBook()) { book(); return; }
    again(els.astro, 'ciao'); S.ciao();
  }
  /* prenotato: il carro arriva accanto all'astro e aspetta. Parte al primo momento permesso */
  function book() {
    state.run.booked = true;
    S.book();
    els.cart.classList.add('still'); els.cart.setAttribute('opacity', 1); els.ride.setAttribute('opacity', 0);
    tween(500, k => els.cart.setAttribute('transform', `translate(${(1300 - (1300 - 782) * ease(k)).toFixed(0)},${ASTRO.y + 44})`));
    syncAstro();
  }
  /* il cielo sta per cambiare: se è suo si aspetta che chiami, se è del bosco l'astro si stiracchia */
  function callOrGo(g, then) {
    state.afterChange = then;
    const R = state.run;
    if (R.booked) { later(() => change('lui, prenotato'), 350); return; }
    if (g.by === 'lui') {
      state.phase = 'call'; syncAstro();
      if (state.first) showHand(ASTRO.x + 46, ASTRO.y + 70);
      const st = state, inPh = () => state === st && state.phase === 'call';
      // dopo 8 secondi l'astro si stiracchia: è un invito; dopo altri 8 si stiracchia e va da solo
      later(() => { if (!inPh()) return; state.m.invites++; stretch(2000); later(() => { if (inPh()) { els.astro.classList.remove('stretch'); syncAstro(); } }, 2000); }, 8000);
      later(() => { if (!inPh()) return; stretch(3000); later(() => { if (inPh()) { hideHand(); change('da solo'); } }, 3000); }, 18000);
      return;
    }
    const open = R.covered ? 1000 : 0;
    if (open) { R.covered = false; S.cloud(); syncSky(); }
    state.phase = 'stretch';
    const ms = state.cfg >= 6 ? 2000 : 3000;
    later(() => { if (state.phase !== 'stretch') return; stretch(ms); later(() => { if (state.phase === 'stretch') change('bosco'); }, ms); }, open);
  }
  function stretch(ms) { els.astro.classList.remove('sway'); els.astro.style.setProperty('--st', ms + 'ms'); again(els.astro, 'stretch'); S.stretch(); }
  /* 2,5 s: l'astro sale sul carro, scende dietro la montagna (luce lilla), sale l'altro, si ferma e suona le sue note */
  function change(how) {
    const R = state.run, was = R.sky, booked = R.booked, ph = state.phase;
    state.phase = 'change';
    const r = R.change(how);
    if (R.cfg === 5 && how.startsWith('bosco') && !store().woodDone) { store().woodDone = true; Store.save(); }
    els.astro.classList.remove('sway', 'stretch', 'ciao', 'pulse', 'licks');
    els.cart.classList.remove('still', 'nod'); els.cart.setAttribute('opacity', 1); els.ride.setAttribute('opacity', 0); els.ride.setAttribute('data-k', was);
    S.cart(); later(S.cart, 700); later(S.cart, 1400);
    const x0 = booked ? 782 : 380, y0 = ASTRO.y + 66;
    const cart = (x, y, a) => els.cart.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(a || 0).toFixed(1)})`);
    const put = (x, y, z) => els.astro.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${(z || 1).toFixed(3)})`);
    tween(600, k => { const e = ease(k); cart(x0 + (ASTRO.x + 22 - x0) * e, y0); put(ASTRO.x, ASTRO.y - 26 * Math.sin(Math.PI * k), 1 - 0.38 * e); }, () => {
      els.astro.setAttribute('opacity', 0); els.ride.setAttribute('opacity', 1);
      later(() => showSky('lilla'), 250);
      tween(800, k => { const u = k; cart(622 + 470 * u, y0 - 60 * Math.sin(Math.PI * u * 0.6) + 330 * u * u * u, 34 * u); }, () => {
        els.ride.setAttribute('data-k', R.sky); els.astro.setAttribute('data-k', R.sky);
        showSky(R.sky);
        tween(800, k => { const u = 1 - k; cart(622 - 560 * u, y0 - 60 * Math.sin(Math.PI * u * 0.6) + 330 * u * u * u, -30 * u); }, () => {
          els.astro.setAttribute('opacity', 1); els.ride.setAttribute('opacity', 0);
          S[R.sky]();
          tween(300, k => { put(ASTRO.x, ASTRO.y, 0.62 + 0.38 * ease(k)); cart(622 + 700 * k * k, y0); }, () => {
            els.cart.setAttribute('opacity', 0);
            if (R.sky === 'sole') again(els.astro, 'licks');
            const f = state.afterChange; state.afterChange = null;
            if (f) f();
          });
        });
      });
    });
    return { r, ph };
  }

  /* ---------------- consegna ---------------- */
  function land(h) {
    const R = state.run, x = HX[R.c.length][h], t = Math.round(now() - state.goAt);
    state.phase = 'fly'; hideHand(); syncAstro();
    S.fly();
    const d = Math.hypot(x - state.cub.x, HY + 62 - state.cub.y);
    flyCub(x, HY + 62, clamp(d * 0.9, 160, 500), () => {
      const rec = R.rec, r = R.deliver(h);
      (rec.taps = rec.taps || []).push(h); (rec.ms = rec.ms || []).push(t);
      if (rec.firstMs === undefined) { rec.firstMs = state.firstMs; }
      if (r.ok) good(h); else wrong(h, r);
    });
  }
  /* errore: l'animale resta in groppa, si tocca la pancia o sbadiglia, sempre uguale e senza voce */
  function wrong(h, r) {
    state.phase = 'err';
    S.err(); syncSky();
    passPose(state.run.sky === 'sole' ? 'hungry' : 'yawn');
    const pi = els.pass.querySelector('.passIn'); if (pi) again(pi, 'passBig');   // un attimo più grande, così la pancia o lo sbadiglio si vedono
    again(els.astro, 'pulse');
    const x = state.cub.x, y = state.cub.y;
    const x1 = Math.max(x, 525);   // un passo indietro, senza coprire chi aspetta sui tronchi
    tween(300, k => placeCub(x + (x1 - x) * ease(k), y + 60 * ease(k)));
    later(() => {
      passPose('sit'); els.astro.classList.remove('pulse');
      if (r.errs === 2) light();
      if (r.errs >= 3) shutOthers();
      state.phase = 'go'; state.goAt = now();
      if (state.pendingLeave) { state.pendingLeave = false; leave(); return; }
      follow(); syncAstro();
    }, 900);
  }
  function shutOthers() { const t = state.run.target(); state.shut = true; els.houses.forEach((el, i) => { el.classList.toggle('shut', i !== t); el.classList.toggle('lit', i === t); }); }
  function good(h) {
    const R = state.run, it = R.cur, sp = state.passSp, sky = R.hist[R.n - 1].sky;
    state.phase = 'scene'; state.firstMs = undefined;
    unlight(); els.pass.innerHTML = '';
    sky === 'sole' ? S.gnam() : S.ron();
    scenetta(h, it, sp, sky);
    later(() => { roofFlower(h); }, 300);
    if (R.covered) { later(() => { if (state.run.covered) { S.cloud(); syncSky(); } }, 350); }
    const done = R.n % PER_GEM === 0 || state.easyFinal;
    if (state.first && R.n === PER_GEM) { store().firstDone = true; Store.save(); }
    later(() => flyCub(START.x, START.y, 480, () => {
      setPose('idle'); faceTo(100);
      if (done) festa(h); else later(advance, 60);
    }), 380);
  }
  /* un fiore sul tetto per ogni consegna: resta fino alla fine */
  function roofFlower(h) {
    const g = els.houses[h].querySelector('.roofFl'), n = g.children.length, SL = [[-104, -198], [-60, -219], [60, -219], [104, -198], [-28, -232], [28, -232], [-128, -186], [128, -186], [0, -246], [-82, -208], [82, -208], [-44, -226], [44, -226], [-14, -240], [14, -240]];
    const f = document.createElementNS(NS, 'g'), p = SL[n % SL.length];
    f.setAttribute('transform', `translate(${p[0]},${p[1]})`); f.innerHTML = `<g data-gem="${state.gems}">${flowerSVG(GEMC[state.gems % 3][0], 1.05)}</g>`;
    g.appendChild(f); S.flower();
  }
  /* scenette di 1,8 s, mai la stessa due volte di fila: con il Sole mangia, con la Luna dorme */
  function scenetta(h, it, sp, sky) {
    const el = els.houses[h], z = SCALE[state.covers ? 'm' : it.k], cape = state.covers ? it.k : null, f = it.f;
    clearScene(h);
    let k; do { k = 1 + Math.floor(Math.random() * 5); } while (sky + k === state.lastScene[0]);
    state.lastScene = [sky + k];
    const mouth = -47 * z, food = s => `<g transform="scale(${s})">${FOOD[f]}</g>`;
    if (sky === 'sole') {
      el.classList.add('eat');
      const an = p => `<g transform="scale(${z})">${animalSVG(sp, p, cape)}</g>`;
      const H = {
        1: `<g class="bite" style="--mx:0px;--my:${(mouth + 8).toFixed(0)}px">${food(1.05)}</g>`,
        2: [0, 1, 2].map(i => `<g transform="translate(0,${(-104 * z - 8 - i * 20).toFixed(0)})"><g class="stk" style="animation-delay:${(0.35 + i * 0.4).toFixed(2)}s">${food(0.42)}</g></g>`).join(''),
        3: `<g class="nap" transform="translate(0,${(mouth + 14 * z).toFixed(0)})"><path d="M-34,0 C-44,-30 44,-30 34,0 C24,16 -24,16 -34,0 Z" fill="#fff" stroke="#C9584A" stroke-width="3" transform="scale(${Math.max(0.5, z)})"/></g>`,
        4: `<g transform="translate(44,-18)"><g class="cloth"><path d="M-16,-22 H22 V22 H-16 Z" fill="#fff" stroke="#C9584A" stroke-width="3"/><path d="M-4,-22 V22 M10,-22 V22 M-16,-8 H22 M-16,8 H22" stroke="#E58A7E" stroke-width="3"/></g></g>${[-30, 6, 38].map((dx, i) => `<g transform="translate(${20 + i * 12},-30)"><g class="crumb" style="--dx:${dx}px;animation-delay:${i * 0.18}s"><g transform="scale(.9)"><ellipse cx="-7" cy="-3" rx="8" ry="6" fill="#F7A8B8" stroke="#8A6A8E" stroke-width="1.5"/><ellipse cx="7" cy="-3" rx="8" ry="6" fill="#FFD58A" stroke="#8A6A8E" stroke-width="1.5"/><ellipse rx="2" ry="7" fill="#5A4A6A"/></g></g></g>`).join('')}`,
        5: `<g transform="translate(${(34 * z + 14).toFixed(0)},-14)"><g class="cup" style="--cx:${(-30 * z - 10).toFixed(0)}px;--cy:${(mouth + 8).toFixed(0)}px"><path d="M-14,-12 H14 C14,8 8,12 0,12 C-8,12 -14,8 -14,-12 Z" fill="#7FB3C8" stroke="#3E6C80" stroke-width="3"/><path d="M14,-6 q12,2 4,12" fill="none" stroke="#3E6C80" stroke-width="3"/></g></g><g class="stache" transform="translate(0,${(mouth - 1).toFixed(0)}) scale(${z})"><path d="M0,-4 C-8,-10 -20,-6 -22,2 C-14,6 -6,4 0,0 C6,4 14,6 22,2 C20,-6 8,-10 0,-4 Z" fill="#fff" stroke="#C9A97A" stroke-width="2.5"/></g>`
      };
      el.querySelector('.onTable').innerHTML = `<g class="sc s${k}" transform="translate(0,-41)"><g class="all">${an(k === 1 || k === 2 ? 'eat' : 'sit')}${H[k]}</g></g>`;
      if (k === 1) later(() => { const a = el.querySelector('.onTable .an'); if (a) a.setAttribute('data-pose', 'sit'); }, 800);
    } else {
      const an = `<g transform="translate(0,-9) scale(${z})">${animalSVG(sp, 'sleep', cape)}</g>`;
      const w = 74 * z, hh = 34 * z;
      const blanket = `<path d="M${-w / 2 - 3},${-hh - 8} Q0,${-hh - 16} ${w / 2 + 3},${-hh - 8} V-7 H${-w / 2 - 3} Z" fill="${cape ? PAT[cape] : '#F3E9FF'}" stroke="#5B3F86" stroke-width="3" stroke-linejoin="round"/>`;
      const top = -104 * z;
      const H = {
        1: `<g transform="translate(${(8 * z + 4).toFixed(0)},${(-56 * z - 9).toFixed(0)})"><circle class="snore" r="${(9 * z + 5).toFixed(0)}" fill="#DDF0FF" stroke="#8FB7D8" stroke-width="2" opacity=".9"/></g>`,
        2: `<g transform="translate(-34,${(top - 40).toFixed(0)})"><g class="sock" style="--dx:30px"><path d="M-6,-14 H6 V2 L16,10 Q18,18 8,18 L-6,8 Z" fill="#E8862E" stroke="#8A4A12" stroke-width="2.5"/></g></g><g transform="translate(30,${(top - 34).toFixed(0)})"><g class="sock" style="--dx:-30px;animation-delay:.2s"><path d="M-6,-14 H6 V2 L16,10 Q18,18 8,18 L-6,8 Z" fill="#4FA3A0" stroke="#1E5E5C" stroke-width="2.5"/></g></g>`,
        3: `<g transform="translate(0,${(-62 * z - 14).toFixed(0)})"><g class="feather"><path d="M-3,10 C-14,-4 -6,-22 6,-26 C14,-12 8,4 -3,10 Z" fill="#fff" stroke="#9CA8C8" stroke-width="2.5"/><path d="M-3,12 L5,-20" stroke="#9CA8C8" stroke-width="2"/></g></g>`,
        4: `<g transform="translate(0,${(-50 * z).toFixed(0)})"><g class="puff" fill="#fff" stroke="#CFC4E2" stroke-width="2.5"><circle cx="-18" cy="0" r="16"/><circle cx="18" cy="2" r="16"/><circle cx="0" cy="-14" r="18"/><circle cx="0" cy="10" r="15"/></g></g>`,
        5: `<g transform="translate(-8,${Math.max(top - 46, -196).toFixed(0)})"><g class="dream"><ellipse rx="42" ry="29" fill="#fff" stroke="#B9AEDA" stroke-width="3"/><g transform="translate(-4,22) scale(.75)">${Characters.small('verde')}</g></g></g><circle cx="14" cy="${(top - 6).toFixed(0)}" r="6" fill="#fff" stroke="#B9AEDA" stroke-width="2.5"/>`
      };
      el.querySelector('.inBed').innerHTML = `<g class="sc z${k}">${k === 4 ? `<g class="spin">${an}</g>` : an}${blanket}${H[k]}</g>`;
    }
    state.sceneT = state.sceneT || [];
    clearTimeout(state.sceneT[h]);
    state.sceneT[h] = later(() => clearScene(h), 1800);
  }
  function clearScene(h) { const el = els.houses[h]; el.classList.remove('eat'); el.querySelector('.onTable').innerHTML = ''; el.querySelector('.inBed').innerHTML = ''; }

  /* ---------------- gemma ---------------- */
  /* la festa cresce con la gemma, mai con la bravura: un animale, due amici, anche la casa */
  function festa(h) {
    state.phase = 'festa';
    const i = state.gems, dur = [2500, 3000, 4000][Math.min(i, 2)], x = HX[state.run.c.length][h], y = HY - 250;
    Store.addGems(1); state.gems++;
    Sound.gem(); setPose('joy');
    els.houses.forEach(el => el.querySelectorAll(`.roofFl [data-gem="${i}"]`).forEach(f => again(f.parentNode.parentNode, 'open')));
    petals(x, y, 10);
    if (i >= 1) { els.birds.forEach((b, j) => later(() => { again(b, 'hop'); S.chirp(j); }, 500 + j * 250)); }
    if (i >= 2) { again(els.houses[h], 'dance'); }
    const g = document.createElementNS(NS, 'g'); g.innerHTML = gemSVG(i, 1.7); els.fly.appendChild(g);
    tween(500, k => g.setAttribute('transform', `translate(${x},${y - 30 * ease(k)}) scale(${(ease(k)).toFixed(2)})`), () => later(() => {
      tween(700, k => { const e = ease(k); g.setAttribute('transform', `translate(${(x + (NEST.x - x) * e).toFixed(1)},${(y - 30 + (NEST.y - 20 - y + 30) * e - 90 * Math.sin(Math.PI * k)).toFixed(1)}) scale(${(1 - 0.5 * e).toFixed(2)})`); }, () => {
        g.remove(); drawNest(state.gems); S.ting(); petals(NEST.x, NEST.y - 30, 7);
        later(() => Sound.melody(i === 0 ? 3 : i === 1 ? 5 : 8), 150);
      });
    }, 250));
    later(() => {
      els.houses.forEach(el => { el.classList.remove('dance'); el.querySelector('.roofFl').classList.remove('open'); });
      if (state.gems >= GEMS || state.easyFinal) finish(); else advance();
    }, dur);
  }

  /* ---------------- fine partita ---------------- */
  /* finale libero di 7 s: ogni tocco cambia il cielo. Poi alba (o la notte, se era l'ultima della giornata) */
  function finish() {
    state.phase = 'free';
    logSession(true);
    Store.countPlayed(LAND);
    if (state.pendingLeave) { exitNow(); return; }
    const R = state.run;
    R.covered = false; syncSky(); hideHand();
    els.cart.setAttribute('opacity', 0); els.astro.classList.remove('sway');
    setPose('joy');
    els.waiting.innerHTML = '';
    ['topo', 'coniglio', 'scoiattolo'].forEach((sp, i) => {
      const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'waitA'); g.setAttribute('transform', `translate(${[250, 395, 800][i]},${[740, 742, 762][i]})`);
      g.innerHTML = `<g class="wIn"><g class="passIn"><g transform="scale(.8)">${animalSVG(sp, 'sit')}</g></g></g>`; els.waiting.appendChild(g);
    });
    if (state.V.ride) {   // dalla ventesima partita il cucciolo siede sul carro, accanto a Elio
      els.cart.setAttribute('opacity', 1); els.ride.setAttribute('opacity', 0);
      els.ride.insertAdjacentHTML('afterend', `<g class="rider" transform="translate(-18,-30) scale(.95)">${Characters.small(state.lilla ? 'lilla' : 'verde')}</g>`);
      els.cub.setAttribute('opacity', 0);
      tween(7000, k => els.cart.setAttribute('transform', `translate(${(-200 + 1700 * k).toFixed(0)},${(330 - 70 * Math.sin(Math.PI * k)).toFixed(0)})`), () => { els.cart.setAttribute('opacity', 0); els.cub.setAttribute('opacity', 1); });
    }
    state.freeSky = R.sky; state.flipAt = 0; state.freeTaps = 0;
    later(() => { if (state.phase === 'free' && !state.freeTaps) flipSky(); }, 2000);   // se non tocca, il cielo cambia una volta sola
    later(ending, 7000);
  }
  function flipSky() {
    state.freeSky = other(state.freeSky); state.flipAt = now();
    showSky(state.freeSky); setAstro(state.freeSky); again(els.astro, 'pulse'); S[state.freeSky]();
  }
  function freeTap(p) {
    state.freeTaps++;
    if (now() - state.flipAt >= 1000) { flipSky(); return; }
    const l = [...els.waiting.querySelectorAll('.passIn')]; if (l.length) again(pick(l), 'hopA');
    petals(p.x, p.y, 4); S.hop();
  }
  function ending() {
    const ds = Games.day(LAND), kind = ds.night ? 'night' : ds.asleep ? 'land' : 'more';
    state.phase = 'end';
    els.astro.classList.remove('pulse');
    setPose('idle');
    if (kind !== 'night') { showSky('alba'); setAstro('sole'); }
    later(() => tip('end'), kind === 'night' ? 0 : 500);
    later(() => {
      if (ds.limit > 0) { const t = svg.querySelector(`.torch[data-i="${ds.done - 1}"]`); if (t) { t.classList.add('going', 'out'); Sound.torchOut(); } }
      later(() => {
        if (kind === 'night') { hideTip(true); goodnight(); return; }
        const wait = state.tipShown ? 1400 : 0;
        later(() => { hideTip(true); if (kind === 'land') els.bigWrap.classList.add('show'); else els.endBtns.classList.add('show'); showNotes(); }, wait);
      }, 1200);
    }, kind === 'night' ? 1200 : 2000);
  }
  /* ultima partita della giornata: scende la notte della mappa, senza la Luna con la berretta */
  function goodnight() {
    state.phase = 'ritual';
    els.astro.setAttribute('opacity', 0); showSky('luna');
    els.night.setAttribute('opacity', 0.5); root.classList.add('night');
    els.waiting.querySelectorAll('.waitA').forEach(w => { w.classList.add('calm'); w.querySelector('.an').setAttribute('data-pose', 'sleep'); });
    flyCub(108, 768, 1100, () => { setPose('sleepy'); faceTo(100); }, 40);
    Sound.lullaby();
    later(() => tip('night'), 1500);
    later(() => hideTip(true), 9500);
    later(() => { els.bigWrap.classList.add('show'); showNotes(); }, 10000);
  }
  /* il taxi dorme fino a domani */
  function showAsleep(night) {
    els.startBox.style.display = 'none';
    els.astro.setAttribute('opacity', 0); showSky('luna'); root.classList.add('night');
    els.night.style.transition = 'none'; els.night.setAttribute('opacity', night ? 0.5 : 0.35);
    placeCub(108, 768); setPose('sleepy');
    els.bigWrap.classList.add('show');
    Sound.lullaby(true);
  }
  /* note dell'adulto sulla partita appena finita: uguali a ogni fine partita, non descrivono il bambino */
  const NOTE_LABEL = v => (v === 'si' ? 'sì' : v === 'no' ? 'no' : '–');
  const sessNow = () => store().sessions.find(x => x.date === state.loggedDate);
  function showNotes() {
    if (!state || !state.loggedDate || !sessNow()) return;
    els.notes.innerHTML = '<span>Per voi (tenete premuto)</span>' + [['blame', 'Colpa al gioco?'], ['onPurpose', 'Apposta?']].map(([k, l]) => `<button data-k="${k}" aria-label="${l}">${l}<b>${NOTE_LABEL(sessNow()[k])}</b></button>`).join('');
    els.notes.querySelectorAll('button').forEach(b => holdToFire(b, 1000, () => {
      const cur = sessNow(); if (!cur) return;
      const v = cur[b.dataset.k], next = v === undefined ? 'si' : v === 'si' ? 'no' : undefined;
      Store.noteSession(ID, state.loggedDate, b.dataset.k, next);
      b.querySelector('b').textContent = NOTE_LABEL(next);
    }));
    els.notes.classList.add('show');
  }
  function holdToFire(btn, ms, fire) {
    let start = 0, rafId = null;
    const cancel = () => { cancelAnimationFrame(rafId); rafId = null; btn.style.setProperty('--k', 0); };
    const tick = () => { const k = Math.min(1, (now() - start) / ms); btn.style.setProperty('--k', k); if (k >= 1) { cancel(); fire(); return; } rafId = requestAnimationFrame(tick); };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); cancel(); start = now(); rafId = requestAnimationFrame(tick); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, cancel));
    btn.addEventListener('contextmenu', e => e.preventDefault());
  }

  /* ---------------- aiuto e uscita ---------------- */
  /* la testa del drago: prima guarda il cielo (la nuvola si apre), al secondo tocco illumina la casa */
  function askHelp() {
    const n = state.run.help();
    S.mm(); again(els.dHead, 'up'); later(() => els.dHead.classList.remove('up'), 1200);
    syncSky(); again(els.astro, 'pulse'); later(() => { if (state.phase === 'go') { els.astro.classList.remove('pulse'); syncAstro(); } }, 900);
    if (n >= 2) light();
  }
  function leave() {
    Sound.tap();
    if (!state) return;
    if (['fly', 'err', 'scene', 'board'].includes(state.phase)) { state.pendingLeave = true; return; }
    const midFail = state.phase === 'go' && state.run.errs > 0;
    if (midFail && !state.easyOffered) {
      state.easyOffered = true; state.phase = 'ask'; state.drag = null;
      els.astro.classList.remove('sway'); setPose('idle');
      els.askBox.classList.add('show');
      return;
    }
    if (midFail) state.m.exitAfterFail = true;
    exitNow();
  }
  /* "un'ultima facile": resta aperta solo la casa giusta, la consegna fa sbocciare la gemma, poi il finale */
  function acceptEasy() {
    if (!state || state.phase !== 'ask') return;
    Sound.tap();
    els.askBox.classList.remove('show');
    state.m.exitAfterFail = true; state.m.easyAccepted = true; state.easyFinal = true;
    state.run.rec.easy = true;
    shutOthers();
    state.phase = 'go'; state.goAt = now(); follow();
  }
  function exitNow() {
    if (state && state.phase === 'ask') state.m.exitAfterFail = true;
    if (state && !state.logged && !['ready', 'night'].includes(state.phase)) logSession(false);
    unmount();
    onExit && onExit();
  }

  /* ---------------- livello e misure ---------------- */
  /* si sale e si scende sempre all'inizio di una partita o alla fine, mai a metà. Regole del neuropsicologo: vedi shouldRise e shouldDrop */
  const rise = g => { g.level++; g.lastUp = Store.today(); g.lastChange = { how: 'su', to: g.level, day: g.lastUp }; Store.save(); };
  function levelAtStart(g) {
    if (!g.auto) return;
    if (+g.level < topLevel() && Store.takeRise(ID)) { rise(g); return; }
    if (g.riseHold || g.lastDown === Store.today() || !shouldDrop(g.sessions || [], +g.level)) return;
    g.level--; g.lastDown = Store.today(); g.lastChange = { how: 'giù', to: g.level, day: g.lastDown }; Store.save();
  }
  function adapt() {
    const g = store();
    if (!g.auto || g.riseHold || +g.level >= topLevel() || !shouldRise(g.sessions, +g.level)) return;
    if (Store.riseAllowed() && g.lastDown !== Store.today()) rise(g); else Store.holdRise(ID);   // un livello nuovo al giorno in tutta la mappa
  }
  function logSession(completed) {
    if (!state || state.logged) return;
    const R = state.run, hist = R.hist.slice();
    if (!completed && !hist.length && !(R.rec && R.rec.errs)) return;
    state.logged = true;
    state.loggedDate = new Date().toISOString();
    const code = r => ({ a: r.it.f + '-' + r.it.k, cielo: r.sky || R.sky, casa: r.house === undefined ? null : r.house, prima: r.first, err: r.kind, luce: r.lit || null, dopo: r.after || null,
      dopoErr: r.afterErr || undefined, testa: r.head || undefined, nuvola: r.cloud || undefined, tocchi: r.taps, ms: r.ms, primoMs: r.firstMs, facile: r.easy || undefined });
    const unfinished = !completed && R.rec && !hist.includes(R.rec) && R.rec.errs ? [Object.assign({ nonFinita: true }, code(R.rec))] : [];
    Store.logSession(ID, Object.assign({
      date: state.loggedDate, level: state.level, cfg: state.cfg, completed, gems: state.gems, seconds: Math.round((Date.now() - state.startedAt) / 1000)
    }, statsOf(hist, R.changes), {
      skipped: R.skipped, changeTaps: state.m.changeTaps, starTaps: state.m.starTaps, invites: state.m.invites, exitAfterFail: state.m.exitAfterFail, easyAccepted: state.m.easyAccepted,
      covers: state.covers, safeFallback: R.fallback, firstEver: state.first, tips: state.tips.slice(),
      clearing: R.c.map(x => x.f + '-' + x.k), changesLog: R.changes.map(x => ({ dopo: x.after, chi: x.how, cielo: x.sky, stesso: x.back || undefined, dopoErr: x.err || undefined })),
      choices: hist.map(code).concat(unfinished)
    }));
    if (completed) adapt();
  }
  function unmount() {
    rafs.forEach(cancelAnimationFrame); rafs = [];
    timers.forEach(clearTimeout); timers = [];
    if (root) root.remove();
    root = svg = els = state = null;
  }

  /* ---------------- area genitori ---------------- */
  const fmtDay = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  const dayOf = s => s.day || s.date.slice(0, 10);
  const daysFrom = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
  const NEWS = { 3: 'la terza casa', 5: 'il cielo cambia anche da solo', 7: 'la nuvola', 8: 'a volte torna lo stesso cielo' };
  /* avvisi (testi del neuropsicologo) */
  function notices() {
    const g = store(), all = (g.sessions || []).filter(s => !s.ignored), out = [], lv = +g.level, today = Store.today();
    const at = streakAt(g.sessions || [], lv);
    if (NEWS[lv] && at.length < 2 && all.length) out.push(`C'è una cosa nuova: ${NEWS[lv]}. All'inizio può sbagliare di più. Non diteglielo prima.`);
    const ch = g.lastChange;
    if (ch && ch.how === 'giù' && ch.to === lv && daysFrom(ch.day, today) <= 2) out.push('Il gioco è tornato un passo più facile. È normale: non ditelo a lui.');
    if (g.riseHold && g.riseHold.level === lv) out.push('È pronto per il livello dopo: ci arriva da solo all\'inizio di una partita di un altro giorno (al massimo un livello nuovo al giorno in tutta la mappa).');
    else if (lv < topLevel() && new Set(at.filter(s => s.completed).map(dayOf)).size >= 4) out.push('È fermo qui da 4 giorni. Se si diverte, va bene così. Se si annoia, potete salire voi di uno, non davanti a lui.');
    if (all.slice(-3).filter(s => s.blame === 'si').length >= 2) out.push(`"Colpa al gioco" in 2 delle ultime 3 partite. Se parla dei letti, accendete le copertine qui sopra. Se parla del cielo che cambia, ${lv > 5 ? 'tornate al livello 4' : 'scendete di un livello'}, non davanti a lui.`);
    const last10 = all.filter(s => s.level >= 3 && s.sun).slice(-10), sum = (k, f) => last10.reduce((a, s) => a + s[k][f], 0);
    const es = sum('sun', 'err'), em = sum('moon', 'err'), ns = sum('sun', 'n'), nm = sum('moon', 'n');
    if (es + em >= 12 && ns && nm) {
      const rs = es / ns, rm = em / nm;
      if (rm >= 2 * rs || rs >= 2 * rm) out.push(`Con ${rm > rs ? 'la Luna' : 'il Sole'} sbaglia il doppio. Può dipendere dai disegni: mandate i dati.`);
    }
    return out;
  }
  const xy = p => (p && p.n ? `${p.ok} su ${p.n}` : '–');
  function parentsTable(sessions, fmtDate) {
    const l3 = sessions.some(s => s.level >= 3), l7 = sessions.some(s => s.cfg >= 7), l8 = sessions.some(s => s.cfg >= 8);
    const note = (s, k) => `<td><button class="purpose hold" data-note="${k}" data-game="${ID}" data-date="${s.date}">${NOTE_LABEL(s[k])}</button></td>`;
    const rows = sessions.map(s => `<tr><td>${fmtDate(s.date)}</td><td>${s.level}${s.cfg !== s.level ? ` (${s.cfg})` : ''}</td>
      <td>${s.gems}${s.completed ? '' : ' (uscito)'}${s.easyAccepted ? ' (ultima facile)' : ''}</td>
      <td>${s.right}${s.helped ? ` (e ${s.helped} con aiuto)` : ''}</td><td>${xy(s.afterTrue)}</td><td>${xy(s.others)}</td>
      ${l3 ? `<td>${s.errOther} / ${s.level >= 3 ? s.errNone : '–'}</td>` : `<td>${s.errOther}</td>`}
      ${l7 ? `<td>${s.cfg >= 7 ? s.cloud : ''}</td>` : ''}${l8 ? `<td>${s.cfg >= 8 ? xy(s.afterSame) : ''}</td>` : ''}
      ${note(s, 'blame')}${note(s, 'onPurpose')}<td>${Math.round(s.seconds / 60 * 10) / 10} min</td></tr>`).join('');
    const al = notices();
    return `${al.length ? al.map(x => `<p style="margin:8px 0;padding:10px 14px;border-radius:10px;background:#FFF4D6;color:#3A2E4A"><b>Avviso.</b> ${x}</p>`).join('') : ''}
      <div style="overflow-x:auto"><table>
      <thead><tr><th>Quando</th><th>Liv.</th><th>Gemme</th><th>Giuste al primo colpo su 15</th><th>Subito dopo un cambio</th><th>Le altre</th><th>${l3 ? 'Errori: altra regola / nessuna delle due' : 'Errori: altra regola'}</th>${l7 ? '<th>Nuvola riaperta</th>' : ''}${l8 ? '<th>Cielo rimasto uguale</th>' : ''}<th>Colpa al gioco?</th><th>Apposta?</th><th>Durata</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
      <p class="muted" style="margin-top:12px;font-size:14px">
      <b>Giuste al primo colpo</b>: la prima casa dove ha alzato il dito era quella giusta e non era già illuminata (nella primissima partita contano anche le tre che illumina il gioco). Riaprire la nuvola o chiedere una volta alla testa del drago non toglie niente.
      <b>Subito dopo un cambio</b>: la prima scelta dopo che il cielo è cambiato davvero. È il numero più utile: confrontatelo con "Le altre".
      <b>Altra regola</b>: è andato alla casa giusta per l'altro cielo (per esempio al formaggio con la Luna). All'inizio è normale, ed è l'unico errore che può far scendere il livello.${l3 ? ' <b>Nessuna delle due</b>: una casa che non andava bene con nessun cielo.' : ''}${l7 ? `
      <b>Nuvola riaperta</b> (dal livello 7): quante volte l'ha spostata per ricontrollare. È una strategia, non un errore.` : ''}${l8 ? `
      <b>Cielo rimasto uguale</b> (dal livello 8): la prima scelta dopo che è tornato lo stesso cielo.` : ''}
      <b>Colpa al gioco?</b> e <b>Apposta?</b>: tenete premuto un secondo. Una partita segnata "Apposta" non fa scendere il livello.
      I tempi sono solo nei dati che mandate e non contano mai per il livello.</p>`;
  }

  /* ogni livello: tutte le radure e tutte le cose hanno una casa sola con ogni cielo (la prova completa è in strumenti/prove) */
  function checkLevels() {
    const out = {};
    Object.entries(LEVELS).filter(([, l]) => !l.mix).forEach(([k, lv]) => {
      const cs = allClearings(lv.houses); let bad = 0;
      cs.forEach(c => { itemsOf(c).forEach(it => ['sole', 'luna'].forEach(s => { if (c.filter(h => (s === 'sole' ? h.f === it.f : h.k === it.k)).length !== 1) bad++; })); if (itemsOf(c).filter(it => moves(c, it)).length < 2) bad++; });
      out[k] = { n: cs.length, patterns: allPatterns(k).length, bad };
    });
    return out;
  }

  Games.register({
    id: ID,
    title: 'Il taxi del Sole e della Luna',
    skill: 'Cambiare regola quando cambia la situazione (flessibilità)',
    levels: LEVELS,
    mount, unmount, parentsTable,
    tips: TIPS.map(t => ({ key: t.key, def: t.def, max: t.max, when: t.when, try: t.try, text: lilla => t.text(W(lilla)) })),
    options: [{ key: 'covers', label: 'Copertine al posto delle misure', text: 'Riserva, spenta all\'inizio. Se il bambino dice più volte «ci sta anche nel letto grande», accendetela: gli animali diventano tutti della stessa misura, e ognuno ha una mantellina (pallini, righe o stelle) uguale alla coperta del suo letto. Vale dalla partita dopo.' }],
    _debug: () => state,   // solo per i test automatici
    _checkLevels: checkLevels,
    _engine: { LEVELS, UP, FIRST, allClearings, homeOf, itemsOf, moves, same, newRun, allPatterns, pickClearing, clearingKey, statsOf, shouldRise, shouldDrop, streakAt },
    guide: [
      'Il cucciolo fa il taxi per gli animali del bosco. Con il Sole hanno fame: conta il cibo che portano nello zainetto. Con la Luna hanno sonno: conta quanto sono grandi, e ognuno cerca il letto della sua misura. Allena a cambiare regola quando cambia la situazione. Non si perde mai: se la casa è un\'altra, l\'animale resta in groppa e si riprova. La gemma è sempre la stessa.',
      'La prima volta scegliete un momento calmo e sedetevi accanto al bambino. Non spiegate la regola: si scopre guardando. Nei primi livelli il cambio lo chiama il bambino, toccando il Sole o la Luna. Più avanti il cielo cambia anche da solo, e prima si stiracchia per avvisare.',
      'Frasi da dire. Dopo una consegna: "Grazie, taxi!" Durante un cambio, se ha fretta: "Aspettiamo che finisca." Se chiede cosa deve fare: "Prova una casa, e guardiamo cosa succede." Dopo un errore, solo se il cielo è già cambiato e vi guarda, al massimo una volta per partita: "Prima contava quello. E adesso?" Negli altri casi un sorriso e silenzio. Alla fine: "È finita e dispiace. Il bosco resta lì."',
      'Da evitare: "Hai sbagliato", "Attento, adesso cambia!", "Te l\'avevo detto", "Sei bravissimo", "Vedi che le regole si accettano?", "La Luna ha detto a nanna". Non indicate la casa e non dite "ha fame" o "ha sonno": è il segnale che il bambino deve leggere da solo.',
      'Se dice "non è giusto": "Dà fastidio quando cambia", poi silenzio, senza discutere. Se dice "ci sta anche nel letto grande": "È vero, ci starebbe. Lui però cerca quello della sua misura." Se succede in due partite, accendete le copertine qui sotto: ogni animale avrà una mantellina uguale alla coperta del suo letto.',
      'La testa del drago grande è l\'aiuto: al primo tocco guarda il cielo, al secondo illumina la casa. Dopo un errore il gioco aiuta da solo: al secondo la casa si illumina, al terzo resta aperta solo quella. Se esce subito dopo un errore, offre una volta "un\'ultima facile".',
      'Se ci sono altri bambini, guardano solo se li invita chi sta giocando, e non suggeriscono. Fuori dallo schermo possono fare i passeggeri del taxi.',
      'Fuori dallo schermo: pupazzi, cibi finti e cuscini. Il bambino grida "Sole!" o "Luna!" e voi li sistemate. Dite anche che alcune regole non cambiano mai: in strada ci si ferma sempre. Se chiede chi guida il carro: "Lo guida sempre Elio."',
      'Il numero di partite si decide prima di cominciare. Fermatevi con calma, senza commenti, se colpisce lo schermo, esce subito dopo un cambio, sbaglia più volte di fila ridendo o resta arrabbiato a lungo. Se succede in due giorni vicini, abbassate di un livello quando il bambino non vede.',
      'Livelli: 1 due case e un cambio solo, dopo la prima gemma; 2 due case e due cambi; 3 tre case; 4 il cambio arriva a metà della gemma; 5 il primo cambio lo chiama il bambino, gli altri due arrivano da soli; 6 due cambi per gemma; 7 una nuvola copre il cielo dopo la prima consegna (si sposta con un tocco); 8 a volte torna lo stesso cielo; 9 ogni partita è uno dei livelli 5-8. Sale dopo due partite finite di fila con almeno 12 giuste su 15 al primo colpo e, dal livello 2, con quasi tutte le prime scelte dopo un cambio giuste; dal 5 servono anche due giorni di gioco. Al massimo un livello nuovo al giorno in tutta la mappa. Scende dopo due partite di fila con almeno 5 errori "altra regola". Lentezza e aiuti non fanno mai scendere.'
    ]
  });
})();
