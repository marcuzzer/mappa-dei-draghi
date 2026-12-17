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
    /* cancella gemme, partite, livelli e terre aperte; il limite di partite e la versione scelta restano.
       In modalità debug cancella solo il profilo di debug. */
    resetAll() {
      const old = load(), fresh = blank();
      if (old.dayLimit !== undefined) fresh.dayLimit = old.dayLimit;
      if (old.landGame) fresh.landGame = old.landGame;
      memory = fresh; save();
    }
  };
})();
