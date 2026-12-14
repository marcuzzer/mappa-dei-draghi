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
    { id: 'vulcano', name: 'Il vulcano tranquillo',         skill: 'Riprovare quando non riesce (frustrazione)', game: null }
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
    LANDS
  };
})();
