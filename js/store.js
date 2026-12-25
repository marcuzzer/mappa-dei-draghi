/* Salvataggio dei progressi, solo sul dispositivo (localStorage).
   Nessun dato esce dall'iPad, se non lo manda l'adulto dall'area genitori. Se il browser non permette il salvataggio,
   il gioco funziona lo stesso e i progressi durano fino alla chiusura. */
(function () {
  const KEY = 'mappa-dei-draghi.v1';
  /* modalità debug dell'adulto (dal 25/12/2026): fa vedere la prossima cosa che vedrà chi gioca, con i dati più recenti
     che ci sono. All'accensione copia i dati (source, più sotto) e si mette sul giorno giusto (sceneOf): oggi, se ci sono
     ancora partite, altrimenti domani mattina. Poi tutto quello che succede resta nella copia e i profili veri non cambiano.
     In più ci sono i comandi per simulare (il giorno dopo, gemme in più, scene pronte). Dura qualche ora e poi si chiude
     da sola, così il bambino non ci gioca per sbaglio. */
  const TEST_KEY = 'mappa-dei-draghi.prova';
  const MODE_KEY = 'mappa-dei-draghi.prova-fino';
  const SHIFT_KEY = 'mappa-dei-draghi.prova-giorni';   // giorni simulati in avanti
  const INFO_KEY = 'mappa-dei-draghi.prova-info';      // da dove vengono i dati della copia
  const FILE_KEY = 'mappa-dei-draghi.prova-file';      // il file "Manda i dati" scelto a mano dove non ci sono partite vere
  const TEST_HOURS = 3;
  /* sul computer dell'adulto un piccolo server locale (fuori dal sito) passa alla pagina l'ultimo file "Manda i dati":
     { file, dati, uguale }. Lì il debug è sempre acceso e riparte dai dati a ogni apertura. Sul sito non c'è mai. */
  const LOCAL = window.DatiRecenti && typeof window.DatiRecenti === 'object' ? window.DatiRecenti : null;
  /* due giocatori: 'verde' (il cucciolo, i dati di sempre) e 'lilla' (la draghina), ognuno con il suo salvataggio.
     La casa ricorda se la draghina è attiva e chi sta giocando. */
  const HOME_KEY = 'mappa-dei-draghi.casa';
  const PROFILES = ['verde', 'lilla'];
  let memory = null;
  let test = false;   // si ricontrolla solo aprendo la mappa, mai a metà partita
  let profile = 'verde';
  let dayShift = 0;

  function blank() {
    return { gems: 0, games: {} };
  }

  function home() {
    try { const h = JSON.parse(localStorage.getItem(HOME_KEY)); return h && typeof h === 'object' ? h : {}; } catch (e) { return {}; }
  }
  function setHome(patch) {
    try { localStorage.setItem(HOME_KEY, JSON.stringify(Object.assign(home(), patch))); } catch (e) { /* va bene così */ }
  }
  const twoOn = () => (!LOCAL && !!home().lilla) || (test && !!home().dueProva);
  const keyFor = (p, t) => (t ? TEST_KEY : KEY) + (p === 'lilla' ? '.lilla' : '');
  function pickProfile() {
    const h = home(), want = test ? h.chiProva : h.chi;
    const p = twoOn() && PROFILES.includes(want) ? want : 'verde';
    if (p !== profile) { profile = p; memory = null; }
  }

  function testUntil() {
    try { const t = +localStorage.getItem(MODE_KEY); return t > Date.now() ? t : 0; } catch (e) { return 0; }
  }

  function refreshMode() {
    const t = !!LOCAL || !!testUntil();
    if (t !== test) { test = t; memory = null; }
    try { dayShift = test ? (+localStorage.getItem(SHIFT_KEY) || 0) : 0; } catch (e) { dayShift = 0; }
    pickProfile();
    return test;
  }

  function load() {
    if (memory) return memory;
    try {
      const raw = localStorage.getItem(keyFor(profile, test));
      memory = raw ? JSON.parse(raw) : blank();
    } catch (e) {
      memory = blank();
    }
    if (!memory.games) memory.games = {};
    if (typeof memory.gems !== 'number') memory.gems = 0;
    return memory;
  }

  function save() {
    try { localStorage.setItem(keyFor(profile, test), JSON.stringify(memory)); } catch (e) { /* va bene così */ }
  }

  refreshMode();

  function game(id, defaults) {
    const s = load();
    if (!s.games[id]) {
      // il livello di partenza può dipendere dal profilo (la draghina comincia da P0)
      const def = window.Games && Games.get(id);
      const level = def && def.startLevel ? def.startLevel(profile) : 1;
      s.games[id] = Object.assign({ level, auto: true, sessions: [] }, defaults || {});
    }
    return s.games[id];
  }

  /* la tana: le gemme del forziere diventano oggetti del mito. Dal 18/12/2026 ogni oggetto
     ha 5 pezzi da 10 gemme (50 in tutto); gli oggetti fatti prima (10 gemme) restano come sono.
     Sul coperchio restano sempre almeno 24 gemme. */
  const TANA_MIN = 34, PREP_MIN = 15;
  function tanaOf(s) {
    if (!s.tana || typeof s.tana !== 'object') s.tana = {};
    const t = s.tana;
    if (!Array.isArray(t.objects)) t.objects = [];
    if (!Array.isArray(t.seenDays)) t.seenDays = [];
    if (!Array.isArray(t.visits)) t.visits = [];
    if (t.current && (typeof t.current !== 'object' || !Array.isArray(t.current.pieces))) t.current = null;
    return t;
  }
  // gemme già nella tana: 10 per oggetto vecchio, 10 per pezzo
  const usedOf = t => t.objects.reduce((a, o) => a + (o.v === 2 ? 50 : 10), 0) + 10 * (t.current ? t.current.pieces.length : 0);
  const chestOf = s => Math.max(0, s.gems - usedOf(tanaOf(s)));
  // il prossimo oggetto della serie (dopo l'ottavo si ricomincia con un metallo nuovo)
  const newCurrent = t => ({ type: t.objects.length % 8, round: Math.floor(t.objects.length / 8), pieces: [], start: new Date().toISOString() });
  const piecesOf = t => (t.current ? t.current.pieces.length : 0);
  const fits = n => Math.max(0, Math.floor((n - 24) / 10));   // pezzi possibili lasciando 24 gemme
  const PER_EVENING = 3;   // al massimo 3 pezzi a scena (20/12): la chiusura resta breve

  const okColors = c => Array.isArray(c) && c.length === 10 && c.every(x => /^#[0-9A-Fa-f]{6}$/.test(x));
  const str40 = x => (typeof x === 'string' ? x.slice(0, 40) : '');
  function cleanPieces(list, max) {
    if (!Array.isArray(list) || list.length > max) return null;
    const out = list.map(p => (p && okColors(p.colors) ? { colors: p.colors.slice(), date: str40(p.date) } : null));
    return out.every(Boolean) ? out : null;
  }
  // oggetto (o pezzi in corso, partial) letto da un file: null se non va bene
  function cleanObject(o, partial) {
    if (!o || typeof o !== 'object') return null;
    const type = +o.type, round = +o.round;
    if (!Number.isInteger(type) || type < 0 || type > 7 || !Number.isInteger(round) || round < 0 || round > 99) return null;
    if (partial) {
      const pieces = cleanPieces(o.pieces, 4);
      return pieces ? { type, round, pieces, start: str40(o.start) } : null;
    }
    if (o.v === 2) {
      const pieces = cleanPieces(o.pieces, 5);
      return pieces && pieces.length === 5 ? { v: 2, type, round, pieces, start: str40(o.start), date: str40(o.date) } : null;
    }
    if (!okColors(o.colors)) return null;
    return { type, round, colors: o.colors.slice(), date: str40(o.date) };
  }

  // data di oggi sul dispositivo, per il limite di partite al giorno
  function today() {
    const d = new Date(Date.now() + dayShift * 86400000);   // in debug si può simulare un giorno dopo
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  const whenOf = iso => new Date(iso).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const localDay = iso => { const d = new Date(iso); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  // toglie la torcia di una partita finita oggi (quando passa all'altro profilo o non conta)
  function torchBack(s, sess, landId) {
    if (!sess.completed || localDay(sess.date) !== today() || !s.day || s.day.date !== today()) return;
    s.day.done = Math.max(0, s.day.done - 1);
    if (landId && s.day.lands) s.day.lands[landId] = Math.max(0, (s.day.lands[landId] || 0) - 1);
  }

  /* dati di un profilo senza cambiare chi gioca (per la schermata di scelta e l'area genitori) */
  function peek(p) {
    if (p === profile) return load();
    try { const raw = localStorage.getItem(keyFor(p, test)); const d = raw ? JSON.parse(raw) : null; return d && typeof d === 'object' ? d : blank(); } catch (e) { return blank(); }
  }
  /* torce di oggi: lui 3; lei 1 al giorno la prima settimana, poi 2 (se l'adulto non ha scelto un numero) */
  const daysSince = iso => Math.floor((new Date(today()) - new Date(iso)) / 86400000);
  const limitOf = (d, p) => {
    if (d.dayLimit !== undefined) return d.dayLimit;
    if (p === 'lilla') return d.firstDay && daysSince(d.firstDay) >= 7 ? 2 : 1;
    return 3;
  };
  const doneOf = d => (d.day && d.day.date === today() ? d.day.done : 0);
  // giornata chiusa dall'adulto ("Buonanotte" nell'area genitori) prima di finire le torce
  const closedOf = d => !!(d.day && d.day.date === today() && d.day.closed);
  const nightOf = (d, p) => { const lim = limitOf(d, p); return (lim > 0 && doneOf(d) >= lim) || closedOf(d); };

  /* ---- debug: da quali dati si parte ---- */
  function okProfile(d) {
    if (!d || typeof d !== 'object' || Array.isArray(d) || !Number.isInteger(d.gems) || d.gems < 0) return false;
    const g = d.games;
    if (!g || typeof g !== 'object' || Array.isArray(g)) return false;
    return Object.values(g).every(x => x && typeof x === 'object' && Array.isArray(x.sessions) &&
      x.sessions.every(s => s && typeof s === 'object' && typeof s.date === 'string' && !isNaN(new Date(s.date))));
  }
  const played = d => !!d && (d.gems > 0 || Object.values(d.games || {}).some(g => g && g.sessions && g.sessions.length > 0));
  // la partita più recente (data ISO) di tutti e due i profili
  const lastGame = list => list.reduce((m, d) => Object.values((d && d.games) || {}).reduce((n, g) =>
    ((g && g.sessions) || []).reduce((x, s) => (s.date > x ? s.date : x), n), m), '');
  /* un file "Manda i dati" (testo o già letto): { verde, lilla, two, last } oppure null se non va bene o è vuoto */
  function readData(x) {
    let d = x;
    if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { return null; } }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
    const verde = d.formato === 2 ? d.verde : d, lilla = d.formato === 2 && d.lilla ? d.lilla : null;
    if (!okProfile(verde) || (lilla && !okProfile(lilla)) || (!played(verde) && !played(lilla))) return null;
    return { verde, lilla, two: !!lilla, last: lastGame([verde, lilla]) };
  }
  const stored = k => { try { const d = JSON.parse(localStorage.getItem(k)); return d && typeof d === 'object' ? d : null; } catch (e) { return null; } };
  /* i dati più recenti che ci sono: il file passato dal computer ('mac'), le partite vere di questo dispositivo ('qui'),
     il file scelto a mano ('file'; sul computer vince quello con la partita più recente). null: non ci sono dati, e
     l'area genitori lo dice */
  function source() {
    const f = stored(FILE_KEY), r = f && readData(f.dati), hand = r ? Object.assign(r, { from: 'file', file: str40(f.file) }) : null;
    if (LOCAL) {
      const m = readData(LOCAL.dati);
      return m && !(hand && hand.last > m.last) ? Object.assign(m, { from: 'mac', file: str40(LOCAL.file) }) : hand;
    }
    const verde = stored(keyFor('verde', false)), lilla = stored(keyFor('lilla', false));
    if (played(verde) || played(lilla)) return { verde, lilla, two: !!home().lilla, last: lastGame([verde, lilla]), from: 'qui' };
    return hand;
  }
  const copyOf = d => JSON.parse(JSON.stringify(d));
  function setShift(n) {
    dayShift = n;
    try { localStorage.setItem(SHIFT_KEY, String(n)); } catch (e) { /* va bene così */ }
  }
  /* il prossimo scenario di un giocatore: il giorno dell'ultima partita (mai prima di oggi) se restano partite, se no
     la mattina dopo. evening: quel giorno la sera della tana è ancora da vedere */
  function sceneOf(p) {
    const d = peek(p), was = dayShift;
    dayShift = 0;
    const last = d.day && d.day.date, n = last > today() ? Math.round((new Date(last) - new Date(today())) / 86400000) : 0;
    dayShift = n;
    const night = nightOf(d, p), evening = night && window.Store.eveningOpen(p);
    dayShift = was;
    return { shift: night ? n + 1 : n, evening, eveningShift: n };
  }

  window.Store = {
    get: load,
    /* ---- due giocatori ---- */
    profile() { return profile; },
    twoPlayers: twoOn,
    lillaOn() { return !!home().lilla; },
    setLillaOn(on) {
      setHome({ lilla: !!on });
      if (!on && !test) { setHome({ chi: 'verde' }); }
      pickProfile();
    },
    setProfile(p) {
      if (!PROFILES.includes(p) || (p === 'lilla' && !twoOn())) return false;
      setHome(test ? { chiProva: p } : { chi: p });
      pickProfile();
      return true;
    },
    /* partite fatte oggi e limite di un profilo, senza cambiarlo */
    dayOf(p) {
      const d = peek(p), limit = limitOf(d, p), done = doneOf(d);
      return { limit, done, night: nightOf(d, p) };
    },
    gemsOf(p) { return peek(p).gems || 0; },
    /* la sera della tana è ancora da fare? (torce spente, scena della sera non vista). Per la casetta, senza cambiare chi gioca */
    eveningOpen(p) {
      if (p !== 'verde') return false;
      const d = peek(p), t = d.tana && typeof d.tana === 'object' ? d.tana : {};
      if (!nightOf(d, p)) return false;
      return t.firstSeen ? t.eveningDate !== today() : (t.prepUntil || 0) > Date.now();
    },
    /* area genitori: una partita giocata sul profilo sbagliato passa all'altro, con la sua torcia e le sue gemme.
       Le gemme non si tolgono a nessuno. */
    moveSession(gameId, date, landId) {
      const to = profile === 'lilla' ? 'verde' : 'lilla';
      const s = load(), g = s.games[gameId];
      const i = g ? g.sessions.findIndex(x => x.date === date) : -1;
      if (i < 0) return false;
      const [sess] = g.sessions.splice(i, 1);
      torchBack(s, sess, landId);
      const od = peek(to);
      if (!od.games || typeof od.games !== 'object') od.games = {};
      if (!od.games[gameId]) {
        const def = window.Games && Games.get(gameId);
        od.games[gameId] = { level: def && def.startLevel ? def.startLevel(to) : 1, auto: true, sessions: [] };
      }
      sess.moved = profile;
      od.games[gameId].sessions.push(sess);
      od.games[gameId].sessions.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
      od.gems = (od.gems || 0) + (sess.gems || 0);
      if (sess.completed && localDay(sess.date) === today()) {
        if (!od.day || od.day.date !== today()) od.day = { date: today(), done: 0, lands: {} };
        od.day.done++;
        if (landId) od.day.lands[landId] = (od.day.lands[landId] || 0) + 1;
        if (!od.firstDay) od.firstDay = today();
      }
      try { localStorage.setItem(keyFor(to, test), JSON.stringify(od)); } catch (e) { /* va bene così */ }
      save();
      return true;
    },
    /* la partita non conta: la torcia torna accesa (il livello, se è cambiato, lo rimette l'adulto) */
    ignoreSession(gameId, date, landId) {
      const s = load(), g = s.games[gameId];
      const sess = g && g.sessions.find(x => x.date === date);
      if (!sess || sess.ignored) return false;
      sess.ignored = true;
      torchBack(s, sess, landId);
      save();
      return true;
    },
    /* area genitori: una nota dell'adulto su una partita (es. "sembrava apposta?") */
    noteSession(gameId, date, field, value) {
      const s = load(), g = s.games[gameId];
      const sess = g && g.sessions.find(x => x.date === date);
      if (!sess) return false;
      if (value === undefined || value === null) delete sess[field]; else sess[field] = value;
      save();
      return true;
    },
    /* modalità debug */
    isTest() { return test; },
    testUntil,
    refreshMode,
    /* ci sono dati da cui far partire il debug? (se no partirebbe da zero, come un bambino nuovo) */
    hasDebugData() { return !!source(); },
    /* accende il debug (o lo ricomincia): copia i dati più recenti e va al prossimo scenario di chi gioca.
       player: 'verde' o 'lilla' (se manca, chi si stava guardando);
       keep: restano le scelte fatte in debug su frasi e introduzioni (per i bottoni "Prova") */
    startTest(opts) {
      const o = opts || {}, src = source(), kept = {};
      const who = o.player || (test || !home().lilla ? profile : home().chi) || 'verde';
      const two = !!(src && src.two) || !!(o.keep && test && home().dueProva);
      if (o.keep && test) PROFILES.forEach(p => {
        const d = peek(p); kept[p] = {};
        ['adultTips', 'adultTipsPick', 'showIntro'].forEach(k => { if (d[k] !== undefined) kept[p][k] = d[k]; });
      });
      try {
        PROFILES.forEach(p => localStorage.setItem(keyFor(p, true), JSON.stringify(Object.assign(blank(), src && src[p], kept[p]))));
        localStorage.setItem(SHIFT_KEY, '0');
        localStorage.setItem(INFO_KEY, JSON.stringify(src ? { from: src.from, file: src.file, last: src.last } : { from: 'zero' }));
        localStorage.setItem(MODE_KEY, String(Date.now() + TEST_HOURS * 3600 * 1000));
      } catch (e) { return false; }
      setHome({ chiProva: who, dueProva: two });
      memory = null;
      refreshMode();
      if (test) setShift(sceneOf(profile).shift);
      return test;
    },
    /* il file "Manda i dati" scelto a mano, dove non ci sono partite vere: resta solo su questo dispositivo */
    setDebugFile(name, text) {
      const r = readData(text);
      if (!r) return false;
      try { localStorage.setItem(FILE_KEY, JSON.stringify({ file: str40(name), dati: JSON.parse(text) })); } catch (e) { return false; }
      return true;
    },
    /* cambia il giocatore che si guarda in debug: si va al suo prossimo scenario (le prove già fatte restano) */
    debugPlayer(p) {
      if (!test || !window.Store.setProfile(p)) return false;
      setShift(sceneOf(profile).shift);
      return true;
    },
    /* cosa si sta guardando. from: 'mac', 'qui', 'file', 'zero' (undefined: copia fatta da una versione vecchia);
       last: ultima partita nei dati; same: false se qui ci sono modifiche non ancora pubblicate; evening: si può vedere prima la sera */
    debugInfo() {
      if (!test) return null;
      const i = stored(INFO_KEY) || {}, sc = sceneOf(profile);
      return { always: !!LOCAL, from: i.from, file: i.file, last: i.last || null, same: LOCAL ? LOCAL.uguale : undefined,
        days: dayShift, next: dayShift === sc.shift, evening: sc.evening && dayShift !== sc.eveningShift };
    },
    /* la riga sulla fascia arancione */
    debugLabel(house) {
      if (!test) return '';
      const i = stored(INFO_KEY) || {}, d = new Date(today() + 'T12:00:00');
      const who = house || !twoOn() ? '' : profile === 'lilla' ? 'draghina · ' : 'cucciolo · ';
      const day = d.toLocaleDateString('it-IT', { weekday: 'short', day: '2-digit', month: '2-digit' });
      return `DEBUG · ${who}${day}${i.from === 'zero' ? ' · NESSUN DATO, parte da zero' : i.last ? ' · dati fino al ' + whenOf(i.last) : ''}`;
    },
    /* debug: il giorno dopo, di mattina (torce di nuovo accese; la tana si accorge da sola del giorno nuovo) */
    debugNextDay() { if (test) setShift(dayShift + 1); },
    /* debug: la sera del giorno appena finito, con la scena della tana ancora da vedere */
    debugEvening() { if (test) setShift(sceneOf(profile).eveningShift); },
    debugDays() { return test ? dayShift : 0; },
    /* debug: la casetta con i due draghi anche se la draghina non è attiva */
    debugTwo(on) { if (test) { setHome({ dueProva: !!on }); pickProfile(); } },
    /* le introduzioni della prima partita (veglie guidate, aiuti) ci sono come per il bambino;
       in debug l'adulto può spegnerle per giocare subito al livello scelto */
    skipIntro() { return test && load().showIntro === false; },
    setShowIntro(on) { load().showIntro = !!on; save(); },
    stopTest() {
      if (LOCAL) return;   // sul computer dell'adulto il debug è sempre acceso: dietro non c'è nessun profilo vero
      try { localStorage.removeItem(MODE_KEY); } catch (e) { /* va bene così */ }
      refreshMode();
    },
    save,
    game,
    today,
    addGems(n) { load().gems += n; save(); },
    /* partite al giorno: un limite unico per tutta la mappa (0 = senza limite) */
    dayLimit() { return limitOf(load(), profile); },
    setDayLimit(n) { load().dayLimit = n; save(); },
    /* frasi per l'adulto sullo schermo dei giochi (accese finché l'adulto non le spegne) */
    tipsOn() { return load().adultTips !== false; },
    setTipsOn(on) { load().adultTips = !!on; save(); },
    /* le stesse frasi una per una. Ogni gioco dice quali sono accese all'inizio (def: false = spenta finché l'adulto
       non la accende); quello che l'adulto sceglie qui vale per sempre (adultTipsPick: { gioco: { frase: sì/no } }) */
    tipOn(gameId, key, def) {
      const p = load().adultTipsPick, v = p && p[gameId] ? p[gameId][key] : undefined;
      return typeof v === 'boolean' ? v : def !== false;
    },
    setTipOn(gameId, key, on) {
      const s = load(), p = s.adultTipsPick || {};
      (p[gameId] = p[gameId] || {})[key] = !!on;
      s.adultTipsPick = p;
      save();
    },
    /* frasi spente di un gioco (tips: [{ key, def }]), per i dati di ogni partita */
    tipsOffOf(gameId, tips) { return (tips || []).filter(t => !this.tipOn(gameId, t.key, t.def)).map(t => t.key); },
    /* debug: la scelta delle frasi fatta qui (generale e una per una) passa al profilo vero dello stesso drago.
       Cambia solo queste due impostazioni: partite, gemme e frasi già viste restano quelle vere.
       Se i dati vengono da un file il profilo vero non è qui: non si può. */
    canExportTips() { const f = (stored(INFO_KEY) || {}).from; return test && !LOCAL && (f === 'qui' || f === undefined); },
    exportTips() {
      if (!window.Store.canExportTips()) return false;
      const k = keyFor(profile, false);
      let real;
      try { real = JSON.parse(localStorage.getItem(k)); } catch (e) { real = null; }
      if (!real || typeof real !== 'object') return false;
      const s = load();
      real.adultTips = s.adultTips !== false;
      if (s.adultTipsPick && Object.keys(s.adultTipsPick).length) real.adultTipsPick = JSON.parse(JSON.stringify(s.adultTipsPick));
      else delete real.adultTipsPick;
      try { localStorage.setItem(k, JSON.stringify(real)); } catch (e) { return false; }
      return true;
    },
    /* l'adulto chiude la giornata: le torce rimaste si spengono, scende la notte e parte la sera della tana */
    dayClosed() { return closedOf(load()); },
    closeDay() {
      const s = load(), t = today();
      if (!s.day || s.day.date !== t) s.day = { date: t, done: 0, lands: {} };
      s.day.closed = true;
      save();
    },
    /* partite finite oggi: in tutto, oppure in una terra */
    playedToday(landId) {
      const d = load().day;
      if (!d || d.date !== today()) return 0;
      return landId ? ((d.lands || {})[landId] || 0) : d.done;
    },
    countPlayed(landId) {
      const s = load(), t = today();
      if (!s.day || s.day.date !== t) s.day = { date: t, done: 0, lands: {} };
      if (!s.firstDay) s.firstDay = t;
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
    /* giorno di gioco di una partita (AAAA-MM-GG): quello salvato, o quello della data */
    sessionDay(sess) { return sess.day || localDay(sess.date); },
    /* terre con la regola di apertura: "Rimanda di un giorno" e scena della nebbia che si alza */
    openDelay(landId) { return (load().openDelay || {})[landId] || null; },
    setOpenDelay(landId, day) {
      const s = load();
      s.openDelay = Object.assign({}, s.openDelay);
      if (day) s.openDelay[landId] = day; else delete s.openDelay[landId];
      save();
    },
    revealPending(landId) { return (load().reveal || {})[landId] === 'pending'; },
    setReveal(landId, v) {
      const s = load();
      s.reveal = Object.assign({}, s.reveal, { [landId]: v });
      save();
    },
    /* debug: oggi senza partite (torce tutte accese), per i bottoni "Prova" */
    debugFreshDay() { if (!test) return; load().day = null; save(); },
    /* debug: la terra torna nella nebbia e si apre subito con la scena, al ritorno sulla mappa */
    debugReveal(landId) {
      if (!test) return;
      const s = load();
      s.day = null;
      s.opened = Object.assign({}, s.opened, { [landId]: true });
      s.reveal = Object.assign({}, s.reveal, { [landId]: 'pending' });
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
      if (!session.day) session.day = today();   // il giorno di gioco (in debug quello simulato)
      g.sessions.push(session);
      if (g.sessions.length > 300) g.sessions.splice(0, g.sessions.length - 300);
      save();
    },
    /* con due giocatori il file contiene tutti e due i profili */
    exportJSON() {
      if (!twoOn() && !test) return JSON.stringify(load(), null, 2);
      return JSON.stringify({ formato: 2, verde: peek('verde'), lilla: peek('lilla') }, null, 2);
    },
    /* ---- tana ---- */
    tana() { return tanaOf(load()); },
    chestGems() { return chestOf(load()); },
    tanaMin: TANA_MIN,
    tanaFirstDone() { return !!tanaOf(load()).firstSeen; },
    tanaPrepared() { return (tanaOf(load()).prepUntil || 0) > Date.now(); },
    tanaPrepare() { tanaOf(load()).prepUntil = Date.now() + PREP_MIN * 60000; save(); },
    /* dal 20/12 la scena è la sera, a torce spente: il cucciolo raccoglie le gemme a decine, anche quelle di oggi,
       finché sul coperchio ne restano 24 (sul prato meno di 10), al massimo 3 pezzi; il quinto sempre da solo.
       ready: i pezzi che si possono ancora fare oggi (si azzera a ogni giorno nuovo, alla prima apertura).
       Se ieri la sera non è stata vista e ci sono pezzi da fare, stamattina si vede prima della prima partita. */
    tanaDaily() {
      if (profile !== 'verde') return;   // per ora la tana è solo del cucciolo
      const s = load(), t = tanaOf(s), d = today();
      if (t.readyDate === d) return;
      const missed = !!(t.firstSeen && t.readyDate && t.eveningDate !== t.readyDate && fits(chestOf(s)) > 0);
      t.readyDate = d;
      t.ready = t.firstSeen ? PER_EVENING : 0;
      t.carry = missed ? d : null;
      save();
    },
    /* cosa succede toccando il forziere adesso: null (solo un tintinnio) oppure la scena.
       La sera (torce spente) c'è sempre una scena, finché non è stata vista: i pezzi pronti, oppure solo la buonanotte.
       evening: la scena finisce con papà e cucciolo che si addormentano. */
    tanaPending() {
      if (profile !== 'verde') return null;
      window.Store.tanaDaily();   // i pezzi pronti di oggi, se non sono ancora contati
      const s = load(), t = tanaOf(s), n = chestOf(s), d = today();
      const night = nightOf(s, profile);
      if (!t.firstSeen) {
        if (!((t.prepUntil || 0) > Date.now())) return null;
        if (piecesOf(t)) return { kind: 'first', count: 1, replay: true, evening: night };   // la prima volta era stata interrotta
        return n >= TANA_MIN ? { kind: 'first', count: 1, evening: night } : null;
      }
      const morning = !night && t.carry === d && doneOf(s) === 0;   // la sera di ieri saltata
      if (night && t.eveningDate === d) return null;                 // la sera è già fatta: non si riapre
      if (!night && !morning) return null;
      let c = Math.min(t.readyDate === d ? (t.ready || 0) : PER_EVENING, PER_EVENING, fits(n));
      const have = piecesOf(t);
      // il quinto pezzo arriva sempre da solo: prima ci si ferma al quarto, il traguardo è la scena dopo
      if (c > 0) c = have >= 4 ? 1 : Math.min(c, 4 - have);
      if (c <= 0) return night ? { kind: 'goodnight', count: 0, evening: true } : null;
      const finale = have >= 4, intro = !t.current;
      // il primo pezzo di un oggetto nuovo e il primo giorno della regola nuova hanno sempre la scena normale
      const kind = finale ? 'finale' : (intro || have === 0 || t.seenDays.length < 3) ? 'normal' : 'short';
      return { kind, count: c, finale, intro, evening: night };
    },
    /* salva i pezzi nuovi prima dell'animazione. colorLists: un elenco di 10 colori per pezzo.
       Restituisce cosa mostrare: l'oggetto in costruzione, i pezzi nuovi, se è finito. */
    tanaTake(colorLists) {
      const s = load(), t = tanaOf(s), now = new Date().toISOString();
      const intro = !t.current;
      if (!t.current) t.current = newCurrent(t);
      const cur = t.current, from = cur.pieces.length;
      colorLists.slice(0, 5 - from).forEach(colors => cur.pieces.push({ colors: colors.slice(0, 10), date: now }));
      const made = { obj: { type: cur.type, round: cur.round, pieces: cur.pieces.map(p => p.colors) }, from, to: cur.pieces.length,
        finale: false, intro: intro && !!t.firstSeen, colors: colorLists.slice(0, 5 - from) };
      if (cur.pieces.length >= 5) {
        t.objects.push({ v: 2, type: cur.type, round: cur.round, pieces: cur.pieces, start: cur.start, date: now });
        t.current = newCurrent(t);
        made.finale = true;
        made.next = { type: t.current.type, round: t.current.round, pieces: [] };
      }
      if (made.finale) t.ready = 0;   // il traguardo chiude la giornata della tana: le gemme in più aspettano la sera dopo
      t.ready = Math.max(0, (t.ready || 0) - made.colors.length);
      if (!t.firstSeen) t.ready = 0;
      t.lastScene = now;
      save();
      return made;
    },
    /* la prima volta interrotta: si rifà la scena del primo pezzo, senza prendere altre gemme */
    tanaReplayFirst() {
      const t = tanaOf(load()), cur = t.current;
      if (!cur || !cur.pieces.length) return null;
      return { obj: { type: cur.type, round: cur.round, pieces: [cur.pieces[0].colors] }, from: 0, to: 1, finale: false, intro: false, colors: [cur.pieces[0].colors] };
    },
    /* la scena è arrivata alla fine: giorno visto (di sera chiude la giornata della tana) */
    tanaSeen() {
      const s = load(), t = tanaOf(s), d = today();
      if (!t.firstSeen) { t.firstSeen = new Date().toISOString(); t.prepUntil = 0; t.ready = 0; t.readyDate = d; }
      if (!t.seenDays.includes(d)) t.seenDays.push(d);
      t.lastScene = new Date().toISOString();
      if (nightOf(s, profile)) t.eveningDate = d; else t.carry = null;
      save();
    },
    /* la sera senza pezzi: solo la buonanotte */
    tanaGoodnight() {
      const t = tanaOf(load());
      t.eveningDate = today();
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
    /* debug: l'oggetto in costruzione arriva a 4 pezzi (con le gemme che servono), per provare il traguardo */
    tanaDebugFour() {
      const s = load(), t = tanaOf(s);
      if (!t.current) t.current = newCurrent(t);
      const C = ['#4FB6E8', '#E8508A', '#5FCB7A', '#B07BE8', '#F2B632'];
      while (t.current.pieces.length < 4) {
        const k = t.current.pieces.length;
        t.current.pieces.push({ colors: Array.from({ length: 10 }, (_, i) => C[(i + k) % 5]), date: new Date().toISOString() });
        s.gems += 10;
      }
      t.readyDate = null;
      save();
    },
    /* debug, per le novità: prepara la tana del cucciolo di debug per vedere subito una scena.
       'primo-pezzo': lira vecchia appesa e gemme per un pezzo dei sandali; 'traguardo': l'oggetto vero del bambino a 4 pezzi (o i sandali) e gemme per il quinto;
       'prima-volta': tana vuota e gemme per la prima scena; 'prossimo': gemme e tana del profilo vero del cucciolo,
       con le gemme che mancano (se mancano) per vedere subito la sua prossima scena.
       Le torce di oggi sono già spente (la scena dei pezzi è la sera); per la prima volta tornano accese.
       Restituisce le gemme aggiunte, o -1 se non si può. */
    debugTana(kind) {
      if (!test || profile !== 'verde') return -1;
      const s = load(), now = new Date().toISOString();
      let added = 0;
      s.day = kind === 'prima-volta' ? null : { date: today(), done: Math.max(1, limitOf(s, profile)), lands: {}, closed: limitOf(s, profile) <= 0 };
      const C = ['#4FB6E8', '#E8508A', '#5FCB7A', '#B07BE8', '#F2B632'];
      const cols = k => Array.from({ length: 10 }, (_, i) => C[(i + k) % 5]);
      const lira = { type: 0, round: 0, colors: cols(0), date: now };
      const seen = ['prova-1', 'prova-2', 'prova-3'];
      if (kind === 'primo-pezzo') {
        s.tana = { objects: [lira], current: null, seenDays: seen, visits: [], firstSeen: now, readyDate: null };
        s.gems = 10 + TANA_MIN;
      } else if (kind === 'traguardo') {
        // l'oggetto vero del bambino (se ne ha uno sul banco) portato a 4 pezzi; altrimenti i sandali
        const src = source(), real = src && src.verde ? copyOf(src.verde) : null;
        const rt = real && real.tana && typeof real.tana === 'object' ? JSON.parse(JSON.stringify(real.tana)) : null;
        if (rt && rt.current && Array.isArray(rt.current.pieces)) {
          const ps = rt.current.pieces.slice(0, 4);
          while (ps.length < 4) ps.push({ colors: cols(ps.length + 1), date: now });
          rt.current.pieces = ps;
          s.tana = Object.assign(rt, { seenDays: rt.seenDays && rt.seenDays.length ? rt.seenDays : seen, firstSeen: rt.firstSeen || now,
            readyDate: null, eveningDate: null, carry: null, prepUntil: 0 });
          s.gems = 0;
          s.gems = usedOf(tanaOf(s)) + TANA_MIN;   // sul prato le gemme per il quinto pezzo
        } else {
          const pieces = [0, 1, 2, 3].map(k => ({ colors: cols(k + 1), date: now }));
          s.tana = { objects: [lira], current: { type: 1, round: 0, pieces, start: now }, seenDays: seen, visits: [], firstSeen: now, readyDate: null };
          s.gems = 10 + 40 + TANA_MIN;
        }
      } else if (kind === 'prima-volta') {
        s.tana = { objects: [], current: null, seenDays: [], visits: [], prepUntil: Date.now() + PREP_MIN * 60000 };
        s.gems = TANA_MIN;
      } else if (kind === 'buonanotte') {
        s.tana = { objects: [lira], current: null, seenDays: seen, visits: [], firstSeen: now, readyDate: null };
        s.gems = 10 + TANA_MIN - 5;
      } else if (kind === 'prossimo') {
        const src = source(), real = src && src.verde ? copyOf(src.verde) : blank();
        s.gems = Number.isInteger(real.gems) ? real.gems : 0;
        s.tana = real.tana && typeof real.tana === 'object' ? JSON.parse(JSON.stringify(real.tana)) : {};
        const t = tanaOf(s);
        t.readyDate = null; t.eveningDate = null; t.carry = null;   // la sera di oggi si può vedere
        const need = t.firstSeen || !piecesOf(t) ? Math.max(0, TANA_MIN - chestOf(s)) : 0;
        s.gems += need; added = need;
        if (!t.firstSeen) t.prepUntil = Date.now() + PREP_MIN * 60000;   // la prima volta: già preparata
      } else return -1;
      save();
      return added;
    },
    /* area genitori: perché toccando il forziere adesso parte (o non parte) una scena */
    tanaWhy() {
      if (profile !== 'verde') return 'La tana per ora è solo del cucciolo.';
      window.Store.tanaDaily();   // i pezzi pronti di oggi si contano come alla prima apertura della mappa
      const s = load(), t = tanaOf(s), n = chestOf(s), d = today();
      const night = nightOf(s, profile);
      const p = window.Store.tanaPending();
      if (p && p.kind === 'goodnight') return 'Torce spente: sul forziere c\'è il fiocco. Oggi non ci sono pezzi pronti: toccandolo, papà e cucciolo vanno a dormire (3 secondi).';
      if (p && p.kind === 'finale') return `${night ? 'Stasera' : 'Stamattina'} c'è il traguardo: toccando il forziere il cucciolo finisce l'oggetto${night ? ', poi papà e cucciolo si addormentano' : ''}. Se potete, state accanto al bambino.`;
      if (p) return `Toccando il forziere parte la scena ${p.kind === 'first' ? 'della prima volta' : p.kind === 'short' ? 'breve' : 'normale'} (${p.count === 1 ? '1 pezzo' : p.count + ' pezzi'})${p.evening ? ', poi papà e cucciolo si addormentano' : p.kind === 'first' ? '' : ': è la scena di ieri sera, che non avevate visto; dopo la prima partita non c\'è più'}.`;
      if (!t.firstSeen) return n >= TANA_MIN || piecesOf(t) ? 'Niente scena: la prima volta va preparata dall\'adulto, con "Prepara la prima volta nella tana".'
        : `Niente scena: per la prima volta servono ${TANA_MIN} gemme nel forziere, ne mancano ${TANA_MIN - n}.`;
      if (night) return 'La sera della tana è già fatta: fino a domani niente scene. Toccando la casetta si può entrare nella tana di notte.';
      const have = piecesOf(t);
      let ready = Math.min(t.readyDate === d ? (t.ready || 0) : PER_EVENING, PER_EVENING, fits(n));
      if (ready > 0) ready = have >= 4 ? 1 : Math.min(ready, 4 - have);
      const lawn = Math.max(0, n - 24);
      if (ready > 0) return `Con le gemme di adesso (${lawn} sul prato), stasera a torce spente il cucciolo ne raccoglie ${ready * 10}: ${ready === 1 ? 'un pezzo' : ready + ' pezzi'}${have >= 4 ? ', il traguardo' : have + ready >= 4 && lawn - ready * 10 >= 10 ? '; il traguardo resta per la sera dopo' : ''}. Le gemme di oggi contano anche loro. Di giorno il forziere tintinna e basta.`;
      return `Con le gemme di adesso stasera solo buonanotte: sul prato ce ne sono ${lawn}, per un pezzo ne servono 10.`;
    },
    /* ripristino del tesoro (gemme e tana) dal file di "Manda i dati".
       Restituisce null se il file non va bene, altrimenti un riassunto e la funzione per applicarlo. */
    readTreasure(text) {
      let d;
      try { d = JSON.parse(text); } catch (e) { return null; }
      if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
      if (d.formato === 2) { d = d[profile]; if (!d || typeof d !== 'object' || Array.isArray(d)) return null; }
      const gems = d.gems;
      if (!Number.isInteger(gems) || gems < 0 || gems > 100000) return null;
      const objs = (d.tana && Array.isArray(d.tana.objects)) ? d.tana.objects.map(o => cleanObject(o)) : [];
      if (objs.some(o => !o)) return null;
      const cur = d.tana && d.tana.current ? cleanObject(d.tana.current, true) : null;
      if (d.tana && d.tana.current && !cur) return null;
      if (usedOf({ objects: objs, current: cur }) > gems) return null;
      const t = d.tana || {};
      const days = Array.isArray(t.seenDays) ? t.seenDays.filter(x => typeof x === 'string').slice(-400) : [];
      return {
        gems, objects: objs.length, pieces: cur ? cur.pieces.length : 0,
        apply() {
          const s = load(), now = tanaOf(s);
          s.gems = gems;
          s.tana = { objects: objs, current: cur, seenDays: days, visits: now.visits,
            firstSeen: typeof t.firstSeen === 'string' ? t.firstSeen : (objs.length || cur ? new Date().toISOString() : null),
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
      if (old.adultTips !== undefined) fresh.adultTips = old.adultTips;
      if (old.adultTipsPick) fresh.adultTipsPick = old.adultTipsPick;
      if (keepTreasure) { fresh.gems = old.gems; if (old.tana) fresh.tana = old.tana; }
      memory = fresh; save();
    }
  };

  if (LOCAL) window.Store.startTest({ player: 'verde' });
})();
