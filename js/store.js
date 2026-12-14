/* Salvataggio dei progressi, solo sul dispositivo (localStorage).
   Nessun dato esce dall'iPad. Se il browser non permette il salvataggio,
   il gioco funziona lo stesso e i progressi durano fino alla chiusura. */
(function () {
  const KEY = 'mappa-dei-draghi.v1';
  let memory = null;

  function blank() {
    return { gems: 0, games: {} };
  }

  function load() {
    if (memory) return memory;
    try {
      const raw = localStorage.getItem(KEY);
      memory = raw ? JSON.parse(raw) : blank();
    } catch (e) {
      memory = blank();
    }
    if (!memory.games) memory.games = {};
    if (typeof memory.gems !== 'number') memory.gems = 0;
    return memory;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch (e) { /* va bene così */ }
  }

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
    save,
    game,
    today,
    addGems(n) { load().gems += n; save(); },
    /* partite finite oggi in un gioco */
    playedToday(id) {
      const g = game(id);
      return g.day && g.day.date === today() ? g.day.done : 0;
    },
    countPlayed(id) {
      const g = game(id), t = today();
      g.day = { date: t, done: (g.day && g.day.date === t ? g.day.done : 0) + 1 };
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
    resetAll() { memory = blank(); save(); }
  };
})();
