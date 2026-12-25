/* =====================================================================
   IL DRAGO CHE DORME
   Funzione allenata: inibizione della risposta e attesa (fermarsi al segnale,
   restare fermi finché il segnale dura).

   Il cucciolo di drago vuole il suo primo tesoro. Si tiene premuto lo schermo
   per farlo camminare verso l'oro del drago grande, solo mentre il drago dorme.
   Regola unica: finché russa si cammina. Quando smette di russare (scoppia la
   bolla dal naso, compare il "!") si stacca il dito e il cucciolo resta
   immobile finché il drago non si riaddormenta. Fermarsi in tempo è la scena
   più bella: sospiro di sollievo, saltello, scintille.
   Se il drago lo vede muoversi: "mmh" assonnato, una nuvoletta grigia avvolge il cucciolo e dentro la
   nuvola lo porta indietro di qualche passo, a velocità costante; riappare seduto. Scena povera e sempre
   uguale. Non si perde mai e le gemme restano.
   Una partita = 3 gemme, portate una alla volta nel nido.
   Fine partita (A e B, dal 22/12/2026): il drago si sveglia contento e si gioca al solletico; una volta
   per partita lo "sbuffo bello" (starnuto a nuvola colorata, capriola del cucciolo): il momento permesso.
   Le partite al giorno le decide l'adulto; dopo l'ultima, ninna nanna e mappa.

   Due versioni (si sceglie nell'area genitori): A il cucciolo fa la statua; B diventa un sasso.

   Livelli (il bambino non li vede): un solo cambiamento per livello, velocità sempre uguale.
   1  preavviso lungo, veglie brevi
   2  preavviso più corto
   3  veglie più lunghe
   4  meno tempo per staccare il dito
   5  falsi allarmi: il drago si muove nel sonno ma continua a russare
   6  se il drago lo vede, torna un po' più indietro (25 passi invece di 18)
   7  la stalattite: trema, si ferma anche lì; se è fermo quando cade, un cristallo per il geode
   8  preavviso del drago 0,7 s
   9  la stalattite trema 1,2 s
   10 una delle due stalattiti trema mentre il drago si sta svegliando (i segnali si sovrappongono)
   Revisione del 22/12/2026: docs/giochi/drago/revisione-esperti-2026-12-22.md e bozza-modifiche-2026-12-22.md.
   ===================================================================== */
