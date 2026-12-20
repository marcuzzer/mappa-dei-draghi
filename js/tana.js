/* La tana del cucciolo: la casetta di partenza della mappa.
   Dentro, il cucciolo incastona le gemme del forziere negli oggetti del mito greco,
   al ritmo del respiro del papà drago. Gli oggetti finiti stanno appesi alla parete, come un diario.
   Modi: 'scene' (si arriva dal forziere con gemme da incastonare), 'visit' (si entra dalla casetta)
   e 'goodnight' (la sera senza pezzi: papà e cucciolo si addormentano, 3 secondi).
   Dal 20/12 la scena dei pezzi è la sera, a torce spente: finita la scena, la tana si fa notte.
   Di notte la tana si visita: dentro dormono, le voci sono più piane, l'oggetto sul banco resta in ombra;
   dopo circa 60 secondi il cucciolo sbadiglia e si torna alla mappa. */
(function () {
  const COLORS = ['#4FB6E8', '#E8508A', '#5FCB7A', '#B07BE8', '#F2B632'];
  const SILVER = '#C9C9D6', SILVER_DK = '#8C8C9C';
  // un metallo nuovo a ogni giro degli otto oggetti: oro, oro rosa, bronzo, oro chiaro
  const METALS = [['#F2B632', '#A8741A'], ['#E8A598', '#A8645A'], ['#C68A4E', '#7E5428'], ['#F7D774', '#B89A2E']];
  const N = { sol4: 392, la4: 440, do4: 262, mi4: 330, do5: 523, re5: 587, mi5: 659, sol5: 784, la5: 880, do6: 1047, re6: 1175 };
  const STAGE = { x: 690, y: 450 };
  const BOWL = { x: 900, y: 626 };
  const DOOR = { x: 110, y: 470 };
  const CUB = { x: 1078, y: 652 };

  /* castoni: sempre gli stessi, 5 a sinistra dal basso verso l'alto, poi 5 a destra */
  const SL = [[-70, 120], [-100, 62], [-112, 0], [-104, -62], [-78, -118]];
  const slot = i => (i < 5 ? SL[i] : [-SL[i - 5][0], SL[i - 5][1]]);

  const f1 = v => Math.round(v * 10) / 10;
  /* curva morbida che passa per tutti i punti */
  function curve(pts, closed) {
    const P = closed ? pts.concat([pts[0], pts[1]]) : pts;
    let d = `M${P[0][0]},${P[0][1]}`;
    const last = closed ? pts.length : P.length - 1;
    for (let i = 0; i < last; i++) {
      const p0 = P[i - 1] || (closed ? pts[pts.length - 1] : P[i]), p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
      d += ` C${f1(p1[0] + (p2[0] - p0[0]) / 6)},${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)},${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]},${p2[1]}`;
    }
    return d + (closed ? ' Z' : '');
  }
  const mir = pts => pts.map(([x, y]) => [-x, y]);
  const outline = L => curve(L.concat(mir(L).reverse().slice(L[L.length - 1][0] === 0 ? 1 : 0)), true);

  /* gli otto oggetti. base(m, dk): la parte di metallo (si disegna d'argento e poi d'oro);
     extra: la parte che non cambia colore */
  const OBJECTS = [
    { name: 'Lira di Apollo', notes: [N.do5, N.mi5, N.sol5, N.mi5, N.do6],
      story: 'Apollo suonava la lira e il sole sorgeva contento. Questa lira suona la canzone del viaggio del cucciolo.',
      base: (m, dk) => {
        const arm = [[-30, 142], [-70, 120], [-100, 62], [-112, 0], [-104, -62], [-78, -118], [-60, -148]];
        return `<ellipse cx="0" cy="142" rx="76" ry="22" fill="${m}" stroke="${dk}" stroke-width="4"/>
          <path d="${curve(arm)}" fill="none" stroke="${m}" stroke-width="26" stroke-linecap="round"/>
          <path d="${curve(mir(arm))}" fill="none" stroke="${m}" stroke-width="26" stroke-linecap="round"/>
          <rect x="-86" y="-162" width="172" height="20" rx="10" fill="${m}" stroke="${dk}" stroke-width="3"/>`;
      },
      extra: `<g class="strings" stroke="#FFF7E0" stroke-width="3">${[-32, -16, 0, 16, 32].map(x => `<line x1="${x}" y1="-142" x2="${x}" y2="128"/>`).join('')}</g>` },
    { name: 'Sandali alati di Ermes', notes: [N.re5, N.mi5, N.sol5, N.la5, N.re6],
      story: 'Ermes, il messaggero degli dei, con i sandali alati volava da un monte all\'altro a portare le notizie.',
      base: (m, dk) => [1, -1].map(s => `<g transform="scale(${s},1)">
          <ellipse cx="-84" cy="0" rx="46" ry="152" fill="${m}" stroke="${dk}" stroke-width="4" transform="rotate(4 -84 0)"/>
          <path d="M-124,-52 Q-84,-30 -46,-52 M-128,48 Q-86,70 -44,48" fill="none" stroke="${dk}" stroke-width="9" stroke-linecap="round"/></g>`).join(''),
      extra: [1, -1].map(s => `<path transform="scale(${s},1)" d="M-128,96 C-178,74 -184,118 -152,128 C-182,136 -170,164 -126,140 Z" fill="#FFF7E0" stroke="#D8CFE6" stroke-width="2"/>`).join('') },
    { name: 'Corona d\'alloro', notes: [N.sol5, N.mi5, N.re5, N.mi5, N.do5],
      story: 'Con le foglie d\'alloro si facevano corone per chi tornava da un lungo viaggio o aveva cantato bene.',
      base: (m, dk) => {
        const arc = [[-24, 146], [-70, 120], [-100, 62], [-112, 0], [-104, -62], [-78, -118], [-38, -142]];
        let leaves = '';
        for (let i = 0; i < arc.length - 1; i++) {
          const mx = (arc[i][0] + arc[i + 1][0]) / 2, my = (arc[i][1] + arc[i + 1][1]) / 2;
          leaves += `<ellipse cx="${mx - 16}" cy="${my}" rx="20" ry="8" transform="rotate(-35 ${mx - 16} ${my})" fill="${m}" stroke="${dk}" stroke-width="3"/>
            <ellipse cx="${mx + 16}" cy="${my}" rx="20" ry="8" transform="rotate(35 ${mx + 16} ${my})" fill="${m}" stroke="${dk}" stroke-width="3"/>`;
        }
        return [1, -1].map(s => `<g transform="scale(${s},1)"><path d="${curve(arc)}" fill="none" stroke="${m}" stroke-width="20" stroke-linecap="round"/>${leaves}</g>`).join('') +
          `<path d="M0,150 C-30,128 -40,168 0,152 C40,168 30,128 0,150 Z" fill="${m}" stroke="${dk}" stroke-width="3"/>`;
      },
      extra: '' },
    { name: 'Scudo di Atena con la civetta', notes: [N.do5, N.la4, N.do5, N.la4, N.sol4],
      story: 'Atena, la dea saggia, aveva una civetta che vedeva anche al buio. La civetta guarda bene e pensa prima di fare.',
      base: (m, dk) => `<ellipse rx="136" ry="174" fill="${m}" stroke="${dk}" stroke-width="6"/>
          <ellipse rx="114" ry="152" fill="none" stroke="${dk}" stroke-width="4"/>
          <path d="M-30,-40 L-40,-70 L-14,-52 Q0,-58 14,-52 L40,-70 L30,-40 Q50,0 40,50 Q20,84 0,84 Q-20,84 -40,50 Q-50,0 -30,-40 Z" fill="${dk}"/>`,
      extra: `<circle cx="-17" cy="-24" r="15" fill="#FFF7E0"/><circle cx="17" cy="-24" r="15" fill="#FFF7E0"/>
          <circle cx="-15" cy="-24" r="7" fill="#2B2440"/><circle cx="15" cy="-24" r="7" fill="#2B2440"/>
          <path d="M-6,-6 L6,-6 L0,8 Z" fill="#F2C46D"/>` },
    { name: 'Carro del Sole', notes: [N.sol4, N.do5, N.re5, N.mi5, N.sol5],
      story: 'Ogni mattina Elio guida il carro del Sole nel cielo, da una parte all\'altra, e la sera lo riporta a casa.',
      base: (m, dk) => [1, -1].map(s => `<g transform="scale(${s},1)"><ellipse cx="-92" cy="4" rx="26" ry="140" fill="none" stroke="${m}" stroke-width="16"/>
          <ellipse cx="-92" cy="4" rx="26" ry="140" fill="none" stroke="${dk}" stroke-width="3"/><circle cx="-92" cy="4" r="11" fill="${dk}"/></g>`).join('') +
          `<path d="M-66,-24 L66,-24 L58,100 L-58,100 Z" fill="${m}" stroke="${dk}" stroke-width="4"/>
          <path d="M-56,0 H56" stroke="${dk}" stroke-width="4"/><rect x="-100" y="92" width="200" height="12" rx="5" fill="${dk}"/>`,
      extra: `<g stroke="#FFD27A" stroke-width="6" stroke-linecap="round">${[0, 1, 2, 3, 4, 5, 6, 7].map(k => {
        const a = k * Math.PI / 4; return `<line x1="${f1(Math.cos(a) * 44)}" y1="${f1(-88 + Math.sin(a) * 44)}" x2="${f1(Math.cos(a) * 56)}" y2="${f1(-88 + Math.sin(a) * 56)}"/>`;
      }).join('')}</g><circle cx="0" cy="-88" r="36" fill="#FFD27A"/>` },
    { name: 'Anfora del nettare', notes: [N.mi5, N.re5, N.mi5, N.sol5, N.mi5],
      story: 'Sull\'Olimpo gli dei bevevano il nettare, dolce come il miele, versato da anfore come questa.',
      base: (m, dk) => {
        const L = [[-34, -160], [-32, -134], [-78, -118], [-104, -62], [-112, 0], [-100, 62], [-70, 120], [-40, 146], [-52, 164], [0, 164]];
        return `<path d="M-36,-128 C-130,-152 -150,-80 -106,-58" fill="none" stroke="${m}" stroke-width="13" stroke-linecap="round"/>
          <path d="M36,-128 C130,-152 150,-80 106,-58" fill="none" stroke="${m}" stroke-width="13" stroke-linecap="round"/>
          <path d="${outline(L)}" fill="${m}" stroke="${dk}" stroke-width="4"/>
          <path d="M-108,-14 Q0,14 108,-14" fill="none" stroke="${dk}" stroke-width="6"/>
          <path d="M-40,-150 H40" stroke="${dk}" stroke-width="6"/>`;
      },
      extra: '' },
    { name: 'Trono dell\'Olimpo', notes: [N.do4, N.sol4, N.do5, N.sol4, N.do5],
      story: 'Sul monte Olimpo ogni dio aveva il suo trono, fatto apposta per lui.',
      base: (m, dk) => {
        const L = [[-62, 160], [-70, 120], [-100, 62], [-112, 0], [-104, -62], [-78, -118], [-40, -152], [0, -162]];
        const I = L.map(([x, y]) => [Math.round(x * 0.62), Math.round(y * 0.7 - 8)]);
        return `<path d="${outline(L)}" fill="${m}" stroke="${dk}" stroke-width="4"/>
          <path d="${outline(I)}" fill="${dk}" opacity=".3"/>
          <rect x="-134" y="70" width="268" height="34" rx="8" fill="${m}" stroke="${dk}" stroke-width="4"/>
          <rect x="-124" y="104" width="20" height="58" fill="${dk}"/><rect x="104" y="104" width="20" height="58" fill="${dk}"/>`;
      },
      extra: `<polygon points="0,-128 7,-112 24,-112 10,-102 16,-86 0,-96 -16,-86 -10,-102 -24,-112 -7,-112" fill="#FFF7E0"/>` },
    { name: 'Alberello delle mele d\'oro', notes: [N.sol4, N.mi4, N.sol4, N.la4, N.sol4],
      story: 'Nel giardino delle Esperidi c\'era un albero di mele d\'oro, con un drago gentile che ci dormiva accanto.',
      base: (m, dk) => {
        const L = [[-20, 138], [-70, 120], [-100, 62], [-112, 0], [-104, -62], [-78, -118], [-30, -152], [0, -158]];
        return `<rect x="-15" y="126" width="30" height="46" rx="6" fill="${dk}"/>
          <path d="${outline(L)}" fill="${m}" stroke="${dk}" stroke-width="4"/>`;
      },
      extra: `${[[-40, -60], [30, -92], [0, -12], [-36, 52], [40, 40], [8, 96], [50, -30], [-20, -110]].map(([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="10" fill="#FFE08A" stroke="#D8A020" stroke-width="3"/>`).join('')}
        <g transform="translate(74,166)"><ellipse rx="30" ry="11" fill="#5FAF5A"/><circle cx="26" cy="-8" r="11" fill="#5FAF5A"/>
        <path d="M21,-9 q5,4 10,0" fill="none" stroke="#2E5E2B" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M-30,2 q-14,6 -6,-10" fill="none" stroke="#4C9A48" stroke-width="6" stroke-linecap="round"/></g>` }
  ];

  function gemPoly(s, color, sw) {
    return `<polygon points="0,${-s} ${f1(s * 0.85)},${f1(-s * 0.25)} ${f1(s * 0.55)},${s} ${f1(-s * 0.55)},${s} ${f1(-s * 0.85)},${f1(-s * 0.25)}" fill="${color}" stroke="#fff" stroke-width="${sw || 3}" stroke-linejoin="round"/>`;
  }

  /* un oggetto: argento sotto, oro sopra (si scopre dal basso), castoni con le gemme */
  let uid = 0;
  function objectSVG(o, opts) {
    const def = OBJECTS[o.type], [gm, gd] = METALS[o.round % METALS.length];
    const id = 'clip' + (++uid);
    const filled = opts.filled === undefined ? 10 : opts.filled;
    const gold = opts.gold === undefined ? 1 : opts.gold;
    let slots = '';
    for (let i = 0; i < 10; i++) {
      const [x, y] = slot(i);
      slots += `<g class="slot" data-i="${i}" transform="translate(${x},${y})" style="${i < filled ? '' : 'display:none'}">
        <circle r="18" class="ring" fill="${gold > 0.5 ? gd : SILVER_DK}"/><g class="gemIn">${gemPoly(12, o.colors[i])}</g></g>`;
    }
    return `<g class="obj">
      <defs><clipPath id="${id}"><rect class="goldClip" x="-200" y="${f1(190 - gold * 380)}" width="400" height="400"/></clipPath></defs>
      <g class="silver">${def.base(SILVER, SILVER_DK)}</g>
      <g class="gold" clip-path="url(#${id})">${def.base(gm, gd)}</g>
      <g class="extra">${def.extra}</g>
      <g class="slots">${slots}</g>
    </g>`;
  }

  /* parete del diario: dove sta l'oggetto numero i quando in tutto sono n */
  function hookPos(i, n) {
    let per, s, ys;
    if (n <= 8) { per = 8; s = 0.36; ys = [172]; }
    else if (n <= 16) { per = 8; s = 0.33; ys = [110, 236]; }
    else if (n <= 36) { per = 12; s = 0.24; ys = [94, 178, 262]; }
    else { per = 12; s = 0.18; ys = [80, 144, 208, 272]; }
    const r = Math.min(ys.length - 1, Math.floor(i / per)), c = i % per;
    const w = 960 / per;
    return { x: 205 + w / 2 + c * w, y: ys[r], s };
  }

  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = k => Math.max(0, Math.min(1, k));
  const ease = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  const win = (t, a, b) => clamp((t - a) / (b - a));

  const ICON_MAP = `<svg viewBox="0 0 64 64"><path d="M8,14 L24,8 L40,14 L56,8 V50 L40,56 L24,50 L8,56 Z" fill="#FFF7E0" stroke="#2B2440" stroke-width="4" stroke-linejoin="round"/><path d="M24,8 V50 M40,14 V56" stroke="#2B2440" stroke-width="4"/><circle cx="47" cy="28" r="5" fill="#D2553A"/></svg>`;

  const CSS = `
#tana-root { position:absolute; inset:0; background:#E8D6AE; }
#tana-root .corner { top: calc(16px + env(safe-area-inset-top)); left: calc(16px + env(safe-area-inset-left)); width: 80px; height: 80px; }
#tana-root .corner.hide { display:none; }
#tana-root .tz { animation: tz 2.4s ease-in-out infinite; } #tana-root .tz2 { animation-delay: .8s; }
@keyframes tz { 0%,100% { opacity:.2; transform: translateY(0); } 50% { opacity:1; transform: translateY(-8px); } }
#tana-root .wallObj, #tana-root .sagoma { cursor:pointer; }
.ghosts { opacity:.55; }
.ghosts * { fill:none; stroke:#A8A2BA; stroke-width:3px; }
`;

  const S = {
    tic() { Sound.tone('sine', 1500, 1500, 0.05, 0.07); },
    clic(f) { Sound.tone('square', 2200, 1700, 0.03, 0.04); Sound.tone('triangle', f, f, 0.45, 0.17, 0.02); },
    softClic() { Sound.tone('square', 2200, 1700, 0.025, 0.03); },
    inhale(d) { Sound.noise(d, 'bandpass', 1100, 0.7, 0.05, d * 0.7); },
    exhale(d) { Sound.tone('sine', 112, 98, d, 0.1); Sound.noise(d * 0.8, 'lowpass', 420, 1, 0.05, 0.15); },
    chord(n) { [n[0], n[2], n[4]].forEach((f, i) => Sound.tone('triangle', f, f, 1.3, 0.08, i * 0.03)); },
    mmm() { Sound.tone('sine', 150, 130, 0.7, 0.12); },
    lullaby() { [N.mi5, N.do5, N.re5, N.sol4].forEach((f, i) => Sound.tone('sine', f, f, 0.6, 0.07, i * 0.5)); },
    yawn() { Sound.tone('sine', 420, 230, 0.9, 0.08); },
    tup() { Sound.tone('sine', 320, 180, 0.14, 0.2); },
    pop() { Sound.tone('sine', 420, 880, 0.1, 0.14); },
    phrase(n, beat) { n.forEach((f, i) => Sound.tone('triangle', f, f, beat + 0.15, 0.16, i * beat)); },
    hop() { Sound.tone('triangle', 500, 760, 0.12, 0.1); }
  };

  /* ---------------- oggetti a pezzi (dal 18/12/2026) ----------------
     Ogni oggetto ha 5 pezzi; ogni pezzo ha 10 mini-castoni. Le gemme entrano prima nello stampo
     (i 10 castoni grandi di sempre), poi rimpiccioliscono e vanno nel pezzo. */
  const GHOST = '#A8A2BA';
  // mezza larghezza della sagoma comune a quell'altezza (per i pezzi a fasce)
  const HW = [[-180, 38], [-150, 55], [-118, 78], [-62, 104], [0, 112], [62, 100], [120, 70], [150, 52], [180, 32]];
  function hwAt(y) {
    for (let i = 1; i < HW.length; i++) if (y <= HW[i][0]) {
      const [y0, w0] = HW[i - 1], [y1, w1] = HW[i];
      return w0 + (w1 - w0) * (y - y0) / (y1 - y0);
    }
    return 32;
  }
  // fasce dal basso verso l'alto
  const BANDS = [[100, 182], [34, 100], [-34, 34], [-100, -34], [-182, -100]];
  const sym = L => L.concat(L.map(([x, y]) => [-x, y]));
  function bandMinis(inner) {
    return BANDS.map(([a, b]) => {
      const yc = (a + b) / 2;
      return sym([22, 11, 0, -11, -22].map((dy, i) => [-Math.round(hwAt(yc + dy) * (i % 2 ? inner : 0.9)), Math.round(yc + dy)]));
    });
  }
  const LIRA_ARM = [[-30, 142], [-70, 120], [-100, 62], [-112, 0], [-104, -62], [-78, -118], [-60, -148]];
  const LIRA_ARM_MINI = [[-48, 132], [-70, 120], [-86, 92], [-100, 62], [-108, 30], [-112, 0], [-110, -30], [-104, -62], [-92, -90], [-78, -118]];
  const SOLE_MINI = (() => {
    const out = [], r = 4 * Math.PI / 180;
    for (let k = 0; k < 10; k++) {
      const a = k * Math.PI / 5, x = 30 * Math.cos(a), y = 128 * Math.sin(a);
      out.push([Math.round(-84 + x * Math.cos(r) - y * Math.sin(r)), Math.round(x * Math.sin(r) + y * Math.cos(r))]);
    }
    return out;
  })();
  const WING_MINI = [[-145, 93], [-166, 83], [-184, 92], [-187, 110], [-162, 114], [-145, 143], [-166, 149], [-180, 157], [-162, 163], [-142, 156]];
  const WING = 'M-128,96 C-178,74 -184,118 -152,128 C-182,136 -170,164 -126,140 Z';
  const BIGWING = s => `scale(${s},1) translate(-128,118) scale(1.4) translate(128,-118)`;

  /* geometria dei pezzi: parts(m, dk, ghost, id) dà i 5 pezzi; minis le posizioni dei 10 castoni di ogni pezzo */
  const GEO = {
    0: {   // lira: base, braccio sinistro, braccio destro, traversa, corde
      parts: (m, dk, g) => [
        `<ellipse cx="0" cy="142" rx="76" ry="22" fill="${m}" stroke="${dk}" stroke-width="4"/>`,
        `<path d="${curve(LIRA_ARM)}" fill="none" stroke="${m}" stroke-width="26" stroke-linecap="round"/>`,
        `<path d="${curve(mir(LIRA_ARM))}" fill="none" stroke="${m}" stroke-width="26" stroke-linecap="round"/>`,
        `<rect x="-86" y="-162" width="172" height="20" rx="10" fill="${m}" stroke="${dk}" stroke-width="3"/>`,
        `<g stroke="${g ? m : '#FFF7E0'}" stroke-width="3">${[-32, -16, 0, 16, 32].map(x => `<line x1="${x}" y1="-142" x2="${x}" y2="128"/>`).join('')}</g>`],
      minis: [
        sym([-7, -21, -35, -49, -63].map(x => [x, 142])),
        LIRA_ARM_MINI,
        LIRA_ARM_MINI.map(([x, y]) => [-x, y]),
        sym([-8, -24, -40, -56, -72].map(x => [x, -152])),
        [-32, -16, 0, 16, 32].map(x => [x, -132]).concat([-32, -16, 0, 16, 32].map(x => [x, 122]))]
    },
    1: {   // sandali: suola sinistra, suola destra, lacci, ala sinistra, ala destra
      parts: (m, dk, g) => {
        const sole = s => `<g transform="scale(${s},1)"><ellipse cx="-84" cy="0" rx="46" ry="152" fill="${m}" stroke="${dk}" stroke-width="4" transform="rotate(4 -84 0)"/></g>`;
        const wing = s => `<path transform="${BIGWING(s)}" d="${WING}" fill="${g ? m : '#FFF7E0'}" stroke="${g ? m : '#D8CFE6'}" stroke-width="2"/>`;
        return [sole(1), sole(-1),
          [1, -1].map(s => `<path transform="scale(${s},1)" d="M-124,-52 Q-84,-30 -46,-52 M-128,48 Q-86,70 -44,48" fill="none" stroke="${dk}" stroke-width="9" stroke-linecap="round"/>`).join(''),
          `<g class="wingL">${wing(1)}</g>`, `<g class="wingR">${wing(-1)}</g>`];
      },
      minis: [
        SOLE_MINI,
        SOLE_MINI.map(([x, y]) => [-x, y]),
        sym([[-112, -44], [-84, -40], [-56, -44], [-100, 56], [-68, 56]]),
        WING_MINI,
        WING_MINI.map(([x, y]) => [-x, y])]
    }
  };
  // gli altri oggetti, per ora: 5 fasce orizzontali dal basso; i dettagli (extra) arrivano con l'ultimo pezzo
  function geo(type) {
    if (GEO[type]) return GEO[type];
    const def = OBJECTS[type];
    GEO[type] = {
      banded: true,
      parts: (m, dk, g, id) => BANDS.map((_, j) => `<g clip-path="url(#${id}b${j})">${def.base(m, dk)}</g>` + (j === 4 ? `<g${g ? ' opacity=".6"' : ''}>${def.extra}</g>` : '')),
      minis: bandMinis(type === 2 ? 0.8 : 0.6)
    };
    return GEO[type];
  }

  /* un oggetto a pezzi: o = {type, round, pieces: [10 colori per pezzo]}.
     opts.made: quanti pezzi sono fatti (gli altri sono sagoma vuota); opts.gold: 0..1 */
  function objectSVG2(o, opts) {
    opts = opts || {};
    const G = geo(o.type), [gm, gd] = METALS[o.round % METALS.length];
    const id = 'p' + (++uid);
    const made = opts.made === undefined ? o.pieces.length : opts.made;
    const gold = opts.gold === undefined ? (made >= 5 ? 1 : 0) : opts.gold;
    const defs = `<clipPath id="${id}g"><rect class="goldClip" x="-260" y="${f1(190 - gold * 380)}" width="520" height="400"/></clipPath>` +
      (G.banded ? BANDS.map(([a, b], j) => `<clipPath id="${id}b${j}"><rect x="-260" y="${a}" width="520" height="${b - a}"/></clipPath>`).join('') : '');
    const ghost = G.parts(GHOST, GHOST, true, id), sil = G.parts(SILVER, SILVER_DK, false, id), gol = G.parts(gm, gd, false, id);
    let gh = '', sv = '', gl = '', mins = '';
    for (let j = 0; j < 5; j++) {
      const on = j < made;
      gh += `<g class="ghost" data-j="${j}" style="${on ? 'display:none' : ''}">${ghost[j]}</g>`;
      sv += `<g class="pc" data-j="${j}" style="${on ? '' : 'display:none'}">${sil[j]}</g>`;
      gl += `<g class="pc" data-j="${j}" style="${on ? '' : 'display:none'}">${gol[j]}</g>`;
      G.minis[j].forEach(([x, y], i) => {
        const c = o.pieces[j] ? o.pieces[j][i] : '#FFFFFF';
        mins += `<g class="mini" data-j="${j}" data-i="${i}" transform="translate(${x},${y})" style="${on ? '' : 'display:none'}">
          <circle r="8" class="ring" fill="${gold > 0.5 ? gd : SILVER_DK}"/><g class="gemIn">${gemPoly(6.5, c, 1.5)}</g></g>`;
      });
    }
    return `<g class="obj2"><defs>${defs}</defs>
      <g class="ghosts">${gh}</g>
      <g class="silver">${sv}</g>
      <g class="gold" clip-path="url(#${id}g)">${gl}</g>
      <g class="minis">${mins}</g></g>`;
  }
  // un oggetto della parete, vecchio (10 gemme) o a pezzi
  const asPieces = o => ({ type: o.type, round: o.round, pieces: o.pieces.map(p => p.colors || p) });
  const anySVG = (o, opts) => (o.v === 2 ? objectSVG2(asPieces(o), opts) : objectSVG(o, opts || {}));

  /* ---------------- scaletta delle scene ----------------
     tempi in secondi dall'ingresso nella tana (il volo sulla mappa è già avvenuto).
     segs: un elemento per pezzo nuovo: fills = gemme nello stampo, sets = gemme nel pezzo, clac = pezzo fatto */
  function plan(kind, made) {
    const n = made.colors.length;
    const P = { breaths: [], segs: [], land: [0, 0.4], appear: null, phrase: -1, beat: 0.28, end: 0,
      lookDad: null, hop: null, gold: null, chord: -1, voice: -1, hang: null, next: null };
    const seq = (a, step) => Array.from({ length: 10 }, (_, i) => a + i * step);
    if (kind === 'first') {
      // 4,0 s sulla mappa + 13,6 s qui
      P.land = [0, 1.2];
      P.appear = [1.2, 2.6];
      P.breaths = [[0, 1.2, 3.2], [3.2, 4.4, 6.4], [6.4, 7.6, 9.6], [9.6, 10.8, 12.6]];
      P.segs = [{ fills: seq(4.5, 0.38).map((v, i) => (i < 5 ? v : 7.7 + (i - 5) * 0.38)), sets: seq(10.8, 0.06), clac: 11.5 }];
      P.lookDad = [11.9, 13.0];
      P.hop = [12.3, 13.1];
      P.end = 13.6;
    } else if (kind === 'finale') {
      P.breaths = [[0, 1.0, 3.0], [3.0, 4.2, 5.0], [6.0, 7.0, 9.0]];
      P.segs = [{ fills: seq(1.1, 0.18), sets: seq(4.2, 0.06), clac: 4.9 }];
      P.lookDad = [5.0, 6.0];
      P.gold = [7.0, 9.0];
      P.chord = 9.0;
      P.voice = 9.2;
      P.hop = [9.2, 10.6];
      P.hang = [12.4, 13.8];
      P.next = [13.8, 14.6];
      P.end = 15.0;
    } else if (kind === 'short') {
      P.land = [0, 0.2];
      for (let k = 0; k < n; k++) {
        const o = k * 1.5;
        P.breaths.push([o, o + 0.2, o + 1.3]);
        P.segs.push({ fills: seq(o + 0.25, 0.07), sets: seq(o + 0.98, 0.04), clac: o + 1.42 });
      }
      P.phrase = P.segs[n - 1].clac + 0.25;
      P.beat = 0.2;
      P.end = P.phrase + made.to * P.beat + 0.4;
    } else {
      // scena normale: con il primo giorno della regola nuova, prima compare la sagoma
      const d = made.intro ? 1.2 : 0;
      if (made.intro) { P.appear = [0.1, 1.1]; P.breaths.push([0, 0.9, 1.2]); }
      if (n === 1) {
        P.breaths.push([d, d + 1.0, d + 3.0], [d + 3.0, d + 4.2, d + 6.0]);
        P.segs = [{ fills: seq(d + 1.1, 0.18), sets: seq(d + 4.2, 0.06), clac: d + 4.9 }];
        P.phrase = d + 5.3;
      } else {
        // dal secondo pezzo le gemme entrano più in fretta: con 3 pezzi la scena resta intorno ai 10 secondi
        let o = d;
        for (let k = 0; k < n; k++) {
          const dur = k === 0 ? 3.4 : 2.0, f = dur / 3.4;
          P.breaths.push([o, o + 0.8 * f, o + 2.4 * f], [o + 2.4 * f, o + 2.8 * f, o + dur]);
          P.segs.push({ fills: seq(o + 0.85 * f, 0.15 * f), sets: seq(o + 2.8 * f, 0.05 * f), clac: o + 3.35 * f });
          o += dur;
        }
        P.phrase = o + 0.1;
      }
      P.end = P.phrase + made.to * P.beat + 0.5;
    }
    return P;
  }

  /* ---------------- montaggio ---------------- */
  let root, svg, state, raf, onExit;

  function mount(container, opts) {
    onExit = opts.exit;
    if (!document.getElementById('css-tana')) {
      const st = document.createElement('style'); st.id = 'css-tana'; st.textContent = CSS; document.head.appendChild(st);
    }
    const t = Store.tana();
    const made = opts.made && opts.made.colors ? opts.made : null;
    const night = !!(window.Games && Games.day().night);
    state = {
      mode: opts.mode === 'scene' && made ? 'scene' : 'visit',
      night,                                                // di notte: dentro si dorme
      // quando comincia ad addormentarsi: la buonanotte subito, la scena della sera alla fine; in visita notturna è già notte
      sleepAt: opts.mode === 'goodnight' ? 0.6 : null, asleep: night && opts.mode !== 'scene' && opts.mode !== 'goodnight',
      goodnight: opts.mode === 'goodnight', nightStart: null,
      kind: opts.kind, made, replay: !!opts.replay, evening: !!opts.evening,
      before: Math.max(0, t.objects.length - (made && made.finale ? 1 : 0)),   // l'oggetto finito è già salvato
      t: 0, speed: 1, last: 0, fired: {}, busy: false,
      tapAt: opts.tapAt || performance.now(), visitStart: Date.now(),
      beforePlay: Store.playedToday() === 0, ended: false
    };
    state.plan = state.mode === 'scene' ? plan(opts.kind, made) : null;

    container.innerHTML = `<div id="tana-root">
      <svg class="stage" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid meet">${sceneSVG(t.objects)}</svg>
      <button class="kid-btn corner${state.mode === 'scene' || state.goodnight ? ' hide' : ''}" aria-label="Mappa">${ICON_MAP}</button>
    </div>`;
    root = container.querySelector('#tana-root');
    svg = root.querySelector('svg');
    state.els = {
      iris: svg.querySelector('#irisHole'), dad: svg.querySelector('.dadBody'), dadHead: svg.querySelector('.dadHead'),
      dadEyes: svg.querySelector('.dadEyes'), vapor: svg.querySelector('.vapor'), cub: svg.querySelector('.cubHop'),
      cubArm: svg.querySelector('.cubArm'), bowl: svg.querySelector('.bowlGems'), fly: svg.querySelector('.flyLayer'),
      stage: svg.querySelector('.stageObj'), wall: svg.querySelector('.wall'),
      nightL: svg.querySelector('.nightLayer'), cubShut: svg.querySelector('.cubEyeShut')
    };
    if (state.asleep) { state.nightStart = Date.now(); setSleep(1); }
    root.querySelector('.corner').addEventListener('click', leave);
    svg.addEventListener('pointerdown', onDown);
    if (state.mode === 'scene') buildScene();
    else { drawWall(t.objects, t.objects.length, t.objects.length); drawSagoma(); }
    state.last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function sceneSVG(objects) {
    // interno della casetta: parete, trave, porta tonda, pavimento, banco, ciotola, papà, cucciolo
    let planks = '';
    for (let i = 1; i < 9; i++) planks += `<line x1="${i * 140}" y1="690" x2="${i * 140 - 40}" y2="800" stroke="#9A6B43" stroke-width="3"/>`;
    return `
      <defs><mask id="irisMask"><rect width="1200" height="800" fill="#fff"/><circle id="irisHole" cx="${DOOR.x}" cy="${DOOR.y}" r="0" fill="#000"/></mask></defs>
      <rect width="1200" height="800" fill="#F4E7C8"/>
      <rect x="200" y="40" width="970" height="268" rx="14" fill="#EFDDB4"/>
      <rect width="1200" height="34" fill="#9A6B43"/><rect width="28" height="690" fill="#9A6B43"/><rect x="1172" width="28" height="690" fill="#9A6B43"/>
      <rect y="690" width="1200" height="110" fill="#B98552"/>${planks}
      <circle cx="${DOOR.x}" cy="${DOOR.y}" r="86" fill="#FFE9A8"/>
      <path d="M40,500 Q110,470 180,500 L180,540 L40,540 Z" fill="#A7C483" opacity=".8"/>
      <circle cx="${DOOR.x}" cy="${DOOR.y}" r="86" fill="none" stroke="#9A6B43" stroke-width="16"/>
      <g class="wall"></g>
      <!-- banco -->
      <rect x="500" y="676" width="22" height="80" fill="#7A5434"/><rect x="890" y="676" width="22" height="80" fill="#7A5434"/>
      <rect x="470" y="640" width="480" height="40" rx="8" fill="#B98552" stroke="#7A5434" stroke-width="4"/>
      <!-- ciotola -->
      <path d="M${BOWL.x - 62},${BOWL.y - 4} Q${BOWL.x},${BOWL.y + 30} ${BOWL.x + 62},${BOWL.y - 4} Z" fill="#9A6B43" stroke="#6B4A2E" stroke-width="3"/>
      <g class="bowlGems"></g>
      <g class="stageObj"></g>
      <!-- il papà, sdraiato in basso a sinistra -->
      <g class="dadWrap" transform="translate(0,0)">
        <g class="dadBody">
          <ellipse cx="150" cy="740" rx="230" ry="110" fill="#D2553A"/>
          <ellipse cx="170" cy="784" rx="170" ry="50" fill="#F2C46D"/>
          <g fill="#A8402C"><path d="M20,640 l18,-38 l20,36 z"/><path d="M100,630 l20,-40 l22,38 z"/><path d="M180,634 l20,-38 l20,36 z"/><path d="M256,652 l18,-34 l18,32 z"/></g>
        </g>
        <g class="dadHead" transform="translate(360,676)">
          <g transform="scale(-0.95,0.95)">
            <path d="M140,10 C110,-10 90,-20 60,-18 L70,40 C100,40 120,40 145,50 Z" fill="#D2553A"/>
            <path d="M40,-50 l22,-52 l14,52 z" fill="#F2C46D"/><path d="M10,-45 l10,-40 l18,42 z" fill="#F2C46D"/>
            <ellipse cx="30" cy="-2" rx="72" ry="52" fill="#D2553A"/>
            <ellipse cx="-32" cy="18" rx="52" ry="32" fill="#D2553A"/>
            <ellipse cx="-28" cy="34" rx="44" ry="14" fill="#F2C46D"/>
            <ellipse cx="-66" cy="10" rx="5" ry="4" fill="#7A2A1A"/><ellipse cx="-50" cy="6" rx="5" ry="4" fill="#7A2A1A"/>
            <ellipse cx="4" cy="24" rx="15" ry="8" fill="#F59A8A" opacity=".8"/>
            <path d="M-72,30 Q-32,50 12,28" fill="none" stroke="#7A2A1A" stroke-width="5" stroke-linecap="round"/>
            <g class="dadEyes">
              <g class="eyeOpen"><ellipse cx="30" cy="-22" rx="17" ry="14" fill="#FFF7E0"/><circle cx="22" cy="-20" r="8" fill="#2B2440"/><circle cx="20" cy="-23" r="2.6" fill="#fff"/></g>
              <path class="eyeShut" d="M12,-20 q18,12 36,0" fill="none" stroke="#5A1E12" stroke-width="5" stroke-linecap="round" style="display:none"/>
            </g>
          </g>
        </g>
        <g class="vapor" opacity="0"><circle cx="440" cy="676" r="12" fill="#fff"/><circle cx="462" cy="664" r="9" fill="#fff"/><circle cx="480" cy="656" r="6" fill="#fff"/></g>
      </g>
      <!-- sgabello e cucciolo, girato verso il banco -->
      <rect x="1018" y="660" width="120" height="20" rx="6" fill="#9A6B43"/><rect x="1032" y="680" width="14" height="76" fill="#7A5434"/><rect x="1110" y="680" width="14" height="76" fill="#7A5434"/>
      <g transform="translate(${CUB.x},${CUB.y})"><g class="cubHop"><g transform="scale(-2.1,2.1)">
        <path d="M-26,-28 C-50,-26 -60,-14 -66,-4 l-8,-10 l2,16 l14,2 C-50,-10 -40,-14 -24,-16 Z" fill="#4C9A48"/>
        <ellipse cx="-12" cy="-6" rx="9" ry="8" fill="#4C9A48"/><ellipse cx="14" cy="-6" rx="9" ry="8" fill="#4C9A48"/>
        <ellipse cx="0" cy="-34" rx="30" ry="26" fill="#5FAF5A"/>
        <ellipse cx="6" cy="-28" rx="18" ry="16" fill="#CFE8A8"/>
        <path d="M-14,-52 C-30,-80 -4,-78 -2,-58 Z" fill="#8FD07F"/>
        <circle cx="22" cy="-68" r="24" fill="#5FAF5A"/>
        <ellipse cx="42" cy="-61" rx="15" ry="11" fill="#5FAF5A"/>
        <circle cx="50" cy="-64" r="2.5" fill="#2E5E2B"/>
        <path d="M10,-88 l4,-14 l8,12 z" fill="#F2C46D"/><path d="M24,-90 l6,-14 l6,14 z" fill="#F2C46D"/>
        <circle cx="28" cy="-72" r="8" fill="#fff"/><circle cx="31" cy="-72" r="4.5" fill="#2B2440"/><circle cx="32.5" cy="-74" r="1.6" fill="#fff"/>
        <path d="M38,-54 q6,4 12,0" fill="none" stroke="#2E5E2B" stroke-width="2.5" stroke-linecap="round"/>
        <g class="cubEyeShut" style="display:none"><circle cx="28" cy="-72" r="9" fill="#5FAF5A"/><path d="M21,-71 q7,5 14,0" fill="none" stroke="#2E5E2B" stroke-width="2.5" stroke-linecap="round"/></g>
        <circle cx="36" cy="-57" r="7" fill="#8FD07F"/>
        <g class="cubArm" transform="rotate(0 16 -40)"><path d="M14,-40 C30,-44 40,-46 52,-50" fill="none" stroke="#5FAF5A" stroke-width="9" stroke-linecap="round"/><circle cx="53" cy="-50" r="6" fill="#4C9A48"/></g>
      </g></g></g>
      <!-- la notte: penombra, luna nella porta, zeta sopra papà e cucciolo -->
      <g class="nightLayer" opacity="0" pointer-events="none">
        <rect width="1200" height="800" fill="#1E2346" opacity=".45"/>
        <circle cx="${DOOR.x}" cy="${DOOR.y}" r="78" fill="#2B3566"/>
        <path d="M${DOOR.x + 18},${DOOR.y - 40} a34,34 0 1 0 0,64 a26,26 0 1 1 0,-64 Z" fill="#FFF3B8"/>
        <circle cx="${DOOR.x - 40}" cy="${DOOR.y - 30}" r="3" fill="#FFF3B8"/><circle cx="${DOOR.x + 40}" cy="${DOOR.y + 36}" r="2.5" fill="#FFF3B8"/>
        <g fill="#fff" font-weight="800" font-family="Avenir Next, Nunito, sans-serif">
          <text class="tz" x="420" y="600" font-size="34">z</text><text class="tz tz2" x="448" y="566" font-size="46">Z</text>
          <text class="tz" x="1010" y="470" font-size="28">z</text><text class="tz tz2" x="1034" y="440" font-size="38">Z</text>
        </g>
      </g>
      <g class="flyLayer"></g>
      <rect class="irisCover" width="1200" height="800" fill="#2B2440" mask="url(#irisMask)"/>`;
  }


  /* gli oggetti appesi alla parete (prima della scena: quelli già fatti) */
  function drawWall(objects, count, total) {
    const w = state.els.wall;
    w.innerHTML = objects.slice(0, count).map((o, i) => {
      const p = hookPos(i, total);
      return `<g class="wallObj" data-i="${i}" transform="translate(${f1(p.x)},${f1(p.y)}) scale(${p.s})">
        <rect x="-170" y="-200" width="340" height="390" fill="transparent"/>
        <line x1="0" y1="-210" x2="0" y2="-176" stroke="#7A5434" stroke-width="${f1(3 / p.s)}"/>
        <circle cx="0" cy="-214" r="${f1(7 / p.s)}" fill="#7A5434"/>
        ${anySVG(o)}</g>`;
    }).join('');
  }

  /* l'oggetto in costruzione, sempre sul banco (in visita) */
  function drawSagoma() {
    const cur = Store.tana().current;
    // di notte l'oggetto in costruzione resta in ombra e non suona: niente che ricordi quanto manca
    const dim = state.night ? ' style="opacity:.3"' : '';
    state.els.stage.innerHTML = cur ? `<g class="sagoma${state.night ? ' asleep' : ''}"${dim} transform="translate(${STAGE.x},${STAGE.y})"><rect x="-150" y="-190" width="300" height="370" fill="transparent"/>${objectSVG2(asPieces(cur), {})}</g>` : '';
  }

  function buildScene() {
    const P = state.plan, M = state.made, all = Store.tana().objects;
    state.totalBefore = state.before;
    state.totalAfter = all.length;
    drawWall(all, state.before, state.before);   // si stringono durante il primo inspiro
    const E = state.els;
    // gemme nella ciotola (arrivano dalla porta)
    let bowl = '';
    M.colors.forEach((cols, k) => cols.forEach((c, i) => {
      const n = k * 10 + i, row = Math.floor(n / 5) % 2, col = n % 5;
      const bx = BOWL.x - 40 + col * 20 + k * 6, by = BOWL.y - 12 - row * 14 - k * 4;
      bowl += `<g class="bg" data-k="${k}" data-i="${i}" data-bx="${bx}" data-by="${by}" transform="translate(${DOOR.x},${DOOR.y})">${gemPoly(9, c)}</g>`;
    }));
    E.bowl.innerHTML = bowl;
    state.bowlGems = [...E.bowl.querySelectorAll('.bg')];
    // sul banco: l'oggetto in costruzione con i pezzi già fatti, e lo stampo dei 10 castoni grandi
    let mold = '';
    for (let i = 0; i < 10; i++) { const [x, y] = slot(i); mold += `<circle cx="${x}" cy="${y}" r="18" fill="${SILVER_DK}"/>`; }
    E.stage.innerHTML = `<g class="stagePiece" transform="translate(${STAGE.x},${STAGE.y})" style="${P.appear ? 'opacity:0' : ''}">
        ${objectSVG2(M.obj, { made: M.from, gold: 0 })}</g>
      <g class="mold" transform="translate(${STAGE.x},${STAGE.y})" opacity="0">${mold}</g>
      <g class="nextPiece" transform="translate(${STAGE.x},${STAGE.y})" style="display:none">${M.next ? objectSVG2(M.next, { made: 0 }) : ''}</g>`;
    state.piece = E.stage.querySelector('.stagePiece');
    state.mold = E.stage.querySelector('.mold');
    state.nextPiece = E.stage.querySelector('.nextPiece');
  }

  /* ---------------- animazione ---------------- */
  function breathAt(t) {
    // 0 = espirato, 1 = pieno d'aria
    if (state.mode === 'scene' && !state.ended) {
      for (const [a, b, c] of state.plan.breaths) {
        if (t >= a && t < b) return ease(win(t, a, b));
        if (t >= b && t < c) return 1 - ease(win(t, b, c));
      }
      return 0;
    }
    // a riposo: un respiro lento ogni 4 secondi (nel sonno ogni 6)
    const per = state.asleep ? 6 : 4;
    const k = (t % per) / per;
    return k < 0.35 ? ease(k / 0.35) : 1 - ease((k - 0.35) / 0.65);
  }

  function loop(now) {
    if (!state) return;
    const dt = Math.min(0.1, (now - state.last) / 1000);
    state.last = now;
    state.t += dt * state.speed;
    const t = state.t;
    const E = state.els;
    // ingresso: la porta si apre a cerchio
    E.iris.setAttribute('r', f1(ease(win(t, 0, 0.5)) * 1500));
    if (t > 0.6) svg.querySelector('.irisCover').style.display = 'none';
    // respiro del papà
    const b = breathAt(t);
    E.dad.setAttribute('transform', `translate(150,800) scale(1,${(1 + 0.05 * b).toFixed(3)}) translate(-150,-800)`);
    E.dadHead.setAttribute('transform', `translate(360,${f1(676 - 8 * b)})`);
    if (state.mode === 'scene' && !state.ended) updateScene(t);
    // addormentarsi: la luce cala, si chiudono gli occhi, ninna nanna
    if (state.sleepAt !== null && !state.asleep) {
      const k = ease(win(t, state.sleepAt, state.sleepAt + 2.2));
      setSleep(k);
      if (t >= state.sleepAt) once('lullaby', () => S.lullaby());
      if (k >= 1) {
        state.asleep = true;
        state.nightStart = Date.now();
        root.querySelector('.corner').classList.remove('hide');
      }
    }
    // dopo circa un minuto di notte il cucciolo sbadiglia e si torna alla mappa
    if (state.asleep && state.nightStart && Date.now() - state.nightStart > 60000 && !state.busy) once('yawn', () => {
      state.busy = true;
      S.yawn();
      E.cubShut.style.display = 'none';
      later(() => { E.cubShut.style.display = ''; }, 900);
      later(() => leave(), 1800);
    });
    raf = requestAnimationFrame(loop);
  }

  // 0 = giorno, 1 = notte piena
  function setSleep(k) {
    const E = state.els;
    E.nightL.setAttribute('opacity', k.toFixed(2));
    const shut = k > 0.5;
    E.dadEyes.querySelector('.eyeOpen').style.display = shut ? 'none' : '';
    E.dadEyes.querySelector('.eyeShut').style.display = shut ? '' : 'none';
    E.cubShut.style.display = shut ? '' : 'none';
    E.cub.setAttribute('transform', `translate(0,${f1(10 * k)}) rotate(${f1(7 * k)})`);
    const sag = E.stage.querySelector('.sagoma');
    if (sag) sag.style.opacity = (1 - 0.7 * k).toFixed(2);
    if (k > 0) state.night = true;
  }

  function once(key, fn) { if (!state.fired[key]) { state.fired[key] = true; fn(); } }


  function updateScene(t) {
    const P = state.plan, E = state.els, M = state.made, G = geo(M.obj.type);
    const notes = OBJECTS[M.obj.type].notes;
    // suoni del respiro
    P.breaths.forEach(([a, b, c], i) => {
      if (t >= a) once('in' + i, () => S.inhale(Math.max(0.3, (b - a) / state.speed)));
      if (t >= b) once('ex' + i, () => S.exhale(Math.max(0.4, (c - b) / state.speed)));
    });
    // sbuffo di vapore durante l'espiro
    let vap = 0;
    P.breaths.forEach(([, b, c]) => { if (t >= b && t < c) vap = 1 - win(t, b, c); });
    E.vapor.setAttribute('opacity', f1(vap * 0.7));
    E.vapor.setAttribute('transform', `translate(${f1((1 - vap) * 30)},${f1(-(1 - vap) * 20)})`);
    // la parete si stringe durante il primo inspiro, se serve una riga nuova
    if (state.totalAfter > state.totalBefore && !state.wallDone) {
      const k = ease(win(t, P.breaths[0][0], P.breaths[0][1]));
      E.wall.querySelectorAll('.wallObj').forEach(g => {
        const i = +g.dataset.i, a = hookPos(i, state.totalBefore), z = hookPos(i, state.totalAfter);
        g.setAttribute('transform', `translate(${f1(lerp(a.x, z.x, k))},${f1(lerp(a.y, z.y, k))}) scale(${lerp(a.s, z.s, k).toFixed(3)})`);
      });
      if (k >= 1) state.wallDone = true;
    }
    // la sagoma compare (prima volta e primo giorno della regola nuova)
    if (P.appear) {
      const ak = win(t, P.appear[0], P.appear[1]);
      state.piece.style.opacity = f1(ak);
      if (ak > 0) once('appear', () => S.pop());
    }
    // lo stampo: compare con le prime gemme, sparisce dopo l'ultimo pezzo
    const firstFill = P.segs[0].fills[0], lastSet = P.segs[P.segs.length - 1].sets[9];
    state.mold.setAttribute('opacity', f1(0.55 * Math.min(win(t, firstFill - 0.6, firstFill - 0.2), 1 - win(t, lastSet, lastSet + 0.4))));
    // gemme: porta → ciotola → stampo → pezzo
    state.bowlGems.forEach((g, n) => {
      const k = +g.dataset.k, i = +g.dataset.i, sg = P.segs[k], j = M.from + k;
      const ft = sg.fills[i], st = sg.sets[i];
      const flyDur = Math.min(0.32, (sg.fills[1] - sg.fills[0]) * 1.6);
      const bx = +g.dataset.bx, by = +g.dataset.by;
      const la = P.land[0] + (n / state.bowlGems.length) * (P.land[1] - P.land[0]) * 0.5;
      const lk = ease(win(t, la, la + (P.land[1] - P.land[0]) * 0.5));
      let x = lerp(DOOR.x, bx, lk), y = lerp(DOOR.y, by, lk) - Math.sin(lk * Math.PI) * 120, sc = 1;
      if (lk > 0 && lk < 1 && n === 0) once('swoosh', () => Sound.noise(0.5, 'bandpass', 2200, 1, 0.05, 0.15));
      const [sx, sy] = slot(i);
      const fk = ease(win(t, ft - flyDur, ft));
      if (fk > 0) { x = lerp(bx, STAGE.x + sx, fk); y = lerp(by, STAGE.y + sy, fk) - Math.sin(fk * Math.PI) * 60; sc = lerp(1, 1.35, fk); }
      if (t >= ft) once('fill' + n, () => { S.tic(); state.armUntil = t + 0.25; });
      const setDur = Math.max(0.15, Math.min(0.3, (sg.sets[1] - sg.sets[0]) * 4));
      const sk = ease(win(t, st - setDur, st));
      if (sk > 0) {
        const [mx, my] = G.minis[j][i];
        x = lerp(STAGE.x + sx, STAGE.x + mx, sk); y = lerp(STAGE.y + sy, STAGE.y + my, sk); sc = lerp(1.35, 0.56, sk);
      }
      g.style.display = t >= st ? 'none' : '';
      g.setAttribute('transform', `translate(${f1(x)},${f1(y)}) scale(${sc.toFixed(2)})`);
      if (t >= st) once('set' + n, () => {
        const mi = state.piece.querySelector(`.mini[data-j="${j}"][data-i="${i}"]`);
        if (mi) mi.style.display = '';
      });
    });
    // il pezzo è fatto: da sagoma vuota ad argento pieno, con la sua nota
    P.segs.forEach((sg, k) => {
      if (t < sg.clac) return;
      once('clac' + k, () => {
        const j = M.from + k;
        state.piece.querySelectorAll(`.pc[data-j="${j}"]`).forEach(e => { e.style.display = ''; });
        const gh = state.piece.querySelector(`.ghost[data-j="${j}"]`); if (gh) gh.style.display = 'none';
        try { state.piece.querySelector(`.silver .pc[data-j="${j}"]`).animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 260 }); } catch (e) { /* va bene così */ }
        S.softClic();
        Sound.tone('triangle', notes[j], notes[j], 0.7, 0.24);
        state.armUntil = t + 0.3;
      });
    });
    // tutte le note fatte finora
    if (P.phrase >= 0 && t >= P.phrase) once('phrase', () => {
      for (let j = 0; j < M.to; j++) {
        Sound.tone('triangle', notes[j], notes[j], P.beat + 0.15, 0.16, j * P.beat);
        later(() => glowPiece(state.piece, j), j * P.beat * 1000);
      }
    });
    // zampa del cucciolo
    E.cubArm.setAttribute('transform', `rotate(${t < (state.armUntil || 0) ? -18 : 0} 16 -40)`);
    // il papà guarda il cucciolo (il cucciolo si sporge un poco)
    const look = P.lookDad && t >= P.lookDad[0] && t < P.lookDad[1] ? Math.sin(win(t, P.lookDad[0], P.lookDad[1]) * Math.PI) : 0;
    if (P.lookDad) E.dadHead.querySelector('g').setAttribute('transform', `scale(-0.95,0.95) rotate(${f1(-6 * look)})`);
    // traguardo: onda d'oro, accordo, voce intera due volte, al gancio, poi la sagoma del prossimo
    if (P.gold) {
      const gk = win(t, P.gold[0], P.gold[1]);
      state.piece.querySelector('.goldClip').setAttribute('y', f1(190 - gk * 380));
      if (gk > 0.5) once('rings', () => state.piece.querySelectorAll('.ring').forEach(r => r.setAttribute('fill', METALS[M.obj.round % METALS.length][1])));
    }
    if (P.chord >= 0 && t >= P.chord) once('chord', () => S.chord(notes));
    if (P.voice >= 0 && t >= P.voice) once('voice', () => {
      for (let j = 0; j < 10; j++) {
        Sound.tone('triangle', notes[j % 5], notes[j % 5], 0.42, 0.18, j * 0.3);
        later(() => glowPiece(state.piece, j % 5), j * 300);
      }
    });
    if (P.hang) {
      const hk = ease(win(t, P.hang[0], P.hang[1]));
      if (hk > 0) {
        const p = hookPos(state.totalAfter - 1, state.totalAfter);
        const x = lerp(STAGE.x, p.x, hk), y = lerp(STAGE.y, p.y, hk) - Math.sin(hk * Math.PI) * 80, s = lerp(1, p.s, hk);
        state.piece.setAttribute('transform', `translate(${f1(x)},${f1(y)}) scale(${s.toFixed(3)})`);
      }
      if (t >= P.hang[1]) once('hung', () => S.tup());
    }
    if (P.next && t >= P.next[0]) {
      once('next', () => { state.nextPiece.style.display = ''; S.mmm(); });
      state.nextPiece.style.opacity = f1(win(t, P.next[0], P.next[1]));
    }
    // il cucciolo saltella (prima volta e traguardo) e alza le zampe quando appende
    const hopping = (P.hop && t >= P.hop[0] && t < P.hop[1]) || (P.hang && t >= P.hang[0] && t < P.hang[1]);
    E.cub.setAttribute('transform', `translate(${f1(look * -10)},${f1(hopping ? -Math.abs(Math.sin(t * 8)) * 14 : 0)})`);
    if (P.hop && t >= P.hop[0]) once('hopS', () => S.hop());
    if (t >= P.end) endScene();
  }

  // i castoni di un pezzo brillano (quando suona la sua nota)
  function glowPiece(obj, j) {
    if (!obj) return;
    obj.querySelectorAll(`.mini[data-j="${j}"] .gemIn`).forEach(g => {
      try { g.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 260 }); } catch (e) { /* va bene così */ }
    });
  }
  const timers = [];
  function later(fn, ms) { timers.push(setTimeout(() => { if (state) fn(); }, ms)); }


  function endScene() {
    if (state.ended) return;
    state.ended = true;
    state.speed = 1;
    Store.tanaSeen();
    // l'oggetto finito passa alla parete; sul banco resta l'oggetto in costruzione
    const all = Store.tana().objects;
    drawWall(all, all.length, all.length);
    if (state.els.dadHead.querySelector('g')) state.els.dadHead.querySelector('g').setAttribute('transform', 'scale(-0.95,0.95)');
    drawSagoma();
    state.els.bowl.innerHTML = '';
    state.mode = 'visit';
    state.visitStart = Date.now();
    state.afterScene = true;
    // la sera: finita la scena, papà e cucciolo si addormentano; il bottone mappa torna quando dormono
    if (state.evening) { state.sleepAt = state.t + 0.4; return; }
    root.querySelector('.corner').classList.remove('hide');
  }

  /* ---------------- tocchi ---------------- */
  function onDown(e) {
    Sound.unlock();
    if (state.mode === 'scene') {
      // accelerare: solo nella scena normale, un tocco dopo 2 secondi dal tocco sul forziere
      if (state.kind === 'normal' && state.speed === 1 && performance.now() - state.tapAt >= 2000) state.speed = 2;
      return;
    }
    if (state.busy) return;   // un oggetto alla volta: i tocchi in più non si mettono in fila
    if (state.sleepAt !== null && !state.asleep) return;   // mentre si addormentano non si tocca niente
    const obj = e.target.closest('.wallObj');
    if (obj) { playObject(+obj.dataset.i, obj); return; }
    if (state.night) return;   // di notte suonano solo gli oggetti appesi: papà e cucciolo dormono
    if (e.target.closest('.sagoma')) { playSagoma(); return; }
    if (e.target.closest('.dadWrap')) { dadBlink(); return; }
    if (e.target.closest('.cubHop')) { cubHop(); return; }
  }

  /* l'oggetto in costruzione suona le note dei pezzi già fatti */
  function playSagoma() {
    const cur = Store.tana().current, sag = state.els.stage.querySelector('.sagoma');
    if (!cur || !sag) return;
    state.busy = true;
    const k = cur.pieces.length, notes = OBJECTS[cur.type].notes;
    if (!k) {
      S.mmm();
      try { sag.animate([{ opacity: 1 }, { opacity: 0.5 }, { opacity: 1 }], { duration: 500 }); } catch (e) { /* va bene così */ }
      later(() => { state.busy = false; }, 600);
      return;
    }
    for (let j = 0; j < k; j++) {
      Sound.tone('triangle', notes[j], notes[j], 0.45, 0.16, j * 0.3);
      later(() => glowPiece(sag, j), j * 300);
    }
    later(() => { state.busy = false; }, k * 300 + 300);
  }
  function dadBlink() {
    state.busy = true;
    const E = state.els;
    E.dadEyes.querySelector('.eyeOpen').style.display = 'none';
    E.dadEyes.querySelector('.eyeShut').style.display = '';
    S.mmm();
    later(() => { E.dadEyes.querySelector('.eyeOpen').style.display = ''; E.dadEyes.querySelector('.eyeShut').style.display = 'none'; state.busy = false; }, 450);
  }

  function cubHop() {
    state.busy = true;
    S.hop();
    try { state.els.cub.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-30px)' }, { transform: 'translateY(0)' }], { duration: 400, easing: 'ease-out' }); } catch (e) { /* va bene così */ }
    later(() => { state.busy = false; }, 420);
  }


  /* visita: il cucciolo porta l'oggetto sul banco e lo fa suonare */
  function playObject(i, g) {
    state.busy = true;
    const o = Store.tana().objects[i];
    if (!o) { state.busy = false; return; }
    const total = Store.tana().objects.length, p = hookPos(i, total);
    const notes = OBJECTS[o.type].notes;
    const sag = state.els.stage.querySelector('.sagoma');
    if (sag) sag.style.display = 'none';
    const piece = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    piece.innerHTML = anySVG(o);
    state.els.stage.appendChild(piece);
    g.style.visibility = 'hidden';
    const t0 = performance.now(), go = 600, beat = 200, play = 10 * beat + 200;
    const step = (now) => {
      if (!state) return;
      const e = now - t0;
      let k;
      if (e < go) k = ease(e / go);
      else if (e < go + play) k = 1;
      else k = 1 - ease(Math.min(1, (e - go - play) / go));
      const x = lerp(p.x, STAGE.x, k), y = lerp(p.y, STAGE.y, k) - Math.sin(k * Math.PI) * 60, s = lerp(p.s, 1, k);
      piece.setAttribute('transform', `translate(${f1(x)},${f1(y)}) scale(${s.toFixed(3)})`);
      if (e < go + play + go) requestAnimationFrame(step);
      else { piece.remove(); g.style.visibility = ''; if (sag) sag.style.display = ''; state.busy = false; }
    };
    requestAnimationFrame(step);
    // la voce: la frase due volte, le gemme brillano in ordine
    later(() => {
      for (let j = 0; j < 10; j++) {
        Sound.tone('triangle', notes[j % 5], notes[j % 5], 0.3, state.night ? 0.07 : 0.16, j * beat / 1000);
        later(() => {
          if (o.v === 2) { glowPiece(piece, j % 5); return; }
          const sl = piece.querySelector(`.slot[data-i="${j}"] .gemIn`);
          try { sl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 260 }); } catch (e) { /* va bene così */ }
        }, j * beat);
      }
    }, go);
  }

  function leave() {
    if (!state) return;
    if (state.mode === 'visit') {
      Store.tanaVisit({ date: new Date(state.visitStart).toISOString(), seconds: Math.round((Date.now() - state.visitStart) / 1000),
        beforePlay: state.beforePlay, afterScene: !!state.afterScene, night: !!state.night, goodnight: state.goodnight || undefined });
    }
    unmount();
    onExit();
  }

  function unmount() {
    cancelAnimationFrame(raf);
    timers.forEach(clearTimeout); timers.length = 0;
    state = null;
  }

  // lo stile serve anche ai disegnini dell'area genitori
  if (!document.getElementById('css-tana')) {
    const st = document.createElement('style'); st.id = 'css-tana'; st.textContent = CSS; document.head.appendChild(st);
  }

  window.Tana = {
    mount, unmount, OBJECTS, objectSVG, objectSVG2, anySVG, hookPos,
    _debug: () => state
  };
})();
