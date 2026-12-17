/* Area genitori: versioni, livelli, partite al giorno, andamento, istruzioni.
   Si apre tenendo premuto l'ingranaggio sulla mappa. */
(function () {
  function fmtDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' }) + ' ' +
      d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  }

  const KINDS = [
    { k: 'stopWarn',  label: 'Al preavviso',  color: '#3E8E5A' },
    { k: 'stopAwake', label: 'In tempo',      color: '#9CD08A' },
    { k: 'caught',    label: 'Visto',         color: '#E3A33B' },
    { k: 'idle',      label: 'Non camminava', color: '#CFC6B4' }
  ];

  /* una barra per partita: come si distribuiscono i risvegli */
  function bar(s) {
    if (s.stopWarn === undefined || !s.awakes) return '';
    return `<div class="bar">${KINDS.map(x => {
      const v = s[x.k] || 0;
      return v ? `<span style="width:${(v / s.awakes * 100).toFixed(1)}%;background:${x.color}"></span>` : '';
    }).join('')}</div>`;
  }
  const val = (s, k) => (s[k] === undefined ? '-' : s[k]);

  function variantSection() {
    return Games.LANDS.filter(l => (l.variants || []).filter(v => Games.get(v)).length > 1).map(l => {
      const cur = Games.forLand(l);
      return `<h2>Versione nella mappa: ${l.name}</h2>
        <p class="muted">Sulla mappa il bambino trova solo la versione scelta qui. Si può cambiare quando si vuole: ogni versione tiene i suoi livelli e le sue partite.</p>
        <div class="choice" data-land="${l.id}">${l.variants.filter(v => Games.get(v)).map(v =>
          `<button data-variant="${v}" class="${v === cur ? 'on' : ''}">${Games.get(v).variantLabel || Games.get(v).title}</button>`).join('')}</div>`;
    }).join('');
  }

  function gameSection(def) {
    const g = Store.game(def.id);
    const sessions = g.sessions.slice().reverse();
    const levels = Object.keys(def.levels).map(n =>
      `<button data-level="${n}" class="${+n === g.level ? 'on' : ''}">${n}</button>`).join('');
    if (def.parentsTable) {
      return `
      <h2>${def.title}</h2>
      <p class="muted">${def.skill}</p>
      <ul style="margin:12px 0 0 20px">${def.guide.map(x => `<li>${x}</li>`).join('')}</ul>
      <div class="row" style="margin-top:16px"><strong>Livello</strong><div class="levels" data-game="${def.id}">${levels}</div></div>
      <div class="row"><label><input type="checkbox" data-auto="${def.id}" ${g.auto ? 'checked' : ''}> Livello automatico</label></div>
      <h2 style="font-size:17px">Partite</h2>
      ${sessions.length ? def.parentsTable(sessions.slice(0, 40), fmtDate) : '<p class="muted">Ancora nessuna partita.</p>'}`;
    }
    const rows = sessions.slice(0, 40).map(s => `<tr>
        <td>${fmtDate(s.date)}</td><td>${s.level}</td><td>${s.gems}${s.completed ? '' : ' (uscito)'}</td>
        <td>${s.awakes}</td><td>${val(s, 'stopWarn')}</td><td>${val(s, 'stopAwake')}</td><td>${s.caught}</td><td>${val(s, 'idle')}</td>
        <td>${bar(s)}</td>
        <td>${s.stirs ? s.stirStops + '/' + s.stirs : '-'}</td>
        <td>${Math.round(s.seconds / 60 * 10) / 10} min</td></tr>`).join('');
    return `
      <h2>${def.title}</h2>
      <p class="muted">${def.skill}</p>
      <ul style="margin:12px 0 0 20px">${def.guide.map(x => `<li>${x}</li>`).join('')}</ul>
      <div class="row" style="margin-top:16px"><strong>Livello</strong><div class="levels" data-game="${def.id}">${levels}</div></div>
      <div class="row"><label><input type="checkbox" data-auto="${def.id}" ${g.auto ? 'checked' : ''}> Livello automatico</label></div>
      <h2 style="font-size:17px">Partite</h2>
      ${sessions.length ? `<div style="overflow-x:auto"><table>
        <thead><tr><th>Quando</th><th>Liv.</th><th>Gemme</th><th>Risvegli</th><th>Al preavviso</th><th>In tempo</th><th>Visto</th><th>Non camminava</th><th>Andamento</th><th>Falsi allarmi</th><th>Durata</th></tr></thead>
        <tbody>${rows}</tbody></table></div>
        <p class="muted" style="margin-top:12px;font-size:14px">
        <b>Risvegli</b>: volte in cui il drago ha aperto gli occhi (le prime due veglie guidate non contano).
        <b>Al preavviso</b>: camminava e ha staccato il dito appena il drago ha smesso di russare, prima che aprisse l'occhio. È la risposta migliore.
        <b>In tempo</b>: ha staccato il dito a drago già sveglio, ma prima di essere visto.
        <b>Visto</b>: il drago l'ha visto muoversi.
        <b>Non camminava</b>: quando il drago ha smesso di russare il cucciolo era già fermo. Non vuol dire distrazione.
        <b>Andamento</b>: le stesse quattro voci in proporzione: ${KINDS.map(x => `<span class="dot" style="background:${x.color}"></span>${x.label.toLowerCase()}`).join(', ')}. Conta come cambiano nel tempo, non la singola partita.
        <b>Falsi allarmi</b> (livello 5): volte in cui si è fermato, su quelle in cui il drago si è mosso nel sonno. Fermarsi lì non è un errore.</p>`
        : '<p class="muted">Ancora nessuna partita.</p>'}`;
  }

  /* partite al giorno: un limite unico per tutta la mappa */
  function daySection() {
    const lim = Store.dayLimit();
    const opts = [1, 2, 3, 4, 0].map(n =>
      `<button data-n="${n}" class="${n === lim ? 'on' : ''}">${n || 'Senza limite'}</button>`).join('');
    const perLand = Games.LANDS.filter(l => Store.playedToday(l.id)).map(l => `${l.name}: ${Store.playedToday(l.id)}`).join(', ');
    const caps = Games.LANDS.filter(l => l.maxPerDay && Games.forLand(l)).map(l => `${l.name}: al massimo ${l.maxPerDay} al giorno.`).join(' ');
    return `<h2>Partite al giorno (tutta la mappa)</h2>
      <div class="row"><div class="choice" data-daylimit>${opts}</div>
      <span class="muted">Oggi: ${Store.playedToday()}${perLand ? ' (' + perLand + ')' : ''}</span></div>
      <p class="muted" style="font-size:14px">Il bambino vede una torcia per partita, sulla mappa e nei giochi: a fine partita una si spegne. All'inizio dell'ultima partita l'ultima torcia pulsa e il cucciolo sbadiglia: è il momento di dire "questa è l'ultima di oggi". Dopo l'ultima, ninna nanna nel gioco e la mappa diventa notte: tutto dorme fino a domani e resta solo il forziere da guardare. Le versioni di uno stesso gioco contano insieme. ${caps} "Senza limite" è per le prove dell'adulto.</p>`;
  }

  /* terre che si aprono dopo un'altra (il vulcano dopo il drago) */
  function openSection() {
    return Games.LANDS.filter(l => l.opensAfter && Games.forLand(l) && Games.get(Games.forLand(l))).map(l => {
      const open = Games.isOpen(l);
      const src = Games.LANDS.find(x => x.id === l.opensAfter.land);
      return `<h2>${l.name}: quando si apre</h2>
        <p class="muted">Si apre da solo dopo ${l.opensAfter.games} partite di fila a "${src.name}" finite senza uscire a metà: prima il bambino collega la mappa al "ci riesco".</p>
        <div class="row"><strong>${open ? 'Aperto' : 'Ancora nella nebbia'}</strong>
        <button data-open="${l.id}">${open ? 'Rimetti nella nebbia' : 'Apri adesso'}</button></div>`;
    }).join('');
  }

  /* modalità debug: un profilo a parte per l'adulto, che non tocca quello del bambino */
  function testSection() {
    const on = Store.isTest();
    const until = on ? new Date(Store.testUntil()).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : '';
    return `<div class="${on ? 'testbox' : ''}"><h2${on ? ' style="margin-top:0"' : ''}>Modalità debug</h2>
      <div class="row"><label class="switch"><input type="checkbox" class="test-toggle" ${on ? 'checked' : ''}><span class="slider"></span></label>
      <strong>${on ? 'Attiva fino alle ' + until : 'Spenta'}</strong></div>
      ${on ? `<p>Siete nel profilo di debug: gemme, partite, livelli e torce qui sono separati da quelli del bambino. Tutte le terre con un gioco sono aperte e, se non lo cambiate, non c'è limite di partite. Il livello di ogni gioco si sceglie qui sotto.</p>
      <div class="row"><label><input type="checkbox" class="test-intro" ${Store.get().showIntro ? 'checked' : ''}> Mostra le introduzioni della prima partita</label></div>
      <p class="muted" style="font-size:14px">Spento: si gioca subito al livello scelto. Acceso: come un bambino alla prima partita (nel drago le prime due veglie aspettano che il dito si stacchi e il cucciolo cammina sul posto; nel vulcano la prima gemma ha la leva già giusta e una mano mostra i gesti).</p>
      <div class="row"><button class="test-reset">Ricomincia il debug da zero</button></div>
      <p class="muted" style="font-size:14px">Alle ${until} si spegne da sola, la prossima volta che si torna alla mappa. Spenta, ritrovate il profilo del bambino com'era.</p>`
      : `<p class="muted">Per provare giochi e livelli senza toccare gemme, partite e livelli del bambino. Si apre un profilo a parte, con tutte le terre aperte e senza limite di partite. Sullo schermo compare una fascia arancione. Si spegne da sola dopo 3 ore.</p>`}</div>`;
  }

  function openAllLands() {
    Games.LANDS.filter(l => l.opensAfter && Games.forLand(l)).forEach(l => Store.setOpened(l.id, true));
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

  function render(container, onClose) {
    const defs = Games.all();
    container.innerHTML = `<div class="wrap">
      <button class="close primary">Torna alla mappa</button>
      <h1>Area genitori${Store.isTest() ? ' (debug)' : ''}</h1>
      <p class="muted">I dati restano solo su questo iPad, a meno che non li mandiate voi (in fondo, "Manda i dati").</p>
      ${testSection()}
      <p style="margin-top:16px">Gemme nel forziere${Store.isTest() ? ' (debug)' : ''}: <b>${Store.get().gems}</b> (il bambino non vede il numero, vede il tesoro crescere)</p>
      ${daySection()}
      ${variantSection()}
      ${openSection()}
      ${defs.map(gameSection).join('')}
      <h2>Come proporre i giochi</h2>
      <ul style="margin-left:20px">
        <li>Lo propone l'adulto, a fianco, in un momento tranquillo. La prima volta si gioca insieme.</li>
        <li>Quante partite si decide prima, qui sopra. Quando le torce sono spente la mappa dorme fino a domani e non si rinegozia: "Dormono fino a domani. Domani li svegliamo insieme."</li>
        <li>Frasi che aiutano: "Shh... si sta svegliando" (sottovoce). "Ti sei fermato appena ha smesso di russare: l'hai ascoltato bene." "Ops, ti ha visto. Cosa guardi stavolta?"</li>
        <li>Frasi da evitare: "Sei un campione." "Te l'avevo detto." "Ancora una così prendi un'altra gemma."</li>
        <li>Se gioca anche l'adulto, ogni tanto si fa vedere dal drago con calma: "Ops, mi ha visto, riprovo." Senza ridere dell'errore e senza farne una scena.</li>
        <li>Se si fa vedere apposta per vedere cosa succede, non si corregge: si rilancia. "Volevi vedere cosa fa, e l'hai visto. Riesci a fermarti prima che apra l'occhio?"</li>
        <li>Quando smettere: dopo un errore dice "non mi piace" o si allontana, discute che il drago non l'ha visto, colpisce lo schermo. Si torna alla mappa senza insistere.</li>
        <li>Le gemme non si scambiano con oggetti o tempo davanti allo schermo: servono a raccontare ("fammi vedere il tesoro del cucciolo"). Una piccola festa a sorpresa ogni tanto va bene, senza annunciarla prima.</li>
      </ul>
      <h2>Il drago fuori dallo schermo</h2>
      <ul style="margin-left:20px">
        <li>"Il drago si sveglia" può diventare una parola per fermarsi. Prima come gioco in casa (un, due, tre, stella con il drago: l'adulto fa il drago, se vede muoversi si ricomincia dal via, senza inseguimenti), poi al parco, solo dopo in strada.</li>
        <li>Stessa frase e stessa posa del gioco, detta sempre allo stesso modo. Mai come rimprovero, mai quando è già arrabbiato.</li>
        <li>Non sostituisce la mano: in strada restano la mano e le regole di sempre.</li>
      </ul>
      <h2>Dati</h2>
      <div class="row"><button class="primary share">Manda i dati</button><button class="export">Mostra i dati (JSON)</button><button class="danger reset">Azzera tutto</button></div>
      <p class="muted" style="font-size:14px">"Manda i dati" crea un file e apre la condivisione dell'iPad: scegliete AirDrop e il vostro Mac. "Azzera tutto" cancella gemme, partite, livelli e terre aperte; il limite di partite e la versione scelta restano.</p>
      <textarea class="dump" style="display:none" readonly></textarea>
    </div>`;

    container.querySelector('.close').addEventListener('click', onClose);
    container.querySelectorAll('.levels').forEach(box => {
      box.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        const g = Store.game(box.dataset.game); g.level = +b.dataset.level; Store.save();
        render(container, onClose);
      });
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
    container.querySelectorAll('[data-land]').forEach(box => {
      box.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        Store.setLandGame(box.dataset.land, b.dataset.variant);
        render(container, onClose);
      });
    });
    container.querySelectorAll('[data-auto]').forEach(cb => {
      cb.addEventListener('change', () => { Store.game(cb.dataset.auto).auto = cb.checked; Store.save(); });
    });
    const rerender = () => { document.body.classList.toggle('test-mode', Store.isTest()); render(container, onClose); };
    container.querySelector('.test-toggle').addEventListener('change', e => {
      if (e.target.checked) {
        if (!Store.startTest()) { alert('Su questo iPad non si riesce a salvare: la modalità debug non è disponibile.'); }
        else openAllLands();
      } else Store.stopTest();
      rerender();
    });
    const tIntro = container.querySelector('.test-intro');
    if (tIntro) tIntro.addEventListener('change', () => Store.setShowIntro(tIntro.checked));
    const tReset = container.querySelector('.test-reset');
    if (tReset) tReset.addEventListener('click', () => {
      if (confirm('Ricominciare il debug da zero? Si cancella solo il profilo di debug, quello del bambino non si tocca.')) { Store.resetAll(); openAllLands(); rerender(); }
    });
    container.querySelector('.share').addEventListener('click', () => shareData());
    container.querySelector('.export').addEventListener('click', () => {
      const t = container.querySelector('.dump'); t.style.display = 'block'; t.value = Store.exportJSON(); t.select();
    });
    container.querySelector('.reset').addEventListener('click', () => {
      const msg = Store.isTest() ? 'Cancellare il profilo di debug? Quello del bambino non si tocca.'
        : 'Attenzione: si cancella il tesoro del bambino (gemme, partite, livelli e terre aperte) e non si può recuperare. Il limite di partite e la versione scelta restano. Per provare i giochi usate invece la modalità debug. Cancellare?';
      if (confirm(msg)) { Store.resetAll(); if (Store.isTest()) openAllLands(); render(container, onClose); }
    });
  }

  window.ParentsScreen = { render };
})();
