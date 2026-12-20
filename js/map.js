/* La mappa del percorso: le terre sono le funzioni esecutive.
   Le terre con un gioco pronto si accendono, le altre restano nella nebbia
   ("ancora da esplorare", mai "bloccate"). */
(function () {
  const POS = {
    grotta:  { x: 230, y: 560 },
    ponte:   { x: 450, y: 330 },
    bosco:   { x: 660, y: 560 },
    torre:   { x: 880, y: 300 },
    vulcano: { x: 1060, y: 520 }
  };

  const ART = {
    grotta: `
      <ellipse cx="0" cy="40" rx="130" ry="40" fill="#A7C483"/>
      <path d="M-110,40 Q-90,-80 0,-90 Q90,-80 110,40 Z" fill="#8E7F6A"/>
      <path d="M-60,40 Q-55,-30 0,-34 Q55,-30 60,40 Z" fill="#2B2440"/>
      <g class="sleepyHead"><ellipse cx="0" cy="22" rx="34" ry="20" fill="#D2553A"/><ellipse cx="-24" cy="28" rx="18" ry="11" fill="#D2553A"/>
      <path d="M-4,16 q8,6 16,0" fill="none" stroke="#5A1E12" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M8,4 l8,-16 l6,16 z" fill="#F2C46D"/></g>
      <g fill="#fff" font-weight="800" font-family="Avenir Next, Nunito, sans-serif"><text class="mz" x="34" y="-6" font-size="22">z</text><text class="mz mz2" x="50" y="-26" font-size="30">Z</text></g>`,
    ponte: `
      <path d="M-140,30 Q0,60 140,30 L140,60 Q0,90 -140,60 Z" fill="#7CC2E8"/>
      <path d="M-90,30 Q0,-50 90,30" fill="none" stroke="#9A6B43" stroke-width="18"/>
      <g stroke="#9A6B43" stroke-width="6"><path d="M-60,10 v-28"/><path d="M-20,-8 v-28"/><path d="M20,-8 v-28"/><path d="M60,10 v-28"/></g>`,
    bosco: `
      <ellipse cx="0" cy="50" rx="130" ry="30" fill="#A7C483"/>
      <g><rect x="-74" y="0" width="12" height="50" fill="#7A5434"/><circle cx="-68" cy="-12" r="38" fill="#5E9E4E"/></g>
      <g><rect x="-6" y="-20" width="14" height="70" fill="#7A5434"/><circle cx="0" cy="-40" r="48" fill="#E39A3B"/></g>
      <g><rect x="62" y="6" width="12" height="44" fill="#7A5434"/><circle cx="68" cy="-6" r="34" fill="#4F8BC9"/></g>`,
    torre: `
      <ellipse cx="0" cy="70" rx="100" ry="24" fill="#A7C483"/>
      <rect x="-38" y="-70" width="76" height="140" fill="#B9A58A"/>
      <path d="M-50,-70 L0,-130 L50,-70 Z" fill="#6B5BA8"/>
      <rect x="-12" y="20" width="24" height="50" rx="12" fill="#4A3E63"/>
      <rect x="-10" y="-40" width="20" height="26" rx="10" fill="#4A3E63"/>`,
    vulcano: `
      <ellipse cx="0" cy="60" rx="140" ry="30" fill="#A7C483"/>
      <path d="M-120,60 L-30,-70 L30,-70 L120,60 Z" fill="#8E6A55"/>
      <path d="M-30,-70 L30,-70 L18,-50 L-18,-50 Z" fill="#F28A3B"/>
      <g fill="#E6E1F0" opacity=".9"><circle cx="0" cy="-92" r="16"/><circle cx="18" cy="-112" r="20"/><circle cx="-6" cy="-134" r="14"/></g>`
  };

  const FOG = `<g class="fog" opacity=".88">
      <ellipse cx="-60" cy="0" rx="90" ry="60" fill="#FBF6EA"/><ellipse cx="50" cy="-20" rx="100" ry="70" fill="#FBF6EA"/>
      <ellipse cx="10" cy="40" rx="120" ry="55" fill="#F7F0DE"/><ellipse cx="-20" cy="-60" rx="70" ry="45" fill="#FBF6EA"/>
    </g>`;

  const ZZZ = `<g fill="#fff" stroke="#2B2440" stroke-width="1.5" font-weight="800" font-family="Avenir Next, Nunito, sans-serif"><text class="mz" x="40" y="-60" font-size="26">z</text><text class="mz mz2" x="58" y="-84" font-size="34">Z</text></g>`;
  const ZZZ_BABY = `<g fill="#fff" font-weight="800" font-family="Avenir Next, Nunito, sans-serif"><text class="mz" x="24" y="-62" font-size="20">z</text><text class="mz mz2" x="36" y="-80" font-size="26">Z</text></g>`;

  function mapTorch(x, y, out, last) {
    return `<g class="mtorch${out ? ' out' : ''}${last ? ' last' : ''}" transform="translate(${x},${y})">
      <circle class="glow" r="26" fill="#FFD27A" opacity=".35"/>
      <rect x="-5" y="0" width="10" height="34" rx="3" fill="#7A5434"/>
      <path d="M-11,2 h22 l-4,8 h-14 z" fill="#5A3E26"/>
      <g class="fire"><path d="M0,-26 C10,-14 12,-4 0,2 C-12,-4 -10,-14 0,-26 Z" fill="#F28A3B"/>
      <path d="M0,-16 C5,-9 6,-3 0,1 C-6,-3 -5,-9 0,-16 Z" fill="#FFE08A"/></g>
    </g>`;
  }

  const CSS = `
#map-root .mtorch .fire { transform-box: fill-box; transform-origin: 50% 100%; animation: mflick .4s ease-in-out infinite alternate; }
@keyframes mflick { to { transform: scale(1.06, .92); } }
#map-root .mtorch.out .fire, #map-root .mtorch.out .glow { display: none; }
#map-root .mtorch.last .glow { transform-box: fill-box; transform-origin: 50% 50%; animation: lastGlow 1.1s ease-in-out infinite alternate; }
@keyframes lastGlow { from { transform: scale(.9); opacity: .3; } to { transform: scale(1.7); opacity: .75; } }
#map-root .land.asleep { filter: saturate(.6); }
#map-root .baby.sleeping { animation: none; transform: rotate(8deg) translate(0, 6px); }
#map-root { position:absolute; inset:0; background:#E8D6AE; }
#map-root .land.ready { cursor:pointer; }
#map-root .land.ready .ring { animation: landPulse 1.8s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 50%; }
#map-root .land.still .ring { animation: none; opacity: .55; }
#map-root .land.lifting .fog { animation: fogAway 3s ease-in .5s forwards; }
@keyframes fogAway { to { opacity: 0; transform: translate(0,-40px) scale(1.35); } }
#map-root .land.lifting .fog ellipse:nth-child(odd) { animation: fogLeft 3s ease-in .5s forwards; }
#map-root .land.lifting .fog ellipse:nth-child(even) { animation: fogRight 3s ease-in .5s forwards; }
@keyframes fogLeft { to { transform: translateX(-160px); } }
@keyframes fogRight { to { transform: translateX(160px); } }
#map-root .land.lifting .ring { animation: revealRing 1s ease-in-out 3.4s 2 both; transform-box: fill-box; transform-origin: 50% 50%; }
@keyframes revealRing { 0% { opacity: 0; transform: scale(.9); } 50% { opacity: 1; transform: scale(1.1); } 100% { opacity: .55; transform: scale(1); } }
#map-root .revealBow { animation: revealBow 2.3s ease-in-out 3.5s both; }
@keyframes revealBow { 0% { opacity: 0; } 25%, 70% { opacity: .95; } 100% { opacity: 0; } }
#map-root .babyTurn { transition: transform .5s ease-in-out; }
@keyframes landPulse { 0%,100% { transform: scale(1); opacity:.8; } 50% { transform: scale(1.08); opacity:.3; } }
#map-root .mz { animation: mz 2.4s ease-in-out infinite; } #map-root .mz2 { animation-delay: .6s; }
@keyframes mz { 0% { opacity:0; transform: translate(0,6px);} 40% {opacity:1;} 100% { opacity:0; transform: translate(8px,-12px);} }
#map-root .fog ellipse { animation: drift 7s ease-in-out infinite alternate; }
#map-root .fog ellipse:nth-child(2) { animation-duration: 9s; }
@keyframes drift { from { transform: translateX(-6px); } to { transform: translateX(8px); } }
#map-root .chestShine { animation: chestShine 2.4s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: 50% 50%; }
@keyframes chestShine { from { transform: scale(.9); } to { transform: scale(1.08); } }
#map-root .baby { animation: babyBob 1.6s ease-in-out infinite; }
@keyframes babyBob { 50% { transform: translateY(-6px); } }
#map-root .gear { position:absolute; top: calc(14px + env(safe-area-inset-top)); right: calc(14px + env(safe-area-inset-right));
  width:56px; height:56px; border-radius:50%; border:none; background: rgba(43,36,64,.12); display:flex; align-items:center; justify-content:center; }
#map-root .gear svg { width:30px; height:30px; }
#map-root .gear .prog { position:absolute; inset:0; }
#map-root .chestInner.bump { animation: chestBump .32s ease-out; }
@keyframes chestBump { 30% { transform: translateY(-10px) rotate(-2deg); } 60% { transform: translateY(0) rotate(1deg); } }
#map-root .home.open { cursor:pointer; }
#map-root .guideHand { animation: guideHand 1.2s ease-in-out infinite; }
@keyframes guideHand { 50% { transform: translate(-6px,-10px); } }
#map-root.busy .stage { pointer-events: none; }
#map-root .who { position:absolute; top: calc(14px + env(safe-area-inset-top)); left: calc(14px + env(safe-area-inset-left));
  width:84px; height:84px; border-radius:50%; border:5px solid #FFE08A; background:#FBF6EA; padding:0; box-shadow:0 3px 0 rgba(0,0,0,.12); }
#map-root .who svg { width:100%; height:100%; }
`;
  // il cestino di vimini della draghina, al posto del forziere
  const BASKET = `<path d="M-70,-38 C-62,-118 62,-118 70,-38" fill="none" stroke="#8B5E2B" stroke-width="11" stroke-linecap="round"/>
    <path d="M-92,-34 L92,-34 L74,50 L-74,50 Z" fill="#D9A45B" stroke="#8B5E2B" stroke-width="6" stroke-linejoin="round"/>
    <g fill="none" stroke="#B07A38" stroke-width="5" stroke-linecap="round"><path d="M-86,-10 H86"/><path d="M-80,14 H80"/><path d="M-76,36 H76"/></g>
    <g stroke="#8B5E2B" stroke-width="4" stroke-linecap="round">${[-60, -30, 0, 30, 60].map(x => `<path d="M${x},-30 V46"/>`).join('')}</g>
    <rect x="-98" y="-44" width="196" height="16" rx="8" fill="#C48A45" stroke="#8B5E2B" stroke-width="5"/>`;
  const HAND = 'M-10,-40 v60 m0,-30 c0,-10 18,-10 18,0 v20 m0,-14 c0,-10 16,-10 16,0 v16 m0,-10 c0,-8 14,-8 14,0 v24 c0,26 -18,40 -40,40 c-18,0 -26,-10 -34,-24 l-14,-26 c-6,-10 6,-16 14,-8 l10,10 v-48 c0,-12 26,-12 26,0';
  const HOUSE = '<path d="M-34,10 L0,-36 L34,10 Z" fill="#D2553A"/><path d="M-10,10 L0,-8 L10,10 Z" fill="#7A2A1A"/>';
  // la casetta diventata tana: parete chiara, tetto più grande, porta tonda, finestrella accesa
  const TANA = `<g transform="translate(0,-4) scale(1.3)"><rect x="-26" y="-8" width="52" height="24" rx="3" fill="#FBF6EA" stroke="#9A6B43" stroke-width="3"/>
    <path d="M-34,-6 L0,-40 L34,-6 Z" fill="#D2553A" stroke="#A8402C" stroke-width="2"/>
    <path d="M-7,16 v-8 a7,7 0 0 1 14,0 v8 Z" fill="#7A5434"/><circle cx="16" cy="2" r="5" fill="#FFE08A" stroke="#9A6B43" stroke-width="2"/></g>`;
  const RIBBON = `<g class="ribbon" transform="translate(0,-6)"><path d="M-3,6 l-8,20 l6,-2 l3,6 Z M3,6 l8,20 l-6,-2 l-3,6 Z" fill="#4FA6D8"/>
    <ellipse cx="-13" cy="-2" rx="13" ry="8" fill="#7CC7F0" stroke="#4FA6D8" stroke-width="2.5"/>
    <ellipse cx="13" cy="-2" rx="13" ry="8" fill="#7CC7F0" stroke="#4FA6D8" stroke-width="2.5"/><circle r="6" fill="#4FA6D8"/></g>`;

  function gem(size, color) {
    const s = size;
    return `<polygon points="0,${-s} ${s * 0.85},${-s * 0.25} ${s * 0.55},${s} ${-s * 0.55},${s} ${-s * 0.85},${-s * 0.25}" fill="${color}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`;
  }
  const COLORS = ['#4FB6E8', '#E8508A', '#5FCB7A', '#B07BE8', '#F2B632'];

  function render(container, onOpen, onParents, onTana, onHome) {
    const who = Store.profile();
    if (!document.getElementById('css-map')) {
      const st = document.createElement('style'); st.id = 'css-map'; st.textContent = CSS; document.head.appendChild(st);
    }
    Store.tanaDaily();
    Games.openNow();   // il ponte: si apre qui, alla prima apertura della mappa della giornata, se la regola è soddisfatta
    const store = Store.get();
    const lands = Games.LANDS;

    // sentiero tratteggiato che collega le terre
    const pts = [{ x: 70, y: 720 }].concat(lands.map(l => POS[l.id]));
    let d = `M${pts[0].x},${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      d += ` Q${(a.x + b.x) / 2},${Math.max(a.y, b.y) + 90} ${b.x},${b.y}`;
    }

    /* giornata: una torcia per partita (limite unico per tutta la mappa).
       Finite le partite, la mappa è di notte: tutto dorme, resta il forziere. */
    const day = Games.day();
    let landsSVG = '';
    let current = null;
    const revealing = [];
    lands.forEach(l => {
      const p = POS[l.id];
      const gid = Games.forLand(l);
      const exists = !!(gid && Games.get(gid)) && Games.isOpen(l);
      const asleep = exists && Games.day(l.id).asleep;
      const ready = exists && !asleep;
      if (exists) current = l;
      const reveal = exists && Store.revealPending(l.id);
      if (reveal) revealing.push(l);
      // il giorno in cui si è alzata la nebbia la terra nuova non pulsa: un bagliore fermo, nessun invito insistente
      const still = exists && (reveal || (Store.get().revealDay || {})[l.id] === Store.today());
      landsSVG += `<g class="land ${ready ? 'ready' : ''}${asleep ? ' asleep' : ''}${still ? ' still' : ''}" data-land="${l.id}" data-game="${ready ? gid : ''}" transform="translate(${p.x},${p.y})">
        ${ready ? '<ellipse class="ring" cx="0" cy="10" rx="160" ry="120" fill="none" stroke="#F2B632" stroke-width="8"/>' : ''}
        ${ready ? '<ellipse class="hit" cx="0" cy="10" rx="150" ry="110" fill="#fff" opacity="0"/>' : ''}
        ${ART[l.id]}
        ${exists && !reveal ? '' : FOG}
        ${reveal ? '<g class="revealBow" opacity="0">' + [['#F28A3B', 0], ['#F2C94A', 9], ['#7CC96B', 18], ['#5AB4E6', 27], ['#9B7BD8', 36]].map(([c, k]) => `<path d="M${-110 + k},-20 A${110 - k},${90 - k * 0.7} 0 0 1 ${110 - k},-20" fill="none" stroke="${c}" stroke-width="9"/>`).join('') + '</g>' : ''}
        ${asleep && l.id !== 'grotta' ? ZZZ : ''}
      </g>`;
    });
    let torches = '';
    if (day.limit > 0) {
      const w = 70, x0 = 600 - (day.limit - 1) * w / 2;
      for (let i = 0; i < day.limit; i++) torches += mapTorch(x0 + i * w, 70, i < day.done || day.night, !day.night && day.limit - day.done === 1 && i === day.done);
    }

    /* forziere con le gemme raccolte. Nessun numero (niente punteggio visibile):
       il tesoro cresce a vista. Prime 24 gemme sul forziere, poi si spargono
       intorno (fino a 72), poi il forziere brilla sempre di più. */
    const n = Store.chestGems();   // le gemme diventate oggetti stanno nella tana
    let pile = '';
    for (let i = 0; i < Math.min(n, 24); i++) {
      const row = Math.floor(i / 8), col = i % 8;
      pile += `<g transform="translate(${-77 + col * 22 + (row % 2) * 11},${-44 - row * 16})">${gem(10, COLORS[i % COLORS.length])}</g>`;
    }
    let spill = '';
    for (let i = 24; i < Math.min(n, 72); i++) {
      const k = i - 24;                        // posizioni fisse, a girasole, sul prato davanti al forziere
      const a = k * 2.399, rr = Math.sqrt((k + 0.5) / 48);
      const x = -170 + Math.cos(a) * rr * 140, y = 48 + Math.sin(a) * rr * 26;
      spill += `<g class="lawnGem" data-i="${i}" data-x="${x.toFixed(0)}" data-y="${y.toFixed(0)}" data-c="${COLORS[i % COLORS.length]}" transform="translate(${x.toFixed(0)},${y.toFixed(0)})">${gem(9, COLORS[i % COLORS.length])}</g>`;
    }
    const shine = n > 72 ? Math.min(1, (n - 72) / 60) : 0;

    const cur = current ? POS[current.id] : POS.grotta;
    const tana = Store.tana();
    const hasTana = who === 'verde' && (tana.objects.length > 0 || !!(tana.current && tana.current.pieces.length));   // per ora la tana è solo del cucciolo
    // la tana si visita anche di notte (dentro dormono); la sera, a torce spente, il fiocco porta alla scena
    const homeOpen = who === 'verde' && !!tana.firstSeen;
    const pending = Store.tanaPending();

    container.innerHTML = `<div id="map-root">
      <svg class="stage" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid meet">
        <rect width="1200" height="800" fill="#F4E7C8"/>
        <path d="M0,0 H1200 V800 H0 Z" fill="none" stroke="#C9AE7A" stroke-width="24"/>
        <g opacity=".35" fill="#C9AE7A">
          <circle cx="120" cy="120" r="3"/><circle cx="1100" cy="90" r="4"/><circle cx="980" cy="740" r="3"/><circle cx="330" cy="720" r="4"/>
        </g>
        <path d="${d}" fill="none" stroke="#B08A55" stroke-width="8" stroke-dasharray="4 18" stroke-linecap="round" pointer-events="none"/>
        <!-- casa di partenza -->
        <g class="home${homeOpen ? ' open' : ''}" transform="translate(70,720)"><circle r="70" cy="-20" fill="transparent"/><g class="homeArt">${hasTana ? TANA : HOUSE}</g></g>
        ${landsSVG}
        <g class="torches">${torches}</g>
        ${day.night ? '<rect class="nightVeil" width="1200" height="800" fill="#1E2346" opacity=".42" pointer-events="none"/>' : ''}
        <!-- il cucciolo sulla terra attuale (di notte dorme) -->
        <g transform="translate(${cur.x - 120},${cur.y + 70})">${day.night ? ZZZ_BABY : ''}<g class="babyTurn"><g class="baby${day.night ? ' sleeping' : ''}">
          ${Characters.small(who)}
        </g></g></g>
        <!-- forziere -->
        <g class="chest" transform="translate(1060,700)">
          ${shine ? `<circle class="chestShine" r="150" fill="#FFE08A" opacity="${(0.15 + shine * 0.35).toFixed(2)}"/>` : ''}
          <g class="spill">${spill}</g>
          <g class="chestInner">
          ${who === 'lilla' ? BASKET : `<rect x="-90" y="-40" width="180" height="90" rx="12" fill="#9A6B43" stroke="#6B4A2E" stroke-width="6"/>
          <rect x="-90" y="-40" width="180" height="22" fill="#B98552"/>
          <rect x="-14" y="-24" width="28" height="30" rx="5" fill="#F2B632" stroke="#6B4A2E" stroke-width="4"/>`}
          ${pending ? RIBBON : ''}
          ${pile}
          </g>
        </g>
        <g class="flyLayer"></g>
      </svg>
      ${onHome ? `<button class="who" aria-label="Casetta"><svg viewBox="-40 -75 80 80"><g transform="translate(${who === 'lilla' ? -6 : -8},0)">${Characters.small(who)}</g></svg></button>` : ''}
      ${Novita.BUTTON}
      <button class="gear" aria-label="Area genitori">
        <svg class="prog" viewBox="0 0 56 56"><circle cx="28" cy="28" r="25" fill="none" stroke="#2B2440" stroke-width="4" stroke-dasharray="157" stroke-dashoffset="157" transform="rotate(-90 28 28)"/></svg>
        <svg viewBox="0 0 24 24"><path fill="#6B6478" d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm9 4c0-.6-.1-1.1-.2-1.6l2-1.6-2-3.4-2.4 1a8 8 0 0 0-2.8-1.6L15.2 2h-4l-.4 2.6a8 8 0 0 0-2.8 1.6l-2.4-1-2 3.4 2 1.6a8 8 0 0 0 0 3.2l-2 1.6 2 3.4 2.4-1c.8.7 1.8 1.3 2.8 1.6l.4 2.6h4l.4-2.6c1-.3 2-.9 2.8-1.6l2.4 1 2-3.4-2-1.6c.1-.5.2-1 .2-1.6z"/></svg>
      </button>
    </div>`;

    /* la nebbia si alza su una terra appena aperta (il ponte): circa 5 secondi, una volta sola.
       La scena si segna come vista subito: se viene interrotta, la terra resta aperta e non si ripete. */
    if (revealing.length) {
      const rootEl = container.querySelector('#map-root');
      rootEl.classList.add('busy');
      const today = Store.today();
      revealing.forEach(l => {
        Store.setReveal(l.id, 'seen');
        const s = Store.get(); s.revealDay = Object.assign({}, s.revealDay, { [l.id]: today }); Store.save();
        const g = container.querySelector(`.land[data-land="${l.id}"]`);
        g.classList.add('lifting');
        // il cucciolo si gira verso la terra
        const turn = container.querySelector('.babyTurn');
        if (turn && cur.x > POS[l.id].x) { turn.style.transform = 'scale(-1,1)'; setTimeout(() => { turn.style.transform = ''; }, 4600); }
        try { Sound.noise(2.6, 'bandpass', 900, 0.8, 0.05, 0.6, 400); } catch (e) { /* va bene così */ }
        [523, 659, 784, 988, 1175].forEach((f, i) => setTimeout(() => { try { Sound.tone('sine', f, f, 0.5, 0.07); } catch (e) { /* va bene così */ } }, 3400 + i * 170));
      });
      setTimeout(() => { if (rootEl.isConnected) rootEl.classList.remove('busy'); }, 5200);
    }

    // apertura al rilascio del dito, se era iniziato sulla stessa terra
    container.querySelectorAll('.land.ready').forEach(g => {
      let down = false;
      g.addEventListener('pointerdown', () => { down = true; });
      g.addEventListener('pointerleave', () => { down = false; });
      g.addEventListener('pointerup', () => {
        if (!down) return; down = false;
        Sound.unlock(); Sound.tap(); onOpen(g.dataset.game);
      });
    });

    /* forziere: con il fiocco parte la scena della tana; senza, tintinna e basta.
       Il traguardo lo avvia l'adulto, tenendo premuto 1,5 secondi: un tocco breve dà solo la buonanotte
       e il traguardo passa alla sera dopo. */
    const root = container.querySelector('#map-root');
    const svgEl = container.querySelector('svg.stage');
    const chest = container.querySelector('.chest');
    let chestDown = false, holdTimer = null;
    const clearHold = () => { clearTimeout(holdTimer); holdTimer = null; };
    chest.addEventListener('pointerdown', () => {
      if (root.classList.contains('busy')) return;
      chestDown = true;
      const p = Store.tanaPending();
      if (p && p.finale && onTana) holdTimer = setTimeout(() => { holdTimer = null; chestDown = false; Sound.unlock(); startTana(Store.tanaPending()); }, 1500);
    });
    chest.addEventListener('pointerleave', () => { chestDown = false; clearHold(); });
    chest.addEventListener('pointercancel', () => { chestDown = false; clearHold(); });
    chest.addEventListener('contextmenu', e => e.preventDefault());
    chest.addEventListener('pointerup', () => {
      clearHold();
      if (!chestDown || root.classList.contains('busy')) return; chestDown = false;
      Sound.unlock();
      let p = Store.tanaPending();
      if (!p || !onTana) { jingle(); return; }
      if (p.finale) {
        // tocco breve sul traguardo: la sera solo buonanotte, la mattina tintinna
        if (!p.evening) { jingle(); return; }
        p = { kind: 'goodnight', count: 0, evening: true };
      }
      startTana(p);
    });
    const home = container.querySelector('.home');
    let homeDown = false;
    home.addEventListener('pointerdown', () => { homeDown = true; });
    home.addEventListener('pointerleave', () => { homeDown = false; });
    home.addEventListener('pointerup', () => {
      if (!homeDown) return; homeDown = false;
      if (!home.classList.contains('open') || !onTana) return;
      Sound.unlock(); Sound.tap(); onTana({ mode: 'visit' });
    });
    // la prima volta e la sera: se dopo 5 secondi nessuno tocca il forziere, compare la mano
    if (pending && (pending.kind === 'first' || pending.evening)) {
      setTimeout(() => {
        if (!chest.isConnected || root.classList.contains('busy')) return;
        chest.insertAdjacentHTML('beforeend', `<g class="guideHand" transform="translate(60,40)"><g transform="scale(.8)"><path d="${HAND}" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/></g></g>`);
      }, 5000);
    }

    function jingle() {
      const inner = chest.querySelector('.chestInner');
      inner.classList.remove('bump'); void inner.getBBox(); inner.classList.add('bump');
      [1568, 1976, 2349].forEach((f, i) => Sound.tone('sine', f, f, 0.18, 0.07, i * 0.06));
    }

    /* le gemme del prato volano alla casetta, poi si entra nella tana */
    function startTana(p) {
      if (!p) return;
      const tapAt = performance.now();
      root.classList.add('busy');
      chest.querySelectorAll('.guideHand, .ribbon').forEach(e => e.remove());
      // la sera senza pezzi: nessuna gemma vola, si entra nella tana a dare la buonanotte
      if (p.kind === 'goodnight') {
        Store.tanaGoodnight();
        Sound.tone('sine', 660, 520, 0.4, 0.08);
        setTimeout(() => { if (svgEl.isConnected) onTana({ mode: 'goodnight', tapAt }); }, 500);
        return;
      }
      const lawn = [...chest.querySelectorAll('.lawnGem')].sort((a, b) => +a.dataset.i - +b.dataset.i);
      const count = p.replay ? 1 : p.count;
      // le ultime gemme del prato: i loro colori finiscono nei castoni
      const flying = lawn.slice(-10 * count);
      let made;
      if (p.replay) made = Store.tanaReplayFirst();
      else {
        const lists = [];
        for (let k = 0; k < count; k++) lists.push(flying.slice(k * 10, k * 10 + 10).map(g => g.dataset.c));
        made = Store.tanaTake(lists);   // salvato prima dell'animazione
      }
      const T = p.kind === 'first' ? { lift: 1.6, fly: 1.6, morph: 2.6, zoom: [3.0, 4.0], end: 4.0 }
        : p.kind === 'normal' || p.kind === 'finale' ? { lift: 0.4, fly: 1.0, morph: -1, zoom: null, end: 1.4 }
        : { lift: 0.2, fly: 0.6, morph: -1, zoom: null, end: 0.8 };
      const layer = container.querySelector('.flyLayer');
      const HX = 70, HY = 706;
      // nella ripetuta della prima volta le gemme sono già nella tana: volano gemme uguali, ma il prato non cambia
      // nella ripetuta il prato può averne meno di 10: le altre partono dal coperchio
      const sources = flying.map(g => ({ g, x: +g.dataset.x, y: +g.dataset.y }));
      while (p.replay && sources.length < 10) sources.unshift({ g: null, x: -60 + sources.length * 12, y: -52 });
      const gems = sources.map(({ g, x: sx, y: sy }, j) => {
        const x = 1060 + sx, y = 700 + sy;
        if (!p.replay) g.style.display = 'none';
        const el = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        el.innerHTML = gem(9, p.replay ? made.colors[0][j % 10] : g.dataset.c);
        el.setAttribute('transform', `translate(${x},${y})`);
        layer.appendChild(el);
        return { el, x, y, j };
      });
      const total = gems.length;
      const ease = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
      const fired = {};
      const t0 = performance.now();
      const step = (now) => {
        if (!svgEl.isConnected) return;
        const t = (now - t0) / 1000;
        gems.forEach(({ el, x, y, j }) => {
          const ls = (j / total) * T.lift * 0.85, lk = Math.min(1, Math.max(0, (t - ls) / 0.2));
          if (t >= ls && !fired['l' + j] && p.kind === 'first') { fired['l' + j] = true; Sound.tone('sine', 1500, 1500, 0.05, 0.07); }
          const fs = T.lift + (j / total) * T.fly * 0.3, fd = T.fly * 0.7;
          const fk = ease(Math.min(1, Math.max(0, (t - fs) / fd)));
          const ly = y - 26 * lk;
          const cx = (x + HX) / 2, cy = Math.min(ly, HY) - 260;
          const px = (1 - fk) * (1 - fk) * x + 2 * (1 - fk) * fk * cx + fk * fk * HX;
          const py = (1 - fk) * (1 - fk) * ly + 2 * (1 - fk) * fk * cy + fk * fk * HY;
          const sc = 1 - 0.4 * fk;
          el.setAttribute('transform', `translate(${px.toFixed(1)},${py.toFixed(1)}) scale(${sc.toFixed(2)})`);
          el.style.display = fk >= 1 ? 'none' : '';
        });
        if (t >= T.lift && !fired.swoosh) { fired.swoosh = true; Sound.noise(Math.max(0.4, T.fly), 'bandpass', 2000, 1, 0.06, 0.2); }
        if (T.morph >= 0 && t >= T.morph && !fired.morph) {
          fired.morph = true;
          container.querySelector('.homeArt').innerHTML = TANA;
          Sound.tone('sine', 420, 880, 0.1, 0.14);
        }
        if (T.zoom) {
          const zk = ease(Math.min(1, Math.max(0, (t - T.zoom[0]) / (T.zoom[1] - T.zoom[0]))));
          const w = 1200 - (1200 - 120) * zk, h = w * 800 / 1200;
          const vx = (HX - 60) * zk, vy = (HY - 40 - 0) * zk;
          svgEl.setAttribute('viewBox', `${vx.toFixed(1)} ${vy.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
        }
        if (t < T.end) requestAnimationFrame(step);
        else onTana({ mode: 'scene', kind: p.kind, made, replay: !!p.replay, tapAt, evening: !!p.evening });
      };
      requestAnimationFrame(step);
    }

    // in due: la faccina di chi gioca riporta alla casetta, dove si sceglie chi gioca (non spende partite)
    const whoBtn = container.querySelector('.who');
    if (whoBtn) {
      let wd = false;
      whoBtn.addEventListener('pointerdown', () => { wd = true; });
      whoBtn.addEventListener('pointerleave', () => { wd = false; });
      whoBtn.addEventListener('pointerup', () => {
        if (!wd || root.classList.contains('busy')) return; wd = false;
        Sound.unlock(); Sound.tap(); onHome();
      });
    }

    Novita.wire(container);
    // l'area genitori si apre tenendo premuto l'ingranaggio per 1,5 secondi
    const gear = container.querySelector('.gear');
    const ring = gear.querySelector('.prog circle');
    let t = null, start = 0, rafId = null;
    const tick = (now) => {
      const k = Math.min(1, (now - start) / 1500);
      ring.setAttribute('stroke-dashoffset', 157 * (1 - k));
      if (k >= 1) { cancel(); onParents(); return; }
      rafId = requestAnimationFrame(tick);
    };
    const cancel = () => { cancelAnimationFrame(rafId); ring.setAttribute('stroke-dashoffset', 157); };
    gear.addEventListener('pointerdown', e => { e.preventDefault(); start = performance.now(); rafId = requestAnimationFrame(tick); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => gear.addEventListener(ev, cancel));
    gear.addEventListener('contextmenu', e => e.preventDefault());
  }

  window.MapScreen = { render };
})();
