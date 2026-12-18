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
   Se il drago lo vede muoversi, una nuvoletta lo spinge indietro di qualche
   passo: scena corta, sempre uguale. Non si perde mai e le gemme restano.
   Una partita = 3 gemme, portate una alla volta nel nido.
   Le partite al giorno le decide l'adulto; dopo l'ultima, ninna nanna e mappa.

   Due versioni da confrontare (si sceglie nell'area genitori):
   A  drago     il cucciolo fa la statua. Nessun momento per provocare il drago.
   B  drago-b   il cucciolo diventa un sasso. A fine partita il drago si sveglia
                contento e si gioca al solletico.

   Livelli (il bambino non li vede): un solo cambiamento per livello,
   velocità sempre uguale.
   1  preavviso lungo, veglie brevi
   2  preavviso più corto
   3  veglie più lunghe
   4  meno tempo per staccare il dito
   5  falsi allarmi: il drago si muove nel sonno ma continua a russare
   6  se il drago lo vede, torna un po' più indietro (25 passi invece di 18)
   ===================================================================== */
(function () {
  const LEVELS = {
    1: { warn: 1600, awake: [2000, 3000], grace: 900, stir: 0 },
    2: { warn: 1000, awake: [2000, 3000], grace: 900, stir: 0 },
    3: { warn: 1000, awake: [3000, 5500], grace: 900, stir: 0 },
    4: { warn: 1000, awake: [3000, 5500], grace: 600, stir: 0 },
    5: { warn: 1000, awake: [3000, 5500], grace: 600, stir: 0.22 },
    6: { warn: 1000, awake: [3000, 5500], grace: 600, stir: 0.22, back: 25 }
  };
  /* livelli della draghina (secondo giocatore), più facili del livello 1; dopo P3 continua con 1-6.
     P0: ogni veglia è guidata, il drago aspetta sempre che il dito si stacchi. */
  const LILLA_LEVELS = {
    P0: { warn: 2500, awake: [1500, 2000], grace: 1500, stir: 0, allGuided: true },
    P1: { warn: 2500, awake: [1500, 2000], grace: 1500, stir: 0 },
    P2: { warn: 2500, awake: [1500, 2000], grace: 900, stir: 0 },
    P3: { warn: 1600, awake: [1500, 2000], grace: 900, stir: 0 }
  };
  const ALL_LEVELS = Object.assign({}, LILLA_LEVELS, LEVELS);
  const LADDER = { verde: [1, 2, 3, 4, 5, 6], lilla: ['P0', 'P1', 'P2', 'P3', 1, 2, 3, 4, 5, 6] };
  // fissi per la draghina: sentiero di 60 passi (cestino più vicino, stessa velocità), spinta di 10 passi,
  // 4 veglie guidate, sonno lungo nelle prime 3 partite, se ritocca col drago sveglio la vede dopo 0,5 s
  const LILLA = { start: 40, back: 10, guided: 4, longGames: 3, retouch: 500, nestX: 282 };
  const SPEED = 9;                   // passi al secondo (il sentiero è 100 passi), uguale a tutti i livelli
  const SLEEP = [3500, 5500];        // durata del sonno
  const FIRST_SLEEP = 6000;          // primo sonno di ogni partita
  const LONG_SLEEP = 13000;          // prima partita e dopo una salita di livello: la prima gemma arriva senza risvegli
  const GUIDED = 2;                  // veglie guidate all'inizio: il drago aspetta che il dito si stacchi
  const BACK = 18;                   // passi indietro quando il drago lo vede (livello 6: 25)
  const SLIDE_MS_PER_STEP = 700 / 18; // la scivolata ha velocità costante: più lontano, non più veloce
  const GEMS_PER_GAME = 3;
  const LAND = 'grotta';             // le partite al giorno si contano per tutta la mappa (Games.day)
  const EDGE_X = 0.07, EDGE_BOTTOM = 0.08;   // bordi ignorati: le mani che reggono l'iPad
  const PATH_X0 = 205, PATH_X1 = 700, GROUND_Y = 668, NEST_X = 84;
  const SNOUT_X = 676;
  const GEM_COLORS = ['#4FB6E8', '#E8508A', '#5FCB7A', '#B07BE8', '#F2B632'];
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
      <g id="alert"><circle cx="760" cy="440" r="26" fill="#FFF7E0"/><text x="760" y="455" text-anchor="middle" font-size="40" font-weight="900" fill="#D2553A" font-family="Avenir Next, Nunito, sans-serif">!</text></g>
    </g>
  </g>

  <!-- nuvoletta che spinge indietro il cucciolo -->
  <g id="smokeWrap"><g id="smoke" opacity="0">
    <circle cx="30" cy="-50" r="26" fill="#D9D3E6"/><circle cx="0" cy="-64" r="32" fill="#E6E1F0"/>
    <circle cx="-28" cy="-46" r="28" fill="#D9D3E6"/><circle cx="48" cy="-70" r="20" fill="#EFEBF6"/>
  </g></g>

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
#g-drago #big.stir #head  { animation: stirHead .9s ease-in-out; }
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
#g-drago.vB #big.stir #tailTip { animation: twitch .2s ease-in-out 5 alternate; }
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

    function mount(container, ctx) {
      onExit = ctx.exit;
      const g = store();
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
      </div>`;
      root = container.querySelector('#g-drago');
      svg = root.querySelector('svg');
      const q = (s) => svg.querySelector(s);
      els = {
        big: q('#big'), body: q('#body'), smoke: q('#smoke'), smokeWrap: q('#smokeWrap'),
        hero: q('#hero'), heroInner: q('#heroInner'), carry: q('#carry'),
        nestGems: q('#nestGems'), nestLight: q('#nestLight'), sparks: q('#sparks'), rings: q('#rings'),
        hint: q('#hint'), lift: q('#lift'), tickleHint: q('#tickleHint'), night: q('#night'),
        pileGems: q('#pileGems'), path: q('#path'),
        start: root.querySelector('.start'), endBtns: root.querySelector('.endBtns'), bigWrap: root.querySelector('.bigWrap')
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
          walk: 0, walkOk: 0, retouch: 0 },
        startedAt: Date.now(), logged: false
      };
      els.big.setAttribute('class', 'sleep');
      // la draghina al posto del cucciolo (le stesse parti, più piccola)
      if (lilla) { els.heroInner.innerHTML = `<g transform="scale(${Characters.heroScale('lilla')})">${Characters.heroParts('lilla')}</g>`; placeHero(); }

      root.querySelector('.corner').addEventListener('click', () => leave());
      els.endBtns.querySelector('.home').addEventListener('click', () => leave());
      root.querySelector('.bigMap').addEventListener('click', () => leave());
      els.endBtns.querySelector('.again').addEventListener('click', () => {
        Sound.tap(); const c = ctx; unmount(); mount(container, c); startGame();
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
      els.start.style.display = 'none';
      state.mode = 'play';
      state.last = performance.now();
      // prima partita in assoluto e prima partita dopo una salita di livello: sonno lungo
      const long = g.longSleepNext || (g.sessions.length < (state.lilla ? LILLA.longGames : 1) && !Store.skipIntro());
      state.justUp = !!g.longSleepNext;   // prima partita dopo una salita: spinta normale
      if (g.longSleepNext) { g.longSleepNext = false; Store.save(); }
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
      if (p === 'sleep') Sound.startSnore();
      if (p === 'stir') { Sound.snort(); state.m.stirs++; state.stirActive = active(); }
      if (p === 'warn') {
        Sound.stopSnore(); Sound.pop(); Sound.stirring();
        state.cyc = { guided: !!state.cfg.allGuided || guidedLeft() > 0, holdAtWarn: active(), holdAtAwake: false, waited: false, caught: false, reaction: null, retouch: false };
        state.guidedWait = false;
      }
      if (p === 'awake') { Sound.awake(); state.cyc.holdAtAwake = active(); state.hmmAt = now + 900; }
      if (p === 'yawn') Sound.yawn();
    }

    function nextPhase() {
      const c = state.cfg;
      switch (state.phase) {
        case 'sleep':
          if (Math.random() < c.stir && !state.firstSleep) setPhase('stir', 1200);
          else setPhase('warn', c.warn);
          state.firstSleep = false;
          break;
        case 'stir':
          setPhase('sleep', rand(SLEEP[0] * 0.5, SLEEP[1] * 0.6));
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
      // risvegli in cui camminava: si è fermato da solo (senza essere visto e senza che il drago aspettasse)?
      if (c.holdAtWarn || c.holdAtAwake) { m.walk++; if (!c.caught && !c.waited) m.walkOk++; }
      if (c.retouch) m.retouch++;
      if (c.guided) {
        m.guided++;
        if (!state.cfg.allGuided && stopped && (c.holdAtWarn || c.holdAtAwake || c.waited)) {
          const g = store(); g.guidedLeft = Math.max(0, guidedLeft() - 1); Store.save();
        }
      } else {
        m.awakes++;
        if (c.caught) m.caught++;
        else if (c.holdAtAwake) { m.stopAwake++; if (c.reaction != null) m.reactions.push(c.reaction); }
        else if (c.holdAtWarn) m.stopWarn++;
        else m.idle++;
      }
      if (!c.caught && stopped && now >= state.lockedUntil) {
        state.reliefUntil = now + 650;
        Sound.relief();
        sparks(heroPx(), GROUND_Y - 70);
      }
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
        if (since > (pressedAfter ? (state.lilla ? LILLA.retouch : 250) : state.cfg.grace)) caught(now);
      }

      const walk = active() && !state.celebrating && now >= state.lockedUntil &&
        state.phase !== 'awake' && !(state.phase === 'warn' && state.guidedWait);
      if (walk) {
        state.x = Math.min(100, state.x + SPEED * dt);
        placeHero();
        if (now - state.lastStep > 320) { Sound.step(); state.lastStep = now; }
        if (state.x >= 100) grabGem(now);
      }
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
        (state.needsRelease && holding() && now > state.lockedUntil + 2500);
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
      if (active()) return (ph === 'awake' || (ph === 'warn' && state.guidedWait)) ? 'tiptoe' : 'idle';
      if (ph === 'warn' || ph === 'awake') return STILL_POSE;
      if (now < state.reliefUntil) return 'relief';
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
      if (state.pointers.size === 0 && state.phase === 'awake' && state.cyc) state.cyc.retouch = true;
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
      if (state.phase === 'stir' && state.stirActive) { state.m.stirStops++; state.stirActive = false; }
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
        state.paused = false; state.last = performance.now();
        if (state.phase === 'sleep' || state.phase === 'stir') Sound.startSnore();
      }
    }

    /* il drago l'ha visto: nuvoletta, seduto, qualche passo indietro. Sempre uguale. */
    function caught(now) {
      state.cyc.caught = true;
      // spinta più lunga solo al livello 6, mai due volte nello stesso viaggio,
      // mai nella prima partita dopo una salita, mai oltre il nido
      const back = state.lilla ? LILLA.back : (state.tripCaught || state.justUp) ? BACK : (state.cfg.back || BACK);
      state.tripCaught = true;
      const slideMs = Math.round(back * SLIDE_MS_PER_STEP);
      state.lockedUntil = now + Math.max(1300, 250 + slideMs);
      state.needsRelease = true;
      Sound.puff();
      later(() => Sound.cough(), 450);
      const px = heroPx();
      els.smokeWrap.setAttribute('transform', `translate(${px.toFixed(1)},${GROUND_Y})`);
      try {
        els.smoke.animate([
          { transform: `translate(${SNOUT_X - px}px,-20px) scale(.35)`, opacity: 0.95 },
          { transform: 'translate(10px,0) scale(1)', opacity: 0.95, offset: 0.45 },
          { transform: 'translate(-50px,-6px) scale(1.35)', opacity: 0 }
        ], { duration: 1100, easing: 'ease-out' });
      } catch (_) {}
      const from = state.x, to = Math.max(state.start, state.x - back), t0 = now + 250;
      const slide = (t) => {
        if (!state || state.mode !== 'play') return;
        const k = Math.max(0, Math.min(1, (t - t0) / slideMs));
        state.x = from + (to - from) * (1 - Math.pow(1 - k, 3));
        placeHero();
        if (k < 1) requestAnimationFrame(slide);
      };
      later(() => requestAnimationFrame(slide), 250);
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
      state.tripCaught = false;   // nuovo viaggio dal nido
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
      later(() => { state.celebrating = false; }, 450);
    }

    /* ---------------- fine partita ---------------- */
    function finish() {
      state.mode = 'end';
      cancelAnimationFrame(raf);
      showHint(els.lift, false);
      clearPointers();
      setPose('dance');
      logSession(true);
      Store.countPlayed(LAND);
      const last = Games.day(LAND).asleep;
      later(() => {
        setPose('idle');
        if (VARIANT === 'B') startTickle(last);
        else { els.big.setAttribute('class', 'dream'); later(() => afterGame(last), 1800); }
      }, 1900);
    }

    /* versione B: il drago si sveglia contento e si gioca al solletico */
    function startTickle(last) {
      state.mode = 'tickle';
      Sound.stopSnore();
      els.big.setAttribute('class', 'happy');
      Sound.happy();
      showHint(els.tickleHint, true);
      state.tickled = false;
      later(() => endTickle(last), 7000);
    }

    function tickle(e) {
      const onDragon = (e.target.closest && e.target.closest('#big')) || e.clientX > window.innerWidth * 0.5;
      if (!onDragon) return;
      Sound.unlock();
      state.tickles.add(e.pointerId);
      if (!state.tickled) { state.tickled = true; showHint(els.tickleHint, false); }
      const k = Math.min(3, state.tickles.size);
      Sound.laugh(k);
      els.body.classList.remove('giggle'); void els.body.getBBox(); els.body.classList.add('giggle');
      for (let i = 0; i < k; i++) later(smokeRing, i * 220);
      setPose('idle'); later(() => setPose('joy'), 10); later(() => setPose('idle'), 600);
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
      later(() => (last ? goodnight() : els.endBtns.classList.add('show')), 1400);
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
      later(() => els.bigWrap.classList.add('show'), 10000);
    }

    /* le partite di oggi sono finite: il drago dorme fino a domani */
    function showNight() {
      els.start.style.display = 'none';
      showHint(els.hint, false);
      els.night.style.transition = 'none';
      els.night.style.opacity = 0.5;
      state.x = 88; placeHero(); setPose('sleepy');
      els.bigWrap.classList.add('show');
      Sound.lullaby(true);
    }

    /* ---------------- livello e misure ---------------- */
    /* Contano solo i risvegli in cui camminava (o ha ripreso a camminare a drago sveglio):
       quelli in cui era già fermo non contano né in bene né in male.
       Il livello sale dopo 2 partite di fila quasi senza errori (almeno 4 risvegli in cui camminava,
       almeno 4 su 5 senza essere visto), al massimo uno al giorno; scende se il drago
       lo ha visto in più di un terzo di quei risvegli. Il bambino non vede mai il livello. */
    /* la draghina: sale dopo 3 partite buone di fila, al massimo una volta ogni 2 giorni.
       Partita buona: almeno 2 risvegli in cui camminava, in almeno 2 su 3 si è fermata da sola, nessun ritocco col drago sveglio.
       Scende se il drago la vede in più di un terzo dei risvegli in cui camminava. */
    function adaptLilla(g, m) {
      const ladder = LADDER.lilla, i = Math.max(0, ladder.indexOf(g.level));
      if (!m.walk) return;
      if (m.caught > m.walk / 3) { if (i > 0) g.level = ladder[i - 1]; g.streak = 0; }
      else if (m.walk >= 2 && m.walkOk / m.walk >= 2 / 3 && !m.retouch) {
        g.streak = (g.streak || 0) + 1;
        const gap = g.lastUp ? Math.round((new Date(Store.today()) - new Date(g.lastUp)) / 86400000) : 99;
        if (g.streak >= 3 && i < ladder.length - 1 && gap >= 2) {
          g.level = ladder[i + 1]; g.streak = 0; g.lastUp = Store.today(); g.longSleepNext = true;
        }
      } else g.streak = 0;
      Store.save();
    }

    function adapt() {
      const g = store();
      if (!g.auto) return;
      const m = state.m;
      if (state.lilla) { adaptLilla(g, m); return; }
      const tried = m.awakes - m.idle;
      if (!tried) return;
      if (m.caught > tried / 3) {
        if (g.level > 1) g.level--;
        g.streak = 0;
      } else if (tried >= 4 && (tried - m.caught) / tried >= 0.8) {
        g.streak = (g.streak || 0) + 1;
        if (g.streak >= 2 && g.level < Object.keys(LEVELS).length && g.lastUp !== Store.today()) {
          g.level++; g.streak = 0; g.lastUp = Store.today(); g.longSleepNext = true;
        }
      } else if (m.caught > 0) g.streak = 0;
      Store.save();
    }

    function logSession(completed) {
      if (state.logged) return;
      const m = state.m;
      if (!completed && m.awakes === 0 && m.guided === 0 && state.gems === 0) return;
      state.logged = true;
      const r = m.reactions;
      Store.logSession(ID, {
        date: new Date().toISOString(),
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
        walk: m.walk, walkOk: m.walkOk, retouch: m.retouch
      });
      if (completed) adapt();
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
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', clearPointers);
      if (root) root.remove();
      root = svg = els = state = null;
    }

    const common = [
      'Si tiene premuto lo schermo per far camminare il cucciolo verso il tesoro. Regola unica: finché il drago russa si cammina; quando smette di russare si stacca il dito e si aspetta che si riaddormenti.',
      'Segnali del risveglio: il russare si ferma, scoppia la bolla dal naso, compare il punto esclamativo. Poi l\'occhio si apre e guarda in giro. Quando sbadiglia (occhi strizzati, bocca aperta) si può ripartire.',
      'Se il drago lo vede muoversi, una nuvoletta lo spinge indietro di qualche passo e il cucciolo si siede. È una scena corta e sempre uguale. Le gemme prese restano.',
      'Le prime due volte che il drago si sveglia, il gioco aspetta che il dito si stacchi e una mano mostra il gesto: il primo incontro con la regola riesce.',
      'I bordi dello schermo non contano, così la mano che regge l\'iPad non fa muovere il cucciolo.',
      'Draghina (secondo giocatore): sentiero più corto (il cestino è più vicino, stessa velocità), spinta di 10 passi, 4 veglie guidate. Livelli più facili prima dell\'1: P0 (ogni veglia è guidata: il drago aspetta sempre che il dito si stacchi), P1 (preavviso 2,5 s, sveglia 1,5-2 s, 1,5 s per fermarsi), P2 (0,9 s per fermarsi), P3 (preavviso 1,6 s). Sale dopo 3 partite buone di fila, al massimo ogni 2 giorni. Gioca sempre con un adulto accanto.',
      'Livelli: ognuno cambia una cosa sola (preavviso più corto, veglie più lunghe, meno tempo per fermarsi, falsi allarmi al livello 5, al livello 6 se il drago lo vede torna un po’ più indietro). Sale dopo due partite di fila andate bene, al massimo una volta al giorno; scende se il drago lo vede spesso.'
    ];

    return {
      id: ID,
      title: opts.title,
      variantLabel: opts.variantLabel,
      skill: 'Inibizione e attesa',
      levels: LEVELS,
      levelsFor: p => LADDER[p === 'lilla' ? 'lilla' : 'verde'],
      startLevel: p => (p === 'lilla' ? 'P0' : 1),
      mount, unmount,
      _debug: () => state,   // solo per i test automatici
      guide: common.concat(opts.guide)
    };
  }

  Games.register(createDragonGame({
    id: 'drago', variant: 'A', title: 'Il drago che dorme', variantLabel: 'Versione A: statua',
    guide: ['Versione A: quando si ferma, il cucciolo fa la statua (dritto, immobile, color pietra). A fine partita il drago sorride nel sonno: non c\'è un momento per svegliarlo apposta.']
  }));
  Games.register(createDragonGame({
    id: 'drago-b', variant: 'B', title: 'Il drago che dorme (versione B)', variantLabel: 'Versione B: sasso e solletico',
    guide: ['Versione B: quando si ferma, il cucciolo diventa un sasso con gli occhi che sbirciano. A fine partita il drago si sveglia contento e per qualche secondo si gioca al solletico: ogni tocco lo fa ridere e fare anelli di fumo, più dita insieme fanno una risata più grande.']
  }));
})();
