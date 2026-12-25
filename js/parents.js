/* Area genitori: versioni, livelli, partite al giorno, andamento, istruzioni.
   Si apre tenendo premuto l'ingranaggio sulla mappa. */
(function () {
  function fmtDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' }) + ' ' +
      d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  }
  // giorno locale AAAA-MM-GG di una data
  function fmtIso(iso) {
    const d = iso ? new Date(iso) : new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  const KINDS = [
    { k: 'stopWarn',  label: 'Al preavviso',  color: '#3E8E5A' },
    { k: 'stopAwake', label: 'In tempo',      color: '#9CD08A' },
    { k: 'caughtWalk', label: 'Visto camminando', color: '#E3A33B' },
    { k: 'caughtRetouch', label: 'Visto dopo un ritocco', color: '#B9A3D6' },
    { k: 'idle',      label: 'Non camminava', color: '#CFC6B4' }
  ];
  // partite di prima del 22/12/2026: c'era solo "visto", senza distinguere i ritocchi
  const kindVal = (s, k) => (s.caughtWalk === undefined ? (k === 'caughtWalk' ? s.caught : k === 'caughtRetouch' ? 0 : s[k]) : s[k]) || 0;

  /* una barra per partita: come si distribuiscono i risvegli */
  function bar(s) {
    if (s.stopWarn === undefined || !s.awakes) return '';
    return `<div class="bar">${KINDS.map(x => {
      const v = kindVal(s, x.k);
      return v ? `<span style="width:${(v / s.awakes * 100).toFixed(1)}%;background:${x.color}"></span>` : '';
    }).join('')}</div>`;
  }
  const val = (s, k) => (s[k] === undefined ? '-' : s[k]);
  /* tenere premuto ms millisecondi, con il bottone che si riempie; staccando prima non succede nulla */
  function holdToFire(btn, ms, fire) {
    let start = 0, rafId = null;
    const cancel = () => { cancelAnimationFrame(rafId); rafId = null; btn.style.setProperty('--k', 0); };
    const tick = now => {
      const k = Math.min(1, (now - start) / ms);
      btn.style.setProperty('--k', k);
      if (k >= 1) { cancel(); fire(); return; }
      rafId = requestAnimationFrame(tick);
    };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); cancel(); start = performance.now(); rafId = requestAnimationFrame(tick); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, cancel));
    btn.addEventListener('contextmenu', e => e.preventDefault());
  }
  /* accordion della pagina: dati e comandi restano visibili, le spiegazioni stanno chiuse finché non servono.
     Quelli aperti restano aperti quando la pagina si ridisegna. */
  const accOpen = new Set();
  const accKey = k => String(k).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const acc = (key, label, inner, cls = 'acc') => `<details class="${cls}" data-acc="${accKey(key)}"${accOpen.has(key) ? ' open' : ''}><summary>${label}</summary><div class="accBody">${inner}</div></details>`;
  const noteLabel = v => (v === 'si' ? 'sì' : v === 'no' ? 'no' : '–');

  function variantSection() {
    return Games.LANDS.filter(l => (l.variants || []).filter(v => Games.get(v)).length > 1).map(l => {
      const cur = Games.forLand(l);
      return `<h2>Versione nella mappa: ${l.name}</h2>
        <p class="muted">Sulla mappa il bambino trova solo la versione scelta qui. Si può cambiare quando si vuole: ogni versione tiene i suoi livelli e le sue partite.</p>
        <div class="choice" data-land="${l.id}">${l.variants.filter(v => Games.get(v)).map(v =>
          `<button data-variant="${v}" class="${v === cur ? 'on' : ''}">${Games.get(v).variantLabel || Games.get(v).title}</button>`).join('')}</div>`;
    }).join('');
  }

  /* interruttori propri di un gioco (options: [{ key, label, text }]): valgono dalla partita dopo */
  const optionsOf = (def, g) => (def.options || []).map(o => `<div class="row" style="align-items:flex-start;flex-wrap:nowrap">
      <label class="switch" style="flex:none"><input type="checkbox" data-gameopt="${def.id}.${o.key}" ${g[o.key] ? 'checked' : ''}><span class="slider"></span></label>
      <div style="flex:1"><div>${o.label}</div><div class="muted" style="font-size:14px">${o.text}</div></div></div>`).join('');

  const RECENT = 6;   // partite sempre visibili; le più vecchie stanno in un accordion
  const T0 = '<div style="overflow-x:auto">', T1 = '</table></div>';
  /* tabella di un gioco: le ultime partite, poi chiuse le più vecchie e la spiegazione delle colonne */
  function sessionsBlock(id, sessions, tableOf) {
    if (!sessions.length) return '<p class="muted">Ancora nessuna partita.</p>';
    const html = tableOf(sessions.slice(0, RECENT)), old = sessions.slice(RECENT, 40);
    const cut = html.lastIndexOf(T1) + T1.length;
    const oldHtml = old.length ? tableOf(old) : '';
    return `${html.slice(0, cut)}
      ${old.length ? acc(id + ' vecchie', `Partite più vecchie (${old.length})`, oldHtml.slice(oldHtml.indexOf(T0), oldHtml.lastIndexOf(T1) + T1.length)) : ''}
      ${acc(id + ' colonne', 'Che cosa vogliono dire le colonne', html.slice(cut))}`;
  }

  /* uguale per tutti i giochi: come cambia il livello (js/livelli.js) */
  const AUTO_TEXT = 'Fa tutto da solo, non dovete scegliere niente. Il livello cambia all\'inizio di una partita, in silenzio. Al massimo un livello al giorno per gioco e due in tutta la mappa; una sola cosa nuova al giorno, alla prima partita di quel gioco, e nessuna dopo una giornata faticosa o quando si apre una terra. Se più giochi sono pronti, passa prima chi aspetta da più tempo. Dopo 4 giorni sullo stesso livello bastano due partite buone. Se due delle ultime tre partite finiscono male (uscita subito dopo un errore, o una vostra nota) torna un passo indietro, e poi risale con calma.';
  /* perché una salita già meritata aspetta (js/livelli.js) */
  const WAIT = {
    gioco: 'questo gioco è salito da poco', mappa: 'oggi sono già saliti due giochi', nuova: 'oggi c\'è già una cosa nuova in un altro gioco',
    terra: 'oggi si è aperta una terra', calma: 'l\'ultima volta è stata faticosa, prima un giorno tranquillo',
    domani: 'le cose nuove arrivano alla prima partita di un altro giorno', fila: 'prima tocca a un gioco che aspetta da più tempo'
  };
  /* a che punto è il livello, in una riga */
  function levelLine(id, g, keys) {
    const i = keys.findIndex(k => String(k) === String(g.level)), up = Livelli.pending(id);
    const day = d => d.slice(8) + '/' + d.slice(5, 7), out = [];
    out.push(String(i + 1) === String(g.level) ? `<b>Livello ${g.level}</b> di ${keys.length}.` : `<b>Livello ${g.level}</b>${i >= 0 ? ` (${i + 1}º di ${keys.length})` : ''}.`);
    if (g.lastUp) out.push(`Ultima salita: ${day(g.lastUp)}.`);
    if (!g.auto) out.push('Il livello automatico è spento: lo cambiate solo voi.');
    else if (up && !up.why) out.push(`Alla prossima partita passa da solo al ${up.to}.`);
    else if (up) out.push(`Il ${up.to} è già meritato e arriva da solo: ${WAIT[up.why]}.`);
    else if (i >= 0 && i < keys.length - 1) out.push('Sale da solo quando è pronto.');
    return `<p class="levelLine">${out.join(' ')}</p>${Livelli.notes(id).map(x => `<p class="levelNote">${x}</p>`).join('')}`;
  }

  /* un gioco: livello e partite sempre visibili; come funziona, livelli, colonne e correzioni negli accordion */
  function gameSection(def) {
    const g = Store.game(def.id);
    const sessions = g.sessions.slice().reverse();
    const keys = def.levelsFor ? def.levelsFor(Store.profile()) : Object.keys(def.levels);
    const levels = keys.map(n =>
      `<button data-level="${n}" class="${String(n) === String(g.level) ? 'on' : ''}">${n}</button>`).join('');
    const ul = items => `<ul>${items.map(x => `<li>${x}</li>`).join('')}</ul>`;
    const isLevels = x => /^(Livelli|Salire e scendere):/.test(x);
    const how = def.guide.filter(x => !isLevels(x)), lev = [AUTO_TEXT].concat(def.guide.filter(isLevels));
    const inner = `
      ${levelLine(def.id, g, keys)}
      ${acc(def.id + ' mano', 'Cambiare il livello a mano (non serve: fa tutto da solo)', `
      <div class="row"><strong>Livello</strong><div class="levels" data-game="${def.id}">${levels}</div></div>
      <div class="row"><label><input type="checkbox" data-auto="${def.id}" ${g.auto ? 'checked' : ''}> Livello automatico</label></div>`)}
      ${optionsOf(def, g)}
      ${acc(def.id + ' guida', 'Come funziona e cosa dire', ul(how))}
      ${lev.length ? acc(def.id + ' livelli', 'Che cosa cambia a ogni livello', ul(lev)) : ''}
      <h3>Partite${sessions.length ? ` (${sessions.length})` : ''}</h3>
      ${sessionsBlock(def.id, sessions, list => (def.parentsTable ? def.parentsTable(list, fmtDate) : dragonTable(def, sessions, list)))}
      ${fixSection(def)}`;
    // la versione di un gioco che adesso non è sulla mappa sta tutta in un accordion
    const land = Games.landOf(def.id);
    if (land && Games.forLand(land) !== def.id) return `<h2>${def.title}</h2>${acc(def.id + ' tutto', 'Non è sulla mappa: livello, istruzioni e partite', inner)}`;
    return `<h2>${def.title}</h2>
      <p class="muted">${def.skill}</p>${inner}`;
  }

  /* la tabella del drago (gli altri giochi hanno la loro, parentsTable) */
  function dragonTable(def, sessions, list) {
    const hasStal = sessions.some(s => s.stalWalk !== undefined);
    const rows = list.map(s => `<tr>
        <td>${fmtDate(s.date)}</td><td>${s.level}</td><td>${s.gems}${s.completed ? '' : ' (uscito)'}</td>
        <td>${s.awakes}</td><td>${val(s, 'stopWarn')}</td><td>${val(s, 'stopAwake')}</td><td>${s.caughtWalk === undefined ? s.caught : s.caughtWalk}</td><td>${val(s, 'idle')}</td>
        <td>${bar(s)}</td>
        <td>${s.retouch === undefined ? '-' : s.retouch}</td>
        <td><button class="purpose hold" data-note="onPurpose" data-game="${def.id}" data-date="${s.date}">${noteLabel(s.onPurpose)}</button></td>
        ${hasStal ? `<td>${s.level >= 7 ? `<button class="purpose hold" data-note="angry" data-game="${def.id}" data-date="${s.date}">${noteLabel(s.angry)}</button>` : ''}</td>` : ''}
        <td>${s.stirs ? s.stirStops + '/' + s.stirs : '-'}</td>
        ${hasStal ? `<td>${s.stalWalk ? s.stalOk + '/' + s.stalWalk : '-'}</td>` : ''}
        <td>${Math.round(s.seconds / 60 * 10) / 10} min</td></tr>`).join('');
    return `<div style="overflow-x:auto"><table>
        <thead><tr><th>Quando</th><th>Liv.</th><th>Gemme</th><th>Risvegli</th><th>Al preavviso</th><th>In tempo</th><th>Visto camminando</th><th>Non camminava</th><th>Andamento</th><th>Ritocchi</th><th>Apposta?</th>${hasStal ? '<th>Arrabbiato?</th>' : ''}<th>Falsi allarmi</th>${hasStal ? '<th>Stalattite</th>' : ''}<th>Durata</th></tr></thead>
        <tbody>${rows}</tbody></table></div>
        <p class="muted" style="margin-top:12px;font-size:14px">
        <b>Risvegli</b>: volte in cui il drago ha aperto gli occhi (le prime due veglie guidate non contano).
        <b>Al preavviso</b>: camminava e ha staccato il dito appena il drago ha smesso di russare, prima che aprisse l'occhio. È la risposta migliore.
        <b>In tempo</b>: ha staccato il dito a drago già sveglio, ma prima di essere visto.
        <b>Visto camminando</b>: il drago l'ha visto mentre camminava ancora, cioè non si è fermato in tempo. È l'unica voce che fa scendere il livello.
        <b>Ritocchi</b>: volte in cui ha rimesso il dito a drago già sveglio, dopo essersi fermato. Spesso è per vedere lo sbuffo: non fa né salire né scendere il livello. Se la volta che il drago lo vede è un ritocco, nella barra è in lilla.
        <b>Apposta?</b>: tenete premuto il bottone un secondo dopo la partita se vi è sembrato che si facesse prendere apposta (sì, no, non so). Resta nei dati che mandate.${hasStal ? `
        <b>Arrabbiato?</b> (dal livello 7): segnatelo allo stesso modo se avete visto "non è giusto", colpi forti sullo schermo o voglia di smettere: i numeri non vedono la frustrazione.` : ''}
        <b>Non camminava</b>: quando il drago ha smesso di russare il cucciolo era già fermo. Non vuol dire distrazione.
        <b>Andamento</b>: le stesse quattro voci in proporzione: ${KINDS.map(x => `<span class="dot" style="background:${x.color}"></span>${x.label.toLowerCase()}`).join(', ')}. Conta come cambiano nel tempo, non la singola partita.
        <b>Falsi allarmi</b> (dal livello 5): volte in cui si è fermato, su quelle in cui il drago si è mosso nel sonno. Fermarsi lì non è un errore.${hasStal ? `
        <b>Stalattite</b> (dal livello 7): volte in cui era fermo quando è caduta, su quelle in cui ha cominciato a tremare mentre camminava.` : ''}</p>`;
  }

  /* frasi per l'adulto sullo schermo dei giochi */
  function tipsSection() {
    const on = Store.tipsOn(), test = Store.isTest(), lilla = Store.profile() === 'lilla';
    const esc = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    // i giochi che hanno l'elenco delle frasi si possono regolare frase per frase (per ora il vulcano)
    const list = Games.all().filter(d => d.tips && d.tips.length && Games.landOf(d.id));
    return `<h2>Frasi per voi sullo schermo</h2>
      <div class="row"><div class="choice" data-tips><button data-on="1" class="${on ? 'on' : ''}">Accese</button><button data-on="0" class="${on ? '' : 'on'}">Spente</button></div></div>
      ${acc('frasi come', 'Quando compaiono', `<p>Ogni tanto, in basso, una riga "Per voi:" vi suggerisce una frase da dire o una cosa da evitare. Compare solo quando il bambino non deve guardare il gioco: prima di premere play (sparisce al tocco), alla fine della partita, nella nanna. Mai durante la partita. Al massimo una per partita, e ognuna solo le prime volte. Se chiede cosa c'è scritto: «È un bigliettino per i grandi.» Tutte le frasi sono nelle istruzioni di ogni gioco.</p>`)}
      ${list.map(d => {
        const seen = Store.game(d.id).tips || {};
        const lit = d.tips.filter(t => Store.tipOn(d.id, t.key, t.def)).length;
        return acc('frasi ' + d.id, `${esc(d.title)}: frasi accese <span data-tipcount="${d.id}">${lit}</span> su ${d.tips.length}${on ? '' : ' (adesso sono spente tutte, qui sopra)'}`, `${d.tips.map(t => `<div class="row tipRow" style="align-items:flex-start;flex-wrap:nowrap">
          <label class="switch" style="flex:none"><input type="checkbox" data-tipon="${d.id}.${t.key}" ${Store.tipOn(d.id, t.key, t.def) ? 'checked' : ''}><span class="slider"></span></label>
          <div style="flex:1"><div>${esc(t.text(lilla))}</div><div class="muted" style="font-size:14px">${esc(t.when)} Vista finora: ${Math.min(seen[t.key] || 0, t.max)} volte su ${t.max}.</div></div>
          ${test ? `<button data-tiptry="${d.id}.${t.key}" style="flex:none">Prova</button>` : ''}</div>`).join('')}`);
      }).join('')}
      ${list.length ? (test
        ? `<div class="row" style="margin-top:12px"><button class="primary tips-export"${Store.canExportTips() ? '' : ' disabled'}>Esporta la configurazione nel profilo vero</button></div>
      ${Store.canExportTips() ? '' : '<p style="font-size:14px">Qui i dati vengono da un file: per cambiare le frasi vere accendetele e spegnetele nell\'area genitori dell\'iPad.</p>'}
      <p class="muted" style="font-size:14px">Qui in debug gli interruttori cambiano solo la copia. "Prova" apre il gioco e fa vedere quella frase da sola, al suo momento, anche se è spenta o già vista (le frasi di fine partita e della nanna al livello 1, per arrivarci presto; quelle della nanna come ultima partita di oggi). "Esporta" porta nel profilo vero (${esc(NAME[Store.profile()])}) le frasi accese e spente come le vedete qui; le partite e le frasi già viste restano quelle vere. Fuori dal debug gli interruttori cambiano direttamente il profilo vero.</p>`
        : '<p class="muted" style="font-size:14px">All\'inizio sono accese solo le frasi che avete scelto voi; le altre si accendono qui, una per una. Spenta, una frase non compare più. Per vederle una per una prima di decidere: modalità debug, poi "Prova" accanto a ogni frase.</p>') : ''}`;
  }

  /* partite al giorno: un limite unico per tutta la mappa */
  function daySection() {
    const lim = Store.dayLimit();
    const opts = [1, 2, 3, 4, 0].map(n =>
      `<button data-n="${n}" class="${n === lim ? 'on' : ''}">${n || 'Senza limite'}</button>`).join('');
    const perLand = Games.LANDS.filter(l => Store.playedToday(l.id)).map(l => `${l.name}: ${Store.playedToday(l.id)}`).join(', ');
    const caps = Games.LANDS.filter(l => Games.landMax(l) && Games.forLand(l) && Games.get(Games.forLand(l)) && Games.isOpen(l)).map(l => `${l.name}: al massimo ${Games.landMax(l)} al giorno.`).join(' ');
    return `<h2>Partite al giorno (tutta la mappa)</h2>
      <div class="row"><div class="choice" data-daylimit>${opts}</div>
      <span class="muted">Oggi: ${Store.playedToday()}${perLand ? ' (' + perLand + ')' : ''}</span></div>
      ${Store.profile() === 'lilla' && Store.get().dayLimit === undefined ? '<p class="muted" style="font-size:14px">Draghina: finché non scegliete un numero, 1 partita al giorno la prima settimana, poi 2.</p>' : ''}
      ${acc('torce', 'Come funzionano le torce', `<p>Il bambino vede una torcia per partita, sulla mappa e nei giochi: a fine partita una si spegne. All'inizio dell'ultima partita l'ultima torcia pulsa e il cucciolo sbadiglia: è il momento di dire "questa è l'ultima di oggi". Dopo l'ultima, ninna nanna nel gioco e la mappa diventa notte: le terre dormono fino a domani, sul forziere compare il fiocco della sera della tana. Le versioni di uno stesso gioco contano insieme. ${caps} "Senza limite" è per le prove dell'adulto.</p>`)}`;
  }

  /* terre con la regola di apertura (ponte, bosco, torre): si aprono da sole; qui si può rimandare o aprire prima */
  const OPEN_TEXT = {
    ponte: { o: 'o', the: 'il ponte', when: 'quando il bambino gioca da almeno una settimana e le ultime partite sono andate in modo tranquillo e stabile',
      need: 'Servono sempre le prime due; poi le quattro successive tutte insieme, oppure l\'ultima.',
      more: '<p>Con il ponte aperto, ogni gioco ha al massimo 2 partite al giorno (anche il drago): le torce restano quelle scelte qui sopra.</p>' },
    bosco: { o: 'o', the: 'il bosco', when: 'dopo le feste, quando il bambino conosce bene il ponte e gli ultimi giorni sono stati tranquilli',
      need: 'Servono sempre le prime tre; poi ponte e vulcano insieme, oppure l\'ultima.' },
    torre: { o: 'a', the: 'la torre', when: 'quando il bambino conosce bene il bosco e gli ultimi giorni sono stati tranquilli',
      need: 'Servono sempre le prime due; poi ponte e vulcano insieme, oppure l\'ultima.' }
  };
  function ruleSection(l) {
    const st = Games.openStatus(l), lilla = Store.profile() === 'lilla';
    const T = OPEN_TEXT[l.id] || { o: 'a', the: 'questa terra', when: 'quando le condizioni qui sotto sono a posto', need: '' }, { o, the } = T, The = the[0].toUpperCase() + the.slice(1);
    const fmtDay = d => new Date(d + 'T12:00:00').toLocaleDateString('it-IT', { weekday: 'long', day: '2-digit', month: '2-digit' });
    const STATUS = {
      open: `Apert${o}`,
      now: `Pront${o}: si apre la prossima volta che aprite la mappa, prima della prima partita di oggi`,
      tomorrow: `Pront${o}: si apre domani, alla prima apertura della mappa`,
      delayed: st.delay ? `Rimandat${o}: non prima di ` + fmtDay(st.delay) : '',
      wait: 'Non ancora: si apre da sol' + o,
      adult: `Nella nebbia: l'avete rimess${o} voi, non si apre da sol${o}`
    };
    const checks = st.rule ? Object.values(st.rule.checks).map(c => `<li>${c.ok ? '✓' : '·'} ${c.label}${c.info ? ` <span class="muted">(${c.info})</span>` : ''}</li>`).join('') : '';
    let btns = '';
    if (st.kind === 'open') btns = `<button data-ruleclose="${l.id}">Rimetti nella nebbia</button>`;
    else {
      if (!lilla && st.kind !== 'adult') btns += `<button data-delay="${l.id}">Rimanda di un giorno</button>`;
      if (st.kind === 'delayed') btns += `<button data-undelay="${l.id}">Togli il rimando</button>`;
      if (st.kind === 'adult') btns += `<button data-rulereset="${l.id}">Lascia decidere alla regola</button>`;
      btns += `<button data-opennow="${l.id}">Apri adesso</button>`;
    }
    return `<h2>${l.name}: quando si apre</h2>
      <div class="row"><strong>${lilla && st.kind !== 'open' ? 'Nella nebbia' : STATUS[st.kind]}</strong>${btns}</div>
      ${acc('apre ' + l.id, 'Come funziona l\'apertura', `<p>${lilla ? `Per la draghina ${the} non si apre da sol${o}: l${o} aprite voi, meglio non lo stesso giorno in cui l'ha scopert${o} il cucciolo.`
        : `${The} si apre da sol${o}, non dovete confermare niente: alla prima apertura della mappa di un giorno, prima di qualsiasi partita, ${T.when}. La nebbia si alza davanti a lui (circa 5 secondi). Non ditegli quando: se chiede, rispondete «La nebbia se ne va un giorno, quando ${the} è pront${o}.» Se quel giorno non va bene (feste, malattia, una giornata difficile), potete premere "Rimanda di un giorno".`}</p>${T.more || ''}`)}
      ${st.kind !== 'open' && !lilla ? `<details class="acc" data-acc="condizioni ${l.id}"${accOpen.has('condizioni ' + l.id) ? ' open' : ''}><summary>Le condizioni (con i dati fino a ${st.day === Store.today() ? 'ieri' : 'oggi'})</summary>
        <ul style="margin:8px 0 0 20px;font-size:14px;list-style:none">${checks}</ul>
        <p class="muted" style="font-size:14px;margin:8px 20px 14px">${T.need} "Apri adesso" apre subito e, tornando alla mappa, il bambino vede la nebbia che si alza.</p></details>` : ''}`;
  }

  /* terre che si aprono dopo un'altra (il vulcano dopo il drago) */
  function openSection() {
    const rules = Games.LANDS.filter(l => l.opensWhen && Games.get(l.game)).map(ruleSection).join('');
    return rules + Games.LANDS.filter(l => l.opensAfter && Games.forLand(l) && Games.get(Games.forLand(l))).map(l => {
      const open = Games.isOpen(l);
      const src = Games.LANDS.find(x => x.id === l.opensAfter.land);
      return `<h2>${l.name}: quando si apre</h2>
        <div class="row"><strong>${open ? 'Aperto' : 'Ancora nella nebbia'}</strong>
        <button data-open="${l.id}">${open ? 'Rimetti nella nebbia' : 'Apri adesso'}</button></div>
        ${acc('apre ' + l.id, 'Come funziona l\'apertura', `<p>Si apre da solo dopo ${l.opensAfter.games} partite di fila a "${src.name}" finite senza uscire a metà: prima il bambino collega la mappa al "ci riesco".</p>`)}`;
    }).join('');
  }

  /* modalità debug: la prossima cosa che vedrà chi gioca, su una copia dei dati più recenti che ci sono */
  const escHtml = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const FILE_INPUT = '<input type="file" class="debug-file" accept=".json,application/json" style="display:none">';
  function testSection() {
    if (!Store.isTest()) {
      const off = '<label class="switch"><input type="checkbox" class="test-toggle"><span class="slider"></span></label>\n      <strong>Spenta</strong>';
      if (Store.hasDebugData()) return `<div><h2>Modalità debug</h2><div class="row">${off}</div>
        <p class="muted">Fa vedere la prossima cosa che vedrà chi gioca: stesse gemme, tana, livelli, torce e terre aperte. Se le partite di oggi sono finite, si va a domani mattina. Si gioca su una copia: i dati veri non cambiano. Sullo schermo compare una fascia arancione. Si spegne da sola dopo 3 ore.</p></div>`;
      return `<div class="testbox"><h2 style="margin-top:0">Modalità debug: qui mancano i dati</h2>
        <p>Su questo dispositivo non c'è nessuna partita, quindi il debug non può far vedere la situazione vera. Scegliete l'ultimo file "Manda i dati": resta solo qui.</p>
        <div class="row"><button class="primary debug-pick">Scegli il file "Manda i dati"</button><button class="debug-zero">Prova da zero, come un bambino nuovo</button></div>${FILE_INPUT}</div>`;
    }
    const i = Store.debugInfo(), zero = i.from === 'zero', two = Store.twoPlayers(), lilla = Store.profile() === 'lilla';
    const until = new Date(Store.testUntil()).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    const day = new Date(Store.today() + 'T12:00:00').toLocaleDateString('it-IT', { weekday: 'long', day: '2-digit', month: '2-digit' });
    const when = i.days === 0 ? 'oggi' : i.days === 1 ? 'domani' : `fra ${i.days} giorni`;
    const last = i.last ? new Date(i.last).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
    const from = i.from === 'mac' ? `dal file ${escHtml(i.file)}, il più recente su questo Mac`
      : i.from === 'file' ? `dal file ${escHtml(i.file)}, scelto da voi` : 'copiati da questo dispositivo';
    return `<div class="testbox"><h2 style="margin-top:0">Modalità debug</h2>
      ${i.always ? '' : `<div class="row"><label class="switch"><input type="checkbox" class="test-toggle" checked><span class="slider"></span></label>
      <strong>Attiva fino alle ${until}</strong></div>`}
      <p class="debug-now"><b>${two ? (lilla ? 'Draghina lilla' : 'Cucciolo verde') + ', ' : 'State vedendo '}${day} (${when}).</b> ${i.next ? 'È la prossima cosa che vedrà.' : 'Non è il prossimo scenario: per tornarci, il primo bottone.'}</p>
      ${two ? `<div class="row"><div class="choice" data-profile>${['verde', 'lilla'].map(q => `<button data-p="${q}" class="${q === Store.profile() ? 'on' : ''}">${face(q)} ${NAME[q]}</button>`).join('')}</div></div>` : ''}
      <p class="debug-data">${zero ? (i.always ? '<b>Su questo Mac non trovo nessun file "Manda i dati":</b> state vedendo un bambino nuovo, da zero.' : '<b>Nessun dato:</b> state vedendo un bambino nuovo, da zero.')
        : `Dati ${from}${last ? `. Ultima partita: <b>${last}</b>` : ''}.`}</p>
      ${i.same === false ? '<p class="debug-code"><b>Attenzione:</b> su questo Mac ci sono modifiche non ancora pubblicate. Sull\'iPad non ci sono ancora.</p>' : ''}
      <div class="row"><button class="primary test-reset">Prossimo scenario</button><button class="test-day">Simula: il giorno dopo</button>${i.evening ? '<button class="test-evening">Prima la sera della tana</button>' : ''}<button class="test-gems">+10 gemme</button>${(i.always || zero || i.from === 'file') ? '<button class="debug-pick">Scegli il file "Manda i dati"</button>' : ''}</div>${(i.always || zero || i.from === 'file') ? FILE_INPUT : ''}
      ${acc('debug come', 'Come funziona', `<p>"Prossimo scenario" riparte dai dati e va alla prossima cosa che vedrà: oggi, se ha ancora partite; se le ha finite, domani mattina. Le prove fatte si perdono, i dati veri non cambiano mai. "Il giorno dopo" va avanti di un giorno, di mattina, e tiene le partite di prova già fatte. Più sotto potete cambiare i livelli a mano. I bottoni "Prova" delle novità ripartono dal prossimo scenario e cambiano solo quella cosa.</p>
      ${i.always ? '<p>Dati più nuovi: sull\'iPad, in fondo all\'area genitori, "Manda i dati" e mandate il file a questo Mac (con AirDrop va nei Download). Poi premete "Scegli il file" qui sopra e prendetelo dai Download: vale sempre quello con la partita più recente.</p>' : `<p>Alle ${until} si spegne da sola, la prossima volta che si torna alla mappa.</p>`}`)}
      <div class="row"><label><input type="checkbox" class="test-intro" ${Store.get().showIntro !== false ? 'checked' : ''}> Mostra le introduzioni della prima partita</label></div>
      <p class="muted" style="font-size:14px">Acceso: come per il bambino (le prime volte il gioco aspetta e una mano mostra i gesti). Spento: si gioca subito al livello scelto.</p></div>`;
  }

  /* novità delle ultime versioni: i bottoni "Prova" ripartono dal prossimo scenario in debug, cambiano solo quella cosa e portano alla scena.
     A piramide: titolo, una frase (short), i bottoni; il testo intero dentro "Tutti i dettagli".
     Le voci con provato (l'adulto ha detto di averle provate) vanno nell'accordion chiuso "Già provate". */
  function newsSection() {
    const esc = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const first = t => { const m = t.match(/^.+?[.!?](?=\s+[A-ZÀ-ÚÈ«"(])/); return m ? m[0] : t; };
    // il testo lungo: se ha i punti "1) ... 2) ...", diventano un elenco numerato
    const body = t => {
      if (!t) return '';
      const parts = t.split(/\s(?=\d+\)\s)/);
      if (parts.length < 3) return `<p>${esc(t)}</p>`;
      return `${parts[0].match(/^\d+\)/) ? '' : `<p>${esc(parts[0])}</p>`}<ol>${parts.filter(p => /^\d+\)/.test(p))
        .map(p => `<li>${esc(p.replace(/^\d+\)\s*/, ''))}</li>`).join('')}</ol>`;
    };
    const det = (key, label, inner, cls = '') => acc(key, label, inner, cls);
    const item = (n, i) => {
      const short = n.short || (n.text.length <= 240 ? n.text : first(n.text));
      const rest = n.short ? n.text : n.text.slice(short.length).trim();
      const hints = n.try ? [...new Set(n.try.map(t => t.hint).filter(Boolean))].join(' ') : '';
      const tries = n.try ? `<div class="row">${n.try.map((t, j) => `<button data-try="${i}.${j}">Prova: ${esc(t.label)}</button>`).join('')}</div>
        ${!hints ? '' : hints.length <= 200 || n.provato ? `<p class="muted hint">${esc(hints)}</p>` : det(n.date + ' ' + n.title + ' #come', 'Come provarle', `<p class="muted hint">${esc(hints)}</p>`)}` : '';
      const key = n.date + ' ' + n.title;
      if (n.provato) return `<div class="item"><p class="head"><b>${esc(n.title)}</b> <span class="muted">· ${esc(n.date)}, provata il ${esc(n.provato)}</span></p>
        ${det(key, 'Cosa cambia e le prove', `<p>${esc(short)}</p>${body(rest)}${tries}`)}</div>`;
      return `<div class="item"><p class="head"><b>${esc(n.title)}</b> <span class="muted">· ${esc(n.date)}</span></p>
        <p>${esc(short)}</p>${tries}${rest ? det(key, 'Tutti i dettagli', body(rest)) : ''}</div>`;
    };
    const all = Novita.LIST.map((n, i) => ({ n, i }));
    const todo = all.filter(x => !x.n.provato), done = all.filter(x => x.n.provato);
    return `<div class="news"><h2>Novità <span class="muted" style="font-size:15px;font-weight:400">(versione del ${Novita.VERSION})</span></h2>
      <p class="muted" style="font-size:14px">${todo.length ? `<b>Da provare: ${todo.length}</b>, dalla più recente.` : 'Niente da provare: le novità sono tutte provate.'} I bottoni "Prova" ripartono dalla situazione vera di chi gioca e cambiano solo quella cosa. I dati veri non cambiano.</p>
      ${todo.map(x => item(x.n, x.i)).join('')}
      ${done.length ? det('#provate', `Già provate (${done.length})`, done.map(x => item(x.n, x.i)).join(''), 'done') : ''}
    </div>`;
  }

  const nObj = n => n === 1 ? '1 oggetto' : n + ' oggetti';
  const NAME = { verde: 'Cucciolo verde', lilla: 'Draghina lilla' };
  const face = q => `<svg viewBox="-40 -75 80 80" width="40" height="40" style="vertical-align:middle">${Characters.small(q)}</svg>`;

  /* due giocatori: attivare la draghina e scegliere quale profilo guardare */
  function playersSection() {
    const test = Store.isTest(), two = Store.twoPlayers(), p = Store.profile();
    return `<h2>Giocatori</h2>
      ${test ? `<p class="muted">Scegliendo un giocatore si va al suo prossimo scenario. In debug la draghina c'è se è attiva nei dati veri.</p>
        <div class="row"><label><input type="checkbox" class="test-two" ${Store.twoPlayers() ? 'checked' : ''} ${Store.lillaOn() ? 'disabled' : ''}> Due giocatori in debug</label></div>`
        : `<div class="row"><label><input type="checkbox" class="lilla-on" ${Store.lillaOn() ? 'checked' : ''}> Attiva la draghina lilla (secondo giocatore)</label></div>`}
      ${acc('giocatori', 'Come funziona con due giocatori', `<p>Con la draghina attiva, aprendo l'app si vede la casetta: il papà drago in mezzo, il cucciolo verde a sinistra, la draghina a destra. Chi ha ancora partite oggi è sveglio: il bambino tocca il suo drago e si va alla mappa. Sulla mappa, la faccina in alto a sinistra riporta alla casetta senza spendere partite. Chi ha finito le partite di oggi dorme sotto l'ala del papà. Ognuno ha gemme, livelli, partite e torce suoi. Per la draghina il vulcano resta nella nebbia e la tana, per ora, è solo del cucciolo. Spegnendo la draghina i suoi dati restano salvati.</p>`)}
      <p style="font-size:15px"><b>Chi gioca lo decide l'adulto, a voce, prima di dare l'iPad. Ognuno ha le sue torce: non si cedono e non si confrontano. Ognuno gioca col suo drago. La draghina gioca sempre con un adulto accanto.</b></p>
      ${two ? `<div class="row"><strong>Profilo che state guardando</strong><div class="choice" data-profile>${['verde', 'lilla'].map(q =>
        `<button data-p="${q}" class="${q === p ? 'on' : ''}">${face(q)} ${NAME[q]}</button>`).join('')}</div></div>
        <p class="muted" style="font-size:14px">Tutto quello che segue (gemme, torce, livelli, partite) è del profilo scelto qui. Uscendo si torna alla casetta.</p>` : ''}`;
  }

  /* una partita giocata sul profilo sbagliato */
  function fixSection(def) {
    if (!Store.twoPlayers()) return '';
    const recent = Store.game(def.id).sessions.slice(-6).reverse();
    if (!recent.length) return '';
    const other = Store.profile() === 'lilla' ? 'del cucciolo' : 'della draghina';
    return acc(def.id + ' profilo', 'Partita sul profilo sbagliato?', `
      <p class="muted" style="font-size:14px">"Era ${other}": la partita passa all'altro profilo, con la sua torcia e le sue gemme (qui le gemme restano: non si tolgono a nessuno). "Non conta": se era di oggi, la torcia torna accesa. Se per quella partita il livello è cambiato, rimettetelo qui sopra.</p>
      <table><tbody>${recent.map(s => `<tr><td>${fmtDate(s.date)}</td><td>${s.gems} gemme${s.completed ? '' : ' (uscito)'}${s.moved ? ' (spostata qui)' : ''}</td>
        <td>${s.ignored ? 'non conta' : `<button data-move="${def.id}" data-date="${s.date}">Era ${other}</button> <button data-ignore="${def.id}" data-date="${s.date}">Non conta</button>`}</td></tr>`).join('')}</tbody></table>`);
  }

  /* la tana: oggetto in costruzione, frasi per l'adulto, oggetti, prima volta, mattine viste, visite */
  function tanaSection() {
    const t = Store.tana(), chest = Store.chestGems(), test = Store.isTest();
    const night = Games.day().night;
    const fmtD = iso => (iso ? new Date(iso).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' }) : '-');
    const days = (a, b) => Math.max(1, Math.round((new Date(fmtIso(b)) - new Date(fmtIso(a))) / 86400000) + 1);
    const cur = t.current, have = cur ? cur.pieces.length : 0;
    const oldObjs = t.objects.some(o => o.v !== 2);
    const curName = Tana.OBJECTS[cur ? cur.type : t.objects.length % 8].name;
    // nomi con l'articolo, per le frasi dell'adulto
    const ART = [['la lira', 'è finita'], ['i sandali', 'sono finiti'], ['la corona', 'è finita'], ['lo scudo', 'è finito'],
      ['il carro', 'è finito'], ['l\'anfora', 'è finita'], ['il trono', 'è finito'], ['l\'alberello', 'è finito']];
    const short = ART[cur ? cur.type : t.objects.length % 8][0];
    const finishedToday = t.objects.filter(o => o.v === 2 && fmtIso(o.date) === fmtIso(new Date().toISOString()));
    const pend = Store.tanaPending();
    let first;
    if (t.firstSeen) first = `fatta il ${fmtD(t.firstSeen)}`;
    else if (Store.tanaPrepared()) first = `preparata fino alle ${new Date(t.prepUntil).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}: tornate alla mappa, il bambino tocca il forziere`;
    else if (have) first = 'interrotta: preparatela di nuovo, la scena si rifà uguale (senza prendere altre gemme)';
    else first = 'non ancora';
    const canPrep = !t.firstSeen && (have > 0 || chest >= Store.tanaMin);
    const missing = Math.max(0, Store.tanaMin - chest);
    const prep = t.firstSeen ? '' : `<div class="row"><button class="primary tana-prep" ${canPrep ? '' : 'disabled'}>Prepara la prima volta nella tana</button>
        <span class="muted">${!canPrep ? `Servono ancora ${missing} gemme.` : ''}</span></div>
      <p class="muted" style="font-size:14px">Seduti accanto a lui, quando volete: di giorno o la sera a torce spente${night ? ' (adesso è sera: dopo la scena papà e cucciolo si addormentano)' : ''}. Premete, tornate alla mappa: sul forziere compare un fiocco azzurro. Quando lo tocca, 10 gemme volano nella casetta e il cucciolo fa il primo pezzo di una lira, al ritmo del respiro del papà (18 secondi, non si salta). Vale per 15 minuti.</p>
      <p class="say">Frase da dire, se volete: «Oggi cominciamo un tesoro grande.» Non promettete un oggetto finito: arriva dopo qualche sera.</p>`;
    // frasi per l'adulto
    let say = '';
    if (t.firstSeen && oldObjs) say += `<p class="say${!cur ? ' new' : ''}">«Adesso il papà drago fa tesori più grandi, ci vuole più tempo.»<br><span class="muted" style="font-size:14px">Se vuoi, dilla tu prima di aprire la tana. Non è obbligatorio.</span></p>`;
    if (have === 4) say += `<p class="say">«Il prossimo pezzo finisce ${short}.»<br><span class="muted" style="font-size:14px">Ditelo la sera, a torce spente, mai per proporre un'altra partita. Il traguardo parte da solo toccando il forziere: se potete, siate accanto.</span></p>`;
    if (t.firstSeen) say += `<p class="say">La sera: «Le torce sono finite: andiamo a mettere a letto il cucciolo.» Dopo: «Domani il drago si risveglia.»<br><span class="muted" style="font-size:14px">Da evitare: «Ancora una e finisci il pezzo», «Se fai il bravo domani...». Se l'ultima partita è andata male o è agitato, non insistete: la scena resta fino a domattina, prima della prima partita.</span></p>`;
    finishedToday.forEach(o => { say += `<p class="say">«Oggi ${ART[o.type][0]} ${ART[o.type][1]}.» Frasi: «Ci sono volute tante sere», «Le hai messe una alla volta». Da evitare: «Bravo, hai vinto».<br><span class="muted" style="font-size:14px">La storia, se volete raccontarla: ${Tana.OBJECTS[o.type].story}</span></p>`; });
    // prossimo pezzo
    let next = '';
    if (t.firstSeen && pend && pend.count) next = `${pend.count === 1 ? 'Un pezzo pronto' : pend.count + ' pezzi pronti'}: il fiocco è sul forziere.`;
    const pieceDates = cur && cur.pieces.length ? ` Pezzi fatti il: ${cur.pieces.map(p => fmtD(p.date)).join(', ')}.` : '';
    const building = t.firstSeen || have ? `<p>In costruzione: <b>${curName}, ${have} pezzi su 5</b>.${pieceDates} ${next}</p>
      <svg viewBox="-220 -200 440 400" style="width:120px;height:110px;display:block;margin:4px 0 8px">${Tana.objectSVG2({ type: cur ? cur.type : t.objects.length % 8, round: cur ? cur.round : Math.floor(t.objects.length / 8), pieces: cur ? cur.pieces.map(p => p.colors) : [] }, {})}</svg>` : '';
    const week = Date.now() - 7 * 86400000;
    const visits = t.visits.filter(v => new Date(v.date).getTime() >= week);
    const vToday = t.visits.filter(v => (v.date || '').slice(0, 10) === new Date().toISOString().slice(0, 10));
    const vRows = visits.slice(-12).reverse().map(v => `<tr><td>${fmtDate(v.date)}</td><td>${v.seconds} s</td><td>${v.beforePlay ? 'prima di giocare' : 'dopo aver giocato'}${v.afterScene ? ' (subito dopo una scena)' : ''}${v.goodnight ? ', buonanotte' : v.night ? ', di notte' : ''}</td></tr>`).join('');
    const objs = t.objects.map(o => `<li><b>${Tana.OBJECTS[o.type].name}</b>${o.round ? ' (giro ' + (o.round + 1) + ')' : ''}, ${o.v === 2 ? `finita il ${fmtD(o.date)}, in ${days(o.start, o.date)} giorni (pezzi: ${o.pieces.map(p => fmtD(p.date)).join(', ')})` : `${fmtD(o.date)}, 10 gemme`}. <span class="muted">${Tana.OBJECTS[o.type].story}</span></li>`).join('');
    return `<h2>La tana del cucciolo${test ? ' (debug)' : ''}</h2>
      ${acc('tana come', 'Come funziona la tana', `<p>Le gemme sono il diario del viaggio: il cucciolo le incastona negli oggetti del mito greco. Ogni oggetto ha 5 pezzi da 10 gemme: ogni sera, quando le torce sono finite, il cucciolo raccoglie le gemme del prato a decine e ogni decina diventa un pezzo con una nota nuova; il quinto pezzo finisce l'oggetto, che diventa d'oro e va appeso alla parete. Con 4 partite al giorno, circa un oggetto ogni 4-5 giorni. Il bambino non vede numeri: vede la sagoma che si riempie. Sul coperchio del forziere restano sempre almeno 24 gemme. Contano anche le gemme vinte oggi: sul coperchio ne restano 24, sul prato meno di 10. Al massimo 3 pezzi a sera (la chiusura resta breve); il quinto sempre da solo: se la raccolta ci arriverebbe, ci si ferma al quarto e il traguardo è la sera dopo. Di giorno non dite mai quanto manca e non collegate le partite al pezzo; «quante ne mancano?» è un segnale per fermarsi. Ogni sera la stessa chiusura: il bambino tocca il fiocco sul forziere, il cucciolo fa i pezzi pronti (o solo la buonanotte, 3 secondi), poi papà e cucciolo si addormentano. La scena della sera non si riapre; se salta, si vede la mattina dopo prima della prima partita. Di notte la tana si può visitare: dentro dormono e dopo un minuto il cucciolo riporta alla mappa.</p>`)}
      ${t.firstSeen && !night ? `<div class="row"><button class="tana-close">Buonanotte: chiudi la giornata adesso</button></div>
      <p class="muted" style="font-size:14px">Per i giorni in cui non finisce le torce: le torce rimaste si spengono, la mappa diventa notte e sul forziere compare il fiocco della sera.</p>` : ''}
      ${say}
      ${building}
      <p>Gemme in tutto: <b>${Store.get().gems}</b>, nel forziere: <b>${chest}</b>, oggetti finiti: <b>${t.objects.length}</b></p>
      <p class="say" style="background:#EEF5FF;border-color:#7FA8D8">${Store.tanaWhy()}</p>
      <p>Prima volta: <b>${first}</b>. Giorni con la scena: <b>${t.seenDays.length}</b> (dalla quarta la scena diventa breve, tranne il primo pezzo di un oggetto e il traguardo). Ultima scena: ${t.lastScene ? fmtDate(t.lastScene) : '-'}</p>
      ${prep}
      ${objs ? acc('tana oggetti', `Gli oggetti finiti (${t.objects.length}), con una storia da raccontare durante la visita`, `<ul>${objs}</ul>`) : ''}
      ${acc('tana visite', `Visite alla tana: oggi ${vToday.length}, ultimi 7 giorni ${visits.length}`, `
      <p class="muted" style="font-size:14px">Dopo la prima volta, toccando la casetta il bambino entra nella tana: gli oggetti appesi suonano la loro voce, l'oggetto sul banco suona le note dei pezzi già fatti. Se le visite diventano lunghe e capitano sempre prima di giocare, annotatelo: è un dato utile per decidere se aprire la tana solo dopo la prima partita.</p>
      ${vRows ? `<table><thead><tr><th>Quando</th><th>Durata</th><th>Momento</th></tr></thead><tbody>${vRows}</tbody></table>` : ''}`)}
      ${test ? `<div class="row"><button class="tana-four">Porta a 4 pezzi (debug)</button><button class="tana-redo">Rifai la prima volta (debug)</button><button class="tana-mornings">Segna 3 mattine viste (debug)</button></div>
        <p class="muted" style="font-size:14px">"Porta a 4 pezzi" aggiunge le gemme e i pezzi che servono: il prossimo pezzo è il traguardo. Con 3 mattine segnate, la scena successiva è quella breve.</p>` : ''}`;
  }

  /* il file dei dati va dove decide l'adulto: AirDrop, File, Mail. Se la condivisione non c'è, si scarica */
  async function shareData() {
    const name = 'mappa-dati-' + (Store.isTest() ? 'debug-' : '') + Store.today() + '.json';
    const json = Store.exportJSON();
    try {
      const file = new File([json], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
    } catch (e) {
      if (e && e.name === 'AbortError') return;   // l'adulto ha chiuso la condivisione
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  let goTo = null;   // { map, home }: dove portano i bottoni "Prova"
  function render(container, onClose, go) {
    if (go) goTo = go;
    const defs = Games.all();
    container.innerHTML = `<div class="wrap">
      <button class="close primary">${Store.twoPlayers() ? 'Torna alla casetta' : 'Torna alla mappa'}</button>
      <h1>Area genitori${Store.isTest() ? ' (debug)' : ''}${Store.twoPlayers() ? ': ' + NAME[Store.profile()] : ''}</h1>
      <p class="muted">I dati restano solo su questo iPad, a meno che non li mandiate voi (in fondo, "Manda i dati").</p>
      ${testSection()}
      ${newsSection()}
      ${playersSection()}
      ${Store.profile() === 'lilla'
        ? `<p style="margin-top:16px">Gemme nel cestino${Store.isTest() ? ' (debug)' : ''}: <b>${Store.get().gems}</b> (chi gioca non vede il numero, vede il cestino riempirsi)</p>`
        : `<p style="margin-top:16px">Gemme vinte in tutto${Store.isTest() ? ' (debug)' : ''}: <b>${Store.get().gems}</b>, di cui <b>${Store.chestGems()}</b> nel forziere e le altre nella tana (il bambino non vede il numero, vede il tesoro crescere)</p>
      ${tanaSection()}`}
      ${daySection()}
      ${tipsSection()}
      ${variantSection()}
      ${openSection()}
      ${defs.map(gameSection).join('')}
      <h2>Consigli per voi</h2>
      ${acc('proporre', 'Come proporre i giochi', `<ul>
        <li>Lo propone l'adulto, a fianco, in un momento tranquillo. La prima volta si gioca insieme.</li>
        <li>Quante partite si decide prima, qui sopra. Quando le torce sono spente la mappa dorme fino a domani e non si rinegozia: "Dormono fino a domani. Domani li svegliamo insieme."</li>
        <li>Frasi che aiutano: "Shh... si sta svegliando" (sottovoce). "Ti sei fermato appena ha smesso di russare: l'hai ascoltato bene." "Ops, ti ha visto. Cosa guardi stavolta?"</li>
        <li>Frasi da evitare: "Sei un campione." "Te l'avevo detto." "Ancora una così prendi un'altra gemma."</li>
        <li>Se gioca anche l'adulto, ogni tanto si fa vedere dal drago con calma: "Ops, mi ha visto, riprovo." Senza ridere dell'errore e senza farne una scena.</li>
        <li>Se si fa vedere apposta per vedere cosa succede, non si corregge: si rilancia. "Volevi vedere cosa fa, e l'hai visto. Riesci a fermarti prima che apra l'occhio?"</li>
        <li>Quando smettere: dopo un errore dice "non mi piace" o si allontana, discute che il drago non l'ha visto, colpisce lo schermo. Si torna alla mappa senza insistere.</li>
        <li>Le gemme non si scambiano con oggetti o tempo davanti allo schermo: servono a raccontare ("fammi vedere il tesoro del cucciolo"). Una piccola festa a sorpresa ogni tanto va bene, senza annunciarla prima.</li>
      </ul>`)}
      ${acc('fuori', 'Il drago fuori dallo schermo', `<ul>
        <li>"Il drago si sveglia" può diventare una parola per fermarsi. Prima come gioco in casa (un, due, tre, stella con il drago: l'adulto fa il drago, se vede muoversi si ricomincia dal via, senza inseguimenti), poi al parco, solo dopo in strada.</li>
        <li>Stessa frase e stessa posa del gioco, detta sempre allo stesso modo. Mai come rimprovero, mai quando è già arrabbiato.</li>
        <li>Non sostituisce la mano: in strada restano la mano e le regole di sempre.</li>
      </ul>`)}
      <h2>Dati</h2>
      <div class="row"><button class="primary share">Manda i dati</button><button class="export">Mostra i dati (JSON)</button><button class="restore">Ripristina il tesoro da un file</button><button class="danger reset">Azzera tutto</button></div>
      <input type="file" class="restore-file" accept=".json,application/json" style="display:none">
      <p class="muted" style="font-size:14px">"Manda i dati" crea un file e apre la condivisione dell'iPad: scegliete AirDrop e il vostro Mac. "Azzera tutto" cancella partite, livelli e terre aperte; gemme e tana restano, come il limite di partite e la versione scelta. "Ripristina il tesoro da un file" rimette gemme e oggetti della tana da un file mandato prima con "Manda i dati" (per esempio su un iPad nuovo).</p>
      <textarea class="dump" style="display:none" readonly></textarea>
    </div>`;

    const rerender = () => { document.body.classList.toggle('test-mode', Store.isTest()); document.body.dataset.debug = Store.debugLabel(); render(container, onClose); };
    container.querySelector('.close').addEventListener('click', onClose);
    const lillaOn = container.querySelector('.lilla-on');
    if (lillaOn) lillaOn.addEventListener('change', () => { Store.setLillaOn(lillaOn.checked); render(container, onClose); });
    container.querySelectorAll('[data-profile] button').forEach(b => b.addEventListener('click', () => { if (Store.isTest()) Store.debugPlayer(b.dataset.p); else Store.setProfile(b.dataset.p); rerender(); }));
    container.querySelectorAll('[data-move]').forEach(b => b.addEventListener('click', () => {
      const land = Games.landOf(b.dataset.move);
      if (confirm(`Spostare la partita del ${fmtDate(b.dataset.date)} all'altro profilo? La sua torcia passa all'altro.`)) {
        Store.moveSession(b.dataset.move, b.dataset.date, land && land.id); render(container, onClose);
      }
    }));
    // note dell'adulto su una partita: – (non so) → sì → no → –
    // si cambiano tenendo premuto 1 secondo, come l'ingranaggio e il bottone aggiorna: un tocco del bambino non fa nulla
    container.querySelectorAll('[data-note]').forEach(b => holdToFire(b, 1000, () => {
      const g = Store.game(b.dataset.game), sess = g.sessions.find(x => x.date === b.dataset.date);
      if (!sess) return;
      const cur = sess[b.dataset.note], next = cur === undefined ? 'si' : cur === 'si' ? 'no' : undefined;
      Store.noteSession(b.dataset.game, b.dataset.date, b.dataset.note, next);
      b.textContent = noteLabel(next);
      Sound.tap();
    }));
    container.querySelectorAll('[data-ignore]').forEach(b => b.addEventListener('click', () => {
      const land = Games.landOf(b.dataset.ignore);
      if (confirm(`La partita del ${fmtDate(b.dataset.date)} non conta? Se era di oggi, la torcia torna accesa.`)) {
        Store.ignoreSession(b.dataset.ignore, b.dataset.date, land && land.id); render(container, onClose);
      }
    }));
    container.querySelectorAll('.levels').forEach(box => {
      box.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        const g = Store.game(box.dataset.game); const v = b.dataset.level, to = /^\d+$/.test(v) ? +v : v; if (to !== g.level) Livelli.manual(box.dataset.game, to);
        render(container, onClose);
      });
    });
    container.querySelectorAll('[data-tips]').forEach(box => box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      Store.setTipsOn(b.dataset.on === '1'); render(container, onClose);
    }));
    // frasi per voi una per una
    container.querySelectorAll('[data-tipon]').forEach(c => c.addEventListener('change', () => {
      const [gid, key] = c.dataset.tipon.split('.');
      Store.setTipOn(gid, key, c.checked);
      const n = container.querySelector(`[data-tipcount="${gid}"]`), d = Games.get(gid);
      if (n && d) n.textContent = d.tips.filter(t => Store.tipOn(gid, t.key, t.def)).length;
    }));
    container.querySelectorAll('[data-tiptry]').forEach(b => b.addEventListener('click', () => {
      const [gid, key] = b.dataset.tiptry.split('.');
      const d = Games.get(gid), t = d && d.tips.find(x => x.key === key);
      if (!t) return;
      const tr = t.try || {};
      runTry({ game: gid, level: tr.level, dayLimit: tr.dayLimit, set: { tryTip: key } });
    }));
    const tExp = container.querySelector('.tips-export');
    if (tExp) tExp.addEventListener('click', () => {
      if (!confirm(`Portare nel profilo vero (${NAME[Store.profile()]}) le frasi per voi accese e spente come sono qui in debug?`)) return;
      alert(Store.exportTips() ? 'Fatto. Fuori dal debug le frasi saranno come le avete scelte qui.' : 'Non è stato possibile: il profilo vero non c\'è o l\'iPad non salva.');
    });
    container.querySelectorAll('[data-daylimit]').forEach(box => {
      box.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        Store.setDayLimit(+b.dataset.n);
        render(container, onClose);
      });
    });
    container.querySelectorAll('[data-open]').forEach(b => {
      b.addEventListener('click', () => {
        const land = Games.LANDS.find(l => l.id === b.dataset.open);
        Store.setOpened(land.id, !Games.isOpen(land));
        render(container, onClose);
      });
    });
    const landById = id => Games.LANDS.find(l => l.id === id);
    container.querySelectorAll('[data-opennow]').forEach(b => b.addEventListener('click', () => {
      Store.setOpened(b.dataset.opennow, true); Store.setReveal(b.dataset.opennow, 'pending'); render(container, onClose);
    }));
    container.querySelectorAll('[data-ruleclose]').forEach(b => b.addEventListener('click', () => {
      Store.setOpened(b.dataset.ruleclose, false); render(container, onClose);
    }));
    container.querySelectorAll('[data-rulereset]').forEach(b => b.addEventListener('click', () => {
      const s = Store.get(); if (s.opened) delete s.opened[b.dataset.rulereset]; Store.save(); render(container, onClose);
    }));
    container.querySelectorAll('[data-delay]').forEach(b => b.addEventListener('click', () => {
      const st = Games.openStatus(landById(b.dataset.delay));
      const base = st.delay && st.delay > st.day ? st.delay : st.day;   // ogni pressione sposta di un giorno
      Store.setOpenDelay(b.dataset.delay, Games.addDays(base, 1)); render(container, onClose);
    }));
    container.querySelectorAll('[data-undelay]').forEach(b => b.addEventListener('click', () => {
      Store.setOpenDelay(b.dataset.undelay, null); render(container, onClose);
    }));
    container.querySelectorAll('[data-land]').forEach(box => {
      box.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        Store.setLandGame(box.dataset.land, b.dataset.variant);
        render(container, onClose);
      });
    });
    container.querySelectorAll('[data-gameopt]').forEach(cb => cb.addEventListener('change', () => {
      const [gid, key] = cb.dataset.gameopt.split('.'); Store.game(gid)[key] = cb.checked; Store.save();
    }));
    container.querySelectorAll('[data-auto]').forEach(cb => {
      cb.addEventListener('change', () => { Store.game(cb.dataset.auto).auto = cb.checked; Store.save(); });
    });
    const NO_SAVE = 'Su questo dispositivo non si riesce a salvare: la modalità debug non è disponibile.';
    const tToggle = container.querySelector('.test-toggle');
    if (tToggle) tToggle.addEventListener('change', e => {
      if (e.target.checked) { if (!Store.startTest()) alert(NO_SAVE); } else Store.stopTest();
      rerender();
    });
    // senza dati: il file "Manda i dati" scelto a mano, oppure da zero ma solo chiedendolo
    const pick = container.querySelector('.debug-pick'), dFile = container.querySelector('.debug-file');
    if (pick) pick.addEventListener('click', () => { dFile.value = ''; dFile.click(); });
    if (dFile) dFile.addEventListener('change', () => {
      const f = dFile.files && dFile.files[0];
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) { alert('Questo file è troppo grande: non è un file della mappa.'); return; }
      const r = new FileReader();
      r.onerror = () => alert('Non riesco a leggere il file.');
      r.onload = () => {
        if (!Store.setDebugFile(f.name, String(r.result || ''))) { alert('Questo file non sembra un file "Manda i dati" con delle partite: non cambio niente.'); return; }
        if (!Store.startTest({ player: 'verde' })) { alert(NO_SAVE); return; }
        if (Store.debugInfo().from === 'mac') alert('Le partite di questo file sono più vecchie di quelle che ci sono già: restano i dati più recenti.');
        onClose();
      };
      r.readAsText(f);
    });
    const dZero = container.querySelector('.debug-zero');
    if (dZero) dZero.addEventListener('click', () => { if (!Store.startTest()) { alert(NO_SAVE); return; } onClose(); });
    const tIntro = container.querySelector('.test-intro');
    if (tIntro) tIntro.addEventListener('change', () => Store.setShowIntro(tIntro.checked));
    const tReset = container.querySelector('.test-reset');
    if (tReset) tReset.addEventListener('click', () => {
      if (!Store.startTest()) { alert(NO_SAVE); return; }
      onClose();
    });
    const tDay = container.querySelector('.test-day');
    if (tDay) tDay.addEventListener('click', () => {
      Store.debugNextDay();
      onClose();   // si esce subito dall'area genitori: la mappa è già alla mattina dopo
    });
    const tEve = container.querySelector('.test-evening');
    if (tEve) tEve.addEventListener('click', () => { Store.debugEvening(); if (goTo) goTo.map(); else onClose(); });
    const tGems = container.querySelector('.test-gems');
    if (tGems) tGems.addEventListener('click', () => { Store.addGems(10); Store.tanaDebugRecount(); rerender(); });
    const tTwo = container.querySelector('.test-two');
    if (tTwo) tTwo.addEventListener('change', () => { Store.debugTwo(tTwo.checked); rerender(); });
    container.querySelector('.share').addEventListener('click', () => shareData());
    container.querySelectorAll('details[data-acc]').forEach(d => d.addEventListener('toggle', () => {
      if (d.open) accOpen.add(d.dataset.acc); else accOpen.delete(d.dataset.acc);
    }));
    container.querySelectorAll('[data-try]').forEach(b => b.addEventListener('click', () => {
      const [i, j] = b.dataset.try.split('.').map(Number);
      runTry(Novita.LIST[i].try[j]);
    }));
    /* un bottone "Prova": riparte dal prossimo scenario di chi si sta guardando (accendendo il debug, se è spento),
       cambia solo quella cosa e porta alla scena. La tana per ora è solo del cucciolo */
    function runTry(t) {
      if (!Store.isTest() && !Store.hasDebugData() &&
        !confirm('Qui non ci sono dati di partite: la prova partirebbe da zero, come per un bambino nuovo. Per vederla con i dati veri premete Annulla e scegliete il file "Manda i dati" in cima alla pagina. Continuare da zero?')) return;
      if (!Store.startTest({ keep: true, player: t.tana ? 'verde' : Store.profile() })) { alert(NO_SAVE); return; }
      if (t.two) Store.debugTwo(true);
      if (t.tana) Store.debugTana(t.tana);
      if (t.reveal) Store.debugReveal(t.reveal);
      if (t.game) {
        Store.debugFreshDay();
        if (t.level) { const g = Store.game(t.game); g.level = t.level; delete g.riseHold; delete g.riseTrial; }
        if (t.set) Object.assign(Store.game(t.game), t.set);
        if (t.dayLimit) Store.get().dayLimit = t.dayLimit;
        if (t.firstTime) { const g = Store.game(t.game); g.sessions = []; g.firstDone = false; g.backGuided = false; }
        Store.save();
        if (goTo && goTo.game) { goTo.game(t.game); return; }
      }
      if (!goTo) { onClose(); return; }
      (t.go === 'home' ? goTo.home : goTo.map)();
    }
    const tClose = container.querySelector('.tana-close');
    if (tClose) tClose.addEventListener('click', () => {
      if (!confirm(`Chiudere la giornata${Store.isTest() ? ' (debug)' : ''}? Le torce rimaste si spengono fino a domani.`)) return;
      Store.closeDay(); onClose();
    });
    const tPrep = container.querySelector('.tana-prep');
    if (tPrep) tPrep.addEventListener('click', () => { Store.tanaPrepare(); onClose(); });
    const tFour = container.querySelector('.tana-four');
    if (tFour) tFour.addEventListener('click', () => { Store.tanaDebugFour(); render(container, onClose); });
    const tRedo = container.querySelector('.tana-redo');
    if (tRedo) tRedo.addEventListener('click', () => { Store.tanaDebugReset(); render(container, onClose); });
    const tMorn = container.querySelector('.tana-mornings');
    if (tMorn) tMorn.addEventListener('click', () => { Store.tanaDebugMornings(3); render(container, onClose); });
    /* ripristino del tesoro dal file di "Manda i dati" */
    const fileIn = container.querySelector('.restore-file');
    container.querySelector('.restore').addEventListener('click', () => { fileIn.value = ''; fileIn.click(); });
    fileIn.addEventListener('change', () => {
      const f = fileIn.files && fileIn.files[0];
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) { alert('Questo file è troppo grande: non è un file della mappa.'); return; }
      const r = new FileReader();
      r.onerror = () => alert('Non riesco a leggere il file.');
      r.onload = () => {
        const res = Store.readTreasure(String(r.result || ''));
        if (!res) { alert('Questo file non sembra un file "Manda i dati" della mappa: non cambio niente.'); return; }
        const t = Store.tana();
        if (confirm(`Nel file: ${res.gems} gemme e ${nObj(res.objects)} della tana${res.pieces ? ', più ' + res.pieces + ' pezzi in costruzione' : ''}.\nAdesso${Store.isTest() ? ' (debug)' : ''}: ${Store.get().gems} gemme e ${nObj(t.objects.length)}.\n\nSostituire il tesoro con quello del file? Partite e livelli non cambiano.`)) {
          res.apply(); render(container, onClose);
        }
      };
      r.readAsText(f);
    });
    container.querySelector('.export').addEventListener('click', () => {
      const t = container.querySelector('.dump'); t.style.display = 'block'; t.value = Store.exportJSON(); t.select();
    });
    container.querySelector('.reset').addEventListener('click', () => {
      const msg = Store.isTest() ? 'Cancellare il profilo di debug? Quello del bambino non si tocca.'
        : 'Attenzione: si cancellano partite, livelli e terre aperte del bambino, e non si possono recuperare. Gemme e tana restano, come il limite di partite e la versione scelta. Per provare i giochi usate invece la modalità debug. Cancellare?';
      if (confirm(msg)) { Store.resetAll(!Store.isTest()); render(container, onClose); }
    });
  }

  window.ParentsScreen = { render };
})();
