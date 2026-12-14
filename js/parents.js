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
    let limitRow = '';
    if (def.dailyLimit) {
      const lim = g.limit === undefined ? def.dailyLimit : g.limit;
      const opts = [1, 2, 3, 4, 0].map(n =>
        `<button data-n="${n}" class="${n === lim ? 'on' : ''}">${n || 'Senza limite'}</button>`).join('');
      limitRow = `<div class="row"><strong>Partite al giorno</strong><div class="choice" data-limit="${def.id}">${opts}</div>
        <span class="muted">Oggi: ${Store.playedToday(def.id)}</span></div>
        <p class="muted" style="font-size:14px">Il bambino vede una torcia per ogni partita: a fine partita una si spegne. Dopo l'ultima il cucciolo si addormenta accanto al drago con una ninna nanna e resta solo la mappa. "Senza limite" è per le prove dell'adulto.</p>`;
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
      ${limitRow}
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

  function render(container, onClose) {
    const defs = Games.all();
    container.innerHTML = `<div class="wrap">
      <button class="close primary">Torna alla mappa</button>
      <h1>Area genitori</h1>
      <p class="muted">I dati restano solo su questo iPad.</p>
      <p style="margin-top:16px">Gemme nel forziere: <b>${Store.get().gems}</b> (il bambino non vede il numero, vede il tesoro crescere)</p>
      ${variantSection()}
      ${defs.map(gameSection).join('')}
      <h2>Come proporre i giochi</h2>
      <ul style="margin-left:20px">
        <li>Lo propone l'adulto, a fianco, in un momento tranquillo. La prima volta si gioca insieme.</li>
        <li>Quante partite si decide prima, qui sopra. Quando le torce sono spente il drago dorme fino a domani e non si rinegozia: "Dorme fino a domani. Domani lo svegliamo insieme."</li>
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
      <div class="row"><button class="export">Mostra i dati (JSON)</button><button class="danger reset">Azzera tutto</button></div>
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
    container.querySelectorAll('[data-limit]').forEach(box => {
      box.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        Store.game(box.dataset.limit).limit = +b.dataset.n; Store.save();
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
    container.querySelector('.export').addEventListener('click', () => {
      const t = container.querySelector('.dump'); t.style.display = 'block'; t.value = Store.exportJSON(); t.select();
    });
    container.querySelector('.reset').addEventListener('click', () => {
      if (confirm('Cancellare gemme e partite da questo iPad?')) { Store.resetAll(); render(container, onClose); }
    });
  }

  window.ParentsScreen = { render };
})();
