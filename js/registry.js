/* Registro dei giochi e delle terre della mappa.
   Ogni terra corrisponde a una funzione esecutiva. Un gioco si aggiunge
   scrivendo games/<id>.js che chiama Games.register({...}) e
   indicando il suo id nella terra giusta qui sotto. */
(function () {
  const games = {};

  /* Le terre della mappa, nell'ordine del percorso.
     game: id del gioco che la apre, null se è ancora da costruire. */
  const LANDS = [
    // con il ponte aperto anche il drago ha al massimo 2 partite al giorno: ogni giorno almeno due giochi diversi
    { id: 'grotta',  name: 'La grotta del drago che dorme', skill: 'Fermarsi e aspettare (inibizione)',        game: 'drago', variants: ['drago', 'drago-b'],
      maxPerDayWhenOpen: { land: 'ponte', n: 2 } },
    // il ponte si apre con una regola sui dati (vedi openRule): alla prima apertura della mappa di una giornata,
    // prima della prima partita; al massimo 2 partite al giorno
    { id: 'ponte',   name: 'Il ponte della memoria',        skill: 'Tenere a mente (memoria di lavoro)',         game: 'ponte',
      maxPerDay: 2, opensWhen: 'rule' },
    // il bosco: quando la regola è soddisfatta l'area genitori dice "pronto", l'adulto conferma e la terra si apre
    // alla prima apertura della mappa di una giornata (vedi RULES.bosco); al massimo 2 partite al giorno
    { id: 'bosco',   name: 'Il bosco che cambia',           skill: 'Cambiare regola (flessibilità)',             game: 'bosco',
      maxPerDay: 2, opensWhen: 'confirm' },
    // la torre: come il bosco, si apre solo dopo la conferma dell'adulto (vedi RULES.torre); al massimo 2 partite al giorno
    { id: 'torre',   name: 'La torre dei piani',            skill: 'Pensare prima di fare (pianificazione)',     game: 'torre',
      maxPerDay: 2, opensWhen: 'confirm' },
    // il vulcano si apre dopo 3 partite di fila al drago finite senza uscire a metà; al massimo 2 partite al giorno
    { id: 'vulcano', name: 'Il vulcano tranquillo',         skill: 'Riprovare quando non riesce (frustrazione)', game: 'vulcano',
      maxPerDay: 2, opensAfter: { land: 'grotta', games: 3 } }
  ];

  /* ---- regola di apertura del ponte (decisa dagli esperti il 19/12/2026) ----
     Si guarda ai giorni di gioco fino a ieri (asOf = il giorno in cui si aprirebbe).
     Sempre: prima scena della tana vista da almeno 2 giorni; nell'ultimo giorno di gioco tutte le partite finite,
     senza "un'ultima facile".
     Poi A oppure B.
     A: almeno 8 giorni di gioco; negli ultimi 3 giorni di gioco partite tutte finite, senza "ultima facile",
        senza uscite dopo un tiro non riuscito e senza livelli scesi (drago e vulcano); drago, ultime 2 partite:
        almeno 75% senza farsi vedere tra i risvegli in cui camminava; vulcano: almeno 2 partite al livello 4 o oltre
        e, negli ultimi 3 giorni, leva dalla parte giusta in almeno 2 casi su 3 dopo un tiro non riuscito.
     B (rete di sicurezza): almeno 12 giorni di gioco. */
  const addDays = (day, n) => {
    const [y, m, d] = day.split('-').map(Number);
    const t = new Date(y, m - 1, d + n);
    return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  };
  const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
  function pastOf(asOf) {
    const all = [];
    Object.entries(Store.get().games || {}).forEach(([id, g]) => (g.sessions || []).forEach(s => {
      if (!s.ignored) all.push(Object.assign({ _game: id, _day: Store.sessionDay(s) }, s));
    }));
    const past = all.filter(s => s._day < asOf).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    const days = [...new Set(past.map(s => s._day))].sort();
    return { past, days, last3: days.slice(-3), lastDay: days[days.length - 1] };
  }
  function openRule(asOf) {
    const { past, days, last3, lastDay } = pastOf(asOf);
    const inLast3 = past.filter(s => last3.includes(s._day));
    const clean = s => s.completed && !s.easyAccepted;
    const t = Store.tana();
    const tanaDay = t.firstSeen ? Store.sessionDay({ date: t.firstSeen }) : null;
    // drago: dal 22/12/2026 contano solo le volte in cui il drago l'ha visto mentre camminava ancora,
    // non i ritocchi (dito rimesso a drago sveglio: provocazioni). Per le partite di prima si stimano
    // togliendo i ritocchi dalle catture.
    const isDrago = s => s._game === 'drago' || s._game === 'drago-b';
    const caughtWalk = s => (s.caughtWalk !== undefined ? s.caughtWalk : Math.max(0, (s.caught || 0) - (s.retouch || 0)));
    const walkOf = s => (s.walk !== undefined ? s.walk : Math.max(0, (s.awakes || 0) - (s.idle || 0)));
    // riusciti = risvegli in cui camminava meno quelli in cui l'ha visto camminando (formula del neuropsicologo)
    const walkOkOf = s => (s.caughtWalk !== undefined && s.walkOk !== undefined ? s.walkOk : Math.max(0, walkOf(s) - caughtWalk(s)));
    // livelli scesi negli ultimi 3 giorni: una partita a un livello più basso della partita prima dello stesso gioco
    // (per il drago solo se la partita prima aveva davvero troppi stop mancati camminando)
    const dropped = ['drago', 'drago-b', 'vulcano'].some(id => {
      const ss = past.filter(s => s._game === id);
      return ss.some((s, i) => i > 0 && last3.includes(s._day) && typeof s.level === 'number' && s.level < ss[i - 1].level &&
        (!isDrago(s) || caughtWalk(ss[i - 1]) > walkOf(ss[i - 1]) / 3));
    });
    const drago = past.filter(isDrago).slice(-2);
    let walk = 0, ok = 0;
    drago.forEach(s => { walk += walkOf(s); ok += walkOkOf(s); });
    const vul = past.filter(s => s._game === 'vulcano');
    const vul4 = vul.filter(s => s.level >= 4).length;
    const vulLast = vul.filter(s => last3.includes(s._day));
    const adjN = vulLast.reduce((a, s) => a + (s.adjAfterFail || 0), 0), adjR = vulLast.reduce((a, s) => a + (s.adjRight || 0), 0);
    const pct = (a, b) => Math.round(a / b * 100) + '%';
    const checks = {
      tana: { ok: !!tanaDay && dayDiff(tanaDay, asOf) >= 2,
        label: 'Prima volta nella tana da almeno 2 giorni', info: tanaDay ? 'fatta il ' + tanaDay.slice(8) + '/' + tanaDay.slice(5, 7) : 'non ancora' },
      lastDay: { ok: !!lastDay && past.filter(s => s._day === lastDay).every(clean),
        label: 'Ultimo giorno di gioco: partite tutte finite', info: lastDay ? '' : 'nessuna partita' },
      days8: { ok: days.length >= 8, label: 'Almeno 8 giorni di gioco', info: days.length + ' giorni' },
      steady: { ok: last3.length > 0 && inLast3.every(s => clean(s) && !s.exitAfterFail) && !dropped,
        label: 'Ultimi 3 giorni: partite finite, nessuna uscita dopo un tiro non riuscito, nessun livello sceso', info: dropped ? 'un livello è sceso' : '' },
      drago: { ok: drago.length >= 2 && walk > 0 && ok / walk >= 0.75,
        label: 'Drago, ultime 2 partite: almeno 75% senza farsi vedere mentre camminava', info: walk ? pct(ok, walk) : '-' },
      vulcano: { ok: vul4 >= 2 && (adjN === 0 || adjR / adjN >= 2 / 3),
        label: 'Vulcano: almeno 2 partite al livello 4 o oltre, e leva dalla parte giusta in 2 casi su 3', info: vul4 + ' partite al 4+' + (adjN ? ', leva ' + adjR + '/' + adjN : '') },
      days12: { ok: days.length >= 12, label: 'Oppure: almeno 12 giorni di gioco (rete di sicurezza)', info: days.length + ' giorni' }
    };
    const A = checks.days8.ok && checks.steady.ok && checks.drago.ok && checks.vulcano.ok;
    const B = checks.days12.ok;
    return { ok: checks.tana.ok && checks.lastDay.ok && (A || B), via: A ? 'A' : B ? 'B' : null, checks, playDays: days.length };
  }

  /* ---- regola di apertura del bosco (decisa con gli esperti il 23/12/2026) ----
     Giorni di gioco fino a ieri. Tutte e cinque: non prima del 16/1/2027; almeno 10 giorni di gioco dalla prima partita
     al ponte (quel giorno compreso); ultimi 3 giorni di gioco puliti (partite finite, nessuna "ultima facile", nessuna
     uscita dopo un errore, nessun livello sceso); ponte almeno 2 partite finite al livello 3 o oltre; vulcano almeno 4
     partite finite al livello 6 o oltre e nessuna nota "Colpa al gioco" nelle ultime 3.
     Rete di sicurezza: dopo 20 giorni di gioco dalla prima partita al ponte, se mancano solo le ultime due
     l'area genitori dice "Decidete voi" (askAdult). Non si apre mai da sola: conferma sempre l'adulto. */
  const BOSCO_FROM = '2027-01-16';
  function boscoRule(asOf) {
    const { past, days, last3 } = pastOf(asOf);
    const inLast3 = past.filter(s => last3.includes(s._day));
    const ponte = past.filter(s => s._game === 'ponte'), vul = past.filter(s => s._game === 'vulcano');
    const since = ponte.length ? days.filter(d => d >= ponte[0]._day).length : 0;
    const dropped = ['drago', 'drago-b', 'vulcano', 'ponte'].some(id => {
      const ss = past.filter(s => s._game === id);
      return ss.some((s, i) => i > 0 && last3.includes(s._day) && typeof s.level === 'number' && s.level < ss[i - 1].level);
    });
    const p3 = ponte.filter(s => s.completed && s.level >= 3).length, v6 = vul.filter(s => s.completed && s.level >= 6).length;
    const blamed = vul.slice(-3).some(s => s.blame === 'si');
    const checks = {
      date: { ok: asOf >= BOSCO_FROM, label: 'Non prima di sabato 16 gennaio (dopo le feste)', info: '' },
      days10: { ok: since >= 10, label: 'Almeno 10 giorni di gioco dalla prima partita al ponte', info: ponte.length ? since + ' giorni' : 'ponte non ancora giocato' },
      steady: { ok: last3.length >= 3 && inLast3.every(s => s.completed && !s.easyAccepted && !s.exitAfterFail) && !dropped,
        label: 'Ultimi 3 giorni di gioco: partite finite, nessuna "ultima facile", nessuna uscita dopo un errore, nessun livello sceso', info: dropped ? 'un livello è sceso' : '' },
      ponte: { ok: p3 >= 2, label: 'Ponte: almeno 2 partite finite al livello 3 o oltre', info: p3 + '' },
      vulcano: { ok: v6 >= 4 && !blamed, label: 'Vulcano: almeno 4 partite finite al livello 6 o oltre, nessuna nota "Colpa al gioco" nelle ultime 3', info: v6 + (blamed ? ', nota presente' : '') }
    };
    const base = checks.date.ok && checks.days10.ok && checks.steady.ok;
    const ok = base && checks.ponte.ok && checks.vulcano.ok;
    return { ok, askAdult: !ok && base && since >= 20, checks, playDays: days.length, since };
  }
  /* ---- regola di apertura della torre (decisa con gli esperti il 23/12/2026) ----
     Giorni di gioco fino a ieri. Tutte e quattro: almeno 14 giorni di gioco dalla prima partita al bosco (quel giorno
     compreso); ultimi 3 giorni di gioco puliti, come per il bosco; ponte almeno 4 partite finite al livello 3 o oltre e,
     nelle ultime 2 partite, almeno 2 attraversamenti puliti su 3; vulcano: lava prevista almeno una volta su due negli
     ultimi cambi (almeno 4, contando all'indietro).
     Rete di sicurezza: dopo 20 giorni di gioco dalla prima partita al bosco, se mancano solo ponte o vulcano
     l'area genitori dice "Decidete voi". Conferma sempre l'adulto. */
  function torreRule(asOf) {
    const { past, days, last3 } = pastOf(asOf);
    const of = id => past.filter(s => s._game === id), bosco = of('bosco'), ponte = of('ponte').filter(s => s.completed), vul = of('vulcano');
    const since = bosco.length ? days.filter(d => d >= bosco[0]._day).length : 0;
    const inLast3 = past.filter(s => last3.includes(s._day));
    const dropped = ['drago', 'drago-b', 'vulcano', 'ponte', 'bosco'].some(id => {
      const ss = of(id);
      return ss.some((s, i) => i > 0 && last3.includes(s._day) && typeof s.level === 'number' && s.level < ss[i - 1].level);
    });
    const p3 = ponte.filter(s => s.level >= 3).length, p2 = ponte.slice(-2), cleanOk = p2.length === 2 && p2.every(s => (s.clean || 0) >= 2);
    const calc = games.vulcano && games.vulcano._calc;
    let n = 0, ok = 0;
    if (calc) for (let i = vul.length - 1; i >= 0 && n < 4; i--) { const f = calc.foresee(vul[i].perGem); n += f.n; ok += f.ok; }
    const checks = {
      days14: { ok: since >= 14, label: 'Almeno 14 giorni di gioco dalla prima partita al bosco', info: bosco.length ? since + ' giorni' : 'bosco non ancora giocato' },
      steady: { ok: last3.length >= 3 && inLast3.every(s => s.completed && !s.easyAccepted && !s.exitAfterFail) && !dropped,
        label: 'Ultimi 3 giorni di gioco: partite finite, nessuna "ultima facile", nessuna uscita dopo un errore, nessun livello sceso', info: dropped ? 'un livello è sceso' : '' },
      ponte: { ok: p3 >= 4 && cleanOk, label: 'Ponte: almeno 4 partite finite al livello 3 o oltre, e nelle ultime 2 almeno 2 attraversamenti puliti su 3', info: p3 + ' partite' },
      vulcano: { ok: n >= 4 && ok * 2 >= n, label: 'Vulcano: ha previsto la lava almeno una volta su due negli ultimi cambi', info: n ? ok + ' su ' + n : '-' }
    };
    const base = checks.days14.ok && checks.steady.ok, all = base && checks.ponte.ok && checks.vulcano.ok;
    return { ok: all, askAdult: !all && base && since >= 20, checks, playDays: days.length, since };
  }
  /* una regola per terra (id della terra). opensWhen: 'rule' = si apre da sola quando la regola è soddisfatta (ponte);
     'confirm' = l'area genitori dice "pronta" e si apre solo dopo la conferma dell'adulto (bosco) */
  const RULES = { ponte: openRule, bosco: boscoRule, torre: torreRule };
  const NO_RULE = { ok: false, checks: {}, playDays: 0 };
  const ruleFor = (land, day) => (RULES[land.id] ? RULES[land.id](day) : NO_RULE);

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
      if (land.opensWhen) return Store.openedState(land.id) === true;   // si apre solo con openNow (mappa) o a mano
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
    openRule, RULES, pastOf,
    addDays,
    /* stato della terra con la regola, per l'area genitori.
       'open' | 'now' (si apre alla prossima apertura della mappa) | 'tomorrow' | 'delayed' | 'wait' | 'adult' (chiusa a mano)
       e, per le terre con la conferma: 'ready' (pronta, decide l'adulto) | 'ask' (rete di sicurezza: "Decidete voi") */
    openStatus(land) {
      const st = Store.openedState(land.id);
      if (st === true) return { kind: 'open' };
      const today = Store.today(), played = Store.playedToday() > 0;
      const day = played ? addDays(today, 1) : today;          // il prossimo giorno in cui può aprirsi
      const delay = Store.openDelay(land.id);
      const rule = ruleFor(land, day);
      if (st === false) return { kind: 'adult', rule, day };
      if (land.opensWhen === 'confirm') {
        // confermata: si apre alla prima mappa del giorno, anche se nel frattempo i dati sono cambiati (ha deciso l'adulto)
        if (Store.openOk(land.id)) return { kind: played ? 'tomorrow' : 'now', rule, day };
        return { kind: rule.ok ? 'ready' : rule.askAdult ? 'ask' : 'wait', rule, day };
      }
      if (delay && delay > day) return { kind: 'delayed', rule, day, delay };
      if (!rule.ok) return { kind: 'wait', rule, day };
      return { kind: played ? 'tomorrow' : 'now', rule, day };
    },
    /* alla prima apertura della mappa della giornata, prima della prima partita: se la regola è soddisfatta
       la terra si apre e parte la scena della nebbia. Solo per il cucciolo (per la draghina la apre l'adulto). */
    openNow() {
      if (Store.profile() !== 'verde' || Store.playedToday() > 0) return [];
      const today = Store.today();
      return LANDS.filter(l => l.opensWhen && Games.get(l.game) && Store.openedState(l.id) === undefined).filter(l => {
        if (l.opensWhen === 'confirm') { if (!Store.openOk(l.id)) return false; }
        else {
          const delay = Store.openDelay(l.id);
          if (delay && delay > today) return false;
          if (!ruleFor(l, today).ok) return false;
        }
        Store.setOpened(l.id, true);
        if (Store.openOk(l.id)) Store.setOpenOk(l.id, false);
        Store.setReveal(l.id, 'pending');
        return true;
      });
    },
    /* partite al giorno di una terra (0 = nessun massimo suo) */
    landMax(land) {
      if (!land) return 0;
      if (land.maxPerDay) return land.maxPerDay;
      const w = land.maxPerDayWhenOpen;
      if (w) { const other = LANDS.find(l => l.id === w.land); if (other && Games.get(other.game) && this.isOpen(other)) return w.n; }
      return 0;
    },
    /* stato della giornata: torce, notte sulla mappa, terra che dorme fino a domani */
    day(landId) {
      const limit = Store.dayLimit(), done = Store.playedToday();
      const land = LANDS.find(l => l.id === landId);
      const landDone = landId ? Store.playedToday(landId) : 0;
      const night = (limit > 0 && done >= limit) || Store.dayClosed();
      const max = this.landMax(land);
      const landFull = !!(max && limit > 0 && landDone >= max);
      return { limit, done, landDone, night, asleep: night || landFull };
    },
    /* la partita che sta per cominciare è l'ultima? 'day': ultima della giornata; 'land': ultima in questa terra */
    lastGame(landId) {
      const d = this.day(landId);
      if (d.limit <= 0 || d.asleep) return null;
      if (d.done + 1 >= d.limit) return 'day';
      const land = LANDS.find(l => l.id === landId);
      const max = this.landMax(land);
      if (max && d.landDone + 1 >= max) return 'land';
      return null;
    },
    LANDS
  };
})();
