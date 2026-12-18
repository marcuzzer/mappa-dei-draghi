/* Registro dei giochi e delle terre della mappa.
   Ogni terra corrisponde a una funzione esecutiva. Un gioco si aggiunge
   scrivendo games/<id>.js che chiama Games.register({...}) e
   indicando il suo id nella terra giusta qui sotto. */
(function () {
  const games = {};

  /* Le terre della mappa, nell'ordine del percorso.
     game: id del gioco che la apre, null se è ancora da costruire. */
  const LANDS = [
    { id: 'grotta',  name: 'La grotta del drago che dorme', skill: 'Fermarsi e aspettare (inibizione)',        game: 'drago', variants: ['drago', 'drago-b'] },
    { id: 'ponte',   name: 'Il ponte della memoria',        skill: 'Tenere a mente (memoria di lavoro)',         game: null },
    { id: 'bosco',   name: 'Il bosco che cambia',           skill: 'Cambiare regola (flessibilità)',             game: null },
    { id: 'torre',   name: 'La torre dei piani',            skill: 'Pensare prima di fare (pianificazione)',     game: null },
    // il vulcano si apre dopo 3 partite di fila al drago finite senza uscire a metà; al massimo 2 partite al giorno
    { id: 'vulcano', name: 'Il vulcano tranquillo',         skill: 'Riprovare quando non riesce (frustrazione)', game: 'vulcano',
      maxPerDay: 2, opensAfter: { land: 'grotta', games: 3 } }
  ];

  window.Games = {
    register(def) { games[def.id] = def; },
    get(id) { return games[id]; },
    all() { return Object.values(games); },
    /* il gioco che una terra apre: la versione scelta nell'area genitori, se esiste */
    forLand(land) {
      const chosen = window.Store && Store.landGame(land.id);
      if (chosen && games[chosen] && (land.variants || []).includes(chosen)) return chosen;
      return land.game;
    },
    /* la terra a cui appartiene un gioco (le versioni dello stesso gioco contano insieme) */
    landOf(gameId) { return LANDS.find(l => l.game === gameId || (l.variants || []).includes(gameId)); },
    /* partite di una terra, di tutte le sue versioni, in ordine di tempo */
    landSessions(land) {
      const ids = [...new Set([land.game].concat(land.variants || []))].filter(Boolean);
      const all = [];
      ids.forEach(id => { const g = (Store.get().games || {})[id]; if (g) all.push(...g.sessions.filter(s => !s.ignored)); });
      return all.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    },
    /* una terra è aperta se non dipende da altre, o se le ultime partite della terra prima sono finite intere */
    isOpen(land) {
      if (!land.opensAfter) return true;
      const st = Store.openedState(land.id);
      if (st !== undefined) return st;
      if (Store.profile() === 'lilla') return false;   // per lei le terre che si aprono dopo restano nella nebbia: le apre l'adulto
      const src = LANDS.find(l => l.id === land.opensAfter.land);
      const n = land.opensAfter.games;
      const last = src ? this.landSessions(src).slice(-n) : [];
      if (last.length >= n && last.every(s => s.completed)) { Store.setOpened(land.id); return true; }
      return false;
    },
    /* stato della giornata: torce, notte sulla mappa, terra che dorme fino a domani */
    day(landId) {
      const limit = Store.dayLimit(), done = Store.playedToday();
      const land = LANDS.find(l => l.id === landId);
      const landDone = landId ? Store.playedToday(landId) : 0;
      const night = limit > 0 && done >= limit;
      const landFull = !!(land && land.maxPerDay && limit > 0 && landDone >= land.maxPerDay);
      return { limit, done, landDone, night, asleep: night || landFull };
    },
    /* la partita che sta per cominciare è l'ultima? 'day': ultima della giornata; 'land': ultima in questa terra */
    lastGame(landId) {
      const d = this.day(landId);
      if (d.limit <= 0 || d.asleep) return null;
      if (d.done + 1 >= d.limit) return 'day';
      const land = LANDS.find(l => l.id === landId);
      if (land && land.maxPerDay && d.landDone + 1 >= land.maxPerDay) return 'land';
      return null;
    },
    LANDS
  };
})();
