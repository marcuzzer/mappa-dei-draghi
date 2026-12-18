/* Salvataggio dei progressi, solo sul dispositivo (localStorage).
   Nessun dato esce dall'iPad, se non lo manda l'adulto dall'area genitori. Se il browser non permette il salvataggio,
   il gioco funziona lo stesso e i progressi durano fino alla chiusura. */
(function () {
  const KEY = 'mappa-dei-draghi.v1';
  /* modalità debug dell'adulto: un profilo a parte, con le sue gemme, partite e livelli.
     Dura qualche ora e poi si chiude da sola, così il bambino non ci gioca per sbaglio. */
  const TEST_KEY = 'mappa-dei-draghi.prova';
  const MODE_KEY = 'mappa-dei-draghi.prova-fino';
  const TEST_HOURS = 3;
  let memory = null;
  let test = false;   // si ricontrolla solo aprendo la mappa, mai a metà partita

  function blank() {
    return { gems: 0, games: {} };
  }

  function testUntil() {
    try { const t = +localStorage.getItem(MODE_KEY); return t > Date.now() ? t : 0; } catch (e) { return 0; }
  }

  function refreshMode() {
    const t = !!testUntil();
    if (t !== test) { test = t; memory = null; }
    return test;
  }

  function load() {
    if (memory) return memory;
    try {
      const raw = localStorage.getItem(test ? TEST_KEY : KEY);
      memory = raw ? JSON.parse(raw) : blank();
    } catch (e) {
      memory = blank();
    }
    if (!memory.games) memory.games = {};
    if (typeof memory.gems !== 'number') memory.gems = 0;
    if (test && memory.dayLimit === undefined) memory.dayLimit = 0;   // in debug, senza limite finché l'adulto non lo cambia
    return memory;
  }

  function save() {
    try { localStorage.setItem(test ? TEST_KEY : KEY, JSON.stringify(memory)); } catch (e) { /* va bene così */ }
  }

  refreshMode();

  function game(id, defaults) {
    const s = load();
    if (!s.games[id]) s.games[id] = Object.assign({ level: 1, auto: true, sessions: [] }, defaults || {});
    return s.games[id];
  }

  /* la tana: le gemme del forziere diventano oggetti del mito, 10 alla volta.
     Sul coperchio restano sempre almeno 24 gemme. */
  const TANA_MIN = 34, PREP_MIN = 15;
  function tanaOf(s) {
    if (!s.tana || typeof s.tana !== 'object') s.tana = {};
    const t = s.tana;
    if (!Array.isArray(t.objects)) t.objects = [];
    if (!Array.isArray(t.seenDays)) t.seenDays = [];
    if (!Array.isArray(t.visits)) t.visits = [];
    return t;
  }
  const chestOf = s => Math.max(0, s.gems - 10 * tanaOf(s).objects.length);
  const fits = n => Math.max(0, Math.floor((n - 24) / 10));   // oggetti possibili lasciando 24 gemme

  function cleanObject(o) {
    if (!o || typeof o !== 'object') return null;
    const type = +o.type, round = +o.round;
    if (!Number.isInteger(type) || type < 0 || type > 7 || !Number.isInteger(round) || round < 0 || round > 99) return null;
    if (!Array.isArray(o.colors) || o.colors.length !== 10 || !o.colors.every(c => /^#[0-9A-Fa-f]{6}$/.test(c))) return null;
    return { type, round, colors: o.colors.slice(), date: typeof o.date === 'string' ? o.date.slice(0, 40) : '' };
  }

  // data di oggi sul dispositivo, per il limite di partite al giorno
  function today() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  window.Store = {
    get: load,
    /* modalità debug */
    isTest() { return test; },
    testUntil,
    refreshMode,
    startTest() {
      try { localStorage.setItem(MODE_KEY, String(Date.now() + TEST_HOURS * 3600 * 1000)); } catch (e) { return false; }
      refreshMode();
      return test;
    },
    /* in debug, di solito si saltano le introduzioni della prima partita (veglie guidate, aiuti);
       l'adulto le riaccende per vederle */
    skipIntro() { return test && !load().showIntro; },
    setShowIntro(on) { load().showIntro = !!on; save(); },
    stopTest() {
      try { localStorage.removeItem(MODE_KEY); } catch (e) { /* va bene così */ }
      refreshMode();
    },
    save,
    game,
    today,
    addGems(n) { load().gems += n; save(); },
    /* partite al giorno: un limite unico per tutta la mappa (0 = senza limite) */
    dayLimit() { const s = load(); return s.dayLimit === undefined ? 3 : s.dayLimit; },
    setDayLimit(n) { load().dayLimit = n; save(); },
    /* partite finite oggi: in tutto, oppure in una terra */
    playedToday(landId) {
      const d = load().day;
      if (!d || d.date !== today()) return 0;
      return landId ? ((d.lands || {})[landId] || 0) : d.done;
    },
    countPlayed(landId) {
      const s = load(), t = today();
      if (!s.day || s.day.date !== t) s.day = { date: t, done: 0, lands: {} };
      s.day.done++;
      s.day.lands[landId] = (s.day.lands[landId] || 0) + 1;
      save();
    },
    /* terre che si aprono dopo un'altra: una volta aperte restano aperte */
    // true: aperta; false: l'adulto l'ha rimessa nella nebbia (non si riapre da sola); undefined: decide la regola
    openedState(landId) { return (load().opened || {})[landId]; },
    isOpened(landId) { return !!(load().opened || {})[landId]; },
    setOpened(landId, on = true) {
      const s = load();
      s.opened = Object.assign({}, s.opened, { [landId]: on });
      save();
    },
    /* quale versione di un gioco apre una terra della mappa */
    landGame(landId) { return (load().landGame || {})[landId]; },
    setLandGame(landId, gameId) {
      const s = load();
      s.landGame = Object.assign({}, s.landGame, { [landId]: gameId });
      save();
    },
    logSession(id, session) {
      const g = game(id);
      g.sessions.push(session);
      if (g.sessions.length > 300) g.sessions.splice(0, g.sessions.length - 300);
      save();
    },
    exportJSON() { return JSON.stringify(load(), null, 2); },
    /* ---- tana ---- */
    tana() { return tanaOf(load()); },
    chestGems() { return chestOf(load()); },
    tanaMin: TANA_MIN,
    tanaFirstDone() { return !!tanaOf(load()).firstSeen; },
    tanaPrepared() { return (tanaOf(load()).prepUntil || 0) > Date.now(); },
    tanaPrepare() { tanaOf(load()).prepUntil = Date.now() + PREP_MIN * 60000; save(); },
    /* oggetti pronti: si contano una volta al giorno, alla prima apertura della mappa,
       così le gemme vinte oggi diventano oggetti da domani */
    tanaDaily() {
      const s = load(), t = tanaOf(s), d = today();
      if (t.readyDate === d) return;
      t.readyDate = d;
      t.ready = t.firstSeen ? Math.min(2, fits(chestOf(s))) : 0;
      save();
    },
    /* cosa succede toccando il forziere adesso: null (solo un tintinnio) oppure la scena */
    tanaPending() {
      const s = load(), t = tanaOf(s), n = chestOf(s);
      if (!t.firstSeen) {
        if (!((t.prepUntil || 0) > Date.now())) return null;
        if (t.objects.length) return { kind: 'first', count: 1, replay: true };   // la prima volta era stata interrotta
        return n >= TANA_MIN ? { kind: 'first', count: 1 } : null;
      }
      const c = Math.min(t.ready || 0, fits(n));
      if (c <= 0) return null;
      return { kind: t.seenDays.length >= 3 ? 'short' : 'normal', count: c };
    },
    /* salva gli oggetti nuovi prima dell'animazione. colors: un elenco di 10 colori per oggetto */
    tanaTake(colorLists) {
      const s = load(), t = tanaOf(s), made = [];
      colorLists.forEach(colors => {
        const k = t.objects.length;
        const o = { type: k % 8, round: Math.floor(k / 8), colors: colors.slice(0, 10), date: new Date().toISOString() };
        t.objects.push(o); made.push(o);
      });
      t.ready = Math.max(0, (t.ready || 0) - colorLists.length);
      if (!t.firstSeen) t.ready = 0;
      t.lastScene = new Date().toISOString();
      save();
      return made;
    },
    /* la scena è arrivata alla fine: mattina vista */
    tanaSeen() {
      const t = tanaOf(load()), d = today();
      if (!t.firstSeen) { t.firstSeen = new Date().toISOString(); t.prepUntil = 0; t.ready = 0; t.readyDate = d; }
      if (!t.seenDays.includes(d)) t.seenDays.push(d);
      t.lastScene = new Date().toISOString();
      save();
    },
    tanaVisit(v) {
      const t = tanaOf(load());
      t.visits.push(v);
      if (t.visits.length > 200) t.visits.splice(0, t.visits.length - 200);
      save();
    },
    /* solo in modalità debug */
    tanaDebugReset() {
      const s = load();
      s.tana = {}; tanaOf(s); save();
    },
    tanaDebugMornings(n) {
      const t = tanaOf(load());
      for (let i = 0; i < n; i++) t.seenDays.unshift('prova-' + (t.seenDays.length + 1));
      save();
    },
    tanaDebugRecount() { tanaOf(load()).readyDate = null; save(); },
    /* ripristino del tesoro (gemme e tana) dal file di "Manda i dati".
       Restituisce null se il file non va bene, altrimenti un riassunto e la funzione per applicarlo. */
    readTreasure(text) {
      let d;
      try { d = JSON.parse(text); } catch (e) { return null; }
      if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
      const gems = d.gems;
      if (!Number.isInteger(gems) || gems < 0 || gems > 100000) return null;
      const objs = (d.tana && Array.isArray(d.tana.objects)) ? d.tana.objects.map(cleanObject) : [];
      if (objs.some(o => !o)) return null;
      if (objs.length * 10 > gems) return null;
      const t = d.tana || {};
      const days = Array.isArray(t.seenDays) ? t.seenDays.filter(x => typeof x === 'string').slice(-400) : [];
      return {
        gems, objects: objs.length,
        apply() {
          const s = load(), cur = tanaOf(s);
          s.gems = gems;
          s.tana = { objects: objs, seenDays: days, visits: cur.visits,
            firstSeen: typeof t.firstSeen === 'string' ? t.firstSeen : (objs.length ? new Date().toISOString() : null),
            readyDate: null };
          save();
        }
      };
    },
    /* cancella partite, livelli e terre aperte; il limite di partite e la versione scelta restano.
       keepTreasure: gemme e tana restano (il tesoro del bambino non si cancella per sbaglio).
       In modalità debug cancella solo il profilo di debug. */
    resetAll(keepTreasure) {
      const old = load(), fresh = blank();
      if (old.dayLimit !== undefined) fresh.dayLimit = old.dayLimit;
      if (old.landGame) fresh.landGame = old.landGame;
      if (keepTreasure) { fresh.gems = old.gems; if (old.tana) fresh.tana = old.tana; }
      memory = fresh; save();
    }
  };
})();
