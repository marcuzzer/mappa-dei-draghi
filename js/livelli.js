/* =====================================================================
   Livelli: la regola unica per tutta la mappa (dal 24/12/2026).
   Tutto automatico: nessun livello aspetta una scelta dell'adulto. Ogni gioco dice che cos'è una partita buona;
   quando si sale, si aspetta o si scende lo decide questo file. Vale per qualunque numero di giochi e di livelli.

   Ogni gioco registra la sua scala: Games.register({ ..., ladder: { ... } })
     list           i livelli in ordine (lista o funzione). Un numero può mancare: si salta
     nuove          i livelli con una regola nuova (la strategia che bastava prima non basta più); gli altri cambiano una quantità
     news           { livello: 'che cosa cambia' }, per l'adulto; say: { livello: 'la frase da dire prima' }, facoltativa
     valid(s, lv)   la partita conta? (finita, con la novità del livello davvero proposta)
     base(s, lv)    la partita è andata bene?
     extra(v, lv)   facoltativa: requisito in più del livello (v: partite che contano, dalla più vecchia)
     stuck(v, lv)   facoltativa: quello che serve ancora quando il requisito in più è caduto
     drop(run, lv)  troppi errori: si scende? (run: tutte le partite a questo livello)
     days(lv)       giorni diversi al livello prima di salire (1 se manca); games, gap: partite buone di fila e giorni tra due salite
     skip(v, lv)    facoltativa: livello più avanti a cui saltare; down(g): livello a cui scendere, se non è quello prima
     signals(lv)    false: qui i segnali di fatica non fanno scendere
     counts(s)      false: partita fuori dal conto; tidy(g): salvataggi vecchi; onMove(g, to, how): cose del gioco

   Salire (regole del neuropsicologo e dello psicologo, 24/12/2026)
   1) Due partite buone di fila, più il requisito del livello. Dopo 4 giorni di gioco al livello il requisito in più cade
      e bastano le partite buone: non si resta mai bloccati. Senza partite buone si resta finché serve, in silenzio.
   2) Scatta all'inizio di una partita. Se il gioco viene aperto e lasciato senza giocare, la salita non è avvenuta.
   3) Al massimo una salita al giorno per gioco, due in tutta la mappa, una sola regola nuova al giorno e solo alla prima
      partita del giorno di quel gioco. Nessuna regola nuova il giorno in cui si apre una terra o dopo un segnale di fatica.
   4) Se più giochi aspettano, passa prima chi aspetta da più giorni, purché giocato l'ultimo giorno di gioco.
   Scendere
   5) Per troppi errori (drop), o con 2 segnali di fatica nelle ultime 3 partite. Una discesa al giorno per gioco.
      Per risalire: 2 partite buone in 2 giorni; dalla seconda discesa dallo stesso livello, 4 in 4 giorni.
   ===================================================================== */
