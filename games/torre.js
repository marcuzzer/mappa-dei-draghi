/* =====================================================================
   LA TORRE DI DEDALO
   Funzione allenata: pianificazione (decidere l'ordine dei passi partendo
   dalla meta) e inibizione (non prendere la prima porta aperta).

   Sotto il tetto Dedalo, inventore distratto, costruisce un drago di legno su
   ruote e il cucciolo vuole salirci. Ogni stanza della torre ha un guaio (serve
   un oggetto per entrare) e un oggetto da prendere. Il bambino appende al filo,
   in ordine, le stanze da visitare; poi tocca il cucciolo e guarda il piano
   succedere. Se manca qualcosa il cucciolo si siede davanti al guaio, il piano
   resta sul filo e si cambia un pezzo. Non si perde mai.
   Una partita = 3 gemme, poi il concertino.

   Livelli (il bambino non li vede): vedi LEVELS e FORMS.
   Mai una situazione impossibile: ogni torre nasce dalla sua soluzione, poi il
   gioco prova tutti gli ordini (towerOk); se non trova niente usa una torre
   sicura (SAFE) e lo segna nei dati (safeFallback). Prova automatica:
   Games.get('torre')._checkLevels() deve dare ok: true.
   ===================================================================== */
(function () {
  const ID = 'torre', LAND = 'torre';
  const NS = 'http://www.w3.org/2000/svg';
  const GEMS = 3;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------------- oggetti e guai ----------------
     una lettera per ogni coppia guaio/oggetto: L buio/lanterna, O pioggia/ombrello, S gradino altissimo/scala,
     C lucchetto/chiave, P polvere/piumino. Cinque a tutti i livelli: altri oggetti sarebbero cose da leggere in più, non pianificazione */
  const OBJS = ['L', 'O', 'S', 'C', 'P'];

  /* ---------------- forme delle torri ----------------
     stanza = [guaio, oggetto] con lettere simboliche ('' = stanza aperta). n = mollette del filo.
     good = quanti ordini giusti ci sono, su tutti gli ordini possibili di n stanze.
     trap: indice della stanza di troppo da guardare per la varietà (cambia piano tra le gemme).
     Con il filo da 4 c'è una sola stanza di troppo: ai livelli 7 e 8 è una trappola diversa in ognuna delle due gemme */
  const CHAIN3 = [['', 'a'], ['a', 'b'], ['b', 'c']];
  const CHAIN4 = [['', 'a'], ['a', 'b'], ['b', 'c'], ['c', 'd']];
  const TWO = [['', 'a'], ['a', 'p'], ['', 'b'], ['b', 'q']];
  const FORMS = {
    facile: { n: 2, rooms: [['', 'a'], ['a', 'b'], ['a', 'b']], lab: ['b'], good: 2 },
    due: { n: 2, rooms: [['', 'a'], ['a', 'b']], lab: ['b'], good: 1 },
    tre: { n: 3, rooms: CHAIN3, lab: ['c'], good: 1 },
    chiusa: { n: 3, rooms: [...CHAIN3, ['d', 'e']], lab: ['c'], good: 1, trap: 3 },
    aperta: { n: 3, rooms: [...CHAIN3, ['', 'd']], lab: ['c'], good: 1, trap: 3 },
    doppia: { n: 3, rooms: [...CHAIN3, ['', 'd'], ['e', 'c']], lab: ['c'], good: 1, trap: 3 },
    lungaFondo: { n: 3, rooms: [...CHAIN3, ['b', 'd'], ['d', 'c']], lab: ['c'], good: 1, trap: 4 },
    lungaMeta: { n: 3, rooms: [...CHAIN3, ['a', 'd'], ['d', 'b']], lab: ['c'], good: 1, trap: 4 },
    lungaInizio: { n: 3, rooms: [...CHAIN3, ['', 'd'], ['d', 'a']], lab: ['c'], good: 1, trap: 3 },
    tornaInizio: { n: 4, rooms: [...CHAIN4, ['b', 'a']], lab: ['d'], good: 1, trap: 4 },
    tornaMeta: { n: 4, rooms: [...CHAIN4, ['c', 'b']], lab: ['d'], good: 1, trap: 4 },
    dueCoseAperta: { n: 4, rooms: [...TWO, ['', 'e']], lab: ['p', 'q'], good: 6, trap: 4 },
    dueCoseTorna: { n: 4, rooms: [...TWO, ['q', 'b']], lab: ['p', 'q'], good: 6, trap: 4 },
    unaPerDue: { n: 3, rooms: [['', 'a'], ['a', 'p'], ['a', 'q'], ['', 'b'], ['b', 'q']], lab: ['p', 'q'], good: 2, trap: 3 }
  };
  /* gem1: la prima gemma, sempre facile (non conta per salire dal 4). forms: le gemme 2 e 3, sempre due forme diverse
     se ce n'è più di una. mix: al 10 la gemma 2 pesca tra i livelli 4-6, la 3 tra i 7-9 */
  const LEVELS = {
    1: { gem1: 'due', forms: ['due'] },
    2: { gem1: 'due', forms: ['tre'] },
    3: { gem1: 'facile', forms: ['chiusa'] },
    4: { gem1: 'facile', forms: ['aperta'] },
    5: { gem1: 'facile', forms: ['doppia'] },
    6: { gem1: 'facile', forms: ['lungaFondo', 'lungaMeta', 'lungaInizio'] },
    7: { gem1: 'facile', forms: ['tornaInizio', 'tornaMeta'] },
    8: { gem1: 'facile', forms: ['dueCoseAperta', 'dueCoseTorna'] },
    9: { gem1: 'facile', forms: ['unaPerDue'] },
    10: { gem1: 'facile', mix: [[4, 5, 6], [7, 8, 9]] }
  };
  const TOP = Object.keys(LEVELS).length;

  /* torri sicure, scritte per esteso: 'guaio>oggetto' dal piano 1, poi il laboratorio */
  const SAFE = {
    facile: ['L>S', '>L', 'L>S', '|S'], due: ['L>S', '>L', '|S'], tre: ['C>S', '>O', 'O>C', '|S'],
    chiusa: ['L>C', 'S>P', '>L', 'C>O', '|O'], aperta: ['C>L', 'L>O', '>C', '>P', '|O'],
    doppia: ['P>S', '>O', 'L>S', '>C', 'O>L', '|S'],
    lungaFondo: ['L>S', 'C>L', 'S>O', '>C', 'L>O', '|O'], lungaMeta: ['C>L', 'L>O', '>C', 'C>S', 'S>L', '|O'], lungaInizio: ['C>L', 'L>S', '>C', '>P', 'P>C', '|S'],
    tornaInizio: ['P>C', 'L>S', '>P', 'C>P', 'C>L', '|S'], tornaMeta: ['P>C', 'L>S', '>P', 'L>C', 'C>L', '|S'],
    dueCoseAperta: ['>L', 'C>S', '>P', 'L>O', '>C', '|OS'], dueCoseTorna: ['>L', 'C>S', 'S>C', 'L>O', '>C', '|OS'],
    unaPerDue: ['C>O', '>L', '>C', 'L>S', 'C>S', '|OS']
  };
  /* la primissima partita, sempre uguale */
  const FIRST = [['L>S', '>L', '|S'], ['>L', 'L>O', '|O'], ['>O', 'O>C', '|C']];

  /* ---------------- risolvere una torre ---------------- */
  /* prova un ordine di stanze (indici): dove si ferma. at = posto nel filo, ord.length = davanti al laboratorio */
  function walk(rooms, lab, ord) {
    const have = [];
    for (let i = 0; i < ord.length; i++) {
      const r = rooms[ord[i]];
      if (r.need && !have.includes(r.need)) return { ok: false, at: i, miss: [r.need], have };
      if (!have.includes(r.give)) have.push(r.give);
    }
    const miss = lab.filter(x => !have.includes(x));
    return miss.length ? { ok: false, at: ord.length, miss, have } : { ok: true, at: ord.length, miss: [], have };
  }
  /* tutti gli ordini di n stanze, e quelli che arrivano fino in cima */
  function orders(count, n) {
    const out = [];
    const go = p => {
      if (p.length === n) { out.push(p.slice()); return; }
      for (let i = 0; i < count; i++) if (!p.includes(i)) { p.push(i); go(p); p.pop(); }
    };
    go([]);
    return out;
  }
  const solve = (rooms, lab, n) => orders(rooms.length, n).filter(o => walk(rooms, lab, o).ok);
  const monotone = o => o.length > 2 && (o.every((x, i) => !i || x > o[i - 1]) || o.every((x, i) => !i || x < o[i - 1]));

  function parse(form, rows) {
    const rooms = rows.slice(0, -1).map(s => { const [need, give] = s.split('>'); return { need, give }; });
    const lab = rows[rows.length - 1].slice(1).split('');
    return finishTower({ form, n: FORMS[form].n, rooms, lab });
  }
  function finishTower(t) {
    t.sols = solve(t.rooms, t.lab, t.n);
    t.useless = t.rooms.map((r, i) => i).filter(i => !t.sols.some(s => s.includes(i)));
    t.sig = t.rooms.map(r => `${r.need || '0'}>${r.give}`).join(' ') + ' |' + t.lab.join('');
    return t;
  }
  /* controllo indipendente da come la torre è stata costruita (regole 2-8 della specifica) */
  function towerWhy(t) {
    const f = FORMS[t.form], R = t.rooms, L = t.lab;
    if (R.length !== f.rooms.length || L.length !== f.lab.length || t.n !== f.n) return 'misure';
    if (R.some(r => r.need === r.give)) return 'stanza che dà quello che chiede';
    if ([...R.map(r => r.need), ...R.map(r => r.give), ...L].some(o => o && !OBJS.includes(o))) return 'oggetto sconosciuto';
    const sols = solve(R, L, t.n);
    if (sols.length !== f.good) return 'ordini giusti ' + sols.length;
    for (let k = 1; k < t.n; k++) if (solve(R, L, k).length) return 'soluzione più corta del filo';
    if (t.form !== 'facile' && t.form !== 'due' && sols.some(monotone)) return 'soluzione tutta in salita o in discesa';
    if (t.form !== 'facile' && new Set(R.map(r => r.need + '>' + r.give)).size !== R.length) return 'due stanze uguali';
    if (L.length > 1 && (L.includes('L') || L[0] === L[1])) return 'laboratorio';
    // la trappola c'è davvero
    const gives = new Set(R.map(r => r.give)), needs = new Set([...R.map(r => r.need), ...L].filter(Boolean));
    const never = i => R[i].need && !gives.has(R[i].need);          // non si può aprire
    const idle = i => !R[i].need && !needs.has(R[i].give);          // aperta e inutile
    const out = R.map((r, i) => i).filter(i => !sols.some(s => s.includes(i)));
    if (t.form === 'chiusa' && !(out.length === 1 && never(out[0]))) return 'trappola';
    if (t.form === 'aperta' && !(out.length === 1 && idle(out[0]))) return 'trappola';
    if (t.form === 'doppia' && !(out.length === 2 && out.some(idle) && out.some(i => never(i) && R[i].give === L[0]))) return 'trappola';
    if (/^lunga|^unaPerDue/.test(t.form) && !(out.length === 2 && solve(R, L, t.n + 1).some(s => out.every(i => s.includes(i))))) return 'trappola';
    if (t.form === 'dueCoseAperta' && !(out.length === 1 && idle(out[0]))) return 'trappola';
    // torna indietro: si apre solo con un oggetto preso più avanti e ridà quello di una stanza già passata
    if (/^torna|^dueCoseTorna$/.test(t.form)) {
      const x = R[out[0]];
      if (!(out.length === 1 && x.need && gives.has(x.need) && sols.every(s => {
        const p = s.findIndex(i => R[i].give === x.give), q = s.findIndex(i => R[i].give === x.need);
        return p >= 0 && q > p; }) || (t.form === 'dueCoseTorna' && out.length === 1 && R.some(r => r.need === x.give && r.give === x.need)))) return 'trappola';
    }
    return null;
  }

  /* ---------------- costruire una torre ----------------
     o: { form, prev (torre della gemma prima), seen (torri recenti), noOrder (livello 1: ordine da evitare) }.
     Le regole di varietà si tolgono dall'ultima, finché si trova una torre. */
  function draw(o) {
    const f = FORMS[o.form], names = {};
    const syms = [...new Set([...f.rooms.flat(), ...f.lab].filter(Boolean))];
    const pool = shuffle(OBJS);
    syms.forEach((s, i) => { names[s] = pool[i]; });
    const order = shuffle(f.rooms.map((r, i) => i));
    const rooms = order.map(i => ({ need: f.rooms[i][0] ? names[f.rooms[i][0]] : '', give: names[f.rooms[i][1]] }));
    const t = { form: o.form, n: f.n, rooms, lab: shuffle(f.lab.map(s => names[s])) };
    t.trap = f.trap === undefined ? -1 : order.indexOf(f.trap);
    return finishTower(t);
  }
  const VARIETY = [
    (t, o) => o.noOrder === undefined || t.sols[0].join() !== o.noOrder,                                    // livello 1: mai tre volte lo stesso ordine
    (t, o) => !o.seen || !o.seen.includes(t.sig),                                                           // non vista di recente
    (t, o) => !o.prev || !t.lab.some(x => o.prev.lab.includes(x)) || t.lab.length > 1,                      // laboratorio diverso
    (t, o) => !o.prev || o.prev.sols[0][0] !== t.sols[0][0],                                                // prima stanza su un altro piano
    (t, o) => !o.prev || t.trap < 0 || !(o.prev.trap >= 0) || o.prev.trap !== t.trap,                       // trappola su un altro piano
    (t, o) => !o.prev || t.trap < 0 || !(o.prev.trap >= 0) || (o.prev.trap > o.prev.sols[0][0]) !== (t.trap > t.sols[0][0])   // trappola sopra e poi sotto la prima stanza
  ];
  function makeTower(o) {
    for (let k = VARIETY.length; k >= 0; k--) {
      for (let i = 0; i < 200; i++) {
        const t = draw(o);
        if (towerWhy(t)) continue;
        if (VARIETY.slice(0, k).every(r => r(t, o))) return t;
      }
    }
    return safeTower(o.form);
  }
  function safeTower(form) { const t = parse(form, SAFE[form]); t.trap = t.useless.length ? t.useless[0] : -1; t.safe = true; return t; }

  /* ---------------- aiuto ----------------
     il pezzo tenuto fermo segue la soluzione più vicina al piano del bambino: più stanze già al posto giusto,
     poi quella con l'ultima stanza già appesa, poi la prima. held: { posto: stanza } già fermi */
  function nearest(t, plan, held) {
    const ok = t.sols.filter(s => Object.entries(held).every(([p, r]) => s[p] === r));
    const score = s => s.filter((r, i) => plan[i] === r).length * 10 + (plan.includes(s[s.length - 1]) ? 1 : 0);
    return ok.reduce((b, s) => (b === null || score(s) > score(b) ? s : b), null) || t.sols[0];
  }
  /* cosa fa il papà dal terzo stop: un pezzo fermo in più, dall'ultimo; la prima stanza resta sempre al bambino.
     Quando manca solo quella, si addormenta una stanza che non sta nella soluzione (prima quelle non appese) */
  function autoHelp(t, plan, held, asleep) {
    const s = nearest(t, plan, held);
    for (let p = t.n - 1; p >= 1; p--) if (held[p] === undefined) return { hold: p, room: s[p] };
    const free = t.rooms.map((r, i) => i).filter(i => !s.includes(i) && !asleep.includes(i));
    if (!free.length) return null;
    return { sleep: free.find(i => !plan.includes(i)) !== undefined ? free.find(i => !plan.includes(i)) : free[0] };
  }
  /* testa del papà toccata ancora: si addormenta una stanza che non sta in nessuna soluzione */
  function askSleep(t, plan, asleep) {
    const free = t.useless.filter(i => !asleep.includes(i));
    if (!free.length) return null;
    const off = free.find(i => !plan.includes(i));
    return off !== undefined ? off : free[0];
  }

  /* ---------------- disegni ---------------- */
  const HAND = 'M-10,-40 v60 m0,-30 c0,-10 18,-10 18,0 v20 m0,-14 c0,-10 16,-10 16,0 v16 m0,-10 c0,-8 14,-8 14,0 v24 c0,26 -18,40 -40,40 c-18,0 -26,-10 -34,-24 l-14,-26 c-6,-10 6,-16 14,-8 l10,10 v-48 c0,-12 26,-12 26,0';
  /* oggetti, circa 60x60 centrati in 0,0 */
  const OBJ = {
    L: `<path d="M-9,-20 q9,-14 18,0" fill="none" stroke="#7A5434" stroke-width="4"/><circle r="19" fill="#FFD35C" stroke="#B98518" stroke-width="3.5"/><circle r="9" fill="#FFF3B8"/><rect x="-10" y="-23" width="20" height="7" rx="3" fill="#B98518"/><rect x="-10" y="16" width="20" height="7" rx="3" fill="#B98518"/>`,
    O: `<path d="M0,-4 v22 q0,7 -8,6" fill="none" stroke="#6B4A2E" stroke-width="4" stroke-linecap="round"/><path d="M-26,0 C-24,-30 24,-30 26,0 q-6,-6 -13,0 q-6,-6 -13,0 q-6,-6 -13,0 q-7,-6 -13,0 Z" fill="#8A63C9" stroke="#5B3E94" stroke-width="3" stroke-linejoin="round"/>`,
    S: `<g transform="rotate(12)"><path d="M-11,28 V-28 M11,28 V-28" stroke="#C4661C" stroke-width="6" stroke-linecap="round"/><path d="M-11,-18 H11 M-11,-4 H11 M-11,10 H11 M-11,22 H11" stroke="#F08A2E" stroke-width="5" stroke-linecap="round"/></g>`,
    C: `<g transform="rotate(-35)"><circle cx="-14" r="10" fill="none" stroke="#3E9BD6" stroke-width="7"/><path d="M-4,0 H24 M16,0 v9 M23,0 v9" stroke="#3E9BD6" stroke-width="6.5" stroke-linecap="round" fill="none"/></g>`,
    P: `<g transform="rotate(32)"><rect x="-3.5" y="4" width="7" height="26" rx="3.5" fill="#7A5434"/><g fill="#F29BC0" stroke="#CC6A97" stroke-width="2.5"><circle cx="-11" cy="-2" r="8"/><circle cx="11" cy="-2" r="8"/><circle cx="-13" cy="-15" r="8.5"/><circle cx="13" cy="-15" r="8.5"/><circle cx="0" cy="-25" r="9"/></g><ellipse cx="0" cy="-11" rx="14" ry="15" fill="#F8B7D2"/><path d="M-6,-4 l2,-12 M1,-1 v-16 M8,-4 l-3,-12" stroke="#CC6A97" stroke-width="2.2" stroke-linecap="round"/></g>`,
    H: `<g transform="rotate(-30)"><rect x="-4" y="-8" width="8" height="36" rx="4" fill="#A9743F" stroke="#7A5434" stroke-width="2.5"/><path d="M-20,-24 H14 q8,0 8,8 q-8,-2 -8,6 H-20 z" fill="#AAB2C0" stroke="#5F6675" stroke-width="3" stroke-linejoin="round"/></g>`
  };
  /* guai, disegnati tra x 84 e 236 della stanza (440x100, pavimento a y 100). tr = guaio, ok = guaio risolto */
  const DROPS = [[104, 34], [128, 50], [152, 34], [176, 54], [200, 36], [116, 72], [164, 76], [196, 78]];
  const CLOUD = 'M92,18 q2,-14 24,-10 q14,-12 34,-3 q22,-10 38,5 q22,-2 22,14 H88 q-6,-2 4,-6z';
  const WALLS = '<path d="M150,100 V26 H236 V100 Z" fill="#B99A74" stroke="#8A6A44" stroke-width="3"/><path d="M150,50 h86 M150,75 h86 M178,26 v24 M206,50 v25 M172,75 v25" stroke="#8A6A44" stroke-width="2.5"/>';
  const GUAI = {
    '': { bg: '#E4EFD3', tr: '', ok: '' },
    L: { bg: '#DDE6F2',
      tr: '<rect x="-20" y="-20" width="480" height="140" fill="#2B2440" opacity=".84"/><g class="eyes"><circle cx="150" cy="46" r="7.5" fill="#fff"/><circle cx="171" cy="46" r="7.5" fill="#fff"/><circle cx="152" cy="47" r="3.6" fill="#2B2440"/><circle cx="173" cy="47" r="3.6" fill="#2B2440"/></g>',
      ok: '<g class="hopIn"><path d="M132,100 q-4,-34 28,-36 q32,2 28,36 z" fill="#9A7FC4"/><circle cx="150" cy="78" r="5" fill="#fff"/><circle cx="170" cy="78" r="5" fill="#fff"/><circle cx="151" cy="79" r="2.4" fill="#2B2440"/><circle cx="171" cy="79" r="2.4" fill="#2B2440"/><path d="M152,88 q8,6 16,0" stroke="#5E4A86" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>' },
    O: { bg: '#E3EDF7',
      tr: `<path d="${CLOUD}" fill="#9FB4CC"/><g class="rain">${DROPS.map(([x, y]) => `<path d="M${x},${y} l-3,12" stroke="#4E9FD8" stroke-width="4.5" stroke-linecap="round"/>`).join('')}</g><ellipse cx="150" cy="96" rx="64" ry="6" fill="#7DBDE6"/>`,
      ok: `<path d="${CLOUD}" fill="#F4F8FC"/><g fill="none" stroke-width="6" opacity=".85"><path d="M108,99 a42,42 0 0 1 84,0" stroke="#F2B632"/><path d="M114,99 a36,36 0 0 1 72,0" stroke="#7CC96B"/><path d="M120,99 a30,30 0 0 1 60,0" stroke="#5AB4E6"/></g>` },
    S: { bg: '#F1E3D0',
      tr: `${WALLS}<g class="up"><path d="M118,84 V44 M104,58 L118,42 L132,58" fill="none" stroke="#8A6A44" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 9"/></g>`,
      ok: `${WALLS}<g transform="translate(132,60) rotate(14)"><path d="M-11,42 V-42 M11,42 V-42" stroke="#C4661C" stroke-width="6" stroke-linecap="round"/><path d="M-11,-30 H11 M-11,-14 H11 M-11,2 H11 M-11,18 H11 M-11,32 H11" stroke="#F08A2E" stroke-width="5"/></g>` },
    C: { bg: '#F3DDB4',
      tr: '<rect x="112" y="10" width="78" height="92" rx="8" fill="#8A5A33" stroke="#6F4526" stroke-width="3"/><path d="M138,10 v90 M164,10 v90" stroke="#6F4526" stroke-width="3"/><g class="lock"><path d="M138,50 v-9 a13,13 0 0 1 26,0 v9" fill="none" stroke="#8C95A3" stroke-width="7"/><rect x="129" y="48" width="44" height="34" rx="7" fill="#C3CAD6" stroke="#8C95A3" stroke-width="3"/><circle cx="151" cy="61" r="5" fill="#4A3E63"/><path d="M151,62 v11" stroke="#4A3E63" stroke-width="5"/></g>',
      ok: '<rect x="112" y="10" width="78" height="92" rx="8" fill="#FFF1C4" stroke="#8A5A33" stroke-width="3"/><path d="M112,10 l-26,10 v82 h26 z" fill="#8A5A33" stroke="#6F4526" stroke-width="3" stroke-linejoin="round"/>' },
    P: { bg: '#EADFCB',
      tr: '<g class="dust"><path d="M92,102 q-10,-28 16,-32 q2,-26 30,-20 q14,-22 36,-4 q28,-6 28,22 q22,8 10,34 z" fill="#B7AA96" stroke="#95886F" stroke-width="3" stroke-linejoin="round"/><g fill="#CFC4B0"><circle cx="126" cy="76" r="9"/><circle cx="172" cy="64" r="11"/><circle cx="188" cy="86" r="8"/><circle cx="146" cy="88" r="8"/></g></g><g class="motes" fill="#95886F"><circle cx="104" cy="44" r="3.5"/><circle cx="150" cy="24" r="4"/><circle cx="204" cy="36" r="3.5"/><circle cx="128" cy="26" r="2.6"/><circle cx="180" cy="22" r="2.6"/></g>',
      ok: `<g fill="#fff" stroke="#E8C75A" stroke-width="2">${[[112, 40], [150, 66], [190, 34]].map(([x, y]) => `<path d="M${x},${y - 13} l4,9 l9,4 l-9,4 l-4,9 l-4,-9 l-9,-4 l9,-4 z"/>`).join('')}</g>` }
  };
  const OPEN = '<rect x="112" y="10" width="78" height="92" rx="8" fill="#FFF1C4"/><path d="M112,10 l-30,12 v80 h30 z" fill="#B07A48" stroke="#8A5A33" stroke-width="3" stroke-linejoin="round"/><circle cx="90" cy="62" r="4" fill="#F2C46D"/>';
  const PILLOW = '<ellipse cy="37" rx="40" ry="11" fill="#D9C7A0"/><ellipse cy="34" rx="35" ry="8" fill="#F4E8CC"/>';
  /* quadretto: la figura dell'oggetto che risolve il guaio */
  const card = (k, x, y, s) => `<g class="card" data-k="${k}" transform="translate(${x},${y}) scale(${s || 1})"><g class="cardIn"><rect class="halo" x="-38" y="-40" width="76" height="80" rx="16" fill="#FFE68A"/><rect x="-29" y="-31" width="58" height="62" rx="10" fill="#FFFDF4" stroke="#C9B48A" stroke-width="3.5"/><g transform="translate(0,1) scale(.88)">${OBJ[k]}</g></g></g>`;
  const troubleOf = k => (k ? `<g class="tr">${GUAI[k].tr}</g><g class="ok">${GUAI[k].ok}</g>` : `<g>${OPEN}</g>`);

  /* una stanza, nello spazio 440x100 */
  function roomInner(r) {
    return `<rect x="-20" y="-20" width="480" height="140" fill="${GUAI[r.need].bg}"/>${troubleOf(r.need)}${r.need ? card(r.need, 48, 50) : ''}
      <g transform="translate(330,50)"><g class="item">${PILLOW}<g class="itemIn"><g transform="scale(1.25)">${OBJ[r.give]}</g></g></g></g>`;
  }
  /* miniatura appesa al filo, 120x66 centrata in 0,0 */
  function miniSVG(r, lab) {
    const left = lab ? '<rect x="-60" y="-33" width="60" height="66" fill="#EFE3F7"/>'
      : `<svg x="-60" y="-33" width="64" height="66" viewBox="${r.need ? '92 0 124 102' : '76 4 120 100'}" preserveAspectRatio="xMidYMax slice">${troubleOf(r.need)}</svg>`;
    const id = 'tm' + (++miniId);
    return `<clipPath id="${id}"><rect x="-60" y="-33" width="120" height="66" rx="10"/></clipPath><g clip-path="url(#${id})"><rect x="-60" y="-33" width="120" height="66" fill="${lab ? '#EFE3F7' : GUAI[r.need].bg}"/>${left}<rect x="2" y="-33" width="60" height="66" fill="${lab ? '#EFE3F7' : GUAI[r.need].bg}"/></g>
      <g transform="translate(${lab ? 0 : 31},1) scale(.92)">${OBJ[lab ? 'H' : r.give]}</g>
      <rect class="frame" x="-60" y="-33" width="120" height="66" rx="10" fill="none" stroke="#8F7B62" stroke-width="4"/>`;
  }
  let miniId = 0;

  /* il drago di legno su ruote (guarda a destra, circa 150x80, ruote a y 33). stage: quanti pezzi ha già */
  function woodSVG(stage, yarn) {
    return `<g class="wood">
      ${stage >= 5 ? '<g class="wwing"><path d="M-6,-16 C-22,-62 -52,-60 -60,-40 C-50,-44 -44,-34 -40,-26 C-34,-34 -26,-28 -24,-16 Z" fill="#F7EFD9" stroke="#B59A6A" stroke-width="3" stroke-linejoin="round"/></g>' : ''}
      ${stage >= 2 ? '<g class="wtail"><path d="M-50,2 q-24,-2 -26,-24 l-8,2 l10,-16 l12,14 l-7,1 q2,12 22,12 z" fill="#E0B073" stroke="#8A5A33" stroke-width="3" stroke-linejoin="round"/></g>' : ''}
      <path d="M-56,14 C-60,-14 -30,-22 -6,-18 C6,-18 12,-34 24,-46 L36,-34 C62,-38 74,-28 72,-18 L48,-14 C44,6 38,14 26,14 Z" fill="#E0B073" stroke="#8A5A33" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M-30,-20 v32 M-8,-18 v32 M14,-24 v36" stroke="#8A5A33" stroke-width="2.5"/>
      <path d="M-20,-20 l8,-16 l10,16 M2,-20 l8,-16 l8,10" fill="#C98F52" stroke="#8A5A33" stroke-width="2.5" stroke-linejoin="round"/>
      ${stage >= 3 ? '<path d="M6,2 h16 q8,0 8,-10 q0,-10 8,-14" fill="none" stroke="#4A3E63" stroke-width="2.5"/><rect x="-10" y="-5" width="16" height="10" rx="2" fill="#58B368" stroke="#2F7A3F" stroke-width="2"/>' : ''}
      ${stage >= 4 ? '<g fill="#E8C35A" stroke="#A67B1F" stroke-width="2"><rect x="-46" y="-34" width="7" height="24" rx="3"/><rect x="-38" y="-40" width="7" height="28" rx="3"/><rect x="-30" y="-46" width="7" height="32" rx="3"/></g>' : ''}
      <path class="scarf" d="M8,-26 q12,10 26,0 l-2,9 q-12,7 -24,0 z M12,-20 l-12,18 l9,3 l10,-17 z" fill="${yarn || '#F2B632'}" stroke="rgba(0,0,0,.25)" stroke-width="2" stroke-linejoin="round"/>
      <circle class="weye" cx="44" cy="-26" r="6" fill="${stage >= 3 ? '#FFE36B' : '#fff'}" stroke="#8A5A33" stroke-width="2"/><circle cx="45" cy="-26" r="2.4" fill="#4A3E63"/>
      <g class="wheels"><g class="wh" transform="translate(-34,22)"><g class="whIn"><circle r="11.5" fill="#D9A566" stroke="#7A5434" stroke-width="3"/><path d="M-11,0 H11 M0,-11 V11" stroke="#7A5434" stroke-width="2.5"/></g></g>
      <g class="wh" transform="translate(24,22)"><g class="whIn"><circle r="11.5" fill="#D9A566" stroke="#7A5434" stroke-width="3"/><path d="M-11,0 H11 M0,-11 V11" stroke="#7A5434" stroke-width="2.5"/></g></g></g></g>`;
  }
  /* Dedalo: di spalle mentre lavora, di fronte quando si gira ("Oh!"). Piedi a y 0, alto circa 70 */
  const DEDALO = `<g class="dedalo"><path d="M-17,0 L-12,-40 h24 L17,0 Z" fill="#F7F3E6" stroke="#C9B48A" stroke-width="2.5" stroke-linejoin="round"/><path d="M-10,-30 L12,-4" stroke="#5AAEA0" stroke-width="5"/>
      <g class="dback"><circle cy="-52" r="15" fill="#D8D3C8"/><path d="M-9,-46 q9,7 18,0 M-11,-54 q11,8 22,0" fill="none" stroke="#BDB6A6" stroke-width="2.5" stroke-linecap="round"/><g class="darm"><path d="M-11,-34 L-27,-34" stroke="#F2C9A0" stroke-width="7" stroke-linecap="round"/><g transform="translate(-32,-40) scale(.5)">${OBJ.H}</g></g></g>
      <g class="dfront"><circle cy="-52" r="15" fill="#F2C9A0"/><path d="M-13,-50 q13,28 26,0 q-2,22 -13,24 q-11,-2 -13,-24" fill="#D8D3C8"/><path d="M-15,-56 q15,-20 30,0" fill="#D8D3C8"/><circle cx="-5" cy="-54" r="2.4" fill="#2B2440"/><circle cx="6" cy="-54" r="2.4" fill="#2B2440"/><ellipse cx="0" cy="-43" rx="3" ry="4" fill="#8A4B3A"/><path d="M-12,-34 l-14,-12 M12,-34 l14,-12" stroke="#F2C9A0" stroke-width="7" stroke-linecap="round"/></g></g>`;
  /* il laboratorio, nello spazio 440x100: a sinistra il guaio (o due), a destra il drago di legno e Dedalo */
  function labInner(lab, stage, yarn) {
    const two = lab.length > 1;
    const tr = two ? lab.map((k, i) => card(k, 36 + i * 62, 50, 0.9)).join('') + lab.map((k, i) => `<svg x="${134 + i * 60}" y="6" width="56" height="94" viewBox="88 -100 130 202" preserveAspectRatio="xMidYMax meet" data-l="${k}" class="ltr"><rect x="80" y="-40" width="160" height="150" fill="${GUAI[k].bg}"/>${troubleOf(k)}</svg>`).join('')
      : `<g data-l="${lab[0]}" class="ltr">${lab[0] === 'L' ? `<g class="tr"><rect x="-20" y="-20" width="272" height="140" fill="#2B2440" opacity=".84"/><rect x="252" y="-20" width="220" height="140" fill="#2B2440" opacity=".34"/>${GUAI.L.tr.replace(/<rect[^>]*>/, '')}</g><g class="ok">${GUAI.L.ok}</g>` : troubleOf(lab[0])}</g>${card(lab[0], 48, 50)}`;
    return `<rect x="-20" y="-20" width="480" height="140" fill="#EFE3F7"/><g class="shelf"><path d="M262,26 h160" stroke="#C7AEDD" stroke-width="5" stroke-linecap="round"/><rect x="276" y="10" width="12" height="14" rx="3" fill="#C7AEDD"/><circle cx="306" cy="16" r="8" fill="none" stroke="#C7AEDD" stroke-width="4"/></g>
      <g class="dedaloAt" transform="translate(412,98)">${DEDALO}</g><g class="woodAt" transform="translate(322,64)">${woodSVG(stage, yarn)}</g>${tr}`;
  }

  /* ---------------- misure della scena ---------------- */
  const PINS = [290, 430, 570, 710], PIN_Y = 698, MINI_Y = 746;
  const HOME = { x: 120, y: 800, s: 1.25 }, BALL = { x: 196, y: 768 }, HEAD = { x: 1108, y: 742 }, NEST = { x: 110, y: 600 };
  const BALLS = [{ x: 240, y: 590 }, { x: 345, y: 590 }];
  const ROOM_X = 520, ROOM_W = 440, LAND_X = 478, TURN_X = 416, CUB_S = 0.75;
  const YARNS = ['#4FB6E8', '#B07BE8', '#5FCB7A', '#F28A3B', '#E98BB5'];   // mai il giallo: la molletta dorata deve restare diversa
  function geo(n) {
    const five = n > 4, pitch = five ? 98 : 110, h = five ? 90 : 100, top0 = five ? 586 : 568;
    const top = i => top0 - pitch * i;   // i: 0 = piano 1, n = laboratorio
    return { n, h, pitch, top, floor: i => top(i) + h, labTop: top(n), roof: five ? 88 : 114 };
  }
  /* il percorso del cucciolo: casa, prato, piede della rampa, poi un pianerottolo per piano e una svolta tra due piani */
  function route(g) {
    const p = [{ x: HOME.x, y: HOME.y, s: HOME.s }, { x: 226, y: 704, s: 0.86 }, { x: 392, y: 692, s: CUB_S }];
    for (let i = 0; i <= g.n; i++) {
      p.push({ x: LAND_X, y: g.floor(i), s: CUB_S });
      if (i < g.n) p.push({ x: TURN_X, y: (g.floor(i) + g.floor(i + 1)) / 2, s: CUB_S });
    }
    return p;
  }
  const nodeOf = i => 3 + 2 * i;   // pianerottolo del piano i nel percorso

  function towerSVG(g) {
    let bricks = '';
    for (let y = g.labTop + 14; y < 664; y += 42) bricks += `<rect x="501" y="${y}" width="16" height="26" rx="4" fill="#A8937A"/><rect x="963" y="${y}" width="16" height="26" rx="4" fill="#A8937A"/>`;
    const ry = g.labTop - 4, a = ry - g.roof;
    let ramp = '', posts = '';
    const r = route(g).slice(2);
    posts += `<path d="M${TURN_X - 8},690 V${g.floor(g.n) + 30}" stroke="#A9835A" stroke-width="7" stroke-linecap="round"/>`;
    const d = r.map((p, i) => (i ? 'L' : 'M') + p.x + ',' + (p.y + 6)).join(' ');
    ramp += `<path d="${d}" fill="none" stroke="#8A6A44" stroke-width="17" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#D9B27C" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#B98F5C" stroke-width="10" stroke-dasharray="2 12" stroke-linejoin="round"/>`;
    for (let i = 0; i <= g.n; i++) ramp += `<rect x="${LAND_X - 16}" y="${g.floor(i)}" width="44" height="12" rx="4" fill="#D9B27C" stroke="#8A6A44" stroke-width="3"/>`;
    return `<rect x="498" y="${g.labTop - 8}" width="484" height="${694 - g.labTop}" fill="#B9A58A"/>${bricks}
      <path d="M460,${ry} L740,${a} L1020,${ry} Z" fill="#6B5BA8"/><path d="M460,${ry} L740,${a} L762,${ry} Z" fill="#7C6CBB"/>
      <path d="M740,${a} v-4" stroke="#F2B632" stroke-width="6" stroke-linecap="round"/>${posts}${ramp}`;
  }
  const CUB_VERDE = `
      <path d="M-22,-26 C-46,-24 -56,-12 -62,-4 l-6,-8 l2,14 l12,2 C-46,-8 -36,-12 -20,-14 Z" fill="#4C9A48"/>
      <g class="leg legA"><ellipse cx="-10" cy="-6" rx="8" ry="7" fill="#4C9A48"/></g><g class="leg legB"><ellipse cx="12" cy="-6" rx="8" ry="7" fill="#4C9A48"/></g>
      <ellipse cy="-30" rx="26" ry="22" fill="#5FAF5A"/><ellipse cx="5" cy="-25" rx="15" ry="13" fill="#CFE8B0"/>
      <path d="M-12,-46 C-26,-70 -4,-68 -2,-52 Z" fill="#8CCB7F"/>
      <g class="cubHead"><path d="M8,-88 l4,-14 l8,12 z M26,-90 l8,-12 l3,14 z" fill="#F2C46D"/><circle cx="20" cy="-68" r="25" fill="#5FAF5A"/><ellipse cx="42" cy="-59" rx="13" ry="10" fill="#5FAF5A"/><circle cx="49" cy="-62" r="2.3" fill="#2E5E2B"/>
      <g class="cubEye"><circle cx="27" cy="-71" r="9" fill="#fff"/><circle cx="30" cy="-73" r="5" fill="#2B2440"/><circle cx="31.6" cy="-75" r="1.7" fill="#fff"/></g>
      <path class="cubEyeClosed" d="M20,-70 q7,6 14,0" fill="none" stroke="#2E5E2B" stroke-width="3" stroke-linecap="round"/>
      <path class="cubMouth" d="M36,-52 q6,4 11,0" fill="none" stroke="#2E5E2B" stroke-width="2.5" stroke-linecap="round"/><ellipse class="cubYawn" cx="42" cy="-51" rx="5" ry="6" fill="#2E5E2B"/><circle cx="34" cy="-56" r="6" fill="#F4B3A0" opacity=".8"/></g>`;
  const BABBO = `<circle class="hglow" r="70" fill="url(#tGlow)"/><circle r="54" fill="#FFF6DC" stroke="#C9B48A" stroke-width="4"/><g class="hd"><path d="M-30,22 C-36,-8 -18,-30 6,-28 C30,-26 38,-4 40,12 C28,26 -10,32 -30,22 Z" fill="#D2553A"/><path d="M-8,-28 l-6,-16 l14,14 z M10,-28 l6,-16 l6,18 z" fill="#F2C46D"/>
      <path class="heClosed" d="M-8,-4 q8,7 16,0" fill="none" stroke="#5A1E12" stroke-width="4" stroke-linecap="round"/><g class="heOpen"><circle cx="0" cy="-5" r="10" fill="#fff"/><circle cx="-3" cy="-4" r="5" fill="#2B2440"/></g><circle cx="32" cy="6" r="3" fill="#5A1E12"/><path d="M12,18 q12,4 20,-2" fill="none" stroke="#5A1E12" stroke-width="3.5" stroke-linecap="round"/></g>`;
  const ballSVG = (c, r) => `<circle r="${r}" fill="${c}" stroke="rgba(0,0,0,.28)" stroke-width="3"/><path d="M${-r * .8},${-r * .3} q${r * .8},${-r * .5} ${r * 1.6},${r * .2} M${-r * .85},${r * .2} q${r * .85},${-r * .4} ${r * 1.55},${r * .4} M${-r * .3},${-r * .9} q${r * .75},${r * .75} ${r * .3},${r * 1.8}" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="2.5"/>`;
  const GEM = c => `<polygon points="0,-18 15,-5 10,17 -10,17 -15,-5" fill="${c}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M-15,-5 H15 M0,-18 L-5,-5 L0,17 L5,-5 Z" fill="none" stroke="#fff" stroke-width="1.8" opacity=".7"/>`;
  function torchSVG(x, y, i, out) {
    return `<g class="torch${out ? ' out' : ''}" data-i="${i}" transform="translate(${x},${y})"><circle class="glowT" r="24" fill="#FFD27A" opacity=".35"/><rect x="-5" y="0" width="10" height="34" rx="3" fill="#7A5434"/><path d="M-11,2 h22 l-4,8 h-14 z" fill="#5A3E26"/>
      <g class="fire"><path d="M0,-26 C10,-14 12,-4 0,2 C-12,-4 -10,-14 0,-26 Z" fill="#F28A3B"/><path d="M0,-16 C5,-9 6,-3 0,1 C-6,-3 -5,-9 0,-16 Z" fill="#FFE08A"/></g><g class="wisp"><circle cy="-16" r="7" fill="#BDB6CC"/><circle cx="4" cy="-28" r="5" fill="#BDB6CC"/></g></g>`;
  }
  function sceneSVG(torches) {
    const lilla = Store.profile() === 'lilla';
    return `
<svg class="stage" viewBox="0 0 1194 834" preserveAspectRatio="xMidYMid meet" xmlns="${NS}">
  <defs>
    <linearGradient id="tSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE3F5"/><stop offset="1" stop-color="#FBF1D6"/></linearGradient>
    <radialGradient id="tGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF1B8" stop-opacity=".95"/><stop offset="1" stop-color="#FFF1B8" stop-opacity="0"/></radialGradient>
  </defs>
  <rect x="-200" y="-200" width="1600" height="1300" fill="url(#tSky)"/>
  <g fill="#fff" opacity=".85"><ellipse cx="210" cy="170" rx="80" ry="26"/><ellipse cx="260" cy="150" rx="56" ry="28"/><ellipse cx="1110" cy="200" rx="54" ry="18"/></g>
  <path d="M-200,650 Q300,590 620,640 T1400,630 V1100 H-200 Z" fill="#A7C483"/><path d="M-200,700 Q400,650 800,690 T1400,690 V1100 H-200 Z" fill="#96B872"/>
  <g id="nest" transform="translate(${NEST.x},${NEST.y}) scale(1.15)"><circle id="nestLight" cy="-20" r="90" fill="url(#tGlow)" opacity="0"/><ellipse rx="58" ry="16" fill="#8A6A44"/><path d="M-56,-4 q56,-26 112,0" stroke="#6B4A2E" stroke-width="7" fill="none"/><g id="nestGems"></g><path d="M-58,2 q58,22 116,0" stroke="#A88458" stroke-width="7" fill="none"/></g>
  <g id="tower"></g>
  <g id="rooms"></g>
  <rect id="blue" x="-200" y="-200" width="1600" height="1300" fill="#3C5FC4" opacity="0" pointer-events="none"/>
  <path id="trail" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>
  <g id="cub" data-pose="sit"><g id="cubFlip"><g id="cubJump"><g id="cubInner">${lilla ? `<g transform="scale(${Characters.heroScale('lilla')})">${Characters.heroParts('lilla')}</g>` : CUB_VERDE}</g></g><g id="worn"></g></g></g>
  <g id="ride"></g>
  <g id="line"></g>
  <g id="ball" transform="translate(${BALL.x},${BALL.y})"><g id="ballIn"></g></g>
  <g id="pins"></g>
  <g id="balls"></g>
  <g id="stretch"></g>
  <g id="head" transform="translate(${HEAD.x},${HEAD.y})">${BABBO}</g>
  ${torches}
  <g id="fly"></g><g id="sparks"></g>
  <g id="handHint" opacity="0"><g id="handIn"><path d="${HAND}" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/></g></g>
  <rect id="night" x="-200" y="-200" width="1600" height="1300" fill="#1E2346" opacity="0" pointer-events="none"/>
</svg>`;
  }

  const CSS = `
#g-torre { position:absolute; inset:0; background:#BFE3F5; overflow:hidden; }
#g-torre .ok { display:none; } #g-torre .solved .ok { display:inline; } #g-torre .solved .tr { display:none; }
#g-torre .rain { animation: tRain .7s linear infinite; } @keyframes tRain { from { transform: translate(3px,-12px); } to { transform: translate(-3px,12px); } }
#g-torre .eyes { animation: tBlink 3.4s linear infinite; transform-box: fill-box; transform-origin: 50% 50%; } @keyframes tBlink { 0%, 92%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
#g-torre .motes { animation: tMotes 2.6s ease-in-out infinite alternate; } @keyframes tMotes { to { transform: translate(5px,-7px); } }
#g-torre .up { animation: tUp 1.6s ease-in-out infinite alternate; } @keyframes tUp { to { transform: translateY(-6px); } }
#g-torre .hopIn { transform-box: fill-box; transform-origin: 50% 100%; animation: tHopIn .4s ease-out; } @keyframes tHopIn { from { transform: scale(.2); } 70% { transform: scale(1.12); } }
#g-torre .item, #g-torre .itemIn, #g-torre .cardIn, #g-torre .lock, #g-torre .dust { transform-box: fill-box; transform-origin: 50% 90%; }
#g-torre .itemIn { transition: opacity .2s; } #g-torre .taken .itemIn { opacity: .25; }
#g-torre .room { cursor: pointer; }
#g-torre .poke .itemIn { animation: tJump .8s ease-out; } @keyframes tJump { 25% { transform: translateY(-16px) rotate(-8deg); } 50% { transform: translateY(0) rotate(0); } 70% { transform: translateY(-7px) rotate(5deg); } }
#g-torre .poke .lock { animation: tShake .5s linear; } @keyframes tShake { 20% { transform: rotate(-9deg); } 40% { transform: rotate(9deg); } 60% { transform: rotate(-6deg); } 80% { transform: rotate(4deg); } }
#g-torre .poke .dust { animation: tPuff .7s ease-out; } @keyframes tPuff { 40% { transform: scale(1.06,1.1); } }
#g-torre .poke .cardIn { animation: tShake .5s linear; }
#g-torre .rborder { transition: stroke .2s, stroke-width .2s; }
#g-torre .rpeg { opacity: 0; transition: opacity .2s; } #g-torre .room.hung .rpeg { opacity: 1; }
#g-torre .zz { opacity: 0; transition: opacity .4s; } #g-torre .slept .zz { opacity: 1; }
#g-torre .zzz { animation: tZ 2.4s ease-in-out infinite; } @keyframes tZ { 50% { transform: translate(4px,-6px); } }
#g-torre .halo { opacity: 0; } #g-torre .miss .cardIn { animation: tMiss .7s ease-in-out infinite alternate; } #g-torre .miss .halo { opacity: 1; }
@keyframes tMiss { to { transform: scale(1.14); } }
#g-torre .glowR { opacity: 0; transition: opacity .3s; } #g-torre .room.give .glowR { opacity: .42; } #g-torre .room.lit .glowR { opacity: .3; }
#g-torre .room.give .itemIn { animation: tGive .7s ease-in-out infinite alternate; } @keyframes tGive { to { transform: scale(1.18); } }
#g-torre .dark { opacity: 0; transition: opacity .35s; } #g-torre .room.off .dark { opacity: .55; }
#g-torre.dream .tr { opacity: .4; } #g-torre.dream .tr * { animation-play-state: paused; }
#g-torre #blue, #g-torre #night { transition: opacity 1.2s; } #g-torre #night { transition: opacity 3s; }
/* filo e mollette */
#g-torre #line path { transition: stroke .3s; }
#g-torre #line.hum { animation: tHum .3s linear; } @keyframes tHum { 20% { transform: translateY(-4px); } 40% { transform: translateY(4px); } 60% { transform: translateY(-3px); } 80% { transform: translateY(2px); } }
#g-torre .pin { cursor: pointer; } #g-torre .pin .ghost { fill: rgba(255,255,255,.28); stroke: #fff; stroke-width: 3; stroke-dasharray: 9 8; transition: fill .2s; }
#g-torre .pin.full .ghost { opacity: 0; } #g-torre .pin.on .ghost { fill: rgba(255,240,170,.8); stroke: #F2B632; stroke-dasharray: none; }
#g-torre .pin .sw { transform-box: fill-box; transform-origin: 50% 0; } #g-torre .pin.swing .sw { animation: tSwing .7s ease-in-out; } @keyframes tSwing { 25% { transform: rotate(9deg); } 60% { transform: rotate(-8deg); } 85% { transform: rotate(3deg); } }
#g-torre .pin .pegw { fill: #E0B073; } #g-torre .pin .pegd { fill: #C98F52; } #g-torre .pin.gold .pegw { fill: #FFE27A; } #g-torre .pin.gold .pegd { fill: #F2B632; }
#g-torre .pin.gold .frame { stroke: #F2B632; stroke-width: 7; } #g-torre .pin.glint .sw { animation: tGlint .5s ease-out; } @keyframes tGlint { 40% { transform: scale(1.08); } }
#g-torre .pin .mz { opacity: 0; } #g-torre .pin.slept .mz { opacity: 1; }
#g-torre .ball2 { cursor: pointer; } #g-torre .ball2 .bin { animation: tUp 1s ease-in-out infinite alternate; }
/* cucciolo */
#g-torre #cubJump, #g-torre #cubInner { transform-box: fill-box; transform-origin: 50% 100%; } #g-torre .cubHead { transform-box: fill-box; transform-origin: 40% 95%; transition: transform .25s; }
#g-torre .cubEyeClosed, #g-torre .cubYawn { display:none; }
#g-torre #cub[data-pose="idle"] #cubInner { animation: tSway 2.4s ease-in-out infinite; } @keyframes tSway { 50% { transform: rotate(-3deg); } }
#g-torre #cub[data-pose="walk"] #cubInner { animation: tWalk .24s ease-in-out infinite alternate; } @keyframes tWalk { from { transform: rotate(-3deg) translateY(0); } to { transform: rotate(3deg) translateY(-5px); } }
#g-torre #cub[data-pose="walk"] .legA { animation: tLeg .16s linear infinite alternate; } #g-torre #cub[data-pose="walk"] .legB { animation: tLeg .16s linear infinite alternate-reverse; } @keyframes tLeg { from { transform: translateX(-5px); } to { transform: translateX(5px); } }
#g-torre #cub[data-pose="sit"] #cubInner { transform: scale(1.04,.93); }
#g-torre #cub[data-pose="sit"] .cubHead { transform: rotate(7deg); }
#g-torre #cub[data-pose="ready"] #cubInner { animation: tWag .22s ease-in-out infinite alternate; } @keyframes tWag { from { transform: rotate(-5deg); } to { transform: rotate(5deg); } }
#g-torre #cub[data-pose="joy"] #cubJump { animation: tJoy .5s ease-out 2; } @keyframes tJoy { 40% { transform: translateY(-34px); } }
#g-torre #cub[data-pose="up"] .cubHead { transform: rotate(-26deg); }
#g-torre #cub.point #cubJump { animation: tPoint .7s ease-in-out; } @keyframes tPoint { 40% { transform: translate(12px,0) rotate(6deg); } }
#g-torre #cub[data-pose="sleepy"] .cubEye, #g-torre #cub.yawning .cubEye, #g-torre #cub.yawning .cubMouth { display:none; }
#g-torre #cub[data-pose="sleepy"] .cubEyeClosed, #g-torre #cub.yawning .cubEyeClosed, #g-torre #cub.yawning .cubYawn { display:inline; }
#g-torre #cub[data-pose="sleepy"] #cubInner { transform: rotate(5deg) scale(1.03,.9); }
#g-torre #cub.yawning #cubJump { animation: tYawn 1.4s ease-in-out; } @keyframes tYawn { 30%, 70% { transform: scale(1.05,1.1); } }
/* papà, Dedalo, drago di legno */
#g-torre #head { cursor: pointer; } #g-torre .hglow { opacity: .35; animation: tHg 2.4s ease-in-out infinite alternate; } @keyframes tHg { to { opacity: .8; } }
#g-torre .heOpen { display:none; } #g-torre #head.open .heOpen, #g-torre #head.look .heOpen { display:inline; } #g-torre #head.open .heClosed, #g-torre #head.look .heClosed { display:none; }
#g-torre .hd { transform-box: fill-box; transform-origin: 50% 90%; } #g-torre #head.nod .hd { animation: tNod .5s ease-in-out 2; } @keyframes tNod { 50% { transform: rotate(-7deg) translateY(-5px); } }
#g-torre .dfront { display:none; } #g-torre .turn .dfront { display:inline; } #g-torre .turn .dback { display:none; }
#g-torre .darm { transform-box: fill-box; transform-origin: 100% 60%; animation: tHammer 1.1s ease-in-out infinite; } @keyframes tHammer { 0%, 55%, 100% { transform: rotate(0); } 25% { transform: rotate(26deg); } 40% { transform: rotate(-8deg); } }
#g-torre .rest .darm { animation: none; }
#g-torre .wtail, #g-torre .wwing { transform-box: fill-box; } #g-torre .wtail { transform-origin: 100% 70%; } #g-torre .wwing { transform-origin: 90% 100%; }
#g-torre .awake .wtail { animation: tTail .4s ease-in-out infinite alternate; } @keyframes tTail { from { transform: rotate(-8deg); } to { transform: rotate(14deg); } }
#g-torre .awake .wwing { animation: tWing .5s ease-in-out infinite alternate; } @keyframes tWing { from { transform: rotate(-6deg); } to { transform: rotate(10deg) scaleY(1.08); } }
#g-torre .whIn { transform-box: fill-box; transform-origin: 50% 50%; } #g-torre .awake .whIn { animation: tRoll .6s linear infinite; } @keyframes tRoll { to { transform: rotate(360deg); } }
#g-torre .woodAt.wake { animation: tWake .8s ease-in-out; } @keyframes tWake { 20% { transform: translate(322px,60px) rotate(-3deg); } 45% { transform: translate(322px,64px) rotate(3deg); } 70% { transform: translate(322px,58px) rotate(-2deg); } }
#g-torre #handIn { animation: tHand .8s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 50%; } @keyframes tHand { 50% { transform: scale(1.12); } }
#g-torre #handHint { pointer-events: none; }
#g-torre .nestGem.new { animation: tHopIn .5s ease-out; transform-box: fill-box; transform-origin: 50% 50%; }
/* torce */
#g-torre .torch .fire { transform-box: fill-box; transform-origin: 50% 100%; animation: tFlick .4s ease-in-out infinite alternate; transition: opacity .9s; } @keyframes tFlick { to { transform: scale(1.06,.92); } }
#g-torre .torch.out .fire, #g-torre .torch.out .glowT { opacity:0; }
#g-torre .torch.last .glowT { transform-box: fill-box; transform-origin: 50% 50%; animation: tLast 1.1s ease-in-out infinite alternate; } @keyframes tLast { from { transform: scale(.9); opacity: .3; } to { transform: scale(1.8); opacity: .8; } }
#g-torre .torch .wisp { opacity:0; } #g-torre .torch.going .wisp { animation: tWisp 1.8s ease-out forwards; } @keyframes tWisp { 0% { opacity:.9; transform: translateY(0); } 100% { opacity:0; transform: translateY(-40px); } }
/* pulsanti */
#g-torre .corner { top: calc(16px + env(safe-area-inset-top)); left: calc(16px + env(safe-area-inset-left)); width: 80px; height: 80px; }
#g-torre .startBox { position:absolute; left:23%; top:42%; transform: translate(-50%,-50%); }
#g-torre .startBox .kid-btn { position: static; width: 150px; height: 150px; } #g-torre .startBox .kid-btn svg { width: 110px; height: 110px; }
#g-torre .startBox .kid-btn { box-shadow: 0 0 0 8px #FFE08A, 0 6px 0 rgba(0,0,0,.25); }
#g-torre .endBtns, #g-torre .askBox { position:absolute; left:21%; top:42%; transform: translate(-50%,-50%); display:none; gap: 40px; }
#g-torre .endBtns.show, #g-torre .askBox.show { display:flex; }
#g-torre .endBtns .kid-btn, #g-torre .askBox .kid-btn, #g-torre .bigMap { position: static; width: 120px; height: 120px; }
#g-torre .endBtns .kid-btn svg, #g-torre .askBox .kid-btn svg, #g-torre .bigMap svg { width: 70px; height: 70px; }
#g-torre .askBox .easy { animation: tEasy 1.2s ease-in-out infinite alternate; } @keyframes tEasy { from { box-shadow: 0 0 0 8px #FFE08A, 0 6px 0 rgba(0,0,0,.25); } to { box-shadow: 0 0 0 14px #FFE08A, 0 6px 0 rgba(0,0,0,.25); } }
#g-torre .bigWrap { position:absolute; left:23%; top:42%; transform: translate(-50%,-50%); display:none; } #g-torre .bigWrap.show { display:block; animation: tFade 1s ease-out; } @keyframes tFade { from { opacity:0; } to { opacity:1; } }
/* riga e note per l'adulto */
#g-torre .perVoi { position:absolute; left:50%; bottom: calc(14px + env(safe-area-inset-bottom)); transform: translateX(-50%); max-width: 78%; padding: 8px 18px; border-radius: 12px; background: rgba(43,36,64,.82); color: #F4EFE2; font-size: 16px; line-height: 1.35; text-align: center; opacity: 0; transition: opacity .4s; pointer-events: none; }
#g-torre .perVoi.show { opacity: 1; } #g-torre .perVoi i { font-style: normal; color: #C9BFE0; margin-right: 8px; }
#g-torre .notes { position:absolute; left:50%; transform: translateX(-50%); white-space: nowrap; bottom: calc(12px + env(safe-area-inset-bottom)); display:none; align-items:center; gap: 8px; padding: 6px 12px; border-radius: 12px; background: rgba(43,36,64,.82); color:#C9BFE0; font-size: 14px; }
#g-torre .notes.show { display:flex; }
#g-torre .notes button { font: inherit; font-size: 15px; color:#F4EFE2; padding: 8px 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,.25); touch-action: none; -webkit-user-select: none; user-select: none; background: linear-gradient(to right, rgba(203,191,224,.45) calc(var(--k, 0) * 100%), transparent 0); }
#g-torre .notes b { font-weight: 600; margin-left: 8px; display:inline-block; min-width: 1.4em; text-align:center; }
`;

  /* ---------------- suoni: ognuno ha anche un segno visivo ---------------- */
  const SCALE = [392, 440, 523, 587, 659, 784];
  const S = {
    /* il suono di un oggetto; low: quando si stacca, un tono sotto */
    obj(k, low) {
      const f = low ? 0.89 : 1, T = Sound.tone;
      if (k === 'L') { T('sine', 1568 * f, 1568 * f, 0.3, 0.09); T('sine', 3136 * f, 3136 * f, 0.2, 0.02); }
      else if (k === 'O') { Sound.noise(0.18, 'lowpass', 500 * f, 1, 0.22, 0.03); T('sine', 220 * f, 160 * f, 0.15, 0.14); }
      else if (k === 'S') [0, 0.09, 0.18].forEach(d => T('triangle', 330 * f, 300 * f, 0.06, 0.16, d));
      else if (k === 'C') { T('square', 2400 * f, 2200 * f, 0.03, 0.025); T('square', 2600 * f, 2400 * f, 0.03, 0.025, 0.07); T('triangle', 988 * f, 988 * f, 0.14, 0.12, 0.12); }
      else if (k === 'P') { Sound.noise(0.14, 'bandpass', 3000 * f, 1.4, 0.1, 0.04); setTimeout(() => Sound.noise(0.14, 'bandpass', 3000 * f, 1.4, 0.1, 0.04), 150); }
      else if (k === 'H') { T('triangle', 660 * f, 620 * f, 0.08, 0.14); T('triangle', 660 * f, 620 * f, 0.08, 0.14, 0.16); }
    },
    sneeze() { Sound.tone('sine', 520, 700, 0.14, 0.08); Sound.tone('triangle', 700, 400, 0.16, 0.12, 0.18); },
    tiing() { Sound.tone('sine', 1175, 1175, 0.45, 0.1); Sound.tone('triangle', 2350, 2350, 0.2, 0.02); },
    via() { Sound.tone('triangle', 330, 440, 0.14, 0.14); Sound.tone('sawtooth', 196, 196, 0.35, 0.03, 0.08); },
    stop() { Sound.tone('sine', 520, 620, 0.3, 0.1); },
    papa() { Sound.tone('sine', 200, 240, 0.2, 0.1); Sound.tone('sine', 240, 300, 0.25, 0.1, 0.22); },
    goal() { Sound.tone('sine', 523, 523, 0.5, 0.06); Sound.tone('sine', 784, 784, 0.5, 0.06); },
    gold() { Sound.tone('sine', 659, 659, 0.4, 0.09); Sound.tone('sine', 988, 988, 0.4, 0.08, 0.1); },
    sleep() { Sound.tone('sine', 440, 330, 0.5, 0.06); },
    hum() { [262, 294, 330].forEach((f, i) => Sound.tone('sine', f, f, 0.32, 0.022, i * 0.34)); },
    oh() { Sound.tone('sine', 294, 440, 0.3, 0.12); },
    wake() { Sound.tone('triangle', 240, 240, 0.06, 0.18); Sound.tone('triangle', 240, 240, 0.06, 0.18, 0.18); setTimeout(() => Sound.noise(0.45, 'bandpass', 900, 2, 0.1, 0.05), 340); },
    note(k) { const f = [523, 659, 784, 1047, 1175][Math.min(k, 4)]; Sound.tone('triangle', f, f, 0.32, 0.1); },
    organ() { [262, 330, 392].forEach(f => Sound.tone('triangle', f, f, 0.6, 0.05)); },
    chord() { [392, 523, 659, 784].forEach(f => Sound.tone('triangle', f, f, 0.9, 0.07)); },
    lamp(i) { const f = [392, 440, 523, 659, 784, 880][clamp(i, 0, 5)]; Sound.tone('sine', f, f, 0.22, 0.07); },
    bubble() { Sound.tone('sine', 700, 1300, 0.07, 0.06); },
    soft() { Sound.tone('sine', 880, 880, 0.1, 0.03); }
  };

  const ICON_MAP = '<svg viewBox="0 0 64 64"><path d="M8,14 L24,8 L40,14 L56,8 V50 L40,56 L24,50 L8,56 Z" fill="#FFF7E0" stroke="#2B2440" stroke-width="4" stroke-linejoin="round"/><path d="M24,8 V50 M40,14 V56" stroke="#2B2440" stroke-width="4"/><circle cx="47" cy="28" r="5" fill="#D2553A"/></svg>';
  const ICON_AGAIN = '<svg viewBox="0 0 64 64"><path d="M50,32 A18,18 0 1 1 40,16" fill="none" stroke="#2B2440" stroke-width="7" stroke-linecap="round"/><path d="M34,6 L46,16 L33,24 Z" fill="#2B2440"/></svg>';
  const ICON_PLAY = `<svg viewBox="0 0 120 120"><path d="M70,30 L104,52 L70,74 Z" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/><g transform="translate(42,76) scale(.42)"><path d="${HAND}" fill="#fff" stroke="#2B2440" stroke-width="10" stroke-linejoin="round"/></g></svg>`;
  const ICON_EASY = `<svg viewBox="0 0 64 64"><g transform="translate(32,32) scale(1.5)">${GEM('#4FB6E8')}</g></svg>`;

  /* ===================================================================== */
  let root, svg, els, state, onExit, timers = [], rafs = [], FAST = 1;   // FAST: solo per le prove automatiche
  const later = (fn, ms) => { const st = state, t = setTimeout(() => { if (state && state === st) fn(); }, ms / FAST); timers.push(t); return t; };
  const store = () => Store.game(ID);
  const now = () => performance.now();
  const ease = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  function tween(dur, fn, done) {
    const t0 = now(), st = state;
    const step = () => {
      if (!state || state !== st) return;
      const k = Math.min(1, (now() - t0) * FAST / Math.max(1, dur));
      fn(k);
      if (k < 1) rafs.push(requestAnimationFrame(step)); else if (done) done();
    };
    rafs.push(requestAnimationFrame(step));
  }
  const again = (el, cls, ms) => { if (!el) return; el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); if (ms) later(() => el.classList.remove(cls), ms); };

  /* ---------------- montaggio ---------------- */
  function mount(container, ctx) {
    onExit = ctx.exit;
    const g = store();
    if (!document.getElementById('css-torre')) {
      const st = document.createElement('style'); st.id = 'css-torre'; st.textContent = CSS; document.head.appendChild(st);
    }
    const ds = Games.day(LAND);
    if (!ds.asleep) settle(g);   // salire o scendere si decide qui, così contano le note dell'adulto sulle partite prima
    let torches = '';
    if (ds.limit > 0) {
      const w = 44, x1 = 1162;
      for (let i = 0; i < ds.limit; i++) torches += torchSVG(x1 - (ds.limit - 1 - i) * w, 50, i, i < ds.done);
    }
    container.innerHTML = `<div id="g-torre">${sceneSVG(torches)}
      <button class="kid-btn corner" aria-label="Mappa">${ICON_MAP}</button>
      <div class="startBox"><button class="kid-btn start" aria-label="Gioca">${ICON_PLAY}</button></div>
      <div class="askBox"><button class="kid-btn easy" aria-label="Ancora una">${ICON_EASY}</button><button class="kid-btn askMap" aria-label="Mappa">${ICON_MAP}</button></div>
      <div class="endBtns"><button class="kid-btn again" aria-label="Ancora">${ICON_AGAIN}</button><button class="kid-btn home" aria-label="Mappa">${ICON_MAP}</button></div>
      <div class="bigWrap"><button class="kid-btn bigMap" aria-label="Mappa">${ICON_MAP}</button></div>
      <div class="perVoi" aria-hidden="true"></div><div class="notes"></div>
    </div>`;
    root = container.querySelector('#g-torre');
    svg = root.querySelector('svg');
    const q = s => svg.querySelector(s), b = s => root.querySelector(s);
    els = {
      tower: q('#tower'), rooms: q('#rooms'), blue: q('#blue'), trail: q('#trail'), cub: q('#cub'), cubFlip: q('#cubFlip'), worn: q('#worn'),
      ride: q('#ride'), line: q('#line'), ball: q('#ball'), ballIn: q('#ballIn'), pins: q('#pins'), balls: q('#balls'), stretch: q('#stretch'),
      head: q('#head'), fly: q('#fly'), sparks: q('#sparks'), hand: q('#handHint'), night: q('#night'), nestGems: q('#nestGems'), nestLight: q('#nestLight'),
      startBox: b('.startBox'), askBox: b('.askBox'), endBtns: b('.endBtns'), bigWrap: b('.bigWrap'), tip: b('div.perVoi'), notes: b('div.notes')
    };
    const lastKind = Games.lastGame(LAND);
    if (lastKind === 'day') { const t = svg.querySelector(`.torch[data-i="${ds.done}"]`); if (t) t.classList.add('last'); }
    const dbg = Store.isTest() ? { tip: g.tryTip || null } : {};
    const first = !g.firstDone && !Store.skipIntro() && !dbg.tip && !(Store.isTest() && g.level > 1);
    const level = first ? 1 : playLevel(g);
    if (g.tryTip) { delete g.tryTip; Store.save(); }
    state = {
      phase: ds.asleep ? 'night' : 'ready', level, back: level !== g.level, first, lastKind, lilla: Store.profile() === 'lilla',
      firstToday: ds.landDone === 0, played: g.sessions.filter(s => s.completed && !s.ignored).length,
      stage: woodStage(g), gemIdx: 0, gems: 0, yarn: YARNS[0], nest: [], plan: [], held: {}, asleep: [], stops: 0, at: -1,
      pos: { x: HOME.x, y: HOME.y, s: HOME.s }, lastTouch: { key: '', t: 0 }, touchedAt: now(),
      forms: null, easyOffered: false, easyFinal: false, concert: null,
      m: { perGem: [], exitAfterStop: false, easyAccepted: false, safeFallback: 0 },
      tips: [], tipKey: null, tipShown: null, tryTip: dbg.tip || null, startedAt: Date.now(), logged: false, loggedDate: null
    };
    planGems();
    nextTower();
    drawTower();
    setCub(HOME.x, HOME.y, HOME.s, 1); setPose('up');
    drawNest(0); drawBall();

    b('.corner').addEventListener('click', () => leave());
    b('.home').addEventListener('click', () => leave());
    b('.bigMap').addEventListener('click', () => leave());
    b('.again').addEventListener('click', () => {
      Sound.tap(); const c = ctx; unmount(); mount(container, c);
      if (!state.tipShown) startGame();   // con una frase per voi resta la schermata di partenza: il tempo di leggerla
    });
    b('.start').addEventListener('click', () => { Sound.unlock(); startGame(); });
    b('.easy').addEventListener('click', () => acceptEasy());
    b('.askMap').addEventListener('click', () => { Sound.tap(); state.m.exitAfterStop = true; exitNow(); });
    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerup', onUp);
    svg.addEventListener('pointercancel', () => { if (state) endDrag(null); });
    svg.addEventListener('contextmenu', e => e.preventDefault());
    if (ds.asleep) showAsleep(ds.night); else tip('start');
  }

  /* ---------------- le torri della partita ---------------- */
  /* per ogni gemma: livello di riferimento e forma. Le gemme 2 e 3 hanno due forme diverse, se il livello ne ha più di una */
  function planGems() {
    const g = store(), lv = LEVELS[state.level];
    if (state.first) { state.forms = [1, 1, 1].map(level => ({ level, form: 'due' })); return; }
    const out = [{ level: state.level <= 2 ? 1 : 3, form: lv.gem1 }];
    if (lv.mix) {
      const last = g.lastMix || [];
      const got = lv.mix.map((opts, i) => pick(opts.filter(n => n !== last[i])));
      got.forEach(n => out.push({ level: n, form: pick(LEVELS[n].forms) }));
      state.mix = got;
    } else {
      const f = shuffle(lv.forms);
      out.push({ level: state.level, form: f[0] }, { level: state.level, form: f[1 % f.length] });
    }
    state.forms = out;
  }
  function nextTower() {
    const g = store(), i = state.gemIdx, plan = state.forms[i];
    let t;
    if (state.easyFinal) t = makeTower({ form: 'due', prev: state.t, seen: g.seen });
    else if (state.first) t = parse('due', FIRST[i]);
    else {
      const o = { form: plan.form, prev: i ? state.t : null, seen: g.seen };
      if (plan.form === 'due' && i === 2 && state.level === 1 && state.orders[0] === state.orders[1]) o.noOrder = state.orders[0];
      t = makeTower(o);
    }
    if (t.trap === undefined) t.trap = -1;
    if (t.safe) state.m.safeFallback++;
    state.orders = (state.orders || []).concat(t.sols[0].join());
    state.t = t; state.geo = geo(t.rooms.length);
    state.plan = Array(t.n).fill(null); state.slot = null; state.held = {}; state.asleep = [];
    state.stops = 0; state.at = -1; state.dirty = true; state.lastPlan = null; state.lastStop = 0; state.goalShown = false; state.goalLit = false; state.idled = false;
    const list = (g.seen || []).concat(t.sig); g.seen = list.slice(-30); Store.save();
    state.rec = { gem: i + 1, lv: state.easyFinal ? 1 : plan.level, form: t.form, tower: t.sig, sols: t.sols.length, vias: [], changed: 0, firstPin: null, trap: null, tiing: 0,
      goal: 0, sleepAsked: 0, sleepAuto: 0, holds: 0, guided: state.easyFinal || (state.first && i === 0), firstTouchMs: null, viaMs: null };
  }

  /* ---------------- disegno della torre ---------------- */
  function drawTower() {
    const { t, geo: g } = state;
    els.tower.innerHTML = towerSVG(g);
    const k = g.h / 100;
    const box = (i, inner, cls) => `<g class="room ${cls || ''}" data-i="${i}" transform="translate(${ROOM_X},${g.top(i)})"><g transform="scale(1,${k})">
      <rect width="${ROOM_W}" height="100" rx="8" fill="#5E5145"/><g clip-path="url(#tClip)"><g class="slide">${inner}</g>
      <g class="zz"><rect width="${ROOM_W}" height="100" fill="#4A4470" opacity=".62"/><g class="zzz" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M196,56 h20 l-20,24 h20"/><path d="M226,34 h14 l-14,16 h14"/></g></g>
      <rect class="glowR" width="${ROOM_W}" height="100" fill="#FFE68A" opacity=".0"/><rect class="dark" width="${ROOM_W}" height="100" fill="#1E2346"/></g>
      <rect class="rborder" width="${ROOM_W}" height="100" rx="8" fill="none" stroke="#8F7B62" stroke-width="4"/>
      <g class="rpeg" transform="translate(414,2)"><rect x="-9" y="-12" width="8" height="34" rx="3" fill="#C98F52"/><rect x="1" y="-12" width="8" height="34" rx="3" fill="#E0B073"/></g></g></g>`;
    els.rooms.innerHTML = `<defs><clipPath id="tClip"><rect width="${ROOM_W}" height="100" rx="8"/></clipPath></defs>` +
      t.rooms.map((r, i) => box(i, roomInner(r))).join('') + box(g.n, labInner(t.lab, state.stage, state.yarn), 'lab');
    state.roomEls = [...els.rooms.querySelectorAll('.room')];
    state.labEl = state.roomEls[g.n];
    state.route = route(g);
  }
  function drawPins() {
    const n = state.plan.length;
    els.pins.innerHTML = PINS.slice(0, n).map((x, k) => `<g class="pin" data-k="${k}" transform="translate(${x},0)"><g class="sw"><rect class="ghost" x="-60" y="${MINI_Y - 33}" width="120" height="66" rx="10"/>
      <g class="mini" transform="translate(0,${MINI_Y})"></g><g class="mz" transform="translate(0,${MINI_Y})"><rect x="-60" y="-33" width="120" height="66" rx="10" fill="#4A4470" opacity=".62"/><path d="M-10,-8 h18 l-18,18 h18" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>
      <g transform="translate(0,${PIN_Y})"><rect class="pegd" x="-9" y="-20" width="8" height="38" rx="3"/><rect class="pegw" x="1" y="-20" width="8" height="38" rx="3"/></g></g></g>`).join('');
    state.pinEls = [...els.pins.querySelectorAll('.pin')];
    // il filo: dal gomitolo alle mollette, poi su fino al laboratorio
    let d = `M208,754 C222,708 244,694 ${PINS[0]},694`;
    for (let k = 1; k < n; k++) d += ` Q${(PINS[k - 1] + PINS[k]) / 2},712 ${PINS[k]},695`;
    const last = PINS[n - 1], ly = state.geo.labTop + 60;
    if (!state.concert) d += ` C${last + 170},690 1040,775 1040,560 C1040,400 1034,${ly + 40} 984,${ly}`;
    else d += ` Q${last + 60},706 ${last + 90},690`;
    els.line.innerHTML = `<path d="${d}" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="9" stroke-linecap="round"/><path class="yarn" d="${d}" fill="none" stroke="${state.yarn}" stroke-width="6" stroke-linecap="round"/>`;
    syncPins();
  }
  function drawBall() {
    const used = state.plan.filter(x => x !== null).length;
    els.ballIn.innerHTML = ballSVG(state.yarn, 21);
    els.ballIn.setAttribute('transform', `scale(${(1.15 - used * 0.13).toFixed(2)})`);
  }
  /* tutto quello che si vede del piano segue state.plan */
  function syncPins() {
    const { plan, held, asleep, t, geo } = state;
    state.pinEls.forEach((el, k) => {
      const r = plan[k], mini = el.querySelector('.mini');
      if (mini.dataset.r !== String(r)) { mini.dataset.r = String(r); mini.innerHTML = r === null ? '' : miniSVG(t.rooms[r], r === geo.n); }
      el.classList.toggle('full', r !== null);
      el.classList.toggle('on', state.slot === k && r === null);
      el.classList.toggle('gold', held[k] !== undefined);
      el.classList.toggle('slept', r !== null && asleep.includes(r));
    });
    state.roomEls.forEach((el, i) => {
      const on = plan.includes(i);
      el.classList.toggle('hung', on); el.classList.toggle('slept', asleep.includes(i));
      const bd = el.querySelector('.rborder'); bd.setAttribute('stroke', on ? state.yarn : '#8F7B62'); bd.setAttribute('stroke-width', on ? 8 : 4);
    });
    drawBall();
  }
  function drawNest(n) {
    els.nestGems.innerHTML = [-32, 0, 32].map((x, i) => `<g transform="translate(${x},-16)">` + (i < n ? `<g class="nestGem${i === n - 1 ? ' new' : ''}">${GEM(state.nest[i] || YARNS[0])}</g>`
      : '<polygon points="0,-14 12,-4 8,14 -8,14 -12,-4" fill="none" stroke="#C9A97A" stroke-width="3" stroke-dasharray="5 5" stroke-linejoin="round"/>') + '</g>').join('');
    els.nestLight.setAttribute('opacity', n / GEMS);
  }
  /* due gomitoli tra cui scegliere, prima di ogni gemma */
  function offerBalls() {
    const two = shuffle(YARNS.filter(c => c !== state.yarn)).slice(0, 2);
    state.balls = two;
    els.balls.innerHTML = two.map((c, i) => `<g class="ball2" data-i="${i}" transform="translate(${BALLS[i].x},${BALLS[i].y})"><circle r="44" fill="#fff" opacity=".55"/><g class="bin">${ballSVG(c, 30)}</g></g>`).join('');
  }
  function takeBall(i, quiet) {
    const c = state.balls[i], from = BALLS[i];
    state.balls = null; state.rec.ballChosen = !quiet;
    els.balls.innerHTML = '';
    const el = document.createElementNS(NS, 'g'); el.innerHTML = ballSVG(c, 30); els.fly.appendChild(el);
    if (!quiet) S.soft();
    tween(400, k => { const e = ease(k); el.setAttribute('transform', `translate(${(from.x + (BALL.x - from.x) * e).toFixed(1)},${(from.y + (BALL.y - from.y) * e - 50 * Math.sin(Math.PI * k)).toFixed(1)}) scale(${(1 - 0.25 * k).toFixed(2)})`); }, () => el.remove());
    state.yarn = c;
    svg.querySelectorAll('.scarf').forEach(s => s.setAttribute('fill', c));
    els.line.querySelectorAll('.yarn').forEach(s => s.setAttribute('stroke', c));
    syncPins();
  }

  /* ---------------- cucciolo ---------------- */
  function setPose(p) { els.cub.setAttribute('data-pose', p); }
  function setCub(x, y, s, dir) {
    state.pos = { x, y, s };
    if (dir) state.dir = dir;
    els.cub.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${s.toFixed(3)})`);
    els.cubFlip.setAttribute('transform', `scale(${state.dir || 1},1)`);
    if (state.carry) state.carry.setAttribute('transform', `translate(${(x + 16 * (state.dir || 1)).toFixed(1)},${(y - 118 * s).toFixed(1)}) scale(1.1)`);
  }
  /* segue una linea spezzata di punti {x,y,s} in dur millisecondi */
  function follow(pts, dur, done, trail) {
    const p = [{ ...state.pos }, ...pts], len = p.slice(1).map((q, i) => Math.hypot(q.x - p[i].x, q.y - p[i].y)), tot = len.reduce((a, b) => a + b, 0) || 1;
    let seen = 0;
    setPose('walk');
    tween(dur, k => {
      let d = k * tot, i = 0;
      while (i < len.length - 1 && d > len[i]) { d -= len[i]; i++; if (trail && i > seen) { seen = i; if (p[i].x > 214) addTrail(p[i].x, p[i].y - 14); } }
      const f = len[i] ? Math.min(1, d / len[i]) : 1, a = p[i], b = p[i + 1];
      const dx = b.x - a.x, bs = b.s === undefined ? a.s : b.s;
      setCub(a.x + dx * f, a.y + (b.y - a.y) * f, a.s + (bs - a.s) * f, Math.abs(dx) > 4 ? Math.sign(dx) : 0);
      if (trail && state.pos.x > 214) addTrail(state.pos.x, state.pos.y - 14);
    }, done);
  }
  /* da dove si trova fino al nodo b del percorso (nodi: 0 casa, 2 piede della rampa, 3+2i pianerottolo del piano i) */
  function travel(b, dur, done, trail) {
    const a = state.node, pts = [];
    if (b > a) for (let i = a + 1; i <= b; i++) pts.push(state.route[i]); else for (let i = a - 1; i >= b; i--) pts.push(state.route[i]);
    state.node = b;
    if (!pts.length) { if (done) done(); return; }
    follow(pts, dur, done, trail);
  }
  function addTrail(x, y) {
    const t = state.trail, l = t[t.length - 1];
    if (l && Math.hypot(l[0] - x, l[1] - y) < 9) return;
    t.push([x, y]);
    els.trail.setAttribute('d', 'M' + t.map(p => p[0].toFixed(0) + ',' + p[1].toFixed(0)).join(' L'));
    els.trail.setAttribute('stroke', state.yarn);
  }
  function clearTrail() { state.trail = []; els.trail.setAttribute('d', ''); }
  /* gli oggetti presi restano addosso */
  const WORN = { L: [22, -112, .62, 0], C: [58, -48, .62, 20], O: [-26, -66, .8, -30], S: [-34, -44, .9, 60], P: [-62, -22, .75, -60] };
  function wear(have) {
    els.worn.innerHTML = have.map(k => `<g transform="translate(${WORN[k][0]},${WORN[k][1]}) rotate(${WORN[k][3]}) scale(${WORN[k][2]})">${OBJ[k]}</g>`).join('');
  }

  function sparks(x, y, n, cols) {
    for (let i = 0; i < (n || 7); i++) {
      const p = document.createElementNS(NS, 'circle'), a = i / (n || 7) * Math.PI * 2 + Math.random(), r = 40 + Math.random() * 34;
      p.setAttribute('r', 6); p.setAttribute('fill', (cols || ['#FFE08A', '#F7A8B8', '#A8E0C8', '#A8C8F0'])[i % (cols ? cols.length : 4)]);
      els.sparks.appendChild(p);
      tween(650, k => p.setAttribute('transform', `translate(${(x + Math.cos(a) * r * k).toFixed(1)},${(y + Math.sin(a) * r * k).toFixed(1)}) scale(${(1 - k * 0.8).toFixed(2)})`), () => p.remove());
    }
  }
  /* un oggetto (o una miniatura) che vola da un punto all'altro */
  function flyThing(html, a, b, dur, s0, s1, done) {
    const el = document.createElementNS(NS, 'g'); el.innerHTML = html; els.fly.appendChild(el);
    tween(dur, k => { const e = ease(k); el.setAttribute('transform', `translate(${(a.x + (b.x - a.x) * e).toFixed(1)},${(a.y + (b.y - a.y) * e - 40 * Math.sin(Math.PI * k)).toFixed(1)}) scale(${(s0 + (s1 - s0) * e).toFixed(2)})`); }, () => { el.remove(); if (done) done(); });
  }
  const roomPt = i => ({ x: ROOM_X + ROOM_W / 2, y: state.geo.top(i) + state.geo.h / 2 });
  const itemPt = i => ({ x: ROOM_X + 330, y: state.geo.top(i) + state.geo.h / 2 });
  const pinPt = k => ({ x: PINS[k], y: MINI_Y });
  function showHand(x, y) { els.hand.setAttribute('transform', `translate(${x},${y}) scale(.9)`); els.hand.setAttribute('opacity', 1); }
  function hideHand() { els.hand.setAttribute('opacity', 0); }

  /* ---------------- inizio ---------------- */
  function startGame() {
    if (!state || state.phase !== 'ready') return;
    hideTip(false);
    els.startBox.style.display = 'none';
    if (state.mix) { store().lastMix = state.mix; Store.save(); }
    state.node = 0;
    if (state.lastKind) later(() => { els.cub.classList.add('yawning'); Sound.cubYawn(); later(() => els.cub.classList.remove('yawning'), 1400); }, 400);
    hum();
    beginGem();
  }
  function hum() { if (!state || ['end', 'ritual', 'night'].includes(state.phase)) return; if (['plan', 'run'].includes(state.phase)) S.hum(); later(hum, 7000); }
  /* il bambino può toccare subito: nessuna attesa */
  function beginGem() {
    const s = state;
    s.phase = 'plan'; s.gemAt = now(); s.touchedAt = now(); s.trail = [];
    clearTrail(); wear([]);
    els.head.classList.remove('open', 'look');
    drawPins(); setCub(HOME.x, HOME.y, HOME.s, 1);
    setPose('up'); later(() => { if (s.phase === 'plan' && s.at < 0) setPose('idle'); }, 1600);
    if (s.easyFinal) { holdPin(1, s.t.sols[0][1], true); showHandFirst(); }
    else if (s.first && s.gemIdx === 0) { holdPin(0, s.t.sols[0][0], true); showHandFirst(); }
    else {
      if (s.first && s.gemIdx === 1) later(() => { if (s.phase === 'plan' && !s.goalShown) { S.stop(); again(els.cub, 'point', 700); later(() => { if (s.phase === 'plan' && !s.goalShown) { s.goalShown = true; showGoal(); } }, 600); } }, 500);
      offerBalls();
    }
    idle();
  }
  /* la mano indica la stanza che manca, poi il cucciolo (solo nella primissima gemma e nell'ultima facile) */
  function showHandFirst() {
    state.hand = true;
    const r = state.t.sols[0].find(i => !state.plan.includes(i));
    if (r !== undefined) { const p = itemPt(r); showHand(p.x - 90, p.y + 20); } else showHand(HOME.x + 24, HOME.y - 40);
  }
  /* fermo da 20 secondi con il filo incompleto: gioca con il gomitolo e guarda in su. Mai verso una stanza */
  function idle() {
    const s = state, gem = s.gemIdx;
    later(function check() {
      if (state !== s || s.gemIdx !== gem || s.phase !== 'plan' || s.idled) return;
      const wait = 20000 - (now() - s.touchedAt) * FAST;
      if (wait > 50) { later(check, wait); return; }
      if (s.plan.includes(null) && s.at < 0) {
        s.idled = true;
        tween(800, k => els.ball.setAttribute('transform', `translate(${(BALL.x + 14 * Math.sin(k * Math.PI * 2)).toFixed(1)},${(BALL.y - 10 * Math.abs(Math.sin(k * Math.PI * 2))).toFixed(1)}) rotate(${(90 * Math.sin(k * Math.PI * 2)).toFixed(0)})`), () => { setPose('up'); later(() => { if (s.phase === 'plan') setPose('idle'); }, 1000); });
        S.soft();
      }
    }, 20000);
  }

  /* ---------------- tocchi ---------------- */
  function svgPt(e) { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
  function targetAt(p) {
    const s = state, g = s.geo, inBox = (cx, cy, w, h) => Math.abs(p.x - cx) <= w / 2 && Math.abs(p.y - cy) <= h / 2;
    if (s.balls) for (let i = 0; i < 2; i++) if (Math.hypot(p.x - BALLS[i].x, p.y - BALLS[i].y) <= 52) return { kind: 'ball', i };
    if (s.at >= 0 && inBox(s.pos.x + 4, s.pos.y - 44, 98, 98)) return { kind: 'cub' };
    if (Math.hypot(p.x - HEAD.x, p.y - HEAD.y) <= 78) return { kind: 'head' };
    for (let k = 0; k < s.plan.length; k++) if (inBox(PINS[k], 740, 136, 124)) return { kind: 'pin', i: k };
    if (p.x >= 24 && p.x <= 222 && p.y >= 668) return { kind: 'cub' };
    if (p.x >= ROOM_X - 20 && p.x <= ROOM_X + ROOM_W + 20) for (let i = 0; i <= g.n; i++) if (p.y >= g.top(i) - 5 && p.y < g.top(i) + g.pitch - 5) return { kind: i === g.n && !s.concert ? 'lab' : 'room', i };
    return { kind: 'none' };
  }
  function onDown(e) {
    if (!state || e.isPrimary === false) return;
    Sound.unlock();
    try { svg.setPointerCapture(e.pointerId); } catch (_) { /* va bene così */ }
    const p = svgPt(e);
    touch(p);
    if (state && state.drag) state.drag.p0 = p;
  }
  /* trascinare, facoltativo: la stanza toccata segue il dito, e se si lascia su una molletta va lì (utile a chi parte
     dalla cima). Da molletta a molletta occupata le due stanze si scambiano. Lasciata lontano dal filo vale come un tocco. */
  function startDrag(r, k0) { state.drag = { r, k0, el: null, p0: null, max: 0 }; }
  function onMove(e) {
    const d = state && state.drag;
    if (!d || e.isPrimary === false) return;
    const p = svgPt(e);
    if (!d.p0) d.p0 = p;
    d.max = Math.max(d.max, Math.hypot(p.x - d.p0.x, p.y - d.p0.y));
    if (!d.el) {
      if (d.max < 26) return;
      d.el = document.createElementNS(NS, 'g'); d.el.setAttribute('opacity', '.9'); d.el.innerHTML = miniSVG(state.t.rooms[d.r], d.r === state.geo.n); els.fly.appendChild(d.el);
    }
    d.el.setAttribute('transform', `translate(${p.x.toFixed(1)},${(p.y - 20).toFixed(1)}) scale(1.1)`);
    const over = pinAt(p);
    state.pinEls.forEach((el, k) => el.classList.toggle('on', k === over && state.held[k] === undefined));
  }
  function onUp(e) { if (state && e.isPrimary !== false) endDrag(svgPt(e)); }
  /* lasciata vicino al filo la stanza va alla molletta più vicina: a questa età si manca spesso di poco */
  function pinAt(p) {
    const last = state.plan.length - 1;
    if (last < 0 || p.x < PINS[0] - 95 || p.x > PINS[last] + 130 || p.y < (p.x < ROOM_X - 40 ? 580 : 645)) return -1;
    return PINS.slice(0, last + 1).reduce((b, x, k) => (Math.abs(p.x - x) < Math.abs(p.x - PINS[b]) ? k : b), 0);
  }
  /* p = dove si alza il dito; null = gesto interrotto (dall'iPad) */
  function endDrag(p) {
    const s = state, d = s.drag, open = s.phase === 'plan' || (s.phase === 'concert' && !s.concert.playing);
    s.drag = null;
    if (!d) return;
    let out = true;   // non è finita su una molletta
    if (d.el) {
      d.el.remove();
      const k = p && d.max >= 60 ? pinAt(p) : -1, at = s.plan.indexOf(d.r);   // un tocco un po' mosso resta un tocco
      const home = () => { if (at !== d.k0) { if (at >= 0) s.plan[at] = null; if (d.k0 !== null && s.plan[d.k0] === null) s.plan[d.k0] = d.r; } if (d.first) { s.rec.firstPin = null; s.rec.firstHow = null; } };
      if (open && !s.asleep.includes(d.r)) {
        if (!p && d.max >= 60) { out = false; home(); }   // interrotto: la stanza torna dov'era
        else if (k >= 0 && s.held[k] !== undefined) { out = false; home(); S.gold(); again(s.pinEls[k], 'glint', 520); }   // un pezzo tenuto dal papà non si muove
        else if (k >= 0) {
          const other = s.plan[k];
          out = false;
          if (at !== k) {
            if (at >= 0) s.plan[at] = null;
            s.plan[k] = d.r; s.slot = null;
            if (other !== null) {   // da molletta a molletta si scambiano; se arriva dalla torre, o se l'altra dorme, l'altra torna a casa
              if (d.k0 !== null && s.plan[d.k0] === null && !s.asleep.includes(other)) s.plan[d.k0] = other;
              else flyThing(miniSVG(s.t.rooms[other], other === s.geo.n), pinPt(k), roomPt(other), 300, 1, 1.6);
            }
            S.soft();
          }
          if (s.phase === 'plan') { touched(); if (d.first) { s.rec.firstPin = k; s.rec.firstHow = 'trascina'; } }
          store().dragged = true;
        }
      }
      if (s.pinEls.length) { syncPins(); s.pinEls.forEach(el => { const m = el.querySelector('.mini'); if (m) m.setAttribute('opacity', 1); }); if (k >= 0 && !out) again(s.pinEls[k], 'swing', 720); }
    }
    if (d.full && out && open && p !== null) {   // filo pieno: il "tiiing" suona solo se la stanza non è finita su una molletta
      if (s.phase === 'plan') tiing(d.r); else { s.concert.tiing = (s.concert.tiing || 0) + 1; tiing(d.r); s.rec.tiing--; }
    }
    if (s.phase === 'plan') full();
  }
  function touch(p) {
    const s = state, t = now();
    if (s.phase === 'ride') { if (!s.bubAt || t - s.bubAt > 250) { s.bubAt = t; bubble(); } return; }
    if (s.phase === 'run' || s.phase === 'arrive') { sparks(p.x, p.y, 3); return; }
    if (s.phase !== 'plan' && s.phase !== 'concert') return;
    const g = targetAt(p), key = g.kind + (g.i === undefined ? '' : g.i);
    if (g.kind !== 'none' && key === s.lastTouch.key && (t - s.lastTouch.t) * FAST < 600) return;   // doppio tocco: vale una volta
    s.lastTouch = { key, t }; s.touchedAt = t;
    if (s.phase === 'concert') { concertTouch(g); return; }
    if (g.kind === 'ball') { takeBall(g.i); return; }
    if (g.kind === 'room') tapRoom(g.i);
    else if (g.kind === 'pin') tapPin(g.i);
    else if (g.kind === 'lab') tapLab();
    else if (g.kind === 'cub') tapCub();
    else if (g.kind === 'head') tapHead();
    else lookAt(p);
  }
  function lookAt(p) {
    if (state.at >= 0) return;
    const a = clamp((HOME.y - 90 - p.y) / 12, -8, 34);
    const h = els.cub.querySelector('.cubHead'); if (!h) return;
    h.style.transform = `rotate(${(-a).toFixed(0)}deg)`; later(() => { h.style.transform = ''; }, 700);
  }
  /* un pezzo toccato: dopo uno stop il cucciolo può ripartire, anche se poi il piano resta lo stesso */
  function touched() {
    const s = state;
    if (s.rec.firstTouchMs === null) s.rec.firstTouchMs = Math.round(now() - s.gemAt);
    if (s.balls) takeBall(0, true);
    if (s.at >= 0 && !s.dirty) { s.dirty = true; setPose('ready'); later(() => { if (s.phase === 'plan' && s.at >= 0) setPose('idle'); }, 900); }
  }
  const freePin = () => state.plan.findIndex((r, k) => r === null && state.held[k] === undefined);
  const poke = i => again(state.roomEls[i], 'poke', 820);
  function tapRoom(i) {
    const s = state, r = s.t.rooms[i], k = s.plan.indexOf(i);
    if (s.goalLit) endGoal();
    if (k >= 0 && s.held[k] !== undefined) { S.gold(); again(s.pinEls[k], 'glint', 520); poke(i); return; }
    if (k < 0 && s.asleep.includes(i)) { S.sleep(); return; }
    if (k >= 0) {
      touched();
      if (s.slot !== null && s.plan[s.slot] === null) { s.plan[k] = null; hang(i, s.slot); return; }   // molletta accesa: la stanza si sposta lì
      startDrag(i, k); unhang(k); return;
    }
    const to = s.slot !== null && s.plan[s.slot] === null ? s.slot : freePin();
    startDrag(i, null); poke(i); S.obj(r.give);
    if (to < 0) { s.drag.full = true; return; }
    touched();
    if (s.rec.firstPin === null) {   // da dove comincia. Con un tocco semplice la prima molletta è automatica e non dice niente
      s.rec.firstPin = to; s.rec.firstHow = s.slot === to ? 'molletta' : 'tocco'; s.drag.first = true;
      if (s.rec.firstGoal === undefined) s.rec.firstGoal = s.t.lab.includes(r.give);   // la prima stanza dà quello che serve in cima, ovunque finisca
    }
    hang(i, to);
  }
  function hang(i, k) {
    const s = state;
    s.plan[k] = i; s.slot = null;
    const from = roomPt(i), pin = s.pinEls[k];
    syncPins();
    const mini = pin.querySelector('.mini'); mini.setAttribute('opacity', 0);
    flyThing(miniSVG(s.t.rooms[i], i === s.geo.n), from, pinPt(k), 330, 1.6, 1, () => { if (s.pinEls[k] === pin) { mini.setAttribute('opacity', 1); again(pin, 'swing', 720); } });
    if (s.hand) showHandFirst();
  }
  function unhang(k, quiet) {
    const s = state, i = s.plan[k];
    if (!quiet) S.obj(s.t.rooms[i].give, true);
    flyThing(miniSVG(s.t.rooms[i], i === s.geo.n), pinPt(k), roomPt(i), 300, 1, 1.6);
    s.plan[k] = null;
    syncPins();
  }
  /* la prima volta che il filo è pieno: serve per sapere se poi, prima di partire, ha cambiato idea */
  function full() {
    const s = state;
    if (s.concert || s.plan.includes(null) || s.rec.vias.length) return;
    const key = s.plan.join();
    if (s.rec.firstFull) { if (key !== s.fullKey) { s.fullKey = key; s.rec.changed++; } return; }   // un cambio = il filo torna pieno in un ordine diverso, con qualunque gesto
    s.fullKey = key; s.rec.firstFull = s.plan.slice(); s.rec.firstFullOk = walk(s.t.rooms, s.t.lab, s.plan).ok;
  }
  function tapPin(k) {
    const s = state;
    if (s.plan[k] === null) { if (s.held[k] !== undefined) return; s.slot = s.slot === k ? null : k; S.soft(); syncPins(); return; }
    if (s.held[k] !== undefined) { S.gold(); again(s.pinEls[k], 'glint', 520); return; }
    touched(); poke(s.plan[k]); startDrag(s.plan[k], k); unhang(k);
  }
  /* il filo è corto: identico per ogni stanza */
  function tiing(i) {
    const s = state;
    s.rec.tiing++;
    if (s.stretching) return;
    s.stretching = true;
    S.tiing();
    const a = { x: PINS[s.plan.length - 1] + 30, y: PIN_Y - 6 }, b = { x: ROOM_X + ROOM_W * 0.5, y: s.geo.top(i) + s.geo.h };
    const L = Math.hypot(b.x - a.x, b.y - a.y) || 1, f = Math.max(0.2, (L - 70) / L);
    tween(600, k => {
      const u = f * Math.sin(Math.PI * Math.min(1, k * 1.05)), x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u, w = Math.sin(k * 40) * 5 * (1 - k);
      els.stretch.innerHTML = `<path d="M${a.x},${a.y} Q${((a.x + x) / 2 + w).toFixed(1)},${((a.y + y) / 2 + w).toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}" fill="none" stroke="${s.yarn}" stroke-width="6" stroke-linecap="round"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="${s.yarn}" stroke="rgba(0,0,0,.25)" stroke-width="2"/>`;
    }, () => { els.stretch.innerHTML = ''; s.stretching = false; });
  }
  function tapLab() { again(state.labEl, 'poke', 820); S.soft(); }
  function tapCub() {
    const s = state;
    if (s.plan.includes(null)) {
      setPose('ready'); later(() => { if (s.phase === 'plan') setPose(s.at >= 0 && !s.dirty ? 'sit' : 'idle'); }, 800);
      S.soft(); s.pinEls.forEach((el, k) => { if (s.plan[k] === null) again(el, 'swing', 720); });
      return;
    }
    if (s.at >= 0 && !s.dirty) { S.stop(); again(els.cub, 'point', 720); return; }   // indica con il muso la cosa che manca
    go();
  }

  /* ---------------- aiuto ---------------- */
  function tapHead() {
    const s = state;
    if (s.goalLit) return;   // finché la meta è illuminata un altro tocco non fa niente
    again(els.head, 'nod', 1050); again(els.head, 'look', 2600); S.papa();
    if (!s.goalShown) { s.goalShown = true; s.rec.goal++; showGoal(); return; }
    const r = askSleep(s.t, s.plan, s.asleep);
    if (r === null) { s.rec.goal++; showGoal(); return; }
    s.rec.sleepAsked++; sleepRoom(r);
  }
  /* la meta: il guaio del laboratorio, tutte le stanze che danno quell'oggetto, l'ultima molletta */
  function showGoal() {
    const s = state, list = s.t.lab, each = list.length > 1 ? 1900 : 3000;
    s.goalLit = true; S.goal();
    const off = () => { svg.querySelectorAll('.give').forEach(e => e.classList.remove('give')); if (!s.stopCards) s.labEl.querySelectorAll('.card.miss').forEach(e => e.classList.remove('miss')); s.pinEls.forEach(e => e.classList.remove('on')); };
    const show = n => {
      off();
      if (!s.goalLit || s.phase !== 'plan') { s.goalLit = false; syncPins(); return; }
      if (n >= list.length) { s.goalLit = false; syncPins(); return; }
      const k = list[n];
      if (n) S.goal();
      s.labEl.querySelectorAll(`.card[data-k="${k}"]`).forEach(e => e.classList.add('miss'));
      s.t.rooms.forEach((r, i) => { if (r.give === k) s.roomEls[i].classList.add('give'); });
      s.pinEls[s.pinEls.length - 1].classList.add('on');
      s.goalT = later(() => show(n + 1), each);
    };
    show(0);
  }
  function endGoal() { state.goalLit = false; clearTimeout(state.goalT); svg.querySelectorAll('.give').forEach(e => e.classList.remove('give')); if (!state.stopCards) state.labEl.querySelectorAll('.card.miss').forEach(e => e.classList.remove('miss')); syncPins(); }
  /* una stanza che non serve si addormenta; se è appesa resta sul filo con gli occhi chiusi, e la toglie il bambino */
  function sleepRoom(r) { state.asleep.push(r); S.sleep(); syncPins(); }
  /* un pezzo tenuto fermo dal papà con la molletta dorata */
  function holdPin(p, room, quiet) {
    const s = state, was = s.plan[p], at = s.plan.indexOf(room);
    if (!quiet) { again(els.head, 'nod', 1050); S.papa(); }
    s.held[p] = room;
    if (was === room) { later(() => S.gold(), quiet ? 0 : 400); syncPins(); again(s.pinEls[p], 'glint', 520); return; }
    if (was !== null) unhang(p, true);
    if (at >= 0) s.plan[at] = null;
    s.asleep = s.asleep.filter(x => x !== room);
    if (quiet) { s.plan[p] = room; s.slot = null; syncPins(); return; }
    syncPins();
    later(() => {
      if (s.phase !== 'plan' || s.held[p] !== room) return;
      const dup = s.plan.indexOf(room); if (dup >= 0) s.plan[dup] = null;
      hang(room, p); later(() => S.gold(), 330);
    }, 380);
  }
  function helpAfterStop() {
    const s = state;
    if (s.stops >= 2) els.head.classList.add('open');
    if (s.stops < 3) return;
    const h = autoHelp(s.t, s.plan, s.held, s.asleep);
    if (!h) return;
    if (h.hold !== undefined) { s.rec.holds++; s.slot = null; if (s.plan[h.hold] !== h.room) { s.dirty = true; setPose('idle'); } holdPin(h.hold, h.room); } else { s.rec.sleepAuto++; sleepRoom(h.sleep); }
  }

  /* ---------------- via, viaggio, stop ---------------- */
  function go() {
    const s = state, plan = s.plan.slice(), w = walk(s.t.rooms, s.t.lab, plan);
    if (s.goalLit) endGoal();
    if (s.balls) takeBall(0, true);
    if (!s.rec.vias.length) full();
    s.drag = null; s.phase = 'run'; hideHand(); s.hand = false; s.slot = null;
    const same = s.lastPlan ? Math.min(s.lastStop, plan.findIndex((r, i) => r !== s.lastPlan[i]) < 0 ? plan.length : plan.findIndex((r, i) => r !== s.lastPlan[i])) : 0;
    const rec = s.rec;
    if (!rec.vias.length) {
      rec.viaMs = Math.round(now() - s.gemAt);
      const u = plan.map((r, i) => i).filter(i => s.t.useless.includes(plan[i]));
      rec.trap = u.length ? (u.some(i => i < w.at) ? 'aperta' : 'chiusa') : null;
    }
    const again1 = !!s.lastPlan && plan.every((r, i) => r === s.lastPlan[i]);
    rec.vias.push({ p: plan.map(i => i + 1), at: w.ok ? null : w.at < plan.length ? w.at + 1 : 'lab', miss: w.miss.join(''), ...(again1 ? { same: true } : {}) });
    svg.querySelectorAll('.miss').forEach(e => e.classList.remove('miss')); s.stopCards = false;
    S.via(); again(els.line, 'hum', 320); syncPins();
    const start = () => {
      wear([]); clearTrail();
      if (s.node === 0) addTrail(BALL.x, BALL.y);
      s.at = 0;
      visit(0);
    };
    const have = [];
    if (s.node > 2) { setPose('walk'); travel(2, Math.min(800, 250 + 110 * ((s.node - 3) / 2)), start); }
    else { setPose('joy'); later(start, 300); }
    function visit(k) {
      if (k >= plan.length) { lab(); return; }
      const i = plan[k], r = s.t.rooms[i], quick = k < same, el = s.roomEls[i], floors = Math.abs(nodeOf(i) - s.node) / 2;
      travel(nodeOf(i), quick ? 200 : clamp(120 * floors + 120, 300, 640), () => {
        s.at = i;
        if (!w.ok && w.at === k) { stop(k, i); return; }
        el.classList.add('solved', 'lit'); later(() => el.classList.remove('lit'), 500);
        if (r.need) { popObj(r.need, i); S.obj(r.need); if (r.need === 'P' && Math.random() < 0.5) later(() => S.sneeze(), 220); }
        S.note(k);
        const take = () => { el.classList.add('taken'); if (!have.includes(r.give)) have.push(r.give); wear(have); if (!quick) { S.obj(r.give); } };
        if (quick) { take(); later(() => visit(k + 1), 180); return; }
        const y = s.geo.floor(i) - 2;
        follow([{ x: ROOM_X + 292, y, s: CUB_S }], r.need ? 420 : 340, () => {
          take();
          later(() => follow([{ x: LAND_X, y: s.geo.floor(i), s: CUB_S }], 330, () => visit(k + 1), true), 90);
        }, true);
      }, true);
    }
    function lab() {
      const n = s.geo.n, floors = Math.abs(nodeOf(n) - s.node) / 2;
      travel(nodeOf(n), clamp(120 * floors + 120, 300, 640), () => { s.at = n; if (w.ok) arrive(have); else stop(plan.length, n); }, true);
    }
    function stop(k, i) {
      s.lastPlan = plan; s.lastStop = k; s.stops++;
      s.dirty = false; s.stopCards = true;
      const el = s.roomEls[i];
      s.roomEls.forEach(e => e.classList.remove('solved', 'taken', 'lit'));   // le stanze già passate tornano normali
      w.miss.forEach(m => el.querySelectorAll(`.card[data-k="${m}"]`).forEach(c => c.classList.add('miss')));
      setCub(state.pos.x, state.pos.y, state.pos.s, 1);
      setPose('sit'); S.stop();
      s.phase = 'plan'; s.touchedAt = now(); s.lastTouch = { key: '', t: 0 };
      if (s.pendingLeave) { s.pendingLeave = false; leave(); return; }
      later(() => { if (s.phase === 'plan') helpAfterStop(); }, 700);
    }
  }
  /* l'oggetto che funziona si vede grande sul guaio */
  function popObj(k, i) {
    const el = document.createElementNS(NS, 'g'); el.innerHTML = OBJ[k]; els.fly.appendChild(el);
    const x = ROOM_X + 150, y = state.geo.top(i) + state.geo.h / 2;
    tween(520, q => { el.setAttribute('transform', `translate(${x},${(y - 14 * q).toFixed(1)}) scale(${(1 + 0.9 * Math.sin(Math.PI * Math.min(1, q * 1.2))).toFixed(2)})`); el.setAttribute('opacity', q < 0.7 ? 1 : ((1 - q) / 0.3).toFixed(2)); }, () => el.remove());
  }

  /* ---------------- arrivo, giro sul drago di legno, gemma ---------------- */
  function arrive() {
    const s = state;
    s.phase = 'arrive';
    // la gemma è già nel forziere: non si perde nemmeno uscendo adesso
    s.gems++; s.nest.push(s.yarn); Store.addGems(1);
    closeRec();
    if (s.pendingLeave) { exitNow(); return; }
    const L = s.labEl;
    L.classList.add('solved', 'lit');
    s.t.lab.forEach((k, j) => later(() => { popObj(k, s.geo.n); S.obj(k); }, j * 350));
    setCub(LAND_X, state.pos.y, CUB_S, 1); setPose('joy');
    later(() => { L.querySelector('.dedaloAt').classList.add('turn'); S.oh(); }, 500);
    later(() => { L.querySelector('.woodAt').classList.add('wake', 'awake'); S.wake(); if (s.stage >= 4) S.organ(); }, 1200);
    later(ride, 2000);
  }
  function ride() {
    const s = state, turn = s.easyFinal ? 1 : Math.min(3, s.gemIdx + 1);
    s.phase = 'ride';
    const L = s.labEl, wood = L.querySelector('.woodAt');
    wood.style.opacity = 0;
    if (turn >= 3) L.querySelector('.dedaloAt').style.opacity = 0;
    els.ride.innerHTML = `<g class="rideFlip awake"><g transform="scale(.66)">${turn >= 3 ? `<g transform="translate(-40,-10) scale(.9)" class="turn">${DEDALO}</g>` : ''}${woodSVG(s.stage, s.yarn)}</g></g>`;
    const flip = els.ride.querySelector('.rideFlip');
    wear([]); clearTrail(); setPose('idle');
    const n = s.geo.n, stopAt = turn === 1 ? nodeOf(Math.floor(n / 2)) : 2, dur = turn === 1 ? 2500 : turn === 2 ? 4000 : 5000;
    const pts = []; for (let i = s.node; i >= stopAt; i--) pts.push(s.route[i]);
    const len = pts.slice(1).map((q, i) => Math.hypot(q.x - pts[i].x, q.y - pts[i].y)), tot = len.reduce((a, b) => a + b, 0) || 1;
    const lit = new Set();
    Sound.wheee();
    const light = i => { if (lit.has(i)) return; lit.add(i); const el = s.roomEls[i]; el.classList.add('lit'); again(el, 'poke', 820); S.lamp(i); if (i < n) S.obj(s.t.rooms[i].give); };
    light(n);
    tween(dur, k => {
      let d = ease(k) * tot, i = 0;
      while (i < len.length - 1 && d > len[i]) { d -= len[i]; i++; }
      const a = pts[i], b = pts[i + 1], f = len[i] ? Math.min(1, d / len[i]) : 1, x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, dir = b.x >= a.x ? 1 : -1;
      s.ridePos = { x, y, dir };
      els.ride.setAttribute('transform', `translate(${x.toFixed(1)},${(y - 21).toFixed(1)}) rotate(${(dir * clamp((b.y - a.y) / 6, 0, 10)).toFixed(1)})`);
      flip.setAttribute('transform', `scale(${dir},1)`);
      setCub(x - dir * 6, y - 38, 0.62, dir);
      for (let j = n - 1; j >= 0; j--) if (y >= s.geo.floor(j) - 30) light(j);
      if (turn === 1 && k > 0.55) for (let j = n - 1; j >= 0; j--) if ((k - 0.55) / 0.45 > (n - 1 - j) / n) light(j);   // mezza rampa: le finestre si accendono comunque tutte
    }, () => {
      for (let j = n - 1; j >= 0; j--) light(j);
      s.node = stopAt;
      const from = { x: s.pos.x, y: s.pos.y };
      // il cucciolo scende e torna a casa con la gemma
      const gem = document.createElementNS(NS, 'g'); gem.innerHTML = GEM(s.yarn); els.fly.appendChild(gem); s.carry = gem;
      sparks(from.x, from.y - 40, 8);
      const down = []; for (let i = stopAt - 1; i >= 0; i--) down.push(s.route[i]);
      s.node = 0;
      follow(down, turn === 1 ? 1100 : 700, () => {
        s.carry = null;
        const a = { x: s.pos.x + 20, y: s.pos.y - 130 };
        Sound.gem();
        tween(600, k => { const e = ease(k); gem.setAttribute('transform', `translate(${(a.x + (NEST.x + [-32, 0, 32][Math.min(2, s.gems - 1)] * 1.15 - a.x) * e).toFixed(1)},${(a.y + (NEST.y - 18 - a.y) * e - 60 * Math.sin(Math.PI * k)).toFixed(1)}) scale(1.3)`); }, () => {
          gem.remove(); drawNest(s.gems); Sound.melody(s.gems === 1 ? 3 : s.gems === 2 ? 5 : 8); sparks(NEST.x, NEST.y - 30); setPose('joy');
          later(afterGem, s.gems >= GEMS || s.easyFinal ? 1300 : 900);
        });
      });
    });
  }
  function bubble() {
    const s = state, r = s.ridePos || s.pos; S.bubble();
    const c = document.createElementNS(NS, 'circle'); c.setAttribute('fill', 'rgba(255,255,255,.55)'); c.setAttribute('stroke', '#7DBDE6'); c.setAttribute('stroke-width', 2.5); els.fly.appendChild(c);
    const x0 = r.x + 44 * (r.dir || 1), y0 = r.y - 40, dx = (Math.random() * 60 - 10) * (r.dir || 1), rr = 7 + Math.random() * 9;
    tween(1200, k => { c.setAttribute('cx', (x0 + dx * k).toFixed(1)); c.setAttribute('cy', (y0 - 90 * k).toFixed(1)); c.setAttribute('r', (rr * Math.min(1, k * 4)).toFixed(1)); c.setAttribute('opacity', (1 - k * k).toFixed(2)); }, () => c.remove());
  }
  /* esito della gemma: 'primo' (al primo via, da solo), 'corretta', 'accompagnata' (un pezzo tenuto fermo), 'guidata' (non conta) */
  function closeRec() {
    const s = state, r = s.rec;
    r.result = r.guided ? 'guidata' : r.holds ? 'accompagnata' : r.vias.length === 1 && !r.sleepAsked ? 'primo' : 'corretta';
    r.idea = !!(r.gem > 1 && r.firstFull && !r.firstFullOk && r.changed && r.result === 'primo');   // ha cambiato idea prima di partire, ed è servito
    s.m.perGem.push(r);
    if (s.first && s.gemIdx === 0) { store().firstDone = true; Store.save(); }
  }
  function afterGem() {
    const s = state;
    if (s.easyFinal || s.gems >= GEMS) { concert(); return; }
    s.gemIdx++;
    // i piani escono e rientrano come cassetti: una torre nuova
    s.phase = 'change';
    els.pins.innerHTML = ''; els.line.innerHTML = '';
    slide(1, () => { els.ride.innerHTML = ''; nextTower(); drawTower(); state.plan = Array(s.t.n).fill(null); drawBall(); beginGem(); slide(-1); });
  }
  function slide(dir, done) {
    const list = [...els.rooms.querySelectorAll('.slide')];
    if (dir < 0) list.forEach(e => e.setAttribute('transform', 'translate(460,0)'));
    Sound.noise(0.3, 'lowpass', 700, 1, 0.06, 0.08);
    tween(360, k => { const x = dir > 0 ? 460 * ease(k) : 460 * (1 - ease(k)); list.forEach(e => e.setAttribute('transform', `translate(${x.toFixed(1)},0)`)); }, done);
  }

  /* ---------------- concertino: il piano matto ---------------- */
  /* i guai dormono, il bambino appende fino a 4 stanze (anche il laboratorio) e suonano in fila. Niente può andare male, fuori dalle misure */
  function concert() {
    const s = state;
    complete();
    s.phase = 'concert'; s.concert = { t0: now() };
    els.ride.innerHTML = ''; clearTrail(); wear([]);
    s.held = {}; s.asleep = []; s.slot = null; s.plan = [null, null, null, null];
    s.roomEls.forEach(e => e.classList.remove('solved', 'taken', 'lit', 'slept', 'give'));
    const w = s.labEl.querySelector('.woodAt'), d = s.labEl.querySelector('.dedaloAt'); w.style.opacity = 1; d.style.opacity = 1; w.classList.remove('wake', 'awake'); d.classList.remove('turn');
    root.classList.add('dream'); els.blue.setAttribute('opacity', 0.16);
    s.t.rooms[s.geo.n] = { need: '', give: 'H' };   // solo per il concertino: il laboratorio suona con il martello
    drawPins(); setCub(HOME.x, HOME.y, HOME.s, 1); setPose('ready'); S.chord();
    later(() => { if (s.phase === 'concert') setPose('sit'); }, 900);
    s.touchedAt = now();
    let wagged = false;
    (function watch() {
      if (state !== s || s.phase !== 'concert' || s.concert.playing) return;
      const quiet = (now() - s.touchedAt) * FAST, all = (now() - s.concert.t0) * FAST;
      if (quiet < 8000) wagged = false;
      if (quiet >= 16000 || all >= 40000) { playConcert(); return; }
      if (quiet >= 8000 && !wagged) { wagged = true; setPose('ready'); later(() => { if (s.phase === 'concert' && !s.concert.playing) setPose('sit'); }, 900); }
      later(watch, 300);
    })();
  }
  function concertTouch(g) {
    const s = state;
    if (s.concert.playing) return;
    if (g.kind === 'cub') { if (s.plan.some(x => x !== null)) playConcert(); else { s.pinEls.forEach(el => again(el, 'swing', 720)); S.soft(); } return; }
    if (g.kind === 'pin') { if (s.plan[g.i] === null) { s.slot = s.slot === g.i ? null : g.i; syncPins(); S.soft(); } else { startDrag(s.plan[g.i], g.i); unhang(g.i); } return; }
    if (g.kind !== 'room') return;
    const k = s.plan.indexOf(g.i);
    startDrag(g.i, k >= 0 ? k : null);
    if (k >= 0) { unhang(k); return; }
    const to = s.slot !== null && s.plan[s.slot] === null ? s.slot : freePin();
    poke(g.i); S.obj(s.t.rooms[g.i].give);
    if (to < 0) { s.drag.full = true; return; }
    hang(g.i, to);
  }
  function playConcert() {
    const s = state, list = s.plan.map((r, k) => [r, k]).filter(x => x[0] !== null);
    s.concert.playing = true;
    if (s.loggedDate) Store.noteSession(ID, s.loggedDate, 'concert', list.map(x => x[0] + 1));
    const wood = s.labEl.querySelector('.woodAt');
    setPose('ready');
    list.forEach(([r, k], j) => later(() => {
      again(s.roomEls[r], 'poke', 820); again(s.roomEls[r], 'lit', 900); again(s.pinEls[k], 'swing', 720);
      S.obj(s.t.rooms[r].give); S.lamp(r); again(wood, 'wake', 820);
    }, j * 1000 + 200));
    later(() => { if (list.length) { S.chord(); s.roomEls.forEach(e => e.classList.add('lit')); sparks(HOME.x + 20, HOME.y - 150, 10); setPose('joy'); } later(finish, list.length ? 1500 : 200); }, list.length * 1000 + 300);
  }

  /* ---------------- fine partita ---------------- */
  /* la partita è finita con la terza gemma: si salva subito, il concertino è un regalo */
  function complete() {
    logSession(true);
    Store.countPlayed(LAND);
  }
  function finish() {
    const s = state;
    s.phase = 'end';
    root.classList.remove('dream'); els.blue.setAttribute('opacity', 0);
    els.pins.innerHTML = ''; els.line.innerHTML = ''; s.pinEls = [];
    s.plan = []; syncPins();   // via bordi e mollette dalle stanze
    setPose('idle');
    const ds = Games.day(LAND), n = s.geo.n;
    later(() => tip('end'), 300);
    s.roomEls.forEach((e, i) => later(() => { e.classList.remove('lit'); e.classList.add('off'); S.lamp(i); if (i === n) e.querySelector('.dedaloAt').classList.add('rest'); }, 500 + (n - i) * 250));
    later(() => {
      if (ds.limit > 0) { const tq = svg.querySelector(`.torch[data-i="${ds.done - 1}"]`); if (tq) { tq.classList.remove('last'); tq.classList.add('going', 'out'); Sound.torchOut(); } }
      later(() => {
        hideTip(true);
        if (ds.night) goodnight();
        else if (ds.asleep) { setPose('sleepy'); els.bigWrap.classList.add('show'); showNotes(); }
        else { els.endBtns.classList.add('show'); showNotes(); }
      }, s.tipShown ? 2600 : 1400);
    }, 700 + (n + 1) * 250);
  }
  /* ultima della giornata: scende la notte, il cucciolo si accoccola accanto al papà, ninna nanna */
  function goodnight() {
    const s = state;
    s.phase = 'ritual';
    els.night.setAttribute('opacity', 0.45);
    els.ball.setAttribute('opacity', 0);
    follow([{ x: 992, y: 812, s: 1.05 }], 2200, () => { setCub(992, 812, 1.05, 1); setPose('sleepy'); });
    Sound.lullaby();
    later(() => tip('night'), 1500);
    later(() => hideTip(true), 9500);
    later(() => { els.bigWrap.classList.add('show'); showNotes(); }, 10000);
  }
  function showAsleep(night) {
    els.startBox.style.display = 'none';
    state.roomEls.forEach(e => e.classList.add('off')); state.labEl.querySelector('.dedaloAt').classList.add('rest');
    if (night) { els.night.style.transition = 'none'; els.night.setAttribute('opacity', 0.45); }
    els.ball.setAttribute('opacity', 0);
    setCub(992, 812, 1.05, 1); setPose('sleepy');
    els.bigWrap.classList.add('show');
    Sound.lullaby(true);
  }

  /* ---------------- uscita a metà ---------------- */
  function leave() {
    Sound.tap();
    const s = state;
    if (!s) return;
    if (s.phase === 'run') { s.pendingLeave = true; return; }   // si aspetta che il viaggio finisca, poi si decide
    const midStop = s.phase === 'plan' && s.stops > 0 && !s.easyFinal;
    if (midStop && !s.easyOffered) {
      s.easyOffered = true; s.phase = 'ask';
      if (s.goalLit) endGoal();
      els.askBox.classList.add('show');
      return;
    }
    if (midStop) s.m.exitAfterStop = true;
    exitNow();
  }
  /* "un'ultima facile": una torre nuova e piccola, con la seconda stanza già tenuta dal papà; poi la partita finisce */
  function acceptEasy() {
    const s = state;
    Sound.tap();
    els.askBox.classList.remove('show');
    s.m.exitAfterStop = true; s.m.easyAccepted = true;
    s.m.perGem.push(Object.assign(s.rec, { result: 'non finita' }));
    s.easyFinal = true;
    svg.querySelectorAll('.miss').forEach(e => e.classList.remove('miss')); s.stopCards = false;
    s.phase = 'change'; els.pins.innerHTML = ''; els.line.innerHTML = ''; els.balls.innerHTML = ''; s.balls = null;
    clearTrail(); wear([]);
    travel(0, 700, () => { setCub(HOME.x, HOME.y, HOME.s, 1); slide(1, () => { nextTower(); drawTower(); drawBall(); beginGem(); slide(-1); }); });
  }
  function exitNow() {
    if (state && !state.logged && ['plan', 'run', 'ask', 'change', 'arrive', 'ride'].includes(state.phase)) { if (state.gems >= GEMS) complete(); else logSession(false); }
    unmount();
    if (onExit) onExit();
  }
  function unmount() {
    rafs.forEach(cancelAnimationFrame); rafs = [];
    timers.forEach(clearTimeout); timers = [];
    if (root) root.remove();
    root = svg = els = state = null;
  }

  /* ---------------- frasi per l'adulto sullo schermo ----------------
     Testi e condizioni dei due psicologi (23/12/2026). Solo fuori dalla partita: schermata di partenza, fine partita,
     nanna. Una per partita (quelle con free non contano); quelle di partenza solo nella prima partita di torre del giorno.
     All'inizio sono accese solo quelle senza def: false. */
  const W = lilla => ({ cucciolo: lilla ? 'la draghina' : 'il cucciolo', ilBambino: lilla ? 'la bambina' : 'il bambino', solo: lilla ? 'sola' : 'solo' });
  const TIPS = [
    { key: 'ultima', at: 'start', max: 3, free: true, when: 'Prima di premere play, nell\'ultima partita della giornata.',
      ok: () => state.lastKind === 'day', try: { level: 1, dayLimit: 1 },
      text: w => `«Questa è l'ultima partita di oggi: poi ${w.cucciolo} va a nanna.»` },
    { key: 'ultimaTorre', def: false, at: 'start', max: 3, free: true, when: 'Prima di premere play, nell\'ultima partita della torre, se la giornata continua.',
      ok: () => state.lastKind === 'land', try: { level: 1 },
      text: () => '«Questa è l\'ultima partita della torre, oggi: poi torniamo alla mappa.»' },
    { key: 'dieci', at: 'start', max: 3, when: 'Prima di premere play, nella prima partita di torre del giorno.',
      ok: () => true, try: { level: 1 },
      text: () => 'Se sta fermo a guardare, sta pensando. Contate in silenzio fino a dieci prima di parlare.' },
    { key: 'lassu', def: false, at: 'start', max: 2, when: 'Prima di premere play, dalla seconda partita.',
      ok: () => state.played >= 1, try: { level: 1 },
      text: () => 'Alla prima gemma, una volta sola: «Cosa serve lassù?» Poi silenzio.' },
    { key: 'incima', def: false, at: 'start', max: 2, when: 'Prima di premere play, dal livello 4.',
      ok: () => state.level >= 4, try: { level: 4 },
      text: w => `Se ${w.cucciolo} si ferma in cima: «Si è fermato lì. Cosa cambiamo?»` },
    { key: 'sceglie', def: false, at: 'start', max: 2, when: 'Prima di premere play.',
      ok: () => true, try: { level: 1 },
      text: w => `Le stanze le sceglie solo ${w.ilBambino}: non dite quale e non indicatela.` },
    { key: 'cambiato', def: false, at: 'end', max: 3, when: 'A fine partita, se ha cambiato una stanza prima di partire e il viaggio è riuscito per questo.',
      ok: () => state.m.perGem.some(r => r.idea), try: { level: 4 },
      text: () => '«Hai cambiato una stanza prima di partire: è servito.»' },
    { key: 'prima', def: false, at: 'night', max: 2, free: true, when: 'Nella nanna, dopo l\'ultima partita della giornata.',
      ok: () => true, try: { level: 1, dayLimit: 1 },
      text: w => `Domani, senza fretta, con due cose da fare: «Cosa facciamo prima, e cosa dopo?» Decide ${w.ilBambino}.` },
    { key: 'mano', def: false, at: 'night', max: 2, free: true, when: 'Nella nanna, dopo la frase del «prima e dopo».',
      ok: () => true, try: { level: 1, dayLimit: 1 },
      text: () => 'Domani chiedete una mano voi, per davvero: «Non ci riesco. Mi aiuti?»' }
  ];
  const tipN = k => ((store().tips || {})[k] || 0);
  function tip(at) {
    if (!state || !els || state.tipShown) return null;
    const force = state.tryTip;   // solo in debug: la frase scelta con "Prova", da sola, anche se spenta o già vista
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

  /* note dell'adulto sulla partita appena finita, uguali a ogni fine partita. Si cambiano tenendo premuto un secondo */
  const NOTE_LABEL = v => (v === 'si' ? 'sì' : v === 'no' ? 'no' : '–');
  const NOTES = [['hinted', 'Suggerito?'], ['onPurpose', 'Apposta?']];
  function showNotes() {
    if (!state || !state.loggedDate) return;
    if (state.tipShown) { later(showNotes, 600); return; }
    const find = () => store().sessions.find(x => x.date === state.loggedDate), sess = find();
    if (!sess) return;
    els.notes.innerHTML = '<span>Per voi (tenete premuto)</span>' +
      NOTES.map(([k, label]) => `<button data-k="${k}" aria-label="${label}">${label}<b>${NOTE_LABEL(sess[k])}</b></button>`).join('');
    els.notes.querySelectorAll('button').forEach(b => holdToFire(b, 1000, () => {
      const cur = find(); if (!cur) return;
      const v = cur[b.dataset.k], next = v === undefined ? 'si' : v === 'si' ? 'no' : undefined;
      Store.noteSession(ID, state.loggedDate, b.dataset.k, next);
      b.querySelector('b').textContent = NOTE_LABEL(next);
    }));
    els.notes.classList.add('show');
  }
  function holdToFire(btn, ms, fire) {
    let start = 0, rafId = null;
    const cancel = () => { cancelAnimationFrame(rafId); rafId = null; btn.style.setProperty('--k', 0); };
    const tick = t => {
      const k = Math.min(1, (t - start) / ms);
      btn.style.setProperty('--k', k);
      if (k >= 1) { cancel(); fire(); return; }
      rafId = requestAnimationFrame(tick);
    };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); cancel(); start = performance.now(); rafId = requestAnimationFrame(tick); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, cancel));
    btn.addEventListener('contextmenu', e => e.preventDefault());
  }

  /* ---------------- salire e scendere ----------------
     Si decide all'inizio della partita dopo. Contano le partite finite senza "ultima facile", al livello di adesso, da quando c'è.
     Su, 1-3: 2 partite di fila con al massimo 2 via per gemma e nessun pezzo tenuto fermo.
     Su, 4-9: gemme 2 e 3 di due partite di fila, almeno 3 su 4 al primo via da solo; almeno 2 giorni di gioco sul livello.
     Giù: due partite di fila con almeno 3 gemme su 4 accompagnate, oppure lasciate dopo uno stop. Una discesa al giorno.
     "Suggerito?" sì: non conta per salire. "Apposta?" sì: non conta per niente. Una partita esclusa non interrompe la fila. */
  const sday = s => s.day || s.date.slice(0, 10);
  const mainGems = s => (s.perGem || []).filter(r => r.gem > 1 && ['primo', 'corretta', 'accompagnata'].includes(r.result));
  const atLevel = g => (g.sessions || []).filter(s => !s.ignored && s.level === g.level && s.date >= (g.levelFrom || ''));
  function canRise(g) {
    if (!LEVELS[g.level + 1]) return false;
    const all = atLevel(g), two = all.filter(s => s.completed && !s.easyAccepted && s.hinted !== 'si' && s.onPurpose !== 'si').slice(-2);
    if (two.length < 2) return false;
    if (g.level <= 3) return two.every(s => (s.perGem || []).every(r => r.result === 'guidata' || (r.vias.length <= 2 && r.result !== 'accompagnata')));
    return two.reduce((a, s) => a + mainGems(s).filter(r => r.result === 'primo').length, 0) >= 3 && new Set(all.map(sday)).size >= 2;
  }
  function mustDrop(g) {
    if (g.level <= 1 || g.lastDown === Store.today()) return false;
    const all = atLevel(g).filter(s => s.onPurpose !== 'si');
    const left = all.slice(-2), done = all.filter(s => s.completed && !s.easyAccepted).slice(-2);
    return (left.length === 2 && left.every(s => s.exitAfterFail)) ||
      (done.length === 2 && done.reduce((a, s) => a + mainGems(s).filter(r => r.result === 'accompagnata').length, 0) >= 3);
  }
  function setLevel(g, to, how) {
    const day = Store.today();
    g.levelChange = { from: g.level, to, day, how };
    g.level = to; g.levelAt = to; g.levelFrom = new Date().toISOString();
    if (how === 'su') g.lastUp = day; else g.lastDown = day;
    delete g.riseHold;
  }
  function settle(g) {
    if (g.levelAt !== g.level) { g.levelAt = g.level; g.levelFrom = new Date().toISOString(); delete g.riseHold; }   // cambiato dall'adulto: si riparte a contare
    if (g.auto) {
      if (LEVELS[g.level + 1] && Store.takeRise(ID)) setLevel(g, g.level + 1, 'su');   // salita rimasta in sospeso
      else if (mustDrop(g)) setLevel(g, g.level - 1, 'giù');
      else if (!g.riseHold && canRise(g)) { if (Store.riseAllowed()) setLevel(g, g.level + 1, 'su'); else Store.holdRise(ID); }
    }
    g.wood = nextWood(g);
    Store.save();
  }
  /* dopo 10 giorni di gioco senza torre, la prima partita è un livello sotto e non conta */
  function playLevel(g) {
    const last = (g.sessions || []).filter(s => !s.ignored).slice(-1)[0];
    if (!last || g.level <= 1 || !Games.pastOf) return g.level;
    const away = Games.pastOf(Store.today()).days.filter(d => d > sday(last)).length;
    return away >= 10 ? g.level - 1 : g.level;
  }
  /* il drago di legno cresce con il numero di partite finite, un pezzo per volta, mai nella prima partita di un livello */
  const WOOD = [0, 1, 4, 8, 12, 16];
  function nextWood(g) {
    const n = (g.sessions || []).filter(s => s.completed && !s.ignored).length + 1, w = g.wood || 1;
    return WOOD[w + 1] && n >= WOOD[w + 1] && atLevel(g).some(s => s.completed) ? w + 1 : w;
  }
  const woodStage = g => g.wood || 1;

  /* ---------------- dati di una partita ---------------- */
  function logSession(completed) {
    const s = state;
    if (!s || s.logged) return;
    const m = s.m, perGem = m.perGem.slice();
    if (s.rec && !perGem.includes(s.rec) && s.rec.vias.length) perGem.push(Object.assign(s.rec, { result: 'non finita' }));
    if (!completed && !perGem.length) return;
    s.logged = true;
    const date = new Date().toISOString(), tipsNo = Store.tipsOffOf(ID, TIPS);
    s.loggedDate = date;
    Store.logSession(ID, {
      date,
      ...(s.tips.length ? { tips: s.tips.slice() } : {}), ...(Store.tipsOn() ? {} : { tipsOff: true }), ...(tipsNo.length ? { tipsNo } : {}),
      day: Store.today(), level: s.level, ...(s.back ? { back: true } : {}), ...(s.first ? { first: true } : {}),
      completed, gems: s.gems, seconds: Math.round((Date.now() - s.startedAt) / 1000),
      exitAfterFail: m.exitAfterStop, easyAccepted: m.easyAccepted, safeFallback: m.safeFallback, wood: s.stage,
      perGem: perGem.map(({ firstFull, firstFullOk, guided, idea, ...r }) => ({ ...r, ...(idea ? { idea } : {}) }))
    });
  }

  /* ---------------- area genitori ---------------- */
  const NEWS = { 3: 'una stanza che non si può aprire', 4: 'una stanza aperta che non porta a niente', 5: 'due stanze di troppo', 6: 'una strada più lunga del filo', 7: 'il filo ha quattro mollette', 8: 'Dedalo chiede due cose', 9: 'una stanza serve due volte' };
  const daysFrom = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
  function notices(g) {
    const out = [], at = atLevel(g), ch = g.levelChange, today = Store.today();
    if (NEWS[g.level] && at.length < 2 && ch && ch.how === 'su' && ch.to === g.level) out.push(`C'è una cosa nuova: ${NEWS[g.level]}. All'inizio il cucciolo si può fermare di più. Non diteglielo prima.`);
    if (ch && ch.how === 'giù' && ch.to === g.level && daysFrom(ch.day, today) <= 2) out.push('Il gioco è tornato un passo più facile. È normale: non ditelo davanti a chi gioca.');
    if (g.riseHold && g.riseHold.level === g.level) out.push('È pronto per il livello dopo: ci arriva da solo all\'inizio di una partita di un altro giorno (al massimo un livello nuovo al giorno in tutta la mappa).');
    else if (LEVELS[g.level + 1] && new Set(at.filter(s => s.completed).map(sday)).size >= 4) out.push('È fermo qui da 4 giorni. Se si diverte, va bene così. Se si annoia, potete salire voi di uno, non davanti a chi gioca.');
    return out;
  }
  /* come leggere il primo via (testi del neuropsicologo) */
  function howToRead(g) {
    if (g.level < 5) return 'Sta imparando le regole: il primo via non dice ancora se pianifica.';
    const last = [].concat(...atLevel(g).filter(s => !s.easyAccepted).map(mainGems)).slice(-6);
    if (last.length < 6) return 'Ancora poche gemme per dirlo.';
    return `Ultime 6 gemme a questo livello: ${last.filter(r => r.result === 'primo').length} al primo via, senza aiuto. Se il numero cresce, nel gioco guarda più avanti. Una volta sola può essere fortuna.`;
  }
  const stopLabel = r => { const v = r.vias[0]; return !v || v.at === null ? null : v.at === 'lab' ? 'in cima' : v.at === 1 ? 'alla prima stanza' : 'a metà'; };
  function parentsTable(sessions, fmtDate) {
    const g = store();
    const rows = sessions.map(s => {
      const m = (s.perGem || []).filter(r => r.gem > 1 && r.vias.length && r.result !== 'guidata'), done = mainGems(s);
      const stops = [...new Set(m.map(stopLabel).filter(Boolean))];
      const note = k => `<td><button class="purpose hold" data-note="${k}" data-game="${ID}" data-date="${s.date}">${NOTE_LABEL(s[k])}</button></td>`;
      return `<tr><td>${fmtDate(s.date)}</td><td>${s.level}${s.back ? ' (ripasso)' : ''}</td>
        <td>${s.gems}${s.completed ? '' : ' (uscito)'}${s.easyAccepted ? ' (ultima facile)' : ''}</td>
        <td>${done.length ? `${done.filter(r => r.result === 'primo').length} su ${done.length}` : '–'}</td>
        <td>${stops.length ? stops.join(', ') : '–'}</td><td>${m.length ? m.reduce((a, r) => a + (r.changed || 0), 0) : '–'}</td>
        ${note('hinted')}${note('onPurpose')}<td>${Math.round(s.seconds / 60 * 10) / 10} min</td></tr>`;
    }).join('');
    return `${notices(g).map(x => `<p style="margin:8px 0;padding:10px 14px;border-radius:10px;background:#FFF4D6;color:#3A2E4A"><b>Avviso.</b> ${x}</p>`).join('')}
      <p style="margin:8px 0">${howToRead(g)}</p>
      <div style="overflow-x:auto"><table>
      <thead><tr><th>Quando</th><th>Liv.</th><th>Gemme</th><th>Al primo via, senza aiuto</th><th>Primo stop</th><th>Cambi prima del via</th><th>Suggerito?</th><th>Apposta?</th><th>Durata</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
      <p class="muted" style="margin-top:12px;font-size:14px">
      I numeri guardano solo la seconda e la terza gemma: la prima è sempre facile.
      <b>Al primo via, senza aiuto</b>: il cucciolo è arrivato in cima al primo viaggio. Guardare cosa serve lassù, toccando una volta la testa del drago, non toglie niente.
      <b>Primo stop</b>: dove si è fermato il primo viaggio. "In cima" vuol dire che le stanze si aprivano, ma mancava la cosa per Dedalo.
      <b>Cambi prima del via</b>: a filo pieno, quante volte ha cambiato il piano prima di far partire il cucciolo. Sono ripensamenti utili, non errori.
      <b>Suggerito?</b> e <b>Apposta?</b>: tenete premuto un secondo. Una partita "Suggerito" non conta per salire; una "Apposta" non conta né per salire né per scendere.
      I tempi sono solo nei dati che mandate e non contano mai per il livello.</p>`;
  }

  /* mai una situazione impossibile: per ogni forma, tutte le disposizioni possibili delle stanze sui piani.
     tot: disposizioni; good: quelle che il gioco può proporre; bad: tra queste, senza soluzione (deve essere 0).
     La prova completa, con tutti gli oggetti, è in strumenti/prove/torre-piani.js */
  function checkLevels() {
    const perms = n => orders(n, n), out = { ok: true, forms: {}, levels: {} };
    Object.entries(FORMS).forEach(([form, f]) => {
      const names = {}; [...new Set([...f.rooms.flat(), ...f.lab].filter(Boolean))].reverse().forEach((s, i) => { names[s] = ['C', 'O', 'S', 'P', 'L'][i]; });
      const r = { tot: 0, good: 0, bad: 0, safe: towerWhy(safeTower(form)) === null };
      perms(f.rooms.length).forEach(p => {
        const t = finishTower({ form, n: f.n, rooms: p.map(i => ({ need: f.rooms[i][0] ? names[f.rooms[i][0]] : '', give: names[f.rooms[i][1]] })), lab: f.lab.map(s => names[s]) });
        r.tot++;
        if (towerWhy(t)) return;
        r.good++;
        if (!t.sols.length || !t.sols.every(s => walk(t.rooms, t.lab, s).ok)) r.bad++;
      });
      if (!r.good || r.bad || !r.safe) out.ok = false;
      out.forms[form] = r;
    });
    Object.entries(LEVELS).forEach(([k, l]) => { const list = l.mix ? l.mix.flat().map(n => LEVELS[n].forms).flat() : [l.gem1, ...l.forms]; out.levels[k] = list.every(x => out.forms[x] && out.forms[x].good > 0); if (!out.levels[k]) out.ok = false; });
    out.first = FIRST.every(r => towerWhy(parse('due', r)) === null); if (!out.first) out.ok = false;
    return out;
  }

  Games.register({
    id: ID,
    title: 'La torre di Dedalo',
    skill: 'Pensare prima di fare (pianificazione)',
    levels: LEVELS,
    mount, unmount, parentsTable,
    tips: TIPS.map(t => ({ key: t.key, def: t.def !== false, at: t.at, max: t.max, when: t.when, try: t.try, text: lilla => t.text(W(lilla)) })),
    _debug: () => state,   // solo per i test automatici
    _checkLevels: checkLevels,
    _engine: { FORMS, LEVELS, SAFE, FIRST, OBJS, TOP, walk, solve, orders, towerWhy, finishTower, makeTower, safeTower, parse, autoHelp, askSleep, nearest, canRise, mustDrop, settle, playLevel, nextWood, touch: p => { touch(p); if (state) endDrag(p); }, fast: n => { FAST = n; } },
    guide: [
      `Dedalo, in cima alla torre, costruisce un drago di legno, e il cucciolo vuole salirci. Ogni stanza dà un oggetto, e molte hanno un guaio: la lanterna serve per il buio, la chiave per il lucchetto. Il bambino appende le stanze al filo nell'ordine che ha pensato, poi tocca il cucciolo per farlo partire. Allena a pensare prima di fare. Non si perde mai: se manca un oggetto il cucciolo si siede, il filo resta com'è e si può cambiare. La gemma è sempre la stessa, al primo viaggio o al quinto.`,
      `La prima volta scegliete un momento calmo e sedetevi accanto a lui, con le mani lontane dallo schermo. Non spiegate: si scopre toccando. Un tocco appende una stanza, un altro la stacca, senza limiti. Le stanze si possono anche trascinare dove vuole lui: se lo scopre lasciatelo fare, non mostrateglielo voi. Se sta fermo a guardare, sta pensando: contate in silenzio fino a dieci prima di parlare.`,
      `L'aiuto è la testa del drago grande. Al primo tocco mostra cosa serve lassù e quali stanze ce l'hanno; al secondo fa addormentare una stanza che non serve. Dalla terza volta che il cucciolo si ferma, il drago aiuta da solo: tiene una stanza giusta con una molletta dorata. La prima stanza e la partenza restano al bambino. Chiedere aiuto non toglie niente.`,
      `Frasi da dire. Alla prima gemma, una volta sola: "Cosa serve lassù?", poi silenzio. Se il cucciolo si ferma: "Si è fermato lì. Cosa cambiamo?" Se il filo non basta: "Il filo è corto. Che si fa?" Se è difficile: "Fa arrabbiare. Un'altra idea, o chiediamo al drago?" Se chiede qual è quella giusta: "Provala. Se non va, la cambi." Se ha cambiato idea prima di partire e il viaggio è riuscito: "Hai cambiato una stanza prima di partire: è servito."`,
      `Da evitare: "Pensa, prima di toccare!", "Sei sicuro?", "E se mettessi quella lì?", "Hai sbagliato", "Dai, è facile!", "Sei un genio", "Dedalo ti aspetta". Le stanze le sceglie lui: non dite quale, non indicatela e non contate i viaggi ad alta voce.`,
      `Se chiede perché il cucciolo non va subito in cima: "Segue il filo. E il filo lo prepari tu." Se insiste: "Tocca lassù: cosa c'è?" Se nomina Icaro: "Quella è un'altra storia. Qui Dedalo costruisce draghi." Con il tempo il drago di legno cambia: non annunciatelo e non promettetelo come premio. Se chiede cosa arriverà: "Chissà cos'ha in mente Dedalo."`,
      `Se ci sono altri bambini, guardano solo se li invita chi sta giocando, e non suggeriscono le stanze. Nel concertino finale possono battere il tempo con le mani.`,
      `Il numero di partite si decide prima di cominciare. Prima dell'ultima: "Questa è l'ultima partita di oggi: poi il cucciolo va a nanna." Dopo la terza gemma c'è il concertino: l'ordine lo inventa lui e niente può andare male. Alla fine: "È finita. Domani la torre è ancora lì." Se esce subito dopo che il cucciolo si è fermato, il gioco offre una volta sola "un'ultima facile": una torre piccola e nuova, con una stanza già a posto. Se non la vuole, si torna alla mappa senza commenti, e della torre lasciata a metà non si parla.`,
      `Nella vita di tutti i giorni, senza fretta e mai come rimprovero: "Vogliamo uscire. Cosa serve prima delle scarpe?" Oppure, con due cose da fare: "Cosa facciamo prima, e cosa dopo?", e decide lui. Ogni tanto chiedete voi una mano, per davvero: "Non ci riesco. Mi aiuti?" Se si parla della pila del drago di legno: pile e prese vere si toccano solo con un adulto.`,
      `Fermatevi con calma, senza spiegazioni, se colpisce lo schermo, tocca a raffica, fa ripartire tre volte lo stesso filo senza divertirsi o dà più volte la colpa al gioco o a voi. Se ne parla ancora ore dopo, o se succede in due giorni vicini, abbassate di un livello quando lui non vede. A fine partita potete segnare "Suggerito?" (non conta per salire) e "Apposta?" (non conta né per salire né per scendere).`,
      `Livelli: 1 due stanze, servono tutte e due; 2 tre stanze, un passo in più; 3 una stanza che non si può aprire; 4 una stanza aperta che non porta a niente; 5 due stanze danno la cosa che serve a Dedalo, ma una non si può raggiungere; 6 c'è anche una strada che arriva in cima, ma è più lunga del filo; 7 il filo ha quattro mollette, e una stanza fa tornare indietro; 8 Dedalo chiede due cose; 9 una stanza serve per tutte e due; 10 un misto dei livelli 4-9. Dal 3 la prima gemma è sempre facile.`,
      `Salire e scendere: fino al 3 si sale dopo due partite di fila con al massimo 2 viaggi per gemma. Dal 4 devono riuscire al primo viaggio, senza aiuto, almeno 3 delle ultime 4 gemme che contano (la seconda e la terza di due partite), con almeno 2 giorni di gioco sul livello. Al massimo un livello nuovo al giorno in tutta la mappa. Si scende se in due partite di fila il drago ha dovuto aiutare in quasi tutte le gemme, o se due partite di fila finiscono subito dopo che il cucciolo si è fermato. Il cambio arriva all'inizio della partita dopo.`,
      `Frasi per voi sullo schermo (riga in basso "Per voi:"), una per partita, solo le prime volte; si accendono e si spengono tutte o una per una nella sezione "Frasi per voi sullo schermo". All'inizio sono accese solo «Questa è l'ultima partita di oggi» e quella sul contare fino a dieci. Se chiede cosa c'è scritto: «È un bigliettino per i grandi.»`
    ]
  });
})();
