/* Area genitori: livelli, andamento delle partite, istruzioni.
   Si apre tenendo premuto l'ingranaggio sulla mappa. */
(function () {
  function fmtDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' }) + ' ' +
      d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  }

  function gameSection(def) {
    const g = Store.game(def.id);
    const sessions = g.sessions.slice().reverse();
    const levels = Object.keys(def.levels).map(n =>
      `<button data-level="${n}" class="${+n === g.level ? 'on' : ''}">${n}</button>`).join('');
    const rows = sessions.slice(0, 40).map(s => `<tr>
        <td>${fmtDate(s.date)}</td><td>${s.level}</td><td>${s.gems}${s.completed ? '' : ' (uscito)'}</td>
        <td>${s.awakes}</td><td>${s.stops}</td><td>${s.still}</td><td>${s.caught}</td>
        <td>${s.stirs ? s.stirStops + '/' + s.stirs : '-'}</td><td>${s.avgReaction != null ? s.avgReaction + ' ms' : '-'}</td>
        <td>${Math.round(s.seconds / 60 * 10) / 10} min</td></tr>`).join('');
    return `
      <h2>${def.title}</h2>
      <p class="muted">${def.skill}</p>
      <ul style="margin:12px 0 0 20px">${def.guide.map(x => `<li>${x}</li>`).join('')}</ul>
      <div class="row" style="margin-top:16px"><strong>Livello</strong><div class="levels" data-game="${def.id}">${levels}</div></div>
      <div class="row"><label><input type="checkbox" data-auto="${def.id}" ${g.auto ? 'checked' : ''}> Livello automatico</label></div>
      <h2 style="font-size:17px">Partite</h2>
      ${sessions.length ? `<div style="overflow-x:auto"><table>
        <thead><tr><th>Quando</th><th>Liv.</th><th>Gemme</th><th>Risvegli</th><th>Fermato</th><th>Già fermo</th><th>Visto</th><th>Falsi allarmi</th><th>Reazione</th><th>Durata</th></tr></thead>
        <tbody>${rows}</tbody></table></div>
        <p class="muted" style="margin-top:12px;font-size:14px">
        <b>Risvegli</b>: volte in cui il drago ha aperto gli occhi. <b>Fermato</b>: stava camminando e ha staccato il dito in tempo.
        <b>Già fermo</b>: quando il drago si è svegliato non stava camminando, di solito perché ha colto il preavviso.
        <b>Visto</b>: rotoloni. <b>Falsi allarmi</b>: volte in cui si è fermato su quelle in cui il drago ha solo sbuffato nel sonno.
        <b>Reazione</b>: tempo medio tra l'apertura degli occhi e il dito staccato.</p>`
        : '<p class="muted">Ancora nessuna partita.</p>'}`;
  }

  function render(container, onClose) {
    const defs = Games.all();
    container.innerHTML = `<div class="wrap">
      <button class="close primary">Torna alla mappa</button>
      <h1>Area genitori</h1>
      <p class="muted">I dati restano solo su questo iPad.</p>
      <p style="margin-top:16px">Gemme nel forziere: <b>${Store.get().gems}</b></p>
      ${defs.map(gameSection).join('')}
      <h2>Come proporre i giochi</h2>
      <ul style="margin-left:20px">
        <li>Lo propone l'adulto, a fianco, in un momento tranquillo. Partite brevi: una o due, poi si smette mentre è ancora divertente.</li>
        <li>Si gioca insieme alla prima volta: l'adulto prova, sbaglia apposta e ride del rotolone.</li>
        <li>Si commenta l'aspettare, non il risultato: "hai aspettato che si riaddormentasse", non "bravo, hai vinto".</li>
        <li>Le gemme del forziere possono valere qualcosa di vero, da decidere insieme (per esempio una storia di draghi in più la sera).</li>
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
