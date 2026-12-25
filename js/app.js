/* Navigazione tra mappa, gioco e area genitori */
(function () {
  const screens = {
    map: document.getElementById('screen-map'),
    game: document.getElementById('screen-game'),
    parents: document.getElementById('screen-parents')
  };

  function show(name, house) {
    Object.entries(screens).forEach(([k, el]) => el.classList.toggle('active', k === name));
    document.body.classList.toggle('test-mode', Store.isTest());
    document.body.dataset.debug = Store.debugLabel(house);   // la fascia arancione: chi, che giorno, dati di quando
  }

  function openMap() {
    Store.refreshMode();   // la modalità prova scade da sola: si ricontrolla qui, mai a metà partita
    Livelli.tidy();        // salite dei livelli aperte e mai giocate, regole cambiate
    // in due: chi ha finito le partite di oggi torna alla casetta a dormire
    // (il cucciolo prima passa dal forziere, se la sera della tana non è ancora fatta)
    if (Store.twoPlayers() && Store.dayOf(Store.profile()).night && !Store.eveningOpen(Store.profile())) { openHome(); return; }
    screens.game.innerHTML = '';
    MapScreen.render(screens.map, openGame, openParents, openTana, Store.twoPlayers() ? openHome : null);
    show('map');
  }

  /* la casetta: si sceglie chi gioca (solo quando la draghina è attiva, o in debug) */
  function openHome() {
    Store.refreshMode();
    if (!Store.twoPlayers()) { openMap(); return; }
    screens.game.innerHTML = '';
    HomeScreen.render(screens.map, p => { Store.setProfile(p); openMap(); }, openParents);
    show('map', true);
  }

  /* all'apertura dell'app e uscendo dall'area genitori */
  function openStart() {
    Store.refreshMode();
    if (Store.twoPlayers()) openHome(); else openMap();
  }

  /* la tana: scena dal forziere oppure visita dalla casetta */
  function openTana(opts) {
    show('game');
    Tana.mount(screens.game, Object.assign({ exit: openMap }, opts));
  }

  function openGame(id) {
    const def = Games.get(id);
    if (!def) return;
    Livelli.tidy();
    show('game');
    def.mount(screens.game, { exit: openMap });
  }

  function openParents() {
    Store.refreshMode();
    Livelli.tidy();
    ParentsScreen.render(screens.parents, openStart, { map: openMap, home: openHome, game: openGame });
    show('parents');
    screens.parents.scrollTop = 0;
  }

  // niente zoom con doppio tocco o pizzico su iPad
  document.addEventListener('gesturestart', e => e.preventDefault());
  let lastTouch = 0;
  document.addEventListener('touchend', e => {
    const now = Date.now();
    if (now - lastTouch < 350 && !e.target.closest('.parents')) e.preventDefault();
    lastTouch = now;
  }, { passive: false });

  // apertura diretta di un gioco per le prove: index.html#drago
  const hash = location.hash.slice(1);
  if (hash && Games.get(hash)) { MapScreen.render(screens.map, openGame, openParents, openTana); openGame(hash); }
  else if (hash === 'tana') { MapScreen.render(screens.map, openGame, openParents, openTana); openTana({ mode: 'visit' }); }
  else openStart();
})();