(function () {
  const LEVELS = {
    1: { warn: 1600, awake: [2000, 3000], grace: 900 },
    2: { warn: 1000, awake: [2000, 3000], grace: 900 },
    3: { warn: 1000, awake: [3000, 5500], grace: 900 },
    4: { warn: 1000, awake: [3000, 5500], grace: 600 },
    5: { warn: 1000, awake: [3000, 5500], grace: 600, stirs: 2 },
    6: { warn: 1000, awake: [3000, 5500], grace: 600, stirs: 2 },   // tolto dalla scala il 24/12/2026: resta per le partite vecchie
    // dal 22/12/2026 (neuropsicologo): la stalattite, poi il segnale del drago più corto, poi quello della
    // stalattite, infine i due segnali vicini. Velocità sempre uguale, attese mai più lunghe.
    7: { warn: 1000, awake: [3000, 5500], grace: 600, stirs: 1, stal: 1600, pause: true },
    8: { warn: 700, awake: [3000, 5500], grace: 600, stirs: 1, stal: 1600, pause: true },
    9: { warn: 700, awake: [3000, 5500], grace: 600, stirs: 1, stal: 1200, pause: true },
    10: { warn: 700, awake: [3000, 5500], grace: 600, stirs: 1, stal: 1200, pause: true, overlap: 1 }
  };
  /* livelli della draghina (secondo giocatore), più facili del livello 1; dopo P3 continua con 1-6.
     P0: ogni veglia è guidata, il drago aspetta sempre che il dito si stacchi. */
  const LILLA_LEVELS = {
    P0: { warn: 2500, awake: [1500, 2000], grace: 1500, allGuided: true },
    P1: { warn: 2500, awake: [1500, 2000], grace: 1500 },
    P2: { warn: 2500, awake: [1500, 2000], grace: 900 },
    P3: { warn: 1600, awake: [1500, 2000], grace: 900 }
  };
  const ALL_LEVELS = Object.assign({}, LILLA_LEVELS, LEVELS);
  // dal 24/12/2026 il 6 non è più un gradino (cambiava solo la conseguenza dell'errore): dal 5 si va al 7. La spinta indietro è sempre di 18 passi
  const LADDER = { verde: [1, 2, 3, 4, 5, 7, 8, 9, 10], lilla: ['P0', 'P1', 'P2', 'P3', 1, 2, 3, 4, 5, 7, 8, 9, 10] };
  const NUOVE = [5, 7, 10];          // livelli con una regola nuova; gli altri cambiano solo una quantità (js/livelli.js)
  /* finti risvegli, garantiti (dal 24/12/2026): il drago si muove ma continua a russare, e si può continuare a camminare.
     Partono solo mentre il cucciolo cammina, mai nel primo sonno né in un viaggio con la stalattite. Dal livello 7
     cominciano dopo 2 stalattiti non guidate: una novità per volta. */
  const STIR = { ms: 1200, walkMs: 800, from: [15, 50], aheadMs: 500, stalSeen: 2 };
  // fissi per la draghina: sentiero di 60 passi (cestino più vicino, stessa velocità), spinta di 10 passi,
  // 4 veglie guidate, sonno lungo nelle prime 3 partite, se ritocca col drago sveglio la vede dopo 0,5 s
  const LILLA = { start: 40, back: 10, guided: 4, longGames: 3, retouch: 500, nestX: 282 };
  const SPEED = 9;                   // passi al secondo (il sentiero è 100 passi), uguale a tutti i livelli
  const SLEEP = [3500, 5500];        // durata del sonno
  const FIRST_SLEEP = 6000;          // primo sonno di ogni partita
  const LONG_SLEEP = 13000;          // prima partita e dopo una salita di livello: la prima gemma arriva senza risvegli
  const GUIDED = 2;                  // veglie guidate all'inizio: il drago aspetta che il dito si stacchi
  const BACK = 18;                   // passi indietro quando il drago lo vede, uguale a tutti i livelli
  const SLIDE_MS_PER_STEP = 700 / 18; // la scivolata ha velocità costante: più lontano, non più veloce
  const GEMS_PER_GAME = 3;
  const LAND = 'grotta';             // le partite al giorno si contano per tutta la mappa (Games.day)
  const EDGE_X = 0.07, EDGE_BOTTOM = 0.08;   // bordi ignorati: le mani che reggono l'iPad
  const PATH_X0 = 205, PATH_X1 = 700, GROUND_Y = 668, NEST_X = 84;
  const SNOUT_X = 676;
  const GEM_COLORS = ['#4FB6E8', '#E8508A', '#5FCB7A', '#B07BE8', '#F2B632'];
  /* stalattiti-cristallo (dal livello 7), x sul soffitto. Una trema quando il cucciolo, camminando, è a
     (durata del tremito x velocità) da lei: chi non si ferma ci arriva sotto proprio quando cade.
     Solo se cammina da almeno 1 s, in un punto tra i passi 20 e 80, nel sonno (mai nei falsi allarmi),
     con almeno 2,5 s di sonno davanti; 2 per partita in 2 viaggi diversi; le prime 2 in assoluto sono guidate. */
  const STALS = [300, 390, 560, 640];
  const PX_PER_STEP = (PATH_X1 - PATH_X0) / 100;
  const STAL = { perGame: 2, minWalkMs: 1000, zone: [20, 80], sleepAheadMs: 2500, guided: 2, guidedDropMs: 300, lateMs: 1000, overlapLeadMs: 300 };
  const CRYSTAL_COLORS = ['#9FE3FF', '#C9B6FF', '#A8F0D0'];
  const hash = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  /* 40 posti del geode dietro il nido, dal centro in basso verso l'esterno, a grappolo irregolare;
     colore e inclinazione dipendono dal numero del posto, così restano uguali da un giorno all'altro */
  const GEODE = (() => {
    const pts = [];
    for (let r = 0; r < 8; r++) for (let c = -4; c <= 4; c++) {
      const x = 100 + (c + (r % 2) * 0.5) * 27, y = 590 - r * 23;
      if (x < 14 || x > 186 || y < 432) continue;
      pts.push({ x, y, d: Math.hypot((x - 100) / 1.15, y - 604) + hash(r, c + 9) * 14 });
    }
    pts.sort((a, b) => a.d - b.d);
    return pts.slice(0, 40).map((q, i) => ({ x: q.x + (hash(i, 1) - 0.5) * 12, y: q.y + (hash(i, 2) - 0.5) * 12,
      rot: Math.round((hash(i, 3) - 0.5) * 40), color: CRYSTAL_COLORS[i % 3] }));
  })();
  function crystalShape(color) {
    return `<polygon points="0,-24 11,-12 11,12 0,24 -11,12 -11,-12" fill="${color}" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="-6,-13 0,-19 0,6 -6,9" fill="#fff" opacity=".55"/>`;
  }
  function geodeGem(i, big) {
    const q = GEODE[i];
    return `<g transform="translate(${q.x.toFixed(1)},${q.y.toFixed(1)}) rotate(${q.rot})"><g transform="scale(${big ? 0.78 : 0.55})"><g class="gem" data-i="${i}">${crystalShape(q.color)}</g></g></g>`;
  }
  function geodeSVG(n) {
    let s = `<path d="M62,604 l14,-24 l-6,-16 l18,-20 l-4,-18 l16,-14 M90,586 l20,-8 l10,-18 M76,562 l-22,-10" fill="none" stroke="#1E1830" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>`;
    const grown = Math.max(0, Math.floor((n - 40) / 10));   // oltre i 40: ogni 10 cristalli uno vecchio diventa più grande
    for (let i = 0; i < Math.min(n, 40); i++) s += geodeGem(i, i < grown);
    return s;
  }
  function stalSVG(x, i) {
    return `<g class="stal" data-i="${i}"><g class="swing" style="transform-origin:${x}px 96px">
      <path d="M${x - 16},94 L${x + 16},94 L${x},170 Z" fill="#1E1830"/>
      <g class="tip" transform="translate(${x},178)">${crystalShape('#9FE3FF')}</g></g></g>`;
  }
  /* dettagli della grotta dei livelli alti, dal livello più alto mai raggiunto: fermi, muti, senza festa */
  function decorSVG(maxLv) {
    let s = '';
    if (maxLv >= 8) s += `<g transform="translate(985,305)">
      <path d="M-44,24 h88 l-10,10 h-68 z" fill="#3A304D"/>
      <path d="M-14,-12 c-10,-10 -16,6 -6,10 M14,-12 c10,-10 16,6 6,10" fill="none" stroke="#7A3A1A" stroke-width="4" stroke-linecap="round"/>
      <path d="M-10,-26 h20 v6 c14,6 18,20 12,34 c-4,8 -8,10 -10,10 h-24 c-2,0 -6,-2 -10,-10 c-6,-14 -2,-28 12,-34 z" fill="#E07A3A" stroke="#7A3A1A" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M-18,2 l6,-6 l6,6 l6,-6 l6,6 l6,-6 l6,6" fill="none" stroke="#1E1830" stroke-width="3" stroke-linejoin="round"/></g>`;
    if (maxLv >= 9) s += `<g transform="translate(1100,245)" fill="#C98A3A" opacity=".45">
      <ellipse cx="-18" cy="0" rx="40" ry="16"/><circle cx="26" cy="-10" r="12"/><path d="M-58,0 l-14,-10 l4,14 z"/>
      <path d="M-34,14 v14 M-6,14 v14" stroke="#C98A3A" stroke-width="5"/>
      <ellipse cx="52" cy="14" rx="14" ry="7"/><circle cx="66" cy="8" r="6"/><path d="M46,20 v8 M58,20 v8" stroke="#C98A3A" stroke-width="3"/></g>`;
    if (maxLv >= 10) s += `<g transform="translate(1150,365)">
      <path d="M0,-42 v12" stroke="#3A2A1E" stroke-width="3"/><circle r="30" fill="#E0A42A" stroke="#8A5A10" stroke-width="4"/>
      <path d="M0,0 m-2,0 a2,2 0 1 1 4,0 a6,6 0 1 1 -10,0 a10,10 0 1 1 18,0 a14,14 0 1 1 -24,2" fill="none" stroke="#8A5A10" stroke-width="3" stroke-linecap="round"/></g>`;
    return s;
  }
  /* i sogni della nanna: scelti dalla data (stesso giorno, stesso sogno), mai legati alle partite.
     Niente gemme, niente tana, niente uova (psicologo, 22/12/2026). */
  const DREAMS = [
    // luna con due stelline
    `<path d="M8,-26 A26,26 0 1 0 8,26 A19,19 0 1 1 8,-26 Z" fill="#F7D35A"/><polygon points="${starPoints(28, -18, 7)}" fill="#F7D35A"/><polygon points="${starPoints(34, 12, 5)}" fill="#F7D35A"/>`,
    // pesce con le bollicine
    `<ellipse cx="0" cy="0" rx="26" ry="15" fill="#F2913A"/><path d="M22,0 l20,-14 v28 z" fill="#F2913A"/><circle cx="-12" cy="-4" r="3" fill="#2B2440"/>
     <circle cx="-34" cy="-14" r="4" fill="none" stroke="#7CC4E8" stroke-width="2"/><circle cx="-40" cy="-26" r="3" fill="none" stroke="#7CC4E8" stroke-width="2"/>`,
    // pecora-nuvola
    `<g fill="#fff" stroke="#C9C2DA" stroke-width="2"><circle cx="-14" cy="-4" r="13"/><circle cx="4" cy="-10" r="14"/><circle cx="20" cy="-2" r="12"/><circle cx="-4" cy="6" r="13"/><circle cx="12" cy="8" r="11"/></g>
     <ellipse cx="-30" cy="-2" rx="9" ry="8" fill="#8A8398"/><path d="M-6,18 v10 M10,18 v10" stroke="#8A8398" stroke-width="4" stroke-linecap="round"/>`,
    // stella cadente
    `<path d="M-40,20 L-6,4 M-36,30 L-4,10 M-30,38 L0,16" stroke="#F7D35A" stroke-width="3" stroke-linecap="round" opacity=".7"/><polygon points="${starPoints(8, 0, 20)}" fill="#F7D35A"/>`,
    // barchetta a vela
    `<path d="M-30,10 h60 l-10,14 h-40 z" fill="#C0703A"/><path d="M0,8 v-40 l24,34 z" fill="#fff" stroke="#C9C2DA" stroke-width="2"/><path d="M-2,8 v-30 l-18,26 z" fill="#E8508A"/>`,
    // farfalla
    `<ellipse cx="-14" cy="-10" rx="14" ry="12" fill="#B07BE8"/><ellipse cx="14" cy="-10" rx="14" ry="12" fill="#B07BE8"/><ellipse cx="-10" cy="10" rx="10" ry="8" fill="#E8508A"/><ellipse cx="10" cy="10" rx="10" ry="8" fill="#E8508A"/>
     <rect x="-2.5" y="-16" width="5" height="32" rx="2.5" fill="#2B2440"/><path d="M-2,-16 q-6,-10 -10,-12 M2,-16 q6,-10 10,-12" fill="none" stroke="#2B2440" stroke-width="2"/>`
  ];
  const TORCHES = {
    0: [[70, 330], [560, 300]],
    1: [[330, 300]],
    2: [[70, 330], [560, 300]],
    3: [[70, 330], [330, 290], [590, 300]],
    4: [[70, 330], [250, 300], [430, 290], [610, 300]]
  };

  const rand = (a, b) => a + Math.random() * (b - a);
  const NS = 'http://www.w3.org/2000/svg';
  const HAND = 'M-10,-40 v60 m0,-30 c0,-10 18,-10 18,0 v20 m0,-14 c0,-10 16,-10 16,0 v16 m0,-10 c0,-8 14,-8 14,0 v24 c0,26 -18,40 -40,40 c-18,0 -26,-10 -34,-24 l-14,-26 c-6,-10 6,-16 14,-8 l10,10 v-48 c0,-12 26,-12 26,0';

  function gemShape(size, color) {
    const s = size;
    return `<polygon points="0,${-s} ${s * 0.85},${-s * 0.25} ${s * 0.55},${s} ${-s * 0.55},${s} ${-s * 0.85},${-s * 0.25}" fill="${color}" stroke="#fff" stroke-width="${Math.max(2, s / 8)}" stroke-linejoin="round"/>
      <polygon points="0,${-s * 0.55} ${s * 0.4},${-s * 0.15} 0,${s * 0.3} ${-s * 0.4},${-s * 0.15}" fill="#fff" opacity=".35"/>`;
  }
  function starPoints(cx, cy, r) {
    let p = '';
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      p += `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)} `;
    }
    return p;
  }

  /* ---------------- disegno della scena ---------------- */
  function torchSVG(x, y, i, out) {
    return `<g class="torch${out ? ' out' : ''}" data-i="${i}" transform="translate(${x},${y})">
      <g class="fire">
        <circle class="tglow" r="90" fill="url(#torchGlow)"/>
        <path class="flame" d="M0,-42 C18,-18 14,0 0,4 C-14,0 -18,-18 0,-42 Z" fill="#FFB347"/>
        <path class="flame inner" d="M0,-24 C8,-10 6,0 0,2 C-6,0 -8,-10 0,-24 Z" fill="#FFE08A"/>
      </g>
      <rect x="-7" y="0" width="14" height="70" rx="4" fill="#6B4A2E"/>
      <rect x="-9" y="-4" width="18" height="8" rx="3" fill="#3A2A1E"/>
      <g class="wisp"><circle cx="0" cy="-20" r="9" fill="#BDB6CC"/><circle cx="5" cy="-34" r="6" fill="#BDB6CC"/></g>
    </g>`;
  }

  function sceneSVG(torches, lilla) {
    return `
<svg class="stage" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid meet" xmlns="${NS}">
  <defs>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#F7C65A" stop-opacity=".55"/>
      <stop offset="1" stop-color="#F7C65A" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="torchGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#FFB347" stop-opacity=".45"/>
      <stop offset="1" stop-color="#FFB347" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="nestGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#FFE08A" stop-opacity=".85"/>
      <stop offset="1" stop-color="#FFE08A" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="caveWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2A2240"/>
      <stop offset="1" stop-color="#4A3E63"/>
    </linearGradient>
    <!-- la statua: il cucciolo diventa color pietra -->
    <filter id="stone" color-interpolation-filters="sRGB">
      <feColorMatrix type="matrix" values="0.25 0.5 0.1 0 0.14  0.25 0.5 0.1 0 0.14  0.25 0.5 0.1 0 0.2  0 0 0 1 0"/>
    </filter>
  </defs>

  <!-- grotta -->
  <rect width="1200" height="800" fill="url(#caveWall)"/>
  <path d="M0,0 H1200 V120 Q1100,60 1000,110 Q900,40 780,100 Q650,30 520,95 Q400,35 280,100 Q150,40 0,110 Z" fill="#1E1830"/>
  <g fill="#1E1830" opacity=".9">
    <path d="M210,95 l18,70 l16,-72 z"/><path d="M470,92 l12,48 l14,-50 z"/>
    <path d="M700,98 l20,80 l18,-82 z"/><path d="M960,104 l14,52 l12,-54 z"/>
  </g>
  <ellipse cx="980" cy="560" rx="330" ry="230" fill="url(#glow)"/>

  <!-- torce: una per ogni partita di oggi -->
  ${torches}

  <!-- dettagli della grotta dei livelli alti (solo decorazione, fermi e muti) -->
  <g id="decor"></g>
  <!-- il geode dietro il nido: i cristalli delle stalattiti restano qui per sempre -->
  <g id="geode"></g>
  <!-- stalattite-cristallo (dal livello 7) -->
  <g id="stals"></g>

  <!-- pavimento e sentiero di pietre -->
  <path d="M0,640 Q300,620 600,640 T1200,630 V800 H0 Z" fill="#3A304D"/>
  <path d="M0,700 Q400,680 800,705 T1200,690 V800 H0 Z" fill="#2F2740"/>
  <g id="path" fill="#5C5072"></g>

  <!-- il nido del cucciolo: qui finiscono le gemme della partita -->
  <g id="nest" transform="translate(${lilla ? LILLA.nestX : NEST_X},${GROUND_Y}) scale(1.3)">
    <circle id="nestLight" cx="0" cy="-20" r="95" fill="url(#nestGlow)" opacity="0"/>
    ${lilla ? `<!-- il cestino di vimini della draghina -->
    <path d="M-46,-14 C-42,-74 42,-74 46,-14" fill="none" stroke="#8B5E2B" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="0" cy="-10" rx="54" ry="13" fill="#6B4A2E"/>
    <g id="nestGems"></g>
    <path d="M-58,-8 L58,-8 L46,24 L-46,24 Z" fill="#D9A45B" stroke="#8B5E2B" stroke-width="4" stroke-linejoin="round"/>
    <g fill="none" stroke="#B07A38" stroke-width="3.5" stroke-linecap="round"><path d="M-54,4 H54"/><path d="M-50,15 H50"/></g>
    <g stroke="#8B5E2B" stroke-width="3" stroke-linecap="round"><path d="M-30,-6 V22"/><path d="M0,-6 V22"/><path d="M30,-6 V22"/></g>
    <rect x="-61" y="-14" width="122" height="9" rx="4.5" fill="#C48A45" stroke="#8B5E2B" stroke-width="3"/>` : `<ellipse cx="0" cy="-6" rx="58" ry="18" fill="#5E4330"/>
    <g id="nestGems"></g>
    <ellipse cx="0" cy="6" rx="64" ry="16" fill="#8B6440"/>
    <g fill="none" stroke="#B48A5A" stroke-width="4" stroke-linecap="round">
      <path d="M-58,2 q20,10 40,2"/><path d="M-30,10 q24,6 46,-2"/><path d="M10,4 q22,8 46,-4"/>
      <path d="M-50,-2 l-12,-6"/><path d="M52,-4 l12,-8"/>
    </g>`}
  </g>

  <!-- mucchio del tesoro -->
  <g id="treasure">
    <path d="M760,672 Q800,560 900,548 Q980,520 1060,545 Q1160,560 1190,672 Z" fill="#E0A42A"/>
    <path d="M790,672 Q830,590 910,580 Q990,560 1060,580 Q1140,595 1170,672 Z" fill="#F2C14A"/>
    <g id="pileGems"></g>
  </g>

  <!-- il drago grande -->
  <g id="big" class="sleep">
    <g id="tail">
      <path d="M1120,610 C1200,640 1180,700 1080,705 C980,710 900,700 860,688" fill="none" stroke="#C04A31" stroke-width="34" stroke-linecap="round"/>
      <g id="tailTip"><path d="M860,688 l-40,-22 l12,26 l-14,24 z" fill="#C04A31"/></g>
    </g>
    <g id="body">
      <ellipse cx="985" cy="590" rx="175" ry="88" fill="#D2553A"/>
      <ellipse cx="960" cy="628" rx="140" ry="42" fill="#F2C46D"/>
      <g fill="#A8402C">
        <path d="M850,532 l14,-34 l16,30 z"/><path d="M900,512 l16,-38 l18,34 z"/>
        <path d="M955,503 l17,-40 l19,38 z"/><path d="M1012,503 l17,-40 l19,38 z"/>
        <path d="M1068,512 l16,-36 l18,34 z"/><path d="M1118,532 l14,-30 l16,28 z"/>
      </g>
      <path d="M930,560 C950,500 1000,470 1060,480 C1040,505 1080,505 1095,520 C1060,525 1075,550 1050,565 C1010,560 970,575 930,560 Z" fill="#A8402C"/>
      <ellipse cx="870" cy="660" rx="40" ry="18" fill="#C04A31"/>
      <ellipse cx="1050" cy="672" rx="44" ry="18" fill="#C04A31"/>
    </g>
    <g id="head">
      <path d="M900,560 C870,540 850,530 820,532 L830,590 C860,590 880,590 905,600 Z" fill="#D2553A"/>
      <path d="M800,500 l22,-52 l14,52 z" fill="#F2C46D"/>
      <path d="M770,505 l10,-40 l18,42 z" fill="#F2C46D"/>
      <ellipse cx="790" cy="548" rx="72" ry="52" fill="#D2553A"/>
      <ellipse cx="728" cy="568" rx="52" ry="32" fill="#D2553A"/>
      <ellipse cx="732" cy="584" rx="44" ry="14" fill="#F2C46D"/>
      <ellipse cx="694" cy="560" rx="5" ry="4" fill="#7A2A1A"/>
      <ellipse cx="710" cy="556" rx="5" ry="4" fill="#7A2A1A"/>
      <g id="blush"><ellipse cx="764" cy="574" rx="15" ry="8" fill="#F59A8A" opacity=".7"/></g>
      <path id="mouth" d="M690,585 Q730,592 770,580" fill="none" stroke="#7A2A1A" stroke-width="4" stroke-linecap="round"/>
      <path id="smileMouth" d="M688,580 Q728,606 772,578" fill="none" stroke="#7A2A1A" stroke-width="5" stroke-linecap="round"/>
      <path id="laughMouth" d="M690,580 Q730,622 774,578 Z" fill="#5A1E12"/>
      <ellipse id="yawnMouth" cx="728" cy="590" rx="28" ry="16" fill="#5A1E12"/>
      <!-- occhi: chiuso (dorme), socchiuso (preavviso), aperto (sveglio), strizzato (sbadiglio), felice -->
      <path class="eye eye-closed" d="M772,530 q18,12 36,0" fill="none" stroke="#5A1E12" stroke-width="5" stroke-linecap="round"/>
      <g class="eye eye-half">
        <ellipse cx="790" cy="532" rx="17" ry="6" fill="#FFF7E0"/>
        <circle cx="783" cy="532" r="5" fill="#2B2440"/>
        <path d="M772,529 q18,-6 36,0" fill="none" stroke="#5A1E12" stroke-width="5" stroke-linecap="round"/>
      </g>
      <g class="eye eye-open">
        <ellipse cx="790" cy="528" rx="18" ry="16" fill="#FFF7E0"/>
        <g class="pupil"><circle cx="784" cy="531" r="9" fill="#2B2440"/><circle cx="781" cy="527" r="3" fill="#fff"/></g>
        <path d="M772,504 q18,-14 36,0" fill="none" stroke="#5A1E12" stroke-width="5" stroke-linecap="round"/>
      </g>
      <path class="eye eye-squeeze" d="M778,518 l24,11 l-24,11" fill="none" stroke="#5A1E12" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="eye eye-happy" d="M772,538 q18,-20 36,0" fill="none" stroke="#5A1E12" stroke-width="5" stroke-linecap="round"/>
      <!-- bolla dal naso: c'è finché dorme, scoppia quando si sveglia -->
      <g id="bubble"><circle cx="673" cy="540" r="20" fill="#BFE6FF" fill-opacity=".85" stroke="#fff" stroke-width="2.5"/><circle cx="665" cy="532" r="5" fill="#fff"/></g>
      <g id="zzz" fill="#E9E1FF" font-family="Avenir Next, Nunito, sans-serif" font-weight="800">
        <text class="z z1" x="820" y="470" font-size="30">z</text>
        <text class="z z2" x="845" y="440" font-size="40">Z</text>
        <text class="z z3" x="878" y="400" font-size="52">Z</text>
      </g>
      <g id="chew"><path d="M694,584 Q730,598 768,582" fill="none" stroke="#7A2A1A" stroke-width="4" stroke-linecap="round"/></g>
      <g id="pawPos"><g id="paw"><ellipse cx="0" cy="0" rx="22" ry="14" fill="#C04A31" stroke="#A8402C" stroke-width="3"/>
        <path d="M-14,-8 v-6 M-2,-11 v-6 M10,-9 v-6" stroke="#F2C46D" stroke-width="4" stroke-linecap="round"/></g></g>
      <g id="alert"><circle cx="760" cy="440" r="26" fill="#FFF7E0"/><text x="760" y="455" text-anchor="middle" font-size="40" font-weight="900" fill="#D2553A" font-family="Avenir Next, Nunito, sans-serif">!</text></g>
    </g>
  </g>

  <!-- il cucciolo -->
  <g id="hero" transform="translate(${PATH_X0},${GROUND_Y})" data-pose="idle">
    <g id="heroJump">
      <g id="heroInner">
        <path d="M-26,-28 C-50,-26 -60,-14 -66,-4 l-8,-10 l2,16 l14,2 C-50,-10 -40,-14 -24,-16 Z" fill="#4C9A48"/>
        <g class="leg legA"><ellipse cx="-12" cy="-6" rx="9" ry="8" fill="#4C9A48"/></g>
        <g class="leg legB"><ellipse cx="14" cy="-6" rx="9" ry="8" fill="#4C9A48"/></g>
        <ellipse cx="0" cy="-34" rx="30" ry="26" fill="#5FAF5A"/>
        <ellipse cx="6" cy="-28" rx="18" ry="16" fill="#CFE8A8"/>
        <path d="M-14,-52 C-30,-80 -4,-78 -2,-58 Z" fill="#8FD07F"/>
        <circle cx="22" cy="-68" r="24" fill="#5FAF5A"/>
        <ellipse cx="42" cy="-61" rx="15" ry="11" fill="#5FAF5A"/>
        <circle cx="50" cy="-64" r="2.5" fill="#2E5E2B"/>
        <path d="M10,-88 l4,-14 l8,12 z" fill="#F2C46D"/>
        <path d="M24,-90 l6,-14 l6,14 z" fill="#F2C46D"/>
        <g class="cubEye"><circle cx="28" cy="-72" r="8" fill="#fff"/><circle cx="31" cy="-72" r="4.5" fill="#2B2440"/><circle cx="32.5" cy="-74" r="1.6" fill="#fff"/></g>
        <path class="cubEyeClosed" d="M21,-71 q7,6 14,0" fill="none" stroke="#2E5E2B" stroke-width="3" stroke-linecap="round"/>
        <path class="cubMouth" d="M38,-54 q6,4 12,0" fill="none" stroke="#2E5E2B" stroke-width="2.5" stroke-linecap="round"/>
        <ellipse class="cubYawn" cx="44" cy="-53" rx="5" ry="8" fill="#2E5E2B"/>
        <g id="cheeks"><circle cx="36" cy="-57" r="9" fill="#8FD07F"/></g>
      </g>
      <!-- versione B: il sasso con gli occhi che sbirciano -->
      <g id="rock">
        <path d="M-46,0 C-54,-30 -30,-64 4,-66 C36,-68 58,-40 52,-8 C50,2 -40,4 -46,0 Z" fill="#8A8398" stroke="#5E5870" stroke-width="4"/>
        <path d="M-22,-44 q12,-9 26,-5" fill="none" stroke="#B3ADC0" stroke-width="5" stroke-linecap="round"/>
        <g class="peek"><circle cx="8" cy="-24" r="7" fill="#fff"/><circle cx="26" cy="-24" r="7" fill="#fff"/>
          <circle cx="11" cy="-24" r="3.6" fill="#2B2440"/><circle cx="29" cy="-24" r="3.6" fill="#2B2440"/></g>
      </g>
      <g id="stars"><g class="spin" fill="#FFE08A" stroke="#E0A42A" stroke-width="1.5">
        <polygon points="${starPoints(-10, -120, 9)}"/><polygon points="${starPoints(16, -130, 8)}"/><polygon points="${starPoints(36, -116, 7)}"/>
      </g></g>
      <g id="carry" opacity="0"><polygon points="22,-122 36,-108 22,-94 8,-108" fill="#4FB6E8" stroke="#fff" stroke-width="3"/></g>
    </g>
  </g>

  <!-- nuvoletta che avvolge il cucciolo quando il drago lo vede: dentro scivola indietro -->
  <g id="smokeWrap"><g id="smoke" opacity="0">
    <circle cx="-40" cy="-22" r="26" fill="#D9D3E6"/><circle cx="10" cy="-16" r="28" fill="#E6E1F0"/><circle cx="52" cy="-24" r="22" fill="#D9D3E6"/>
    <circle cx="30" cy="-50" r="26" fill="#D9D3E6"/><circle cx="0" cy="-64" r="32" fill="#E6E1F0"/>
    <circle cx="-28" cy="-46" r="28" fill="#D9D3E6"/><circle cx="48" cy="-70" r="20" fill="#EFEBF6"/>
  </g></g>

  <!-- lo sbuffo bello del solletico: nuvola tonda e calda, diversa dalla nuvoletta grigia -->
  <g id="warmPuffWrap"><g id="warmPuff" opacity="0">
    <circle cx="0" cy="0" r="40" fill="#FFD6E8"/><circle cx="-36" cy="10" r="30" fill="#FFF3C4"/><circle cx="36" cy="8" r="32" fill="#D6F5FF"/>
    <circle cx="-12" cy="-30" r="26" fill="#FFF3C4"/><circle cx="22" cy="-26" r="24" fill="#FFD6E8"/><circle cx="2" cy="26" r="26" fill="#D6F5FF"/>
    <g fill="#FFE08A" stroke="#E0A42A" stroke-width="1.5"><polygon points="${starPoints(-18, -4, 8)}"/><polygon points="${starPoints(16, -10, 7)}"/><polygon points="${starPoints(4, 14, 6)}"/></g>
  </g></g>
  <g id="fx"></g>
  <g id="sparks"></g>
  <g id="rings"></g>

  <!-- mano: tieni premuto -->
  <g id="hint" transform="translate(600,560)">
    <circle class="ripple" r="60" fill="none" stroke="#fff" stroke-width="6" opacity=".7"/>
    <path d="${HAND}" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/>
  </g>
  <!-- mano: stacca il dito (veglie guidate) -->
  <g id="lift" transform="translate(600,520)">
    <rect x="-90" y="58" width="180" height="8" rx="4" fill="#fff" opacity=".5"/>
    <g class="liftHand"><path d="${HAND}" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/></g>
    <path d="M80,30 v-70 m-18,18 l18,-18 l18,18" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <!-- mano: solletico (versione B, fine partita) -->
  <g id="tickleHint" transform="translate(980,600)">
    <circle class="ripple" r="60" fill="none" stroke="#fff" stroke-width="6" opacity=".7"/>
    <path d="${HAND}" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/>
  </g>

  <!-- la luce cala a fine giornata -->
  <rect id="night" width="1200" height="800" fill="#0B0816" pointer-events="none"/>
  <!-- il sogno della nanna: una nuvola chiara sopra papà e cucciolo, diversa ogni sera, non si tocca -->
  <g id="dream" pointer-events="none" opacity="0"></g>
</svg>`;
  }

  const CSS = `
#g-drago { position:absolute; inset:0; background:#1E1830; overflow:hidden; }
#g-drago .torch .flame { transform-box: fill-box; transform-origin: 50% 100%; animation: flick .35s ease-in-out infinite alternate; }
#g-drago .torch .inner { animation-duration: .27s; }
#g-drago .torch .fire { transition: opacity .9s; }
#g-drago .torch.out .fire { opacity: 0; }
#g-drago .torch .wisp { opacity: 0; transform-box: fill-box; transform-origin: 50% 100%; }
#g-drago .torch.going .wisp { animation: wisp 1.8s ease-out forwards; }
#g-drago .torch.last .tglow { transform-box: fill-box; transform-origin: 50% 50%; animation: lastGlow 1.1s ease-in-out infinite alternate; }
@keyframes lastGlow { from { transform: scale(.8); opacity: .5; } to { transform: scale(1.35); opacity: 1; } }
#g-drago .cubYawn { opacity: 0; }
#g-drago #hero.yawning .cubYawn, #g-drago #hero.yawning .cubEyeClosed { opacity: 1; }
#g-drago #hero.yawning .cubEye, #g-drago #hero.yawning .cubMouth { opacity: 0; }
#g-drago #hero.yawning #heroJump { animation: cubYawn 1.4s ease-in-out; }
@keyframes cubYawn { 30%, 70% { transform: scale(1.05, 1.1); } }
@keyframes flick { from { transform: scale(1,1); } to { transform: scale(.88,1.12); } }
@keyframes wisp { 0% { opacity:.8; transform: translate(0,0) scale(.6); } 100% { opacity:0; transform: translate(8px,-60px) scale(1.5); } }

#g-drago #body { transform-box: view-box; transform-origin: 985px 670px; }
#g-drago #big.sleep #body, #g-drago #big.stir #body, #g-drago #big.dream #body { animation: breathe 2.6s ease-in-out infinite; }
#g-drago #body.giggle { animation: giggle .12s ease-in-out 6 alternate !important; }
@keyframes breathe { 0%,100% { transform: scale(1,1); } 45% { transform: scale(1.015,1.045); } }
@keyframes giggle { from { transform: rotate(-1.2deg) translateY(2px); } to { transform: rotate(1.2deg) translateY(-3px); } }

#g-drago #head { transform-box: view-box; transform-origin: 900px 590px; transition: transform .5s cubic-bezier(.3,1.4,.6,1); }
#g-drago #big.warn #head  { transform: rotate(-4deg) translate(0,-8px); }
#g-drago #big.awake #head { transform: rotate(-9deg) translate(-6px,-26px); }
#g-drago #big.yawn #head  { transform: rotate(-6deg) translate(0,-14px); }
#g-drago #big.happy #head { transform: rotate(-7deg) translate(-4px,-20px); }
#g-drago #big.stir[data-stir="snort"] #head { animation: stirHead .9s ease-in-out; }
#g-drago #big.awake[data-wake="1"] #head { transform: rotate(-6deg) translate(-4px,-18px); }
#g-drago #big.awake[data-wake="2"] #head { transform: rotate(-12deg) translate(-8px,-32px); }
#g-drago #big[data-look="r"] .pupil { animation-direction: alternate-reverse; }
#g-drago #tail { transform-box: view-box; transform-origin: 1120px 640px; }
@keyframes stirHead { 30% { transform: rotate(3deg) translate(4px,4px); } 60% { transform: rotate(-2deg); } }

#g-drago .eye { display:none; }
#g-drago #big.sleep .eye-closed, #g-drago #big.stir .eye-closed, #g-drago #big.dream .eye-closed { display:inline; }
#g-drago #big.warn .eye-half { display:inline; }
#g-drago #big.awake .eye-open { display:inline; }
#g-drago #big.yawn .eye-squeeze { display:inline; }
#g-drago #big.happy .eye-happy { display:inline; }
#g-drago .pupil { animation: look 1.8s ease-in-out infinite alternate; }
@keyframes look { from { transform: translateX(-4px); } to { transform: translateX(8px); } }

#g-drago #yawnMouth, #g-drago #smileMouth, #g-drago #laughMouth, #g-drago #blush { display:none; }
#g-drago #big.yawn #yawnMouth { display:inline; }
#g-drago #big.dream #smileMouth, #g-drago #big.dream #blush { display:inline; }
#g-drago #big.happy #laughMouth, #g-drago #big.happy #blush { display:inline; }
#g-drago #big.yawn #mouth, #g-drago #big.dream #mouth, #g-drago #big.happy #mouth { display:none; }

#g-drago #zzz { transition: opacity .3s; opacity:0; }
#g-drago #big.sleep #zzz, #g-drago #big.stir #zzz, #g-drago #big.dream #zzz { opacity:1; }
#g-drago .z { animation: zfloat 2.6s ease-in-out infinite; }
#g-drago .z2 { animation-delay: .4s; } #g-drago .z3 { animation-delay: .8s; }
@keyframes zfloat { 0% { opacity:0; transform: translate(0,10px); } 40% { opacity:1; } 100% { opacity:0; transform: translate(14px,-18px); } }

#g-drago #bubble { opacity:0; transform-box: fill-box; transform-origin: 100% 100%; }
#g-drago #big.sleep #bubble, #g-drago #big.stir #bubble, #g-drago #big.dream #bubble { opacity:.9; animation: bub 2.6s ease-in-out infinite; }
#g-drago #big.warn #bubble { animation: bubPop .25s ease-out forwards; }
@keyframes bub { 0%,100% { transform: scale(.35); } 45% { transform: scale(1); } }
@keyframes bubPop { 0% { opacity:.95; transform: scale(1.1); } 100% { opacity:0; transform: scale(1.8); } }

#g-drago #alert { opacity:0; transform-box: fill-box; transform-origin: 50% 100%; }
#g-drago #big.warn #alert { animation: pop .4s ease-out forwards, wobble .5s .4s ease-in-out infinite alternate; }
#g-drago #big.awake #alert { opacity:1; animation: wobble .5s ease-in-out infinite alternate; }
@keyframes pop { from { opacity:0; transform: scale(.3); } to { opacity:1; transform: scale(1); } }
@keyframes wobble { from { opacity:1; transform: rotate(-8deg); } to { opacity:1; transform: rotate(8deg); } }

#g-drago #tailTip { transform-box: view-box; transform-origin: 860px 688px; }
#g-drago.vA #big.warn #tailTip { animation: twitch .25s ease-in-out infinite alternate; }
#g-drago.vB #big.stir[data-stir="snort"] #tailTip { animation: twitch .2s ease-in-out 5 alternate; }
@keyframes twitch { from { transform: rotate(-12deg); } to { transform: rotate(14deg); } }

#g-drago #smoke { transform-box: fill-box; transform-origin: 50% 50%; }

/* il cucciolo */
#g-drago #heroInner, #g-drago #heroJump { transform-box: fill-box; transform-origin: 50% 100%; }
#g-drago #heroInner { transition: transform .15s ease-out; }
#g-drago .cubEyeClosed, #g-drago #cheeks, #g-drago #stars, #g-drago #rock { opacity:0; }
#g-drago #stars, #g-drago #cheeks { transition: opacity .15s; }
#g-drago #rock { transform-box: fill-box; transform-origin: 50% 100%; transform: scale(.5); transition: opacity .1s, transform .18s cubic-bezier(.3,1.6,.6,1); }
#g-drago #hero[data-pose="walk"] .legA, #g-drago #hero[data-pose="tiptoe"] .legA { animation: stepA .32s linear infinite; }
#g-drago #hero[data-pose="walk"] .legB, #g-drago #hero[data-pose="tiptoe"] .legB { animation: stepA .32s linear infinite reverse; }
#g-drago #hero[data-pose="walk"] #heroInner { animation: bob .32s ease-in-out infinite; }
#g-drago #hero[data-pose="tiptoe"] .leg { animation-duration: .16s; }
#g-drago #hero[data-pose="tiptoe"] #heroInner { animation: jitter .16s linear infinite; }
@keyframes stepA { 0%,100% { transform: translate(-4px,0); } 50% { transform: translate(4px,-6px); } }
@keyframes bob { 50% { transform: translateY(-4px); } }
@keyframes jitter { 50% { transform: translate(2px,-3px); } }
/* statua (versione A): dritto, immobile, color pietra, guance gonfie */
#g-drago #hero[data-pose="statue"] #heroInner { transform: scale(.96,1.07); }
#g-drago #hero[data-pose="statue"] #cheeks { opacity:1; }
/* sasso (versione B) */
#g-drago #hero[data-pose="rock"] #heroInner { opacity:0; }
#g-drago #hero[data-pose="rock"] #rock { opacity:1; transform: scale(1); }
#g-drago #rock .peek { animation: peek 1.6s ease-in-out infinite alternate; }
@keyframes peek { from { transform: translateX(-3px); } to { transform: translateX(4px); } }
/* visto dal drago: seduto, poi stelline finché tiene il dito */
#g-drago #hero[data-pose="hit"] #heroInner, #g-drago #hero[data-pose="dizzy"] #heroInner { transform: translate(0,4px) rotate(-8deg) scale(1.06,.84); }
#g-drago #hero[data-pose="dizzy"] #stars { opacity:1; }
#g-drago #stars .spin { transform-box: fill-box; transform-origin: 50% 50%; animation: spin 1.4s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
#g-drago #hero[data-pose="recover"] #heroInner { animation: shake .5s ease-in-out; }
@keyframes shake { 20% { transform: rotate(-8deg); } 40% { transform: rotate(8deg); } 60% { transform: rotate(-5deg); } 80% { transform: rotate(4deg); } }
/* sollievo, gioia, salti */
#g-drago #hero[data-pose="relief"] #heroJump, #g-drago #hero[data-pose="joy"] #heroJump { animation: hopOnce .55s ease-out; }
@keyframes hopOnce { 40% { transform: translateY(-36px); } 100% { transform: translateY(0); } }
#g-drago #hero[data-pose="hops"] #heroJump { animation: hops .35s ease-in-out infinite; }
#g-drago #hero[data-pose="dance"] #heroJump { animation: hops .4s ease-in-out infinite; }
#g-drago #hero[data-pose="dance"] #heroInner { animation: wiggle .4s ease-in-out infinite alternate; }
@keyframes hops { 50% { transform: translateY(-28px); } }
@keyframes wiggle { from { transform: rotate(-7deg); } to { transform: rotate(7deg); } }
/* dorme accanto al drago */
#g-drago #hero[data-pose="sleepy"] #heroInner { transform: translate(0,8px) scale(1.12,.72); }
#g-drago #hero[data-pose="sleepy"] .cubEye { opacity:0; }
#g-drago #hero[data-pose="sleepy"] .cubEyeClosed { opacity:1; }

/* capriola nel nido (sbuffo bello del solletico): gira su se stesso e torna al suo posto, nessuna spinta */
#g-drago #hero.flip #heroJump { transform-origin: 50% 50%; animation: cubFlip .8s ease-in-out; }
@keyframes cubFlip { 0% { transform: translateY(0) rotate(0); } 50% { transform: translateY(-46px) rotate(-180deg); } 100% { transform: translateY(0) rotate(-360deg); } }
#g-drago #warmPuff { transform-box: fill-box; transform-origin: 50% 50%; }

/* stalattite: oscilla attorno all'attacco */
#g-drago .stal .swing { transform-box: view-box; }
#g-drago .stal.shake .swing { animation: stalShake .14s steps(2) infinite; }
@keyframes stalShake { 0% { transform: rotate(-1deg); } 100% { transform: rotate(1deg); } }
#g-drago .stal .tip { transition: opacity .3s; }
/* zampa del drago e bocca che mastica (falsi allarmi, reazioni comiche) */
#g-drago #paw, #g-drago #chew { opacity: 0; }
/* pose del cucciolo: acquattato dopo il sollievo, naso in su sotto la stalattite, sbuffo di sollievo */
#g-drago #hero[data-pose="lookup"] #heroInner { transform: rotate(-10deg); }
#g-drago #hero[data-pose="phew"] #heroInner { animation: phew .65s ease-in-out; }
@keyframes phew { 40% { transform: scale(1.06,.9); } }
#g-drago #hero.blink .cubEye, #g-drago #hero.wink .cubEye { opacity: 0; }
#g-drago #hero.blink .cubEyeClosed, #g-drago #hero.wink .cubEyeClosed { opacity: 1; }
#g-drago #geode .gem { transform-box: fill-box; transform-origin: 50% 50%; }
#g-drago #geode .gem.shine { animation: shine .8s ease-in-out; }
@keyframes shine { 50% { filter: brightness(1.8); transform: scale(1.25); } }
#g-drago #dream { transition: opacity 1.2s; }
#g-drago #dream .bob { animation: dreamBob 3s ease-in-out infinite alternate; }
@keyframes dreamBob { from { transform: translateY(-4px); } to { transform: translateY(6px); } }

#g-drago #nestLight { transition: opacity .6s; }
#g-drago .nestGem { transform-box: fill-box; transform-origin: 50% 50%; }
#g-drago .nestGem.new { animation: gemIn .6s cubic-bezier(.3,1.6,.6,1) backwards; }
#g-drago #sparks polygon, #g-drago #rings ellipse { transform-box: fill-box; transform-origin: 50% 50%; }
@keyframes gemIn { from { transform: scale(0) rotate(-90deg); } to { transform: scale(1) rotate(0); } }

#g-drago #hint, #g-drago #lift, #g-drago #tickleHint { transition: opacity .3s; }
#g-drago #lift, #g-drago #tickleHint { opacity:0; }
#g-drago .ripple { transform-box: fill-box; transform-origin: 50% 50%; animation: ripple 1.4s ease-out infinite; }
@keyframes ripple { from { transform: scale(.6); opacity:.9; } to { transform: scale(1.6); opacity:0; } }
#g-drago .liftHand { animation: liftUp 1.3s ease-in-out infinite; }
@keyframes liftUp { 0%,15% { transform: translateY(0); opacity:1; } 75% { transform: translateY(-60px); opacity:1; } 100% { transform: translateY(-70px); opacity:0; } }

#g-drago #night { opacity:0; transition: opacity 2.5s; }

#g-drago .start {
  position:absolute; left:50%; top:50%; transform: translate(-50%,-50%);
  width: 180px; height: 180px; border-radius: 50%; border: 8px solid #fff;
  background: #F2B632; box-shadow: 0 10px 0 rgba(0,0,0,.3);
  display:flex; align-items:center; justify-content:center;
}
#g-drago .start svg { width: 90px; height: 90px; margin-left: 12px; }
#g-drago .corner { top: calc(16px + env(safe-area-inset-top)); left: calc(16px + env(safe-area-inset-left)); width: 80px; height: 80px; }
#g-drago .endBtns { position:absolute; left:50%; bottom: 12%; transform: translateX(-50%); display:none; gap: 48px; }
#g-drago .endBtns.show { display:flex; }
#g-drago .endBtns .kid-btn, #g-drago .bigMap { position: static; width: 120px; height: 120px; }
#g-drago .endBtns .kid-btn svg, #g-drago .bigMap svg { width: 64px; height: 64px; }
#g-drago .bigWrap { position:absolute; left:24%; bottom: 30%; transform: translateX(-50%); display:none; }
/* frase per l'adulto: in basso, colori smorzati, non si tocca */
#g-drago .perVoi { position:absolute; left:50%; bottom: calc(14px + env(safe-area-inset-bottom)); transform: translateX(-50%);
  max-width: 64%; padding: 8px 18px; border-radius: 12px; background: rgba(12,9,22,.72); color: #E6E0F0;
  font: 400 17px/1.35 -apple-system, system-ui, sans-serif; text-align: center; pointer-events: none;
  opacity: 0; transition: opacity .6s; }
#g-drago .perVoi.show { opacity: 1; }
#g-drago .perVoi i { font-style: normal; color: #A99FC0; margin-right: 8px; }
/* note dell'adulto a fine partita: in alto a destra (in basso le copriva la mano del bambino), smorzate, meno interessanti di Ancora e Mappa.
   Si cambiano tenendo premuto 1 secondo: si riempie solo il bordo, nessun suono, niente verde o rosso. */
#g-drago .notes { position:absolute; right: calc(16px + env(safe-area-inset-right)); top: calc(16px + env(safe-area-inset-top));
  display:none; flex-direction:column; align-items:flex-end; gap:6px; padding:8px 10px; border-radius:12px;
  background: rgba(12,9,22,.6); color:#A99FC0; font: 400 14px/1.3 -apple-system, system-ui, sans-serif; }
#g-drago .notes.show { display:flex; }
#g-drago .notes button { font: inherit; font-size: 15px; color:#D9D2E6; background: transparent; padding: 8px 12px; border-radius: 10px;
  border: 1px solid rgba(169,159,192,.4); box-shadow: inset 0 0 0 calc(var(--k, 0) * 3px) #D9D2E6;
  touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
#g-drago .notes b { font-weight: 600; margin-left: 8px; display:inline-block; min-width: 1.4em; text-align:center; }
#g-drago .bigWrap.show { display:block; animation: fadeIn 1s ease-out; }
@keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
`;

  const ICON_MAP = `<svg viewBox="0 0 64 64"><path d="M8,14 L24,8 L40,14 L56,8 V50 L40,56 L24,50 L8,56 Z" fill="#FFF7E0" stroke="#2B2440" stroke-width="4" stroke-linejoin="round"/><path d="M24,8 V50 M40,14 V56" stroke="#2B2440" stroke-width="4"/><circle cx="47" cy="28" r="5" fill="#D2553A"/></svg>`;
  const ICON_PLAY = `<svg viewBox="0 0 64 64"><path d="M14,8 L56,32 L14,56 Z" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/></svg>`;
  const ICON_AGAIN = `<svg viewBox="0 0 64 64"><path d="M50,32 A18,18 0 1 1 40,16" fill="none" stroke="#2B2440" stroke-width="7" stroke-linecap="round"/><path d="M34,6 L46,16 L33,24 Z" fill="#2B2440"/></svg>`;

  /* ---------------- una versione del gioco ---------------- */
  function createDragonGame(opts) {
    const ID = opts.id, VARIANT = opts.variant;
    const STILL_POSE = VARIANT === 'B' ? 'rock' : 'statue';
    let root, svg, els, state, raf, onExit, timers = [];

    const later = (fn, ms) => { const t = setTimeout(() => { if (state) fn(); }, ms); timers.push(t); return t; };
    const store = () => Store.game(ID);
    const lillaNow = () => Store.profile() === 'lilla';
    const guidedLeft = () => { if (Store.skipIntro()) return 0; const g = store(); return g.guidedLeft === undefined ? (lillaNow() ? LILLA.guided : GUIDED) : g.guidedLeft; };
    const holding = () => state.pointers.size > 0;
    const active = () => holding() && !state.needsRelease;   // il bambino sta guidando il cucciolo
    // stalattiti guidate: le prime 2, e comunque tutte quelle del primo giorno in cui compaiono (24/12/2026)
    const stalGuidedLeft = () => {
      if (Store.skipIntro()) return 0;
      const g = store(), left = g.stalGuidedLeft === undefined ? STAL.guided : g.stalGuidedLeft;
      return left > 0 ? left : g.stalDay === Store.today() ? 1 : 0;
    };
    /* le novità del 22/12/2026 arrivano una alla volta (psicologo): subito il solletico e lo sbuffo povero;
       dal 3° giorno di gioco le reazioni comiche del drago e i falsi allarmi nuovi; dal 5° il sogno nella nanna.
       In debug ci sono subito tutte. */
    function stage() {
      if (Store.isTest()) return 3;
      const d = store().newDays || [];
      const n = d.length + (d[d.length - 1] === Store.today() ? 0 : 1);   // oggi conta già
      return n >= 5 ? 3 : n >= 3 ? 2 : 1;
    }
    // il livello più alto mai raggiunto (per i dettagli della grotta, che non spariscono se il livello scende)
    function maxLevel() {
      const g = store();
      return Math.max(g.maxLevel || 0, typeof g.level === 'number' ? g.level : 0,
        ...g.sessions.map(x => (typeof x.level === 'number' ? x.level : 0)));
    }

    function mount(container, ctx) {
      onExit = ctx.exit;
      const g = store();
      // 22/12/2026: il livello era sceso per i ritocchi (provocazioni), non per gli stop mancati.
      // Una volta sola, in silenzio, torna al 5 se c'era già arrivato.
      if (!g.fix2212) {
        if (!lillaNow() && g.auto && typeof g.level === 'number' && g.level < 5 &&
            g.sessions.some(x => x.level >= 5)) { g.level = 5; g.streak = 1; g.badStreak = 0; }   // al 5 era già perfetto: serie a 1
        g.fix2212 = true; Store.save();
      }
      if (!Games.day(LAND).asleep) Livelli.settle(ID);   // il livello si decide qui, da solo (js/livelli.js)
      if (!document.getElementById('css-drago')) {
        const st = document.createElement('style'); st.id = 'css-drago'; st.textContent = CSS;
        document.head.appendChild(st);
      }
      const ds = Games.day(LAND);
      const limit = ds.limit, done = ds.done, night = ds.asleep;
      const torches = (TORCHES[limit] || TORCHES[0]).map(([x, y], i) => torchSVG(x, y, i, limit > 0 && i < done)).join('');
      const lastKind = Games.lastGame(LAND);

      const lilla = lillaNow(), start = lilla ? LILLA.start : 0;
      container.innerHTML = `<div id="g-drago" class="v${VARIANT}">${sceneSVG(torches, lilla)}
        <button class="kid-btn corner" aria-label="Mappa">${ICON_MAP}</button>
        <button class="start" aria-label="Inizia">${ICON_PLAY}</button>
        <div class="endBtns"><button class="kid-btn again" aria-label="Ancora">${ICON_AGAIN}</button><button class="kid-btn home" aria-label="Mappa">${ICON_MAP}</button></div>
        <div class="bigWrap"><button class="kid-btn bigMap" aria-label="Mappa">${ICON_MAP}</button></div>
        <div class="perVoi" aria-hidden="true"></div>
        <div class="notes"></div>
      </div>`;
      root = container.querySelector('#g-drago');
      svg = root.querySelector('svg');
      const q = (s) => svg.querySelector(s);
      els = {
        big: q('#big'), body: q('#body'), smoke: q('#smoke'), smokeWrap: q('#smokeWrap'),
        hero: q('#hero'), heroInner: q('#heroInner'), carry: q('#carry'),
        nestGems: q('#nestGems'), nestLight: q('#nestLight'), sparks: q('#sparks'), rings: q('#rings'),
        warmPuff: q('#warmPuff'), warmPuffWrap: q('#warmPuffWrap'), head: q('#head'), tail: q('#tail'), tailTip: q('#tailTip'),
        paw: q('#paw'), pawPos: q('#pawPos'), chew: q('#chew'), mouth: q('#mouth'), cheeks: q('#cheeks'),
        fx: q('#fx'), geode: q('#geode'), stals: q('#stals'), decor: q('#decor'), dream: q('#dream'),
        hint: q('#hint'), lift: q('#lift'), tickleHint: q('#tickleHint'), night: q('#night'),
        pileGems: q('#pileGems'), path: q('#path'),
        start: root.querySelector('.start'), endBtns: root.querySelector('.endBtns'), bigWrap: root.querySelector('.bigWrap'),
        tip: root.querySelector('div.perVoi'), notes: root.querySelector('div.notes')
      };
      // ultima partita di oggi: l'ultima torcia accesa pulsa per tutta la partita
      if (lastKind === 'day') { const t = svg.querySelector(`.torch[data-i="${done}"]`); if (t) t.classList.add('last'); }

      // pietre del sentiero e gemme sul mucchio
      let stones = '';
      for (let x = PATH_X0 - 20; x < PATH_X1 + 40; x += 58) stones += `<ellipse cx="${x}" cy="${GROUND_Y + 6 + (x % 3) * 2}" rx="24" ry="9"/>`;
      els.path.innerHTML = stones;
      let pile = '';
      [[830, 640, 0], [880, 610, 1], [930, 625, 2], [1100, 615, 3], [1140, 645, 4], [800, 660, 1], [1000, 660, 2], [1170, 662, 0]].forEach(([x, y, c]) => {
        pile += `<g transform="translate(${x},${y})">${gemShape(12, GEM_COLORS[c])}</g>`;
      });
      els.pileGems.innerHTML = pile;
      drawNest(0);

      state = {
        mode: night ? 'night' : 'ready', level: g.level, cfg: ALL_LEVELS[g.level] || LEVELS[1], lastKind,
        lilla, start, nestX: lilla ? LILLA.nestX : NEST_X,
        pointers: new Set(), tickles: new Set(), paused: false,
        x: start, gems: 0, phase: 'sleep', phaseStart: 0, phaseEnd: 0,
        lockedUntil: 0, recoverUntil: 0, reliefUntil: 0, needsRelease: false,
        celebrating: false, celebPose: 'idle', pose: 'idle', holdStart: 0,
        cyc: null, guidedWait: false, hmmAt: 0, stirActive: false,
        lastStep: 0, last: 0, firstSleep: true, hintShown: true,
        m: { awakes: 0, stopWarn: 0, stopAwake: 0, idle: 0, caught: 0, guided: 0, stirs: 0, stirStops: 0, reactions: [],
          walk: 0, walkOk: 0, retouch: 0, walkNG: 0, caughtWalk: 0, caughtRetouch: 0, retouchMs: [],
          warnStopMs: [], sleepStops: 0,
          stalWalk: 0, stalOk: 0, stalGuided: 0, stalDrops: 0, stalLate: 0, stalStopMs: [], crystals: 0 },
        stirTrips: {}, stal: null, stalLeft: STAL.perGame, overlapLeft: 0, tripStal: false, tripOverlap: false, stalTried: new Set(),
        walkSince: 0, wasWalking: false, lastDropAt: 0, groundCrystal: null,
        stage: stage(), gagN: 0, lastGag: null, reliefN: 0, reliefPose: 'relief', lastStir: null, dustArm: false,
        startedAt: Date.now(), logged: false, loggedDate: null,
        tips: [], tipKey: null, tipShown: null, tryTip: Store.isTest() ? g.tryTip || null : null
      };
      if (g.tryTip) { delete g.tryTip; Store.save(); }
      state.overlapLeft = state.cfg.overlap ? 1 : 0;
      // stalattiti (dal livello 7), cristalli sulla parete, dettagli dei livelli alti
      if (state.cfg.stal) els.stals.innerHTML = STALS.map(stalSVG).join('');
      if ((g.crystals || 0) > 0 || maxLevel() >= 7) drawGeode();
      els.decor.innerHTML = decorSVG(maxLevel());
      twinkle();
      els.big.setAttribute('class', 'sleep');
      // la draghina al posto del cucciolo (le stesse parti, più piccola)
      if (lilla) { els.heroInner.innerHTML = `<g transform="scale(${Characters.heroScale('lilla')})">${Characters.heroParts('lilla')}</g>`; placeHero(); }

      root.querySelector('.corner').addEventListener('click', () => leave());
      els.endBtns.querySelector('.home').addEventListener('click', () => leave());
      root.querySelector('.bigMap').addEventListener('click', () => leave());
      els.endBtns.querySelector('.again').addEventListener('click', () => {
        Sound.tap(); const c = ctx; unmount(); mount(container, c);
        if (!state.tipShown) startGame();   // con una frase per voi resta la schermata di partenza: il tempo di dirla
      });
      els.start.addEventListener('click', () => { Sound.unlock(); startGame(); });

      svg.addEventListener('pointerdown', onDown);
      svg.addEventListener('pointerup', onUp);
      svg.addEventListener('pointercancel', onUp);
      svg.addEventListener('lostpointercapture', onUp);
      svg.addEventListener('contextmenu', e => e.preventDefault());
      document.addEventListener('visibilitychange', onVisibility);
      window.addEventListener('blur', clearPointers);

      if (night) showNight();
      else tip('start');
    }

    /* ---------------- frasi per l'adulto sullo schermo ----------------
       Dal 22/12/2026, decise con gli esperti. Solo quando il bambino non deve guardare il drago: schermata di partenza
       (spariscono al tocco su play), festa e solletico finali, nanna. Mai durante la partita, mai subito dopo che il drago
       lo vede. Una sola per partita (quella della nanna non conta). Ognuna compare poche volte, per profilo, e conta solo
       se è rimasta sullo schermo per intero. Mai numeri, lodi, rimproveri o descrizioni del bambino. */
    const W = lilla => ({ lui: lilla ? 'lei' : 'lui', cucciolo: lilla ? 'la draghina' : 'il cucciolo', fermo: lilla ? 'ferma' : 'fermo' });
    const TIPS = [
      { key: 'stalIntro', at: 'start', max: 1, when: 'Prima di premere play, nella prima partita al livello 7.', try: { level: 7 },
        ok: () => state.cfg.stal && !state.lilla,
        text: () => '«Oggi nella grotta c\'è la tua idea: cose che cadono dall\'alto.»' },
      { key: 'last', at: 'start', max: 3, when: 'Prima di premere play, nell\'ultima partita della giornata.', try: { level: 1, dayLimit: 1 },
        ok: () => state.lastKind === 'day',
        text: w => `«Questa è l'ultima partita di oggi: poi ${w.cucciolo} va a nanna.»` },
      { key: 'quiet', at: 'start', max: 3, when: 'Prima di premere play, nelle prime partite.', try: { level: 1 },
        ok: () => true,
        text: w => `Mentre cammina non dite "${w.fermo}": il drago lo deve sentire ${w.lui}. Ne parlate alla fine.` },
      { key: 'stalQuiet', at: 'start', max: 2, when: 'Prima di premere play, nelle due partite al livello 7 dopo la prima.', try: { level: 7 },
        ok: () => state.cfg.stal && !state.lilla && tipN('stalIntro') > 0,
        text: () => 'Quando la stalattite trema, silenzio: se ne accorge lui.' },
      { key: 'crystal', at: 'dance', max: 3, when: 'Alla festa di fine partita, se ha preso almeno un cristallo (dal livello 7).', try: { level: 7 },
        ok: () => state.m.crystals > 0 && !state.lilla,
        text: () => '«Hai visto la stalattite tremare e ti sei fermato.»' },
      { key: 'tickle', at: 'tickle', max: 3, when: 'Quando comincia il solletico di fine partita: la promessa si dice quando si mantiene.', try: { level: 1 },
        ok: () => true,
        text: () => '«Adesso svegliarlo è permesso: lo sbuffo grande arriva sempre qui.»' },
      { key: 'dream', at: 'dream', max: 3, free: true, when: 'Nella nanna, quando compare il sogno (dal quinto giorno di gioco). Poi ascoltate senza correggere.', try: { level: 1, dayLimit: 1 },
        ok: () => true,
        text: () => '«Secondo te, cosa sognano stanotte i due draghi?»' }
    ];
    const tipN = k => ((store().tips || {})[k] || 0);
    function tip(at) {
      if (!state || state.tipShown) return null;
      const force = state.tryTip;   // solo in debug: la frase scelta con "Prova", da sola, anche se spenta o già vista
      let t;
      if (force) t = TIPS.find(x => x.key === force && x.at === at);
      else {
        if (!Store.tipsOn()) return null;
        if (state.tipKey && at !== 'dream') return null;   // una per partita
        t = TIPS.find(x => x.at === at && tipN(x.key) < x.max && Store.tipOn(ID, x.key) && x.ok());
      }
      if (!t) return null;
      els.tip.innerHTML = `<i>Per voi:</i>${t.text(W(state.lilla))}`;
      els.tip.classList.add('show');
      if (!t.free) state.tipKey = t.key;
      state.tips.push(t.key);
      if (state.loggedDate) Store.noteSession(ID, state.loggedDate, 'tips', state.tips.slice());
      state.tipShown = { key: t.key, at: performance.now(), forced: !!force };
      if (at !== 'start') later(() => hideTip(true), 6000);
      return t.key;
    }
    function hideTip(full) {
      if (!state || !state.tipShown) return;
      const { key, at, forced } = state.tipShown;
      state.tipShown = null;
      els.tip.classList.remove('show');
      if (forced || (!full && performance.now() - at < 3000)) return;   // sparita troppo presto: tornerà
      const g = store(); g.tips = g.tips || {}; g.tips[key] = (g.tips[key] || 0) + 1; Store.save();
    }

    function drawNest(n) {
      const xs = [-32, 0, 32];
      let s = '';
      xs.forEach((x, i) => {
        s += `<g transform="translate(${x},-12)">` + (i < n
          ? `<g class="nestGem${i === n - 1 ? ' new' : ''}">${gemShape(15, GEM_COLORS[i % GEM_COLORS.length])}</g>`
          : `<polygon points="0,-14 12,-4 8,14 -8,14 -12,-4" fill="none" stroke="#C9A97A" stroke-width="3" stroke-dasharray="5 5" stroke-linejoin="round"/>`) + '</g>';
      });
      els.nestGems.innerHTML = s;
      els.nestLight.setAttribute('opacity', n / GEMS_PER_GAME);
    }

    function placeHero() {
      const px = PATH_X0 + (PATH_X1 - PATH_X0) * (state.x / 100);
      els.hero.setAttribute('transform', `translate(${px.toFixed(1)},${GROUND_Y})`);
      return px;
    }
    const heroPx = () => PATH_X0 + (PATH_X1 - PATH_X0) * (state.x / 100);

    function setPose(p) {
      if (p === state.pose) return;
      const prev = state.pose;
      state.pose = p;
      els.hero.setAttribute('data-pose', p);
      if (p === 'statue') els.heroInner.setAttribute('filter', 'url(#stone)');
      else els.heroInner.removeAttribute('filter');
      if (p === 'statue' && prev !== 'statue') Sound.shh();
      if (p === 'rock' && prev !== 'rock') Sound.tuc();
    }
    function showHint(el, on) { el.style.opacity = on ? 1 : 0; }

    /* ---------------- partita ---------------- */
    function startGame() {
      const g = store();
      hideTip(false);
      els.start.style.display = 'none';
      state.mode = 'play';
      Livelli.keep(ID);
      state.last = performance.now();
      // prima partita in assoluto e prima partita dopo una salita di livello: sonno lungo
      const long = g.longSleepNext || (g.sessions.length < (state.lilla ? LILLA.longGames : 1) && !Store.skipIntro());
      g.longSleepNext = false;
      // giorni di gioco dalle novità del 22/12 (per farle arrivare una alla volta) e livello più alto raggiunto
      if (!g.newDays) g.newDays = [];
      if (g.newDays[g.newDays.length - 1] !== Store.today()) g.newDays.push(Store.today());
      if (typeof g.level === 'number' && g.level > (g.maxLevel || 0)) g.maxLevel = g.level;
      Store.save();
      planStirs(g);
      planTrip();
      setPhase('sleep', long ? LONG_SLEEP : FIRST_SLEEP);
      Sound.startSnore();
      raf = requestAnimationFrame(loop);
      // ultima partita: il cucciolo sbadiglia una volta, all'inizio
      if (state.lastKind) later(() => {
        els.hero.classList.add('yawning'); Sound.cubYawn();
        later(() => els.hero.classList.remove('yawning'), 1400);
      }, 500);
    }

    function setPhase(p, dur) {
      const now = performance.now();
      state.phase = p; state.phaseStart = now; state.phaseEnd = now + dur;
      els.big.setAttribute('class', p);
      if (state.mode !== 'play') return;
      if (p === 'sleep') {
        Sound.startSnore();
        // dopo una veglia riuscita, una volta su 2, il drago appena riaddormentato fa una scenetta (1 s):
        // lo sbadiglio resta identico, il russare è già partito e si può già camminare
        if (state.gagNext) { state.gagNext = false; later(doGag, 60); }
      }
      if (p === 'stir') { doStir(); state.m.stirs++; state.stirActive = active(); }
      if (p === 'warn') {
        Sound.stopSnore(); Sound.pop(); Sound.stirring();
        state.cyc = { guided: !!state.cfg.allGuided || guidedLeft() > 0, holdAtWarn: active(), holdAtAwake: false, waited: false, caught: false, caughtBy: null, reaction: null, retouch: false };
        state.guidedWait = false;
      }
      if (p === 'awake') {
        Sound.awake(); state.cyc.holdAtAwake = active(); state.hmmAt = now + 900;
        // risvegli un po' diversi, solo dopo che l'occhio si è aperto: la testa si alza più o meno, lo sguardo parte da un lato o dall'altro
        if (state.stage >= 2) { els.big.dataset.wake = String(Math.floor(Math.random() * 3)); els.big.dataset.look = Math.random() < 0.5 ? 'l' : 'r'; }
      }
      if (p === 'yawn') {
        Sound.yawn();
        // livello 10: il cristallo caduto a drago sveglio resta a terra e vola sulla parete allo sbadiglio
        if (state.groundCrystal) { const gc = state.groundCrystal; state.groundCrystal = null; flyCrystal(gc.el, gc.from, gc.idx); }
      }
    }

    function nextPhase() {
      const c = state.cfg;
      switch (state.phase) {
        case 'sleep':
          setPhase('warn', c.warn);
          state.firstSleep = false;
          break;
        case 'stir':
          setPhase('sleep', rand(SLEEP[0] * 0.5, SLEEP[1] * 0.6));   // dopo un finto risveglio non si sveglia mai subito
          break;
        case 'warn':
          // veglia guidata: se il dito è ancora giù, il drago aspetta che si stacchi
          if (state.cyc.guided && active()) { state.guidedWait = true; state.cyc.waited = true; state.phaseEnd = Infinity; }
          else setPhase('awake', rand(c.awake[0], c.awake[1]));
          break;
        case 'awake':
          endAwake();
          setPhase('yawn', 900);
          break;
        case 'yawn':
          setPhase('sleep', rand(SLEEP[0], SLEEP[1]));
          break;
      }
    }

    /* fine della veglia: misure e, se non l'ha visto, sollievo */
    function endAwake() {
      const c = state.cyc, m = state.m, now = performance.now();
      if (!c) return;
      const stopped = !active();
      // risvegli in cui camminava: si è fermato da solo in tempo (senza che il drago aspettasse)?
      // Un ritocco dopo essersi fermato non toglie lo stop riuscito (22/12/2026).
      const walking = c.holdAtWarn || c.holdAtAwake || !!c.stalCycle;
      if (walking) { m.walk++; if (c.caughtBy !== 'walk' && !c.waited) m.walkOk++; }
      if (c.retouch) m.retouch++;
      if (c.guided) {
        m.guided++;
        if (!state.cfg.allGuided && stopped && (c.holdAtWarn || c.holdAtAwake || c.waited)) {
          const g = store(); g.guidedLeft = Math.max(0, guidedLeft() - 1); Store.save();
        }
      } else {
        m.awakes++;
        if (walking) m.walkNG++;
        if (c.caught) { m.caught++; if (c.caughtBy === 'walk') m.caughtWalk++; else m.caughtRetouch++; }
        else if (c.holdAtAwake) { m.stopAwake++; if (c.reaction != null) m.reactions.push(c.reaction); }
        else if (c.holdAtWarn) m.stopWarn++;
        else m.idle++;
      }
      if (!c.caught && stopped && now >= state.lockedUntil) relief(now);
      // una volta su 2, dopo una veglia riuscita, la scenetta del drago che si riaddormenta
      if (!c.caught && state.stage >= 2 && state.gagN++ % 2 === 1) state.gagNext = true;
      state.cyc = null;
    }

    function loop(now) {
      if (!state || state.mode !== 'play') return;
      const dt = Math.min(0.05, (now - state.last) / 1000);
      state.last = now;
      if (state.paused) { raf = requestAnimationFrame(loop); return; }

      if (now >= state.phaseEnd) nextPhase();
      if (state.phase === 'warn' && state.guidedWait && !active()) {
        state.guidedWait = false;
        setPhase('awake', rand(state.cfg.awake[0], state.cfg.awake[1]));
      }

      // il drago vede chi si muove mentre è sveglio (mai nelle veglie guidate)
      if (state.phase === 'awake' && state.cyc && !state.cyc.guided && !state.cyc.caught && active() &&
          !state.celebrating && now >= state.lockedUntil) {
        const pressedAfter = state.holdStart > state.phaseStart;
        const since = pressedAfter ? now - state.holdStart : now - state.phaseStart;
        // livello 10: ripartire dopo il cristallo, a drago sveglio, conta come "visto camminando", non come ritocco
        if (since > (pressedAfter ? (state.lilla ? LILLA.retouch : 250) : state.cfg.grace)) caught(now, pressedAfter && !state.cyc.stalCycle);
      }

      const walk = active() && !state.celebrating && now >= state.lockedUntil &&
        state.phase !== 'awake' && !(state.phase === 'warn' && state.guidedWait) && !(state.stal && state.stal.waiting);
      if (walk && !state.wasWalking) {
        state.walkSince = now;
        if (state.dustArm) { state.dustArm = false; dust(heroPx() - 30, GROUND_Y - 6); }   // primo passo dopo una fermata riuscita
      }
      state.wasWalking = walk;
      if (walk) {
        state.x = Math.min(100, state.x + SPEED * dt);
        placeHero();
        if (now - state.lastStep > 320) { Sound.step(); state.lastStep = now; }
        if (state.x >= 100) grabGem(now);
      }
      stalTick(now, walk);
      stirTick(now, walk);
      const pose = computePose(now, walk);
      if (pose === 'tiptoe' && now - state.lastStep > 170) { Sound.step(); state.lastStep = now; }
      setPose(pose);

      // "mmh?": il drago guarda il cucciolo immobile
      if (state.phase === 'awake' && state.hmmAt && now >= state.hmmAt) {
        state.hmmAt = 0;
        if (state.pose === STILL_POSE) Sound.hmm();
      }
      // mano che mostra di staccare il dito: nelle veglie guidate, e se dopo essere stato visto
      // il dito resta giù a lungo (il cucciolo con le stelline aspetta che si stacchi)
      const showLift = !!(state.cyc && state.cyc.guided &&
        ((state.phase === 'warn' && state.guidedWait) || (state.phase === 'awake' && active()))) ||
        (state.needsRelease && holding() && now > state.lockedUntil + 2500) ||
        !!(state.stal && state.stal.waiting && holding());
      if (showLift !== state.liftShown) { state.liftShown = showLift; showHint(els.lift, showLift); }

      raf = requestAnimationFrame(loop);
    }

    function computePose(now, walk) {
      if (state.celebrating) return state.celebPose;
      if (now < state.lockedUntil) return 'hit';
      if (state.needsRelease) return 'dizzy';
      if (now < state.recoverUntil) return 'recover';
      if (walk) return 'walk';
      const ph = state.phase;
      if (active()) return (ph === 'awake' || (ph === 'warn' && state.guidedWait) || (state.stal && state.stal.waiting)) ? 'tiptoe' : 'idle';
      if (ph === 'warn' || ph === 'awake') return STILL_POSE;
      // fermo sotto la stalattite che trema: naso in su, aspetta il regalo (la statua vuol dire "drago")
      if (state.stal && !state.stal.done) return 'lookup';
      if (now < state.reliefUntil) return state.reliefPose;
      return 'idle';
    }

    function onDown(e) {
      if (e.target.closest && e.target.closest('button')) return;
      if (state.mode === 'tickle') { tickle(e); return; }
      if (state.mode !== 'play') return;
      // le mani che reggono l'iPad sui bordi non contano
      const w = window.innerWidth, h = window.innerHeight;
      if (e.clientX < w * EDGE_X || e.clientX > w * (1 - EDGE_X) || e.clientY > h * (1 - EDGE_BOTTOM)) return;
      Sound.unlock();
      try { svg.setPointerCapture(e.pointerId); } catch (_) {}
      // ritocco con il drago sveglio: si conta (anche se poi non viene visto)
      if (state.pointers.size === 0 && state.phase === 'awake' && state.cyc && !state.cyc.stalCycle) {
        if (!state.cyc.retouch && !state.cyc.guided) state.m.retouchMs.push(Math.round(performance.now() - state.phaseStart));
        state.cyc.retouch = true;
      }
      if (state.pointers.size === 0) state.holdStart = performance.now();
      state.pointers.add(e.pointerId);
      if (state.hintShown) { state.hintShown = false; showHint(els.hint, false); }
    }

    function onUp(e) {
      if (!state) return;
      state.tickles.delete(e.pointerId);
      if (!state.pointers.has(e.pointerId)) return;
      state.pointers.delete(e.pointerId);
      if (holding()) return;
      const now = performance.now();
      const wasActive = !state.needsRelease;
      if (state.needsRelease) {
        state.needsRelease = false;
        state.recoverUntil = Math.max(now, state.lockedUntil) + 500;
      }
      if (!wasActive) return;
      const c = state.cyc;
      if (state.phase === 'awake' && c && c.holdAtAwake && !c.caught && c.reaction == null) c.reaction = Math.round(now - state.phaseStart);
      if (state.phase === 'warn' && c && c.holdAtWarn && !c.guided && c.warnStop == null) { c.warnStop = true; state.m.warnStopMs.push(Math.round(now - state.phaseStart)); }
      if (state.phase === 'stir' && state.stirActive) { state.m.stirStops++; state.stirActive = false; }
      // fermate nel sonno senza nessun segnale (se crescono, gestisce la stalattite rallentando tutto)
      if (state.phase === 'sleep' && state.wasWalking && !state.stal && !state.celebrating) state.m.sleepStops++;
      // goccia "tardiva": ha staccato il dito entro 1 s dalla caduta (ha visto, ma non ha frenato in tempo)
      if (state.lastDropAt && now - state.lastDropAt < STAL.lateMs) { state.m.stalLate++; state.lastDropAt = 0; }
    }

    function clearPointers() { if (state) { state.pointers.clear(); state.tickles.clear(); } }

    function onVisibility() {
      if (!state || state.mode !== 'play') return;
      if (document.hidden) {
        state.paused = true; state.pausedAt = performance.now();
        Sound.stopSnore(); clearPointers();
      } else if (state.paused) {
        const gap = performance.now() - state.pausedAt;
        ['phaseStart', 'phaseEnd', 'lockedUntil', 'recoverUntil', 'reliefUntil', 'holdStart'].forEach(k => { state[k] += gap; });
        if (state.hmmAt) state.hmmAt += gap;
        if (state.stal) { state.stal.start += gap; state.stal.end += gap; }
        state.paused = false; state.last = performance.now();
        if (state.phase === 'sleep' || state.phase === 'stir') Sound.startSnore();
      }
    }

    /* il drago l'ha visto: "mmh", una nuvoletta avvolge il cucciolo, che dentro la nuvola scivola indietro
       a velocità costante e riappare seduto. Scena povera e sempre uguale (22/12/2026): niente tosse. */
    function caught(now, retouch) {
      state.cyc.caught = true;
      state.cyc.caughtBy = retouch ? 'retouch' : 'walk';
      const back = state.lilla ? LILLA.back : BACK;
      state.hurtAt = now;
      const slideMs = Math.round(back * SLIDE_MS_PER_STEP);
      state.lockedUntil = now + Math.max(1300, 250 + slideMs);
      state.needsRelease = true;
      Sound.grumble();
      later(() => Sound.puffSoft(), 120);
      const px = heroPx();
      const follow = () => els.smokeWrap.setAttribute('transform', `translate(${heroPx().toFixed(1)},${GROUND_Y})`);
      follow();
      const total = 250 + slideMs + 350;
      try {
        els.smoke.animate([
          { transform: `translate(${SNOUT_X - px}px,-20px) scale(.3)`, opacity: 0.9 },
          { transform: 'translate(0,6px) scale(1.25)', opacity: 0.95, offset: 250 / total },
          { transform: 'translate(0,6px) scale(1.25)', opacity: 0.95, offset: (250 + slideMs) / total },
          { transform: 'translate(0,0) scale(1.4)', opacity: 0 }
        ], { duration: total, easing: 'linear' });
      } catch (_) {}
      const from = state.x, to = Math.max(state.start, state.x - back), t0 = now + 250;
      const slide = (t) => {
        if (!state || state.mode !== 'play') return;
        const k = Math.max(0, Math.min(1, (t - t0) / slideMs));
        state.x = from + (to - from) * k;     // velocità costante: niente "zoom" che rallenta alla fine
        placeHero(); follow();
        if (k < 1) requestAnimationFrame(slide);
      };
      later(() => requestAnimationFrame(slide), 250);
    }

    /* ---------------- sollievo, scenette, falsi allarmi ---------------- */
    // il drago si riaddormenta senza averlo visto: sollievo del cucciolo, dal 3° giorno in 3 forme a rotazione
    function relief(now) {
      const kind = state.stage >= 2 ? state.reliefN++ % 3 : 0, px = heroPx();
      state.reliefUntil = now + 650;
      state.dustArm = state.stage >= 2;
      if (kind === 0) { state.reliefPose = 'relief'; Sound.relief(); sparks(px, GROUND_Y - 70); return; }
      if (kind === 1) {   // "fiuu": si sgonfia, una goccia di sudore vola via dalla fronte
        state.reliefPose = 'phew'; Sound.relief();
        const d = fxEl(`<path d="M0,-8 C5,-2 5,4 0,6 C-5,4 -5,-2 0,-8 Z" fill="#9FD8F2"/>`, px + 34, GROUND_Y - 100);
        anim(d, [{ transform: `translate(${px + 34}px,${GROUND_Y - 100}px)`, opacity: 1 }, { transform: `translate(${px + 64}px,${GROUND_Y - 140}px)`, opacity: 0 }], 650, d);
        return;
      }
      // occhiolino al bambino
      state.reliefPose = 'idle'; Sound.ting();
      els.hero.classList.add('wink'); later(() => els.hero.classList.remove('wink'), 350);
      const st = fxEl(`<polygon points="${starPoints(0, 0, 7)}" fill="#FFE08A" stroke="#E0A42A" stroke-width="1.5"/>`, px + 40, GROUND_Y - 84);
      anim(st, [{ transform: `translate(${px + 40}px,${GROUND_Y - 84}px) scale(.3)`, opacity: 1 }, { transform: `translate(${px + 44}px,${GROUND_Y - 96}px) scale(1)`, opacity: 0 }], 600, st);
    }
    // uno sbuffo di polvere al primo passo dopo una fermata riuscita (stessa velocità di sempre)
    function dust(x, y) {
      for (let i = 0; i < 3; i++) {
        const c = fxEl(`<circle r="${6 + i * 2}" fill="#8A7FA0" opacity=".6"/>`, x, y);
        anim(c, [{ transform: `translate(${x}px,${y}px) scale(.5)`, opacity: 0.6 }, { transform: `translate(${x - 18 - i * 10}px,${y - 10 - i * 4}px) scale(1.2)`, opacity: 0 }], 500, c);
      }
    }
    function fxEl(inner, x, y) {
      const g = document.createElementNS(NS, 'g');
      g.innerHTML = inner;
      g.style.transform = `translate(${x}px,${y}px)`;
      els.fx.appendChild(g);
      return g;
    }
    function anim(el, kf, ms, removeAfter, opts) {
      let a = null;
      try { a = el.animate(kf, Object.assign({ duration: ms, easing: 'ease-out', fill: 'forwards' }, opts || {})); } catch (_) {}
      if (removeAfter) later(() => removeAfter.remove(), ms + 50);
      return a;
    }
    function pawAt(x, y, on) { els.pawPos.setAttribute('transform', `translate(${x},${y})`); els.paw.style.opacity = on ? 1 : 0; }

    /* il drago si è appena riaddormentato senza averlo visto: 1 s di scenetta a occhi chiusi, mai la stessa due volte di fila.
       "Annusa" solo se il cucciolo è ancora fermo; lo starnuto resta trattenuto, senza nuvola. */
    function doGag() {
      if (!state || state.mode !== 'play' || state.phase !== 'sleep') return;
      const kinds = ['eh', 'rub'].concat(active() ? [] : ['sniff']).filter(k => k !== state.lastGag);
      const k = kinds[Math.floor(Math.random() * kinds.length)];
      state.lastGag = k;
      if (k === 'eh') {   // "eh?": testa piegata di qua e di là, la punta della coda scatta due volte
        Sound.ehQ();
        anim(els.head, [{ transform: 'rotate(0)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(0)' }], 900, null, { fill: 'none', easing: 'ease-in-out' });
        anim(els.tailTip, [{ transform: 'rotate(0)' }, { transform: 'rotate(-14deg)' }, { transform: 'rotate(10deg)' }, { transform: 'rotate(-14deg)' }, { transform: 'rotate(0)' }], 500, null, { fill: 'none' });
      } else if (k === 'sniff') {   // annusa verso il cucciolo, starnuto trattenuto; il cucciolo trattiene una risata
        Sound.snif(); later(() => Sound.heldSneeze(), 520);
        anim(els.head, [{ transform: 'translate(0,0)' }, { transform: 'translate(-20px,10px)', offset: 0.3 }, { transform: 'translate(-20px,10px)', offset: 0.55 },
          { transform: 'translate(-12px,2px) rotate(5deg)', offset: 0.75 }, { transform: 'translate(0,0)' }], 1000, null, { fill: 'none', easing: 'ease-in-out' });
        later(() => {
          if (!state || active()) return;
          if (VARIANT === 'B') anim(els.hero.querySelector('#rock'), [{ transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(0)' }], 300, null, { fill: 'none' });
          els.cheeks.style.opacity = 1; later(() => { els.cheeks.style.opacity = ''; }, 420);
          anim(els.heroInner, [{ transform: 'rotate(-3deg)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(0)' }], 300, null, { fill: 'none' });
        }, 600);
      } else {   // si stropiccia l'occhio e borbotta
        Sound.mumble();
        pawAt(792, 548, true);
        anim(els.paw, [{ transform: 'translateX(0)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], 480, null, { fill: 'none' });
        later(() => pawAt(792, 548, false), 700);
      }
    }

    /* falsi allarmi: russa ancora e restano Zzz e bolla. Dal 3° giorno in 4 forme, mai la stessa due volte di fila. */
    function doStir() {
      const all = state.stage >= 2 ? ['snort', 'tail', 'scratch', 'chew'] : ['snort'];
      const kinds = all.length > 1 ? all.filter(k => k !== state.lastStir) : all;
      const k = kinds[Math.floor(Math.random() * kinds.length)];
      state.lastStir = k;
      els.big.dataset.stir = k;
      if (k === 'snort') Sound.snort();
      else if (k === 'tail') {   // la coda spazza il pavimento
        Sound.fss();
        anim(els.tail, [{ transform: 'rotate(0)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(0)' }], 1100, null, { fill: 'none', easing: 'ease-in-out' });
        [0, 380, 760].forEach(t => later(() => dust(868, 700), t));
      } else if (k === 'scratch') {   // la zampa si gratta sopra le corna
        Sound.grat();
        pawAt(806, 476, true);
        anim(els.paw, [{ transform: 'translate(0,0)' }, { transform: 'translate(6px,-6px)' }, { transform: 'translate(-6px,4px)' }, { transform: 'translate(6px,-6px)' }, { transform: 'translate(0,0)' }], 600, null, { fill: 'none' });
        later(() => pawAt(806, 476, false), 900);
      } else {   // mangia nel sonno: "gnam-gnam"
        Sound.gnam();
        els.mouth.style.opacity = 0; els.chew.style.opacity = 1;
        anim(els.chew, [{ transform: 'translateY(0)' }, { transform: 'translateY(5px)' }, { transform: 'translateY(0)' }, { transform: 'translateY(5px)' }, { transform: 'translateY(0)' }], 700, null, { fill: 'none' });
        later(() => { els.mouth.style.opacity = ''; els.chew.style.opacity = ''; }, 900);
      }
    }

    /* ---------------- la stalattite (dal livello 7) ---------------- */
    // a ogni viaggio: ci sarà una stalattite? 2 per partita in 2 viaggi diversi; la prima guidata nel primo viaggio.
    // Livello 10: una delle due parte 0,3 s prima che il drago si svegli e non ferma il suo tempo.
    function planTrip() {
      state.tripStal = false; state.tripOverlap = false; state.stalTried = new Set();
      if (!state.cfg.stal || state.stalLeft <= 0 || state.stirTrips[state.gems] !== undefined) return;
      const tripsLeft = [0, 1, 2].filter(i => i >= state.gems && state.stirTrips[i] === undefined).length;
      state.tripStal = state.stalLeft >= tripsLeft || Math.random() < 0.5 || (state.gems === 0 && stalGuidedLeft() > 0);
      if (state.tripStal && state.overlapLeft > 0 && stalGuidedLeft() === 0 && (state.stalLeft === 1 || Math.random() < 0.5)) state.tripOverlap = true;
    }

    /* finti risvegli: in quali viaggi (mai il primo, che è quasi tutto nel primo sonno) e da che punto del sentiero */
    function planStirs(g) {
      const n = state.cfg.stirs || 0;
      state.stirTrips = {};
      if (!n) return;
      if (state.cfg.stal && !g.stirsOn && !g.tryStirs) {
        // dal giorno di gioco dopo la seconda stalattite non guidata, come una regola nuova; se quel giorno il posto è già
        // preso da un altro gioco aspettano una volta sola
        const t = Store.today(), before = g.sessions.filter(s => Store.sessionDay(s) < t), firstToday = !g.sessions.some(s => !s.ignored && Store.sessionDay(s) === t);
        if (stalSeen({ sessions: before }) < STIR.stalSeen || !firstToday) return;
        if (!Livelli.claimNew(ID, g.stirsWait && g.stirsWait < t)) { g.stirsWait = g.stirsWait || t; Store.save(); return; }
        g.stirsOn = true; delete g.stirsWait; Store.save();
      }
      const both = n > 1 && Math.random() < 0.5, one = Math.random() < 0.5 ? 1 : 2;
      [1, 2].filter(i => both || i === one).forEach(i => { state.stirTrips[i] = rand(STIR.from[0], STIR.from[1]); });
    }
    /* stalattiti non guidate già incontrate, in tutte le partite */
    const stalSeen = g => g.sessions.reduce((a, x) => a + (x.ignored ? 0 : Math.max(0, (x.stalWalk || 0) - (x.stalGuided || 0))), 0);
    function stirTick(now, walk) {
      const from = state.stirTrips[state.gems];
      if (from === undefined || !walk || state.x < from || state.phase !== 'sleep' || state.firstSleep || state.stal) return;
      if (now - state.walkSince < STIR.walkMs || state.phaseEnd - now < STIR.aheadMs) return;
      state.stirTrips[state.gems] = Infinity;   // fatto: uno per viaggio
      setPhase('stir', STIR.ms);
    }

    function stalTick(now, walk) {
      const st = state.stal;
      if (st && !st.done) {
        if (!holding() && st.stopAt == null) { st.stopAt = now; if (!st.guided) state.m.stalStopMs.push(Math.round(now - st.start)); }
        if (st.waiting) {
          if (!holding()) { st.waiting = false; st.done = true; if (st.loopAnim) st.loopAnim.cancel(); later(() => fallStal(st, true), STAL.guidedDropMs); }
        } else if (now >= st.end) {
          // stalattite guidata: se il dito è ancora giù il cucciolo zampetta sul posto e il cristallo aspetta
          if (st.guided && holding()) { st.waiting = true; st.loopAnim = loopSwing(st.i); }
          else { st.done = true; fallStal(st, !holding()); }
        }
        return;
      }
      if (st || !state.tripStal || !walk || state.celebrating || state.phase !== 'sleep') return;
      if (now - state.walkSince < STAL.minWalkMs) return;
      const px = heroPx();
      if (state.tripOverlap) {
        if (state.phaseEnd - now <= STAL.overlapLeadMs) {
          const i = STALS.findIndex(sx => sx > px + 30);
          if (i >= 0) startStal(i, now, true);
        }
        return;
      }
      const lead = state.cfg.stal / 1000 * SPEED * PX_PER_STEP;
      for (let i = 0; i < STALS.length; i++) {
        if (state.stalTried.has(i)) continue;
        const trig = (STALS[i] - lead - PATH_X0) / PX_PER_STEP;
        if (trig < STAL.zone[0] || trig > STAL.zone[1] || state.x > trig + 4) { if (state.x > trig) state.stalTried.add(i); continue; }
        if (state.x < trig) continue;
        state.stalTried.add(i);
        // dalla terza in poi il sonno si allunga quanto basta (al massimo 2,5 s): in un viaggio con la stalattite, la stalattite arriva sempre
        if (i >= 2 && state.phaseEnd - now < STAL.sleepAheadMs) state.phaseEnd = now + STAL.sleepAheadMs;
        if (state.phaseEnd - now >= STAL.sleepAheadMs) startStal(i, now, false);
        return;
      }
    }

    function startStal(i, now, overlap) {
      const sx = STALS[i], dur = state.cfg.stal;
      const st = { i, sx, start: now, end: now + dur, guided: !overlap && stalGuidedLeft() > 0, overlap, waiting: false, done: false, frozen: null, stopAt: null };
      state.stal = st;
      state.m.stalWalk++;
      if (!store().stalDay) { store().stalDay = Store.today(); Store.save(); }
      state.stalLeft--; if (overlap) state.overlapLeft--;
      state.tripStal = false; state.tripOverlap = false;
      // livelli 7-9: il tempo del drago si ferma mentre trema, così i due segnali non si sovrappongono mai
      if (state.cfg.pause && !overlap && state.phase === 'sleep') { st.frozen = state.phaseEnd - now; state.phaseEnd = Infinity; }
      const el = svg.querySelector(`.stal[data-i="${i}"] .swing`);
      // tremito da 2 a 5 gradi, a scatti di 70 ms
      if (el) {
        const n = Math.max(4, Math.round(dur / 70)), kf = [];
        for (let k = 0; k <= n; k++) kf.push({ transform: `rotate(${k === n ? 0 : (2 + 3 * k / n) * (k % 2 ? 1 : -1)}deg)` });
        st.anim = anim(el, kf, dur, null, { fill: 'none', easing: 'steps(' + n + ')' });
      }
      [0, 0.36, 0.72].forEach(f => later(() => { if (state.stal === st && !st.done) Sound.crack(); }, f * dur));
      [0, 0.25, 0.5].forEach(f => later(() => { if (state.stal === st && !st.done) pebble(sx); }, f * dur));
      // ombra morbida sul sentiero, sotto la stalattite
      const sh = document.createElementNS(NS, 'ellipse');
      sh.setAttribute('cx', sx); sh.setAttribute('cy', GROUND_Y + 4); sh.setAttribute('rx', 38); sh.setAttribute('ry', 9); sh.setAttribute('fill', '#120E1E');
      els.fx.appendChild(sh);
      st.shadow = sh;
      sh.style.transformBox = 'fill-box'; sh.style.transformOrigin = '50% 50%';
      anim(sh, [{ transform: 'scale(.26)', opacity: 0 }, { transform: 'scale(1)', opacity: 0.45 }], dur, null, { easing: 'linear' });
    }
    function loopSwing(i) {
      const el = svg.querySelector(`.stal[data-i="${i}"] .swing`);
      return el ? anim(el, [{ transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }], 140, null, { iterations: Infinity, direction: 'alternate', fill: 'none' }) : null;
    }
    // briciole che si sbriciolano a metà strada: mai sassi sul cucciolo
    function pebble(sx) {
      const x = sx + rand(-8, 8), c = fxEl('<circle r="2.5" fill="#8A8398"/>', x, 172);
      anim(c, [{ transform: `translate(${x}px,172px)`, opacity: 1 }, { transform: `translate(${x}px,320px)`, opacity: 0 }], 600, c, { easing: 'ease-in' });
    }

    function fallStal(st, ok) {
      if (!state) return;
      const now = performance.now(), m = state.m, g = store();
      if (st.anim) try { st.anim.cancel(); } catch (_) {}
      if (st.shadow) { const sh = st.shadow; anim(sh, [{ opacity: 0.45 }, { opacity: 0 }], 300, sh); }
      // il tempo del drago riparte da dove si era fermato
      if (st.frozen != null && state.phaseEnd === Infinity && state.phase === 'sleep') state.phaseEnd = now + st.frozen;
      if (ok) {
        m.stalOk++;
        if (st.guided) { m.stalGuided++; g.stalGuidedLeft = Math.max(0, stalGuidedLeft() - 1); }
        const idx = g.crystals || 0;
        g.crystals = idx + 1; m.crystals++;   // salvato subito: non si perde mai
        Store.save();
        crystalFall(st, idx);
        // livello 10: se il cristallo cade a drago sveglio, ripartire prima che si riaddormenti è "visto camminando"
        if (st.overlap && state.cyc) state.cyc.stalCycle = true;
      } else {
        m.stalDrops++;
        state.lastDropAt = state.hurtAt = now;
        waterDrop(st);
        if (st.overlap && state.cyc) state.cyc.stalCycle = true;
      }
      later(() => { if (state.stal === st) state.stal = null; }, 500);
    }

    // il cristallo si stacca, cade davanti al cucciolo con un "tin" e vola sulla parete del nido
    function crystalFall(st, idx) {
      const tip = svg.querySelector(`.stal[data-i="${st.i}"] .tip`);
      if (tip) { tip.style.transition = 'none'; tip.style.opacity = 0; later(() => { tip.style.transition = 'opacity 1s'; tip.style.opacity = 1; }, 1500); }
      const y0 = 178, y1 = GROUND_Y - 26;
      const c = fxEl(`<g class="cr">${crystalShape('#9FE3FF')}</g>`, st.sx, y0);
      anim(c, [{ transform: `translate(${st.sx}px,${y0}px)` }, { transform: `translate(${st.sx}px,${y1}px)` }], 450, null, { easing: 'cubic-bezier(.5,0,1,1)' });
      later(() => {
        Sound.tin();
        anim(c.firstChild, [{ transform: 'scale(1.2)' }, { transform: 'scale(1)' }], 200, null, { fill: 'none' });
        const halo = fxEl('<circle r="34" fill="#BFEFFF" opacity=".6"/>', st.sx, y1);
        anim(halo, [{ transform: `translate(${st.sx}px,${y1}px) scale(.5)`, opacity: 0.7 }, { transform: `translate(${st.sx}px,${y1}px) scale(1.4)`, opacity: 0 }], 500, halo);
        if (st.overlap && state.phase !== 'sleep') state.groundCrystal = { el: c, from: [st.sx, y1], idx };   // vola allo sbadiglio
        else later(() => flyCrystal(c, [st.sx, y1], idx), 500);
      }, 450);
    }
    function flyCrystal(c, from, idx) {
      const q = GEODE[Math.min(idx, 39)], off = state.nestX - NEST_X;
      const tx = q.x + off, ty = q.y, mx = (from[0] + tx) / 2, my = Math.min(from[1], ty) - 160;
      anim(c, [{ transform: `translate(${from[0]}px,${from[1]}px) scale(1)` }, { transform: `translate(${mx}px,${my}px) scale(.8)` },
        { transform: `translate(${tx}px,${ty}px) scale(.55)` }], 900, null, { easing: 'ease-in-out' });
      [150, 400, 650].forEach(t => later(() => {
        const k = t / 900, x = (1 - k) * (1 - k) * from[0] + 2 * k * (1 - k) * mx + k * k * tx, y = (1 - k) * (1 - k) * from[1] + 2 * k * (1 - k) * my + k * k * ty;
        const sp = fxEl(`<polygon points="${starPoints(0, 0, 5)}" fill="#FFF7E0"/>`, x, y);
        anim(sp, [{ opacity: 1 }, { opacity: 0 }], 400, sp);
      }, t));
      later(() => {
        c.remove();
        Sound.tin(true);
        drawGeode();
        const gem = els.geode.querySelector(`.gem[data-i="${Math.min(idx, 39)}"]`);
        if (gem) { gem.classList.add('shine'); later(() => gem.classList.remove('shine'), 800); }
      }, 920);
    }
    // non si è fermato: solo una goccia d'acqua, "plic", e il cucciolo sbatte gli occhi. Niente spinta, niente schizzi.
    function waterDrop(st) {
      const onHead = Math.abs(heroPx() + 20 - st.sx) < 50, y1 = onHead ? GROUND_Y - 96 : GROUND_Y - 2;
      const d = fxEl('<path d="M0,-9 C6,-2 6,5 0,7 C-6,5 -6,-2 0,-9 Z" fill="#7CC4E8"/>', st.sx, 190);
      anim(d, [{ transform: `translate(${st.sx}px,190px)`, opacity: 1 }, { transform: `translate(${st.sx}px,${y1}px)`, opacity: 1 }], 450, null, { easing: 'ease-in' });
      later(() => {
        Sound.plic();
        d.remove();
        if (onHead) { els.hero.classList.add('blink'); later(() => els.hero.classList.remove('blink'), 200); }
      }, 450);
    }

    function drawGeode() {
      const n = store().crystals || 0;
      els.geode.setAttribute('transform', `translate(${state.nestX - NEST_X},0)`);
      els.geode.innerHTML = geodeSVG(n);
    }
    // ogni 4 s un cristallo a caso luccica, sempre, qualunque cosa succeda nella partita
    function twinkle() {
      later(() => {
        const all = els.geode.querySelectorAll('.gem');
        if (all.length) { const gem = all[Math.floor(Math.random() * all.length)]; gem.classList.add('shine'); later(() => gem.classList.remove('shine'), 800); }
        twinkle();
      }, 4000);
    }

    /* il sogno della nanna (dal 5° giorno): compare a ninna nanna già partita, non si tocca, la durata non cambia */
    function showDream(now) {
      if (state.stage < 3 || state.lilla) return;
      const t = new Date(Store.today() + 'T12:00:00');
      const day = Math.round(t.getTime() / 86400000);
      const img = DREAMS[((day % DREAMS.length) + DREAMS.length) % DREAMS.length];
      els.dream.innerHTML = `<circle cx="770" cy="468" r="6" fill="#F4F0FF"/><circle cx="752" cy="440" r="9" fill="#F4F0FF"/><circle cx="728" cy="408" r="12" fill="#F4F0FF"/>
        <g class="bob"><g transform="translate(650,330)">
          <ellipse cx="0" cy="0" rx="90" ry="60" fill="#F4F0FF"/><circle cx="-60" cy="-22" r="34" fill="#F4F0FF"/><circle cx="56" cy="-26" r="36" fill="#F4F0FF"/><circle cx="0" cy="-44" r="38" fill="#F4F0FF"/>
          <g transform="translate(0,-8)">${img}</g></g></g>`;
      if (now) els.dream.style.transition = 'none';
      els.dream.style.opacity = 0.9;
      return true;
    }

    function sparks(x, y) {
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i - 3) * 0.45, d = 55 + Math.random() * 25;
        const p = document.createElementNS(NS, 'polygon');
        p.setAttribute('points', starPoints(x, y, 8 + Math.random() * 4));
        p.setAttribute('fill', i % 2 ? '#FFE08A' : '#FFF7E0');
        els.sparks.appendChild(p);
        try {
          p.animate([{ transform: 'translate(0,0) scale(.4)', opacity: 1 },
                     { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(1)`, opacity: 0 }],
                    { duration: 750, easing: 'ease-out', fill: 'forwards' });
        } catch (_) {}
        later(() => p.remove(), 800);
      }
    }

    /* ---------------- gemma: festa e ritorno al nido ---------------- */
    function grabGem() {
      state.celebrating = true;
      state.celebPose = 'joy';
      const CELEB = 3000;
      // il drago resta addormentato durante la festa
      if (state.phase === 'sleep' || state.phase === 'stir') state.phaseEnd += CELEB;
      else { state.cyc = null; state.guidedWait = false; setPhase('sleep', CELEB + rand(SLEEP[0], SLEEP[1])); }
      const color = GEM_COLORS[state.gems % GEM_COLORS.length];
      els.carry.querySelector('polygon').setAttribute('fill', color);
      els.carry.setAttribute('opacity', 1);
      Sound.gem();
      state.gems++;
      Store.addGems(1);       // la gemma è salva subito, anche se si esce durante la festa
      sparks(heroPx() + 22, GROUND_Y - 110);
      later(hopBack, 650);
    }

    function hopBack() {
      state.celebPose = 'hops';
      Sound.wheee();
      const from = state.x, t0 = performance.now(), DUR = 1500;
      let lastHop = 0;
      const step = (t) => {
        if (!state || state.mode !== 'play') return;
        const k = Math.min(1, (t - t0) / DUR);
        state.x = state.start + (from - state.start) * (1 - k);
        placeHero();
        if (t - lastHop > 350) { Sound.hop(); lastHop = t; }
        if (k < 1) requestAnimationFrame(step); else putInNest();
      };
      requestAnimationFrame(step);
    }

    function putInNest() {
      els.carry.setAttribute('opacity', 0);
      drawNest(state.gems);
      Sound.melody(state.gems === 1 ? 3 : state.gems === 2 ? 5 : 8);
      sparks(state.nestX, GROUND_Y - 40);
      state.celebPose = 'idle';
      if (state.gems >= GEMS_PER_GAME) { later(finish, 300); return; }
      planTrip();
      later(() => { state.celebrating = false; }, 450);
    }

    /* ---------------- fine partita ---------------- */
    function finish() {
      state.mode = 'end';
      cancelAnimationFrame(raf);
      showHint(els.lift, false);
      clearPointers();
      setPose('dance');
      tip('dance');
      logSession(true);
      Store.countPlayed(LAND);
      const last = Games.day(LAND).asleep;
      later(() => {
        setPose('idle');
        startTickle(last);   // dal 22/12/2026 anche nella versione A: il momento in cui svegliare il drago è permesso
      }, 1900);
    }

    /* fine partita (A e B): il drago si sveglia contento e si gioca al solletico.
       Una volta per partita, al terzo tocco o con 2 dita insieme, lo "sbuffo bello": il drago ride e fa
       uno starnuto a nuvola calda e tonda, il cucciolo fa una capriola nel nido e torna al suo posto. */
    function startTickle(last) {
      state.mode = 'tickle';
      state.tickleN = 0; state.bigDone = false; state.flipUntil = 0;
      Sound.stopSnore();
      els.big.setAttribute('class', 'happy');
      Sound.happy();
      showHint(els.tickleHint, true);
      state.tickled = false;
      tip('tickle');
      later(() => endTickle(last), 7000);
    }

    function tickle(e) {
      const onDragon = (e.target.closest && e.target.closest('#big')) || e.clientX > window.innerWidth * 0.5;
      if (!onDragon) return;
      Sound.unlock();
      state.tickles.add(e.pointerId);
      if (!state.tickled) { state.tickled = true; showHint(els.tickleHint, false); }
      const k = Math.min(3, state.tickles.size);
      state.tickleN++;
      Sound.laugh(k);
      els.body.classList.remove('giggle'); void els.body.getBBox(); els.body.classList.add('giggle');
      if (!state.bigDone && (state.tickleN >= 3 || state.tickles.size >= 2)) { state.bigDone = true; bigSneeze(); return; }
      for (let i = 0; i < k; i++) later(smokeRing, i * 220);
      if (performance.now() < state.flipUntil) return;
      setPose('idle'); later(() => setPose('joy'), 10); later(() => setPose('idle'), 600);
    }

    function bigSneeze() {
      const now = performance.now();
      state.bigBusyUntil = now + 2700;
      Sound.bigSneeze();
      // "ah... ah...": la testa va indietro; "etciù": scatto in avanti
      anim(els.head, [{ transform: 'rotate(-7deg) translate(-4px,-20px)' }, { transform: 'rotate(7deg) translate(-4px,-24px)', offset: 0.55 },
        { transform: 'rotate(-16deg) translate(-8px,-16px)', offset: 0.78 }, { transform: 'rotate(-7deg) translate(-4px,-20px)' }], 1100, null, { fill: 'none', easing: 'ease-in-out' });
      const px = heroPx(), sx = SNOUT_X - 10, sy = 548, hy = GROUND_Y - 50;
      els.warmPuffWrap.setAttribute('transform', `translate(${sx},${sy})`);
      later(() => {
        anim(els.warmPuff, [
          { transform: 'translate(0,0) scale(.3)', opacity: 0.95 },
          { transform: `translate(${px - sx}px,${hy - sy}px) scale(1.3)`, opacity: 0.95, offset: 0.75 },
          { transform: `translate(${px - sx}px,${hy - sy - 20}px) scale(1.5)`, opacity: 0 }
        ], 950, null, { fill: 'none', easing: 'ease-out' });
      }, 850);
      // la nuvola si scioglie in tre anelli di fumo; il cucciolo fa una capriola all'indietro sul posto,
      // resta seduto un attimo, ride tremando, poi un saltello
      later(() => { for (let i = 0; i < 3; i++) later(smokeRing, i * 200); }, 1650);
      later(() => {
        state.flipUntil = performance.now() + 1500;
        setPose('idle');
        els.hero.classList.add('flip'); Sound.cubGiggle();
        later(() => { els.hero.classList.remove('flip'); setPose('hit'); }, 720);
        later(() => anim(els.heroInner, [{ transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(0)' }], 400, null, { fill: 'none' }), 920);
        later(() => setPose('joy'), 1330);
        later(() => setPose('idle'), 1900);
      }, 1550);
    }

    function smokeRing() {
      Sound.ring();
      const r = document.createElementNS(NS, 'ellipse');
      r.setAttribute('cx', SNOUT_X - 10); r.setAttribute('cy', 540);
      r.setAttribute('rx', 18); r.setAttribute('ry', 12);
      r.setAttribute('fill', 'none'); r.setAttribute('stroke', '#EFEBF6'); r.setAttribute('stroke-width', 7);
      els.rings.appendChild(r);
      try {
        r.animate([{ transform: 'translate(0,0) scale(.5)', opacity: 0.95 },
                   { transform: `translate(${-60 - Math.random() * 80}px,-220px) scale(2.2)`, opacity: 0 }],
                  { duration: 1700, easing: 'ease-out', fill: 'forwards' });
      } catch (_) {}
      later(() => r.remove(), 1800);
    }

    function endTickle(last) {
      // lo sbuffo bello finisce sempre prima che il drago sbadigli
      const wait = (state.bigBusyUntil || 0) - performance.now();
      if (wait > 0) { later(() => endTickle(last), wait); return; }
      state.mode = 'end';
      showHint(els.tickleHint, false);
      clearPointers();
      els.big.setAttribute('class', 'yawn');
      Sound.yawn();
      later(() => {
        els.big.setAttribute('class', 'sleep');
        if (!last) Sound.startSnore();
        later(() => afterGame(last), 1200);
      }, 1100);
    }

    function afterGame(last) {
      const ds = Games.day(LAND);
      if (ds.limit > 0) {
        const i = ds.done - 1;
        const t = svg.querySelector(`.torch[data-i="${i}"]`);
        if (t) { t.classList.add('going', 'out'); Sound.torchOut(); }
      }
      later(() => { if (last) goodnight(); else { els.endBtns.classList.add('show'); showNotes(); } }, 1400);
    }

    /* ultima partita di oggi: il cucciolo si accoccola accanto al drago, ninna nanna, poi la mappa */
    function goodnight() {
      state.mode = 'ritual';
      Sound.stopSnore();
      els.big.setAttribute('class', 'sleep');
      els.night.style.opacity = 0.5;
      const from = state.x, to = 88, t0 = performance.now(), DUR = 2400;
      setPose('walk');
      const step = (t) => {
        if (!state || state.mode !== 'ritual') return;
        const k = Math.min(1, (t - t0) / DUR);
        state.x = from + (to - from) * k;
        placeHero();
        if (k < 1) requestAnimationFrame(step);
        else setPose('sleepy');
      };
      requestAnimationFrame(step);
      Sound.lullaby();
      later(() => { if (showDream(false)) later(() => tip('dream'), 1500); }, 1500);
      later(() => { els.bigWrap.classList.add('show'); showNotes(); }, 10000);
    }

    /* note dell'adulto sulla partita appena finita (dal 22/12/2026, sentito lo psicologo).
       Identiche a ogni fine partita, anche senza catture: comparire solo dopo uno sbuffo le renderebbe un segnale d'errore.
       Le etichette non descrivono il bambino. Sono le note "Apposta?" (onPurpose) e "Arrabbiato?" (angry) della tabella. */
    const NOTE_LABEL = v => (v === 'si' ? 'sì' : v === 'no' ? 'no' : '–');
    function showNotes() {
      if (!state || !state.loggedDate) return;
      if (state.tipShown) { later(showNotes, 600); return; }   // mai insieme a una frase "Per voi:"
      const sess = store().sessions.find(x => x.date === state.loggedDate);
      if (!sess) return;
      const items = [['onPurpose', 'Sbuffo per ridere?']];
      if (typeof state.level === 'number' && state.level >= 7) items.push(['angry', 'Partita pesante?']);
      els.notes.innerHTML = '<span>Per voi (tenete premuto)</span>' +
        items.map(([k, label]) => `<button data-k="${k}" aria-label="${label}">${label}<b>${NOTE_LABEL(sess[k])}</b></button>`).join('');
      els.notes.querySelectorAll('button').forEach(b => holdToFire(b, 1000, () => {
        const cur = store().sessions.find(x => x.date === state.loggedDate);
        if (!cur) return;
        const v = cur[b.dataset.k], next = v === undefined ? 'si' : v === 'si' ? 'no' : undefined;
        Store.noteSession(ID, state.loggedDate, b.dataset.k, next);
        b.querySelector('b').textContent = NOTE_LABEL(next);
      }));
      els.notes.classList.add('show');
    }
    function holdToFire(btn, ms, fire) {
      let start = 0, rafId = null;
      const cancel = () => { cancelAnimationFrame(rafId); rafId = null; btn.style.setProperty('--k', 0); };
      const tick = t => {
        const k = Math.min(1, (t - start) / ms);
        btn.style.setProperty('--k', k);
        if (k >= 1) { cancel(); fire(); return; }
        rafId = requestAnimationFrame(tick);
      };
      btn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); cancel(); start = performance.now(); rafId = requestAnimationFrame(tick); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, cancel));
      btn.addEventListener('contextmenu', e => e.preventDefault());
    }

    /* le partite di oggi sono finite: il drago dorme fino a domani */
    function showNight() {
      els.start.style.display = 'none';
      showHint(els.hint, false);
      els.night.style.transition = 'none';
      els.night.style.opacity = 0.5;
      state.x = 88; placeHero(); setPose('sleepy');
      els.bigWrap.classList.add('show');
      showDream(true);   // rientrando la stessa sera, lo stesso sogno
      Sound.lullaby(true);
    }

    /* ---------------- livello e misure ---------------- */
    /* Che cos'è una partita buona; quando si sale o si scende lo decide js/livelli.js. Il bambino non vede mai il livello.
       Contano solo i risvegli in cui camminava (non guidati) e le volte in cui il drago l'ha visto mentre camminava ancora:
       rimettere il dito a drago sveglio (ritocco) non fa né salire né scendere, si vede solo nell'area genitori.
       Buona: almeno 4 risvegli in cui camminava, almeno 4 su 5 senza essere visto. Dal 24/12/2026 conta solo se la novità
       del livello è comparsa: al 5 un finto risveglio, dal 7 un finto risveglio e una stalattite non guidata.
       Dal 7 servono anche almeno 3 stalattiti non guidate nelle ultime 2 partite, con al massimo 1 goccia.
       Si scende dopo 2 partite di fila (con almeno 3 risvegli in cui camminava) in cui è stato visto camminando in più di
       un terzo di quei risvegli. Le gocce non fanno mai scendere.
       La draghina: 3 partite buone di fila (almeno 2 risvegli in cui camminava, in 2 su 3 si è fermata da sola, nessun
       ritocco), al massimo una salita ogni 2 giorni. Scende se il drago la vede in più di un terzo dei risvegli. */
    const walked = s => (s.walkNG !== undefined ? s.walkNG : Math.min(s.walk || 0, Math.max(0, (s.awakes || 0) - (s.idle || 0))));
    const seen = s => (s.caughtWalk !== undefined ? s.caughtWalk : Math.max(0, (s.caught || 0) - (s.retouch || 0)));
    const freeStals = s => Math.max(0, (s.stalWalk || 0) - (s.stalGuided || 0));   // stalattiti non guidate
    function valid(s, lv) {
      if (typeof lv === 'number' && lv >= 5 && !(s.stirs > 0)) return false;
      if (typeof lv === 'number' && lv >= 7 && !freeStals(s)) return false;
      if (lillaNow()) return s.walk > 0;
      return walked(s) >= 4 || seen(s) > 0;   // pochi risvegli e nessuno sbaglio: non dice niente, non conta
    }
    function base(s) {
      if (lillaNow()) return s.walk >= 2 && s.walkOk / s.walk >= 2 / 3 && !s.retouch;
      return walked(s) >= 4 && (walked(s) - seen(s)) / walked(s) >= 0.8;
    }
    function extra(v, lv) {
      if (!(lv >= 7)) return true;
      const two = v.slice(-2);
      return two.reduce((a, s) => a + freeStals(s), 0) >= 3 && two.reduce((a, s) => a + (s.stalDrops || 0), 0) <= 1;
    }
    /* all'8 e al 9 il livello dopo rende più difficile proprio la stalattite: anche dopo 4 giorni servono 2 fermate sulle ultime 4 */
    function stuck(v, lv) {
      if (lv !== 8 && lv !== 9) return true;
      let n = 0, drops = 0;
      for (let i = v.length - 1; i >= 0 && n < 4; i--) { n += freeStals(v[i]); drops += v[i].stalDrops || 0; }
      return n - drops >= 2;
    }
    /* il 4 accorcia il tempo dopo che l'occhio si è aperto: chi si ferma sempre al preavviso non lo nota, e va dal 3 al 5 */
    function skip(v, lv) {
      const two = v.slice(-2);
      return lv === 3 && two.length === 2 && two.every(s => walked(s) >= 4 && !s.stopAwake && !seen(s)) ? 5 : undefined;
    }
    function drop(run) {
      if (lillaNow()) { const last = run.filter(s => s.completed && s.walk > 0).pop(); return !!last && last.caught > last.walk / 3; }
      const bad = s => seen(s) > walked(s) / 3, two = run.filter(s => s.completed && walked(s) > 0 && !(bad(s) && walked(s) < 3)).slice(-2);
      return two.length === 2 && two.every(bad);
    }

    const avg = a => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
    function logSession(completed) {
      if (state.logged) return;
      const m = state.m;
      if (!completed && m.awakes === 0 && m.guided === 0 && state.gems === 0) return;
      state.logged = true;
      const r = m.reactions;
      const date = new Date().toISOString(), tipsNo = Store.tipsOffOf(ID, TIPS);
      state.loggedDate = date;
      Store.logSession(ID, {
        date,
        ...(state.tips.length ? { tips: state.tips.slice() } : {}),
        ...(Store.tipsOn() ? {} : { tipsOff: true }),
        ...(tipsNo.length ? { tipsNo } : {}),
        variant: VARIANT,
        level: state.level,
        completed,
        gems: state.gems,
        seconds: Math.round((Date.now() - state.startedAt) / 1000),
        awakes: m.awakes,
        stopWarn: m.stopWarn,
        stopAwake: m.stopAwake,
        idle: m.idle,
        caught: m.caught,
        guided: m.guided,
        stirs: m.stirs,
        stirStops: m.stirStops,
        avgReaction: r.length ? Math.round(r.reduce((a, b) => a + b, 0) / r.length) : null,
        walk: m.walk, walkOk: m.walkOk, walkNG: m.walkNG, retouch: m.retouch,
        // uscito a metà entro 10 s da quando è stato visto o da una goccia: segnale di fatica (js/livelli.js)
        ...(!completed && state.gems < GEMS_PER_GAME && state.hurtAt && performance.now() - state.hurtAt < 10000 ? { exitAfterFail: true } : {}),
        caughtWalk: m.caughtWalk, caughtRetouch: m.caughtRetouch,
        retouchMs: avg(m.retouchMs), warnStopMs: avg(m.warnStopMs), sleepStops: m.sleepStops,
        ...(state.cfg.stal ? { stalWalk: m.stalWalk, stalOk: m.stalOk, stalGuided: m.stalGuided, stalDrops: m.stalDrops,
          stalLate: m.stalLate, stalStopMs: avg(m.stalStopMs), crystals: m.crystals } : {})
      });
    }

    function leave() {
      Sound.tap();
      if (state && (state.mode === 'play' || state.mode === 'tickle' || state.mode === 'end')) logSession(state.mode !== 'play');
      unmount();
      onExit && onExit();
    }

    function unmount() {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout); timers = [];
      Sound.stopSnore();
      if (state && state.mode === 'ready') Livelli.giveBack(ID);   // uscito senza giocare: la salita aspetta
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', clearPointers);
      if (root) root.remove();
      root = svg = els = state = null;
    }

    const common = [
      'Si tiene premuto lo schermo per far camminare il cucciolo verso il tesoro. Regola unica: finché il drago russa si cammina; quando smette di russare si stacca il dito e si aspetta che si riaddormenti.',
      'Segnali del risveglio: il russare si ferma, scoppia la bolla dal naso, compare il punto esclamativo. Poi l\'occhio si apre e guarda in giro. Quando sbadiglia (occhi strizzati, bocca aperta) si può ripartire.',
      'Se il drago lo vede muoversi, fa un "mmh" assonnato, una nuvoletta grigia avvolge il cucciolo e dentro la nuvola lo porta indietro di qualche passo; il cucciolo riappare seduto. È una scena corta, povera e sempre uguale (dal 22/12 senza tosse e senza rallentare alla fine). Le gemme prese restano.',
      'Fine partita (A e B): il drago si sveglia contento e per 7 secondi si gioca al solletico. Una volta per partita, al terzo tocco o con due dita insieme, fa uno starnuto a nuvola colorata e il cucciolo fa una capriola nel nido: è lo "sbuffo bello", il momento in cui svegliare il drago è permesso. Se provoca il drago durante la partita, in quel momento né risate né commenti: la promessa «lo sbuffo grande arriva sempre qui» si dice al solletico, quando si mantiene (compare la frase per voi).',
      'Le prime due volte che il drago si sveglia, il gioco aspetta che il dito si stacchi e una mano mostra il gesto: il primo incontro con la regola riesce.',
      'I bordi dello schermo non contano, così la mano che regge l\'iPad non fa muovere il cucciolo.',
      'Draghina (secondo giocatore): sentiero più corto (il cestino è più vicino, stessa velocità), spinta di 10 passi, 4 veglie guidate. Livelli più facili prima dell\'1: P0 (ogni veglia è guidata: il drago aspetta sempre che il dito si stacchi), P1 (preavviso 2,5 s, sveglia 1,5-2 s, 1,5 s per fermarsi), P2 (0,9 s per fermarsi), P3 (preavviso 1,6 s). Sale dopo 3 partite buone di fila, al massimo ogni 2 giorni. Gioca sempre con un adulto accanto.',
      'Livelli: ognuno cambia una cosa sola. 2 preavviso più corto, 3 veglie più lunghe, 4 meno tempo per fermarsi, 5 finti risvegli (il drago si muove ma continua a russare: si può camminare), 7 arriva la stalattite, 8 il drago avvisa più in fretta (0,7 s), 9 la stalattite trema meno a lungo (1,2 s), 10 a volte la stalattite trema proprio mentre il drago si sta svegliando. Il 6 non c\'è più dal 24/12: cambiava solo la conseguenza dell\'errore, e chi gioca bene non lo notava. Sale dopo due partite di fila andate bene, in cui la novità del livello è comparsa davvero; scende solo se il drago lo vede camminare spesso in due partite di fila. Al 7 le stalattiti del primo giorno sono tutte guidate, e i finti risvegli tornano solo qualche giorno dopo: una novità per volta. Rimettere il dito a drago sveglio (ritocco) non fa né salire né scendere. Il bambino non vede mai il livello.',
      'La stalattite (dal livello 7, era un\'idea del bambino: «le cose che cadono dall\'alto»): mentre il cucciolo cammina, una stalattite davanti a lui trema, fa crac-crac e sul sentiero compare un\'ombra. Anche lì ci si ferma. Se è fermo quando cade, il cristallo vola sulla parete vicino al nido e ci resta per sempre (non sono gemme, non cambiano forziere e tana). Se cammina, solo una goccia d\'acqua in testa. Le prime 2 sono guidate. Prima volta: «Ti ricordi le cose che cadono dall\'alto? Era un\'idea tua: eccola. Poi mi dici tu se funziona.» Dopo un cristallo: «Ti sei fermato mentre tremava: il cristallo è rimasto lì.» Da evitare: «Se ti fermi ti dà il cristallo», «Quanti cristalli oggi?».',
      'Dal livello 7, se vedete "non è giusto", "imbroglia", colpi forti sullo schermo o tanta voglia di smettere, potete segnarlo: «Partita pesante?» a fine partita, o "Arrabbiato?" nella tabella. Non è obbligatorio: il gioco si accorge da solo delle uscite dopo uno sbuffo o una goccia, e con due segnali vicini torna un livello indietro.',
      'A fine partita, in alto a destra, "Per voi (tenete premuto)": «Sbuffo per ridere?» (si è fatto prendere per farsi sbuffare) e, dal livello 7, «Partita pesante?» (non è giusto, colpi forti, voglia di smettere). Tenete premuto un secondo: sì, no, – (non so). Sono le stesse note "Apposta?" e "Arrabbiato?" della tabella qui sotto, dove si possono correggere. Compaiono a ogni fine partita, anche senza sbuffi, e nella nanna dopo la frase del sogno. Segnate in silenzio; nel dubbio lasciate vuoto. Se chiede: «È un bigliettino per i grandi. Tu scegli: ancora o mappa?». Da evitare: «Scrivo che l\'hai fatto apposta», «Non toccare».',
      'Frasi per voi sullo schermo (si spengono nella sezione "Frasi per voi sullo schermo"), una per partita, solo le prime volte. Prima di premere play: la prima partita al livello 7 «Oggi nella grotta c\'è la tua idea: cose che cadono dall\'alto.»; l\'ultima partita del giorno «Questa è l\'ultima partita di oggi: poi il cucciolo va a nanna.»; le prime partite: mentre cammina non dite "fermo", il drago lo deve sentire lui, ne parlate alla fine; dalla seconda al 7: quando la stalattite trema, silenzio. Alla festa finale, se ha preso un cristallo: «Hai visto la stalattite tremare e ti sei fermato.» Al solletico: «Adesso svegliarlo è permesso: lo sbuffo grande arriva sempre qui.» (detta quando la promessa si mantiene). Nella nanna: «Secondo te, cosa sognano stanotte i due draghi?», poi ascoltate senza correggere. Ogni frase si dice una volta sola. Se chiede cosa c\'è scritto: «È un bigliettino per i grandi.»',
      'Novità del 22/12 una alla volta: subito il solletico finale e lo sbuffo più povero; dal terzo giorno di gioco le scenette del drago quando si riaddormenta e i falsi allarmi in quattro forme; dal quinto un sogno diverso ogni sera nella nanna («Cosa sognano stanotte?»: lasciate che racconti lui).'
    ];

    return {
      id: ID,
      title: opts.title,
      variantLabel: opts.variantLabel,
      skill: 'Inibizione e attesa',
      levels: LEVELS,
      levelsFor: p => LADDER[p === 'lilla' ? 'lilla' : 'verde'],
      ladder: {
        list: () => LADDER[lillaNow() ? 'lilla' : 'verde'], nuove: NUOVE,
        news: { 5: 'il drago a volte si muove nel sonno, ma continua a russare', 7: 'la stalattite', 10: 'la stalattite trema mentre il drago si sveglia' },
        say: { 7: '«Oggi nella grotta c\'è la tua idea: cose che cadono dall\'alto.»' },
        valid, base, extra, stuck, skip, drop,
        get games() { return lillaNow() ? 3 : 2; }, get gap() { return lillaNow() ? 2 : 1; },
        signals: lv => typeof lv === 'number',   // P0-P3: si scende solo se il drago la vede spesso
        // dal 7 si torna al 5, o al 4 se i finti risvegli non li ha mai incontrati: scendere non porta mai una novità
        down: g => (g.level === 7 && !g.sessions.some(s => s.stirs > 0) ? 4 : Livelli.prev(ID, g.level)),
        onMove(g, to, how, from) {
          if (how !== 'adulto') g.longSleepNext = how === 'giù' || Livelli.isNew(ID, to);   // sonno lungo: regola nuova o dopo una discesa
          if (how === 'giù' && from >= 7 && !(to >= 7)) g.stalGuidedLeft = 1;   // quando la stalattite torna, la prima è di nuovo guidata
        },
        // chi era al 6 (tolto il 24/12/2026) ha già superato il 5: la salita al 7 è meritata da quando ci era arrivato
        tidy(g) {
          if (g.level !== 6 || !g.auto || g.riseHold || lillaNow()) return false;
          g.riseHold = { level: 6, day: g.lastUp || Store.today(), fix: true };
          return true;
        }
      },
      startLevel: p => (p === 'lilla' ? 'P0' : 1),
      mount, unmount,
      _debug: () => state,   // solo per i test automatici
      // frasi per voi, una per una, per gli interruttori dell'area genitori (solo la versione che sta sulla mappa)
      get tips() {
        const land = Games.landOf(ID);
        if (land && Games.forLand(land) !== ID) return [];
        return TIPS.map(t => ({ key: t.key, at: t.at, max: t.max, when: t.when, try: t.try, text: lilla => t.text(W(lilla)) }));
      },
      guide: common.concat(opts.guide)
    };
  }

  Games.register(createDragonGame({
    id: 'drago', variant: 'A', title: 'Il drago che dorme', variantLabel: 'Versione A: statua',
    guide: ['Versione A: quando si ferma, il cucciolo fa la statua (dritto, immobile, color pietra).']
  }));
  Games.register(createDragonGame({
    id: 'drago-b', variant: 'B', title: 'Il drago che dorme (versione B)', variantLabel: 'Versione B: sasso e solletico',
    guide: ['Versione B: quando si ferma, il cucciolo diventa un sasso con gli occhi che sbirciano.']
  }));
})();