(function () {
  const MAX_DAY = 2, STUCK_DAYS = 4;
  const FIELDS = ['level', 'levelAt', 'levelSince', 'levelFrom', 'lvFrom', 'lvChange', 'downs', 'lastUp', 'lastNew', 'longSleepNext', 'stalGuidedLeft', 'maxLevel', 'riseHold'];
  const defOf = id => (window.Games && Games.get(id)) || null;
  const ladder = id => { const d = defOf(id); return (d && d.ladder) || null; };
  const list = id => { const l = ladder(id); if (!l) return []; return typeof l.list === 'function' ? l.list() : l.list; };
  const same = (a, b) => String(a) === String(b);
  const at = (id, level) => list(id).findIndex(x => same(x, level));
  /* il livello dopo e quello prima. Se quello di adesso non è più nella scala, si parte dal più vicino */
  function next(id, level) {
    const l = list(id), i = at(id, level);
    if (i >= 0) return l[i + 1];
    return l.find(x => typeof x === 'number' && x > level);
  }
  function prev(id, level) {
    const l = list(id), i = at(id, level);
    if (i >= 0) return l[i - 1];
    return l.filter(x => typeof x === 'number' && x < level).pop();
  }
  const isNew = (id, level) => { const l = ladder(id); return !!l && (l.nuove || []).some(x => same(x, level)); };

  const games = () => Store.get().games || {};
  const dayOf = s => Store.sessionDay(s);
  const gapDays = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
  const played = id => ((games()[id] || {}).sessions || []).filter(s => !s.ignored);
  const playedOn = (id, day) => played(id).some(s => dayOf(s) === day);
  const revealToday = () => Object.values(Store.get().revealDay || {}).includes(Store.today());
  /* l'ultimo giorno di gioco prima di oggi, in tutta la mappa */
  function lastPlayDay() {
    const t = Store.today(); let d = '';
    Object.keys(games()).forEach(id => played(id).forEach(s => { const x = dayOf(s); if (x < t && x > d) d = x; }));
    return d;
  }

  /* ---- segnali di fatica: uscita dopo un errore, nota dell'adulto (facoltativa), due uscite a metà di fila ---- */
  const signal = (s, before) => s.onPurpose !== 'si' &&
    (!!s.exitAfterFail || s.angry === 'si' || s.blame === 'si' || (!s.completed && !!before && !before.completed));
  const signalsOf = id => { const p = played(id); return p.filter((s, i) => signal(s, p[i - 1])); };
  const heavyDay = day => !!day && Object.keys(games()).some(id => ladder(id) && signalsOf(id).some(s => dayOf(s) === day));
  const calm = () => heavyDay(Store.today()) || heavyDay(lastPlayDay());

  /* ---- partite al livello di adesso, da quando c'è (dalla più vecchia) ---- */
  function runOf(id) {
    const g = games()[id], l = ladder(id), p = played(id).filter(s => !l.counts || l.counts(s)), out = [];
    for (let i = p.length - 1; i >= 0 && same(p[i].level, g.level) && p[i].date >= (g.lvFrom || ''); i--) out.unshift(p[i]);
    return out;
  }
  const isValid = (l, s, lv) => s.completed && !s.easyAccepted && s.onPurpose !== 'si' && (!l.valid || l.valid(s, lv));
  const daysIn = v => new Set(v.map(dayOf)).size;
  function target(id) {
    const g = games()[id], l = ladder(id), v = l.skip ? runOf(id).filter(s => isValid(l, s, g.level)) : [];
    const j = l.skip && l.skip(v, g.level);
    return j !== undefined && j !== false && j !== null && at(id, j) > at(id, g.level) ? j : next(id, g.level);
  }
  /* le partite che fanno meritare la salita, o null */
  function earned(id) {
    const g = games()[id], l = ladder(id), lv = g.level, to = next(id, lv);
    if (to === undefined || !l.base) return null;
    const run = runOf(id), all = run.filter(s => isValid(l, s, lv));
    let from = 0; run.forEach((s, i) => { if (s.exitAfterFail && s.onPurpose !== 'si') from = i + 1; });   // uscita dopo un errore: la serie ricomincia
    const v = run.slice(from).filter(s => isValid(l, s, lv));
    const good = n => { const x = v.slice(-n); return x.length === n && x.every(s => l.base(s, lv)) ? x : null; };
    const down = (g.downs || {})[to] || 0;
    if (down) { const n = down > 1 ? 4 : 2, x = good(n); return x && daysIn(x) >= n ? x : null; }   // si risale più piano, senza requisiti in più
    const x = good(l.games || 2);
    if (!x || daysIn(all) < (l.days ? l.days(lv) : 1)) return null;
    if (!l.extra || l.extra(v, lv)) return x;
    return daysIn(all) >= STUCK_DAYS && (!l.stuck || l.stuck(v, lv)) ? x : null;
  }
  /* la salita in attesa vale ancora? (livello cambiato, partite escluse o note arrivate dopo) */
  function holdOk(id) {
    const g = games()[id], l = ladder(id), h = g.riseHold;
    if (!g.auto || !same(h.level, g.level) || next(id, g.level) === undefined) return false;
    if (h.fix) return true;
    return !!h.by && h.by.every(d => { const s = played(id).find(x => x.date === d); return s && isValid(l, s, g.level) && l.base(s, g.level); });
  }
  function earn(id) {
    const g = games()[id], l = ladder(id);
    if (!g || !l || !g.sessions) return false;
    let done = false;
    if (g.riseHold && !holdOk(id)) { delete g.riseHold; done = true; }
    if (!g.riseHold && g.auto) {
      const x = earned(id);
      if (x) { g.riseHold = { level: g.level, day: dayOf(x[x.length - 1]), by: x.map(s => s.date) }; done = true; }
    }
    return done;
  }
  function tooHard(id) {
    const g = games()[id], l = ladder(id), run = runOf(id);
    if (l.drop && l.drop(run.filter(s => s.onPurpose !== 'si'), g.level)) return true;
    if (l.signals && l.signals(g.level) === false) return false;
    const sig = signalsOf(id);
    return run.slice(-3).filter(s => sig.includes(s)).length >= 2;
  }

  /* ---- quando può scattare ---- */
  /* una regola nuova è già arrivata oggi, in qualunque gioco? (lastNew: il giorno; i salvataggi di prima non ce l'hanno) */
  const newToday = () => Object.keys(games()).some(id => {
    const g = games()[id], t = Store.today();
    return g.lastNew === t || (g.lastNew === undefined && g.lastUp === t && isNew(id, g.level));
  });
  /* chi ha la precedenza su id: aspetta da un giorno prima, è stato giocato l'ultimo giorno di gioco, oggi non è salito */
  function ahead(id, day) {
    const last = lastPlayDay(), t = Store.today();
    return Object.keys(games()).filter(k => {
      const g = games()[k], h = g.riseHold;
      return k !== id && ladder(k) && h && h.day < day && holdOk(k) && g.lastUp !== t && playedOn(k, last);
    });
  }
  /* perché la salita non può scattare adesso; null se può */
  function why(id) {
    const g = games()[id], l = ladder(id), t = Store.today(), up = Object.keys(games()).filter(k => games()[k].lastUp === t);
    const day = g.riseHold ? g.riseHold.day : t, first = ahead(id, day), newDone = newToday(), fresh = k => isNew(k, target(k));
    if (g.lastUp && gapDays(g.lastUp, t) < (l.gap || 1)) return 'gioco';
    if (up.length >= MAX_DAY) return 'mappa';
    if (fresh(id)) {
      if (newDone) return 'nuova';
      if (revealToday()) return 'terra';
      if (calm()) return 'calma';
      if (playedOn(id, t)) return 'domani';
      if (first.some(fresh)) return 'fila';
    }
    // chi aspetta da prima e oggi può ancora salire ha un posto riservato
    const able = first.filter(k => !fresh(k) || (!newDone && !revealToday() && !calm() && !playedOn(k, t)));
    return up.length + able.length >= MAX_DAY ? 'fila' : null;
  }

  function restore(g) {
    const old = g.riseTrial; if (!old) return false;
    FIELDS.forEach(k => { if (k in old) g[k] = old[k]; else delete g[k]; });
    delete g.riseTrial;
    return true;
  }
  function move(id, to, how) {
    const g = games()[id], l = ladder(id), t = Store.today(), from = g.level;
    g.level = to; g.lvFrom = new Date().toISOString(); g.lvChange = { from, to, day: t, how };
    if (how === 'su') { g.lastUp = t; if (isNew(id, to)) g.lastNew = t; }
    if (how === 'giù') { g.lastDown = t; g.downs = Object.assign({}, g.downs, { [from]: ((g.downs || {})[from] || 0) + 1 }); g.downDays = (g.downDays || []).concat(t).slice(-5); }
    delete g.riseHold; delete g.streak; delete g.badStreak;
    if (l && l.onMove) l.onMove(g, to, how, from);
  }

  window.Livelli = {
    MAX_DAY, list, next, prev, isNew, why, signal,
    /* all'inizio di una partita, prima di leggere il livello: scende, sale o resta. Torna 'su', 'giù' o undefined.
       Quando la partita comincia davvero il gioco chiama keep(id); se si esce prima, giveBack(id) */
    settle(id) {
      const g = Store.game(id), l = ladder(id);
      restore(g); if (l.tidy) l.tidy(g);
      if (!g.auto) { delete g.riseHold; Store.save(); return undefined; }
      const down = l.down ? l.down(g) : prev(id, g.level);
      if (down !== undefined && g.lastDown !== Store.today() && tooHard(id)) { move(id, down, 'giù'); Store.save(); return 'giù'; }
      earn(id);
      if (g.riseHold && !why(id)) {
        const snap = {}, to = target(id); FIELDS.forEach(k => { if (g[k] !== undefined) snap[k] = JSON.parse(JSON.stringify(g[k])); });
        move(id, to, 'su'); g.riseTrial = snap; Store.save(); return 'su';
      }
      Store.save(); return undefined;
    },
    /* la partita è cominciata: la salita vale */
    keep(id) { const g = Store.game(id); if (g.riseTrial) { delete g.riseTrial; Store.save(); } },
    /* uscito senza giocare: la salita torna in attesa */
    giveBack(id) { const g = Store.game(id); if (restore(g)) Store.save(); },
    /* cambiato a mano dall'area genitori: si riparte a contare */
    manual(id, level) { Store.game(id); move(id, level, 'adulto'); delete games()[id].riseTrial; Store.save(); },
    /* una novità dentro lo stesso livello (nel drago i finti risvegli dopo le prime stalattiti) usa lo stesso posto:
       una regola nuova al giorno, solo alla prima partita del giorno. Con force passa comunque. Si chiama a partita cominciata */
    claimNew(id, force) {
      if (!force && (newToday() || revealToday() || calm() || playedOn(id, Store.today()))) return false;
      Store.game(id).lastNew = Store.today(); Store.save();
      return true;
    },
    /* all'apertura della mappa, di un gioco e dell'area genitori: salite aperte e mai giocate, regole cambiate, salite meritate */
    tidy() {
      let done = false;
      Object.keys(games()).forEach(id => {
        const g = games()[id], l = ladder(id);
        if (restore(g)) done = true;
        if (l && l.tidy && l.tidy(g)) done = true;
        if (earn(id)) done = true;
      });
      if (done) Store.save();
    },
    /* per l'area genitori: { to, why } se una salita è già meritata (why null: scatta alla prossima partita) */
    pending(id) {
      const g = games()[id]; if (!g || !ladder(id) || !g.riseHold || !holdOk(id)) return null;
      return { to: target(id), why: why(id), day: g.riseHold.day };
    },
    /* per l'area genitori: che cosa sta succedendo. Solo informazione, niente da decidere */
    notes(id) {
      const g = games()[id], l = ladder(id), t = Store.today(), out = [], up = this.pending(id), ch = g && g.lvChange;
      if (!g || !l) return out;
      const news = lv => (l.news && l.news[lv] ? `: ${l.news[lv]}` : '');
      if (up && !up.why && isNew(id, up.to)) out.push(`<b>Alla prossima partita arriva una cosa nuova${news(up.to)}.</b> ${l.say && l.say[up.to] ? 'State vicini. Prima di giocare: ' + l.say[up.to] : 'State vicini e non ditegli che è nuovo.'}`);
      else if (ch && ch.how === 'su' && isNew(id, g.level) && runOf(id).length < 2) out.push(`È arrivata una cosa nuova${news(g.level)}. All'inizio può sbagliare di più: è normale.`);
      if (ch && ch.how === 'giù' && same(ch.to, g.level) && gapDays(ch.day, t) <= 2) out.push('Il gioco è tornato da solo un passo più facile. È normale: non ditelo a lui.');
      if ((g.downDays || []).filter(d => gapDays(d, t) < 7).length >= 2) out.push('Due passi indietro in una settimana: parlatene con chi lo segue.');
      if (signalsOf(id).some(s => dayOf(s) === t || dayOf(s) === lastPlayDay())) out.push('L\'ultima volta è stata faticosa: al prossimo giorno di gioco nessuna regola nuova. Ci pensa il gioco.');
      return out;
    },
    _run: runOf, _earned: earned
  };
})();
