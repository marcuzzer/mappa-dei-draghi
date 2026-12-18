/* La tana del cucciolo: la casetta di partenza della mappa.
   Dentro, il cucciolo incastona le gemme del forziere negli oggetti del mito greco,
   al ritmo del respiro del papà drago. Gli oggetti finiti stanno appesi alla parete, come un diario.
   Due modi: 'scene' (si arriva dal forziere con gemme da incastonare) e 'visit' (si entra dalla casetta). */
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

  function gemPoly(s, color) {
    return `<polygon points="0,${-s} ${f1(s * 0.85)},${f1(-s * 0.25)} ${f1(s * 0.55)},${s} ${f1(-s * 0.55)},${s} ${f1(-s * 0.85)},${f1(-s * 0.25)}" fill="${color}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`;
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
#tana-root .wallObj { cursor:pointer; }
`;

  const S = {
    tic() { Sound.tone('sine', 1500, 1500, 0.05, 0.07); },
    clic(f) { Sound.tone('square', 2200, 1700, 0.03, 0.04); Sound.tone('triangle', f, f, 0.45, 0.17, 0.02); },
    softClic() { Sound.tone('square', 2200, 1700, 0.025, 0.03); },
    inhale(d) { Sound.noise(d, 'bandpass', 1100, 0.7, 0.05, d * 0.7); },
    exhale(d) { Sound.tone('sine', 112, 98, d, 0.1); Sound.noise(d * 0.8, 'lowpass', 420, 1, 0.05, 0.15); },
    chord(n) { [n[0], n[2], n[4]].forEach((f, i) => Sound.tone('triangle', f, f, 1.3, 0.08, i * 0.03)); },
    mmm() { Sound.tone('sine', 150, 130, 0.7, 0.12); },
    tup() { Sound.tone('sine', 320, 180, 0.14, 0.2); },
    pop() { Sound.tone('sine', 420, 880, 0.1, 0.14); },
    phrase(n, beat) { n.forEach((f, i) => Sound.tone('triangle', f, f, beat + 0.15, 0.16, i * beat)); },
    hop() { Sound.tone('triangle', 500, 760, 0.12, 0.1); }
  };

  /* ---------------- scaletta delle scene ---------------- */
  /* tempi in secondi dall'ingresso nella tana (il volo sulla mappa è già avvenuto) */
  function plan(kind, made) {
    const P = { breaths: [], objs: [], end: 0, land: [0, 0.4] };
    if (kind === 'first') {
      // 4,0 s sulla mappa + 13,2 s qui = 17,2 s
      P.land = [0, 1.2];
      P.breaths = [[0, 1.2, 3.2], [3.2, 4.4, 6.4], [6.4, 7.6, 9.6], [9.6, 10.8, 13.2]];
      const fills = [];
      for (let j = 0; j < 5; j++) fills.push(4.5 + j * 0.38);
      for (let j = 0; j < 5; j++) fills.push(7.7 + j * 0.38);
      P.objs = [{ o: made[0], fills, gold: [9.6, 11.6], chord: 9.8, appear: -1, hang: [11.8, 13.2], notes: true }];
      P.lookDad = [1.2, 3.2];
      P.end = 13.3;
    } else if (kind === 'normal') {
      P.land = [0, 0.4];
      if (made.length === 1) {
        // 1,4 s sulla mappa + 5,6 s qui = 7 s
        P.breaths = [[0, 1.0, 3.0], [3.0, 4.2, 5.6]];
        P.objs = [{ o: made[0], fills: Array.from({ length: 10 }, (_, j) => 1.1 + j * 0.18), gold: [3.0, 3.5], chord: 3.5, appear: -1, hang: [4.2, 5.4], notes: true }];
        P.end = 5.6;
      } else {
        // 1,4 s + 6,5 s = 7,9 s
        P.breaths = [[0, 0.8, 2.6], [2.6, 3.6, 5.4], [5.4, 5.9, 6.3]];
        P.objs = [
          { o: made[0], fills: Array.from({ length: 10 }, (_, j) => 0.85 + j * 0.17), gold: [2.6, 3.0], chord: -1, appear: -1, hang: [3.0, 3.8], notes: true },
          { o: made[1], fills: Array.from({ length: 10 }, (_, j) => 3.65 + j * 0.17), gold: [-1, -1], chord: 5.4, appear: 3.0, hang: [5.5, 6.2], notes: true }];
        P.end = 6.3;
      }
    } else {
      // scena breve: oggetto già d'oro, le gemme entrano veloci, poi si appende
      P.land = [0, 0.2];
      if (made.length === 1) {
        P.breaths = [[0, 0.2, 1.2]];
        P.objs = [{ o: made[0], fills: Array.from({ length: 10 }, (_, j) => 0.25 + j * 0.07), gold: [-1, -1], chord: -1, phrase: 1.0, appear: -1, hang: [1.0, 1.8], notes: false }];
        P.end = 1.8;
      } else {
        P.breaths = [[0, 0.2, 1.4]];
        P.objs = [
          { o: made[0], fills: Array.from({ length: 10 }, (_, j) => 0.2 + j * 0.05), gold: [-1, -1], chord: -1, phrase: -1, appear: -1, hang: [0.7, 1.3], notes: false },
          { o: made[1], fills: Array.from({ length: 10 }, (_, j) => 0.78 + j * 0.05), gold: [-1, -1], chord: -1, phrase: 1.3, appear: 0.7, hang: [1.4, 2.1], notes: false }];
        P.end = 2.2;
      }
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
    const made = opts.made || [];
    state = {
      mode: opts.mode === 'scene' && made.length ? 'scene' : 'visit',
      kind: opts.kind, made, replay: !!opts.replay,
      before: Math.max(0, t.objects.length - made.length),   // gli oggetti nuovi sono già salvati
      t: 0, speed: 1, last: 0, fired: {}, busy: false,
      tapAt: opts.tapAt || performance.now(), visitStart: Date.now(),
      beforePlay: Store.playedToday() === 0, ended: false
    };
    state.plan = state.mode === 'scene' ? plan(opts.kind, made) : null;

    container.innerHTML = `<div id="tana-root">
      <svg class="stage" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid meet">${sceneSVG(t.objects)}</svg>
      <button class="kid-btn corner${state.mode === 'scene' ? ' hide' : ''}" aria-label="Mappa">${ICON_MAP}</button>
    </div>`;
    root = container.querySelector('#tana-root');
    svg = root.querySelector('svg');
    state.els = {
      iris: svg.querySelector('#irisHole'), dad: svg.querySelector('.dadBody'), dadHead: svg.querySelector('.dadHead'),
      dadEyes: svg.querySelector('.dadEyes'), vapor: svg.querySelector('.vapor'), cub: svg.querySelector('.cubHop'),
      cubArm: svg.querySelector('.cubArm'), bowl: svg.querySelector('.bowlGems'), fly: svg.querySelector('.flyLayer'),
      stage: svg.querySelector('.stageObj'), wall: svg.querySelector('.wall')
    };
    root.querySelector('.corner').addEventListener('click', leave);
    svg.addEventListener('pointerdown', onDown);
    if (state.mode === 'scene') buildScene();
    else drawWall(t.objects, t.objects.length, t.objects.length);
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
        <circle cx="36" cy="-57" r="7" fill="#8FD07F"/>
        <g class="cubArm" transform="rotate(0 16 -40)"><path d="M14,-40 C30,-44 40,-46 52,-50" fill="none" stroke="#5FAF5A" stroke-width="9" stroke-linecap="round"/><circle cx="53" cy="-50" r="6" fill="#4C9A48"/></g>
      </g></g></g>
      <g class="flyLayer"></g>
      <rect class="irisCover" width="1200" height="800" fill="#2B2440" mask="url(#irisMask)"/>`;
  }

  /* gli oggetti appesi alla parete (prima della scena: quelli già fatti) */
  function drawWall(objects, count, total) {
    const w = state.els.wall;
    w.innerHTML = objects.slice(0, count).map((o, i) => {
      const p = hookPos(i, total);
      return `<g class="wallObj" data-i="${i}" transform="translate(${f1(p.x)},${f1(p.y)}) scale(${p.s})">
        <line x1="0" y1="-210" x2="0" y2="-176" stroke="#7A5434" stroke-width="${f1(3 / p.s)}"/>
        <circle cx="0" cy="-214" r="${f1(7 / p.s)}" fill="#7A5434"/>
        ${objectSVG(o, {})}</g>`;
    }).join('');
  }

  function buildScene() {
    const P = state.plan, all = Store.tana().objects;
    const total = state.before + state.made.length;
    state.totalBefore = state.before;
    state.totalAfter = total;
    drawWall(all, state.before, state.before);   // si stringono durante il primo inspiro
    // gemme nella ciotola (arrivano dalla porta)
    const E = state.els;
    let bowl = '';
    state.made.forEach((o, k) => o.colors.forEach((c, i) => {
      const n = k * 10 + i, row = Math.floor(n / 5) % 2, col = n % 5;
      const bx = BOWL.x - 40 + col * 20 + (k ? 6 : 0), by = BOWL.y - 12 - row * 14 - k * 4;
      bowl += `<g class="bg" data-k="${k}" data-i="${i}" data-bx="${bx}" data-by="${by}" transform="translate(${DOOR.x},${DOOR.y})">${gemPoly(9, c)}</g>`;
    }));
    E.bowl.innerHTML = bowl;
    state.bowlGems = [...E.bowl.querySelectorAll('.bg')];
    // oggetti sul banco
    E.stage.innerHTML = P.objs.map((po, k) =>
      `<g class="stagePiece" data-k="${k}" transform="translate(${STAGE.x},${STAGE.y})" style="${po.appear >= 0 ? 'display:none' : ''}">
        ${objectSVG(po.o, { filled: 0, gold: po.gold[0] < 0 ? 1 : 0 })}</g>`).join('');
    state.pieces = [...E.stage.querySelectorAll('.stagePiece')];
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
    // a riposo: un respiro lento ogni 4 secondi
    const k = (t % 4) / 4;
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
    raf = requestAnimationFrame(loop);
  }

  function once(key, fn) { if (!state.fired[key]) { state.fired[key] = true; fn(); } }

  function updateScene(t) {
    const P = state.plan, E = state.els;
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
    // gemme: dalla porta alla ciotola
    state.bowlGems.forEach((g, n) => {
      const k = +g.dataset.k, i = +g.dataset.i, po = P.objs[k];
      const ft = po.fills[i], flyDur = Math.min(0.32, (po.fills[1] - po.fills[0]) * 1.6);
      const bx = +g.dataset.bx, by = +g.dataset.by;
      const la = P.land[0] + (n / state.bowlGems.length) * (P.land[1] - P.land[0]) * 0.5;
      const lk = ease(win(t, la, la + (P.land[1] - P.land[0]) * 0.5));
      let x = lerp(DOOR.x, bx, lk), y = lerp(DOOR.y, by, lk) - Math.sin(lk * Math.PI) * 120;
      if (lk > 0 && lk < 1 && i === 0 && k === 0) once('swoosh', () => Sound.noise(0.5, 'bandpass', 2200, 1, 0.05, 0.15));
      // dalla ciotola al castone
      const fk = ease(win(t, ft - flyDur, ft));
      if (fk > 0) {
        const [sx, sy] = slot(i);
        const tx = STAGE.x + sx, ty = STAGE.y + sy;
        x = lerp(bx, tx, fk); y = lerp(by, ty, fk) - Math.sin(fk * Math.PI) * 60;
      }
      g.style.display = t >= ft ? 'none' : '';
      g.setAttribute('transform', `translate(${f1(x)},${f1(y)})`);
      if (t >= ft) once('fill' + k + '-' + i, () => {
        const sl = state.pieces[k].querySelector(`.slot[data-i="${i}"]`);
        sl.style.display = '';
        try { sl.querySelector('.gemIn').animate([{ transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' }); } catch (e) { /* va bene così */ }
        if (po.notes) S.clic(OBJECTS[po.o.type].notes[i % 5]); else S.softClic();
        // il cucciolo allunga la zampa a ogni gemma
        state.armUntil = t + 0.25;
      });
    });
    // zampa del cucciolo
    E.cubArm.setAttribute('transform', `rotate(${t < (state.armUntil || 0) ? -18 : 0} 16 -40)`);
    // il cucciolo guarda il papà (si sporge un poco) mentre aspetta il primo respiro
    const look = P.lookDad && t >= P.lookDad[0] && t < P.lookDad[1] ? Math.sin(win(t, P.lookDad[0], P.lookDad[1]) * Math.PI) : 0;
    // oggetti: compaiono, diventano d'oro, vanno al gancio
    P.objs.forEach((po, k) => {
      const piece = state.pieces[k];
      if (po.appear >= 0 && t >= po.appear) {
        once('appear' + k, () => { piece.style.display = ''; S.pop(); });
        const ak = ease(win(t, po.appear, po.appear + 0.5));
        piece.setAttribute('transform', `translate(${f1(lerp(STAGE.x + 260, STAGE.x, ak))},${STAGE.y}) scale(${f1(lerp(0.4, 1, ak) * 100) / 100})`);
      }
      if (po.gold[0] >= 0) {
        const gk = win(t, po.gold[0], po.gold[1]);
        piece.querySelector('.goldClip').setAttribute('y', f1(190 - gk * 380));
        if (gk > 0.5) piece.querySelectorAll('.ring').forEach(r => r.setAttribute('fill', METALS[po.o.round % METALS.length][1]));
        // le corde (o l'oggetto) vibrano mentre diventa d'oro
        const ex = piece.querySelector('.extra');
        ex.setAttribute('transform', gk > 0 && gk < 1 ? `translate(${f1(Math.sin(t * 60) * 1.5)},0)` : '');
      }
      if (po.chord >= 0 && t >= po.chord) once('chord' + k, () => { S.chord(OBJECTS[po.o.type].notes); later(() => S.mmm(), 300); });
      if (po.phrase >= 0 && t >= po.phrase) once('phrase' + k, () => S.phrase(OBJECTS[po.o.type].notes, 0.1));
      const hk = ease(win(t, po.hang[0], po.hang[1]));
      if (hk > 0) {
        const p = hookPos(state.before + k, state.totalAfter);
        const x = lerp(STAGE.x, p.x, hk), y = lerp(STAGE.y, p.y, hk) - Math.sin(hk * Math.PI) * 80, s = lerp(1, p.s, hk);
        piece.setAttribute('transform', `translate(${f1(x)},${f1(y)}) scale(${s.toFixed(3)})`);
      }
      if (t >= po.hang[1]) once('hung' + k, () => S.tup());
    });
    // il cucciolo alza le zampe quando appende
    const hangAny = P.objs.some(po => t >= po.hang[0] && t < po.hang[1]);
    E.cub.setAttribute('transform', `translate(${f1(look * -10)},${f1(hangAny ? -Math.abs(Math.sin(t * 8)) * 14 : 0)})`);
    if (t >= P.end) endScene();
  }

  const timers = [];
  function later(fn, ms) { timers.push(setTimeout(() => { if (state) fn(); }, ms)); }

  function endScene() {
    if (state.ended) return;
    state.ended = true;
    state.speed = 1;
    Store.tanaSeen();
    // gli oggetti appena fatti passano alla parete
    drawWall(Store.tana().objects, state.totalAfter, state.totalAfter);
    state.els.stage.innerHTML = '';
    state.els.bowl.innerHTML = '';
    state.mode = 'visit';
    state.visitStart = Date.now();
    state.afterScene = true;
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
    const obj = e.target.closest('.wallObj');
    if (obj) { playObject(+obj.dataset.i, obj); return; }
    if (e.target.closest('.dadWrap')) { dadBlink(); return; }
    if (e.target.closest('.cubHop')) { cubHop(); return; }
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
    const piece = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    piece.innerHTML = objectSVG(o, {});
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
      else { piece.remove(); g.style.visibility = ''; state.busy = false; }
    };
    requestAnimationFrame(step);
    // la voce: la frase due volte, le gemme brillano in ordine
    later(() => {
      for (let j = 0; j < 10; j++) {
        Sound.tone('triangle', notes[j % 5], notes[j % 5], 0.3, 0.16, j * beat / 1000);
        later(() => {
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
        beforePlay: state.beforePlay, afterScene: !!state.afterScene });
    }
    unmount();
    onExit();
  }

  function unmount() {
    cancelAnimationFrame(raf);
    timers.forEach(clearTimeout); timers.length = 0;
    state = null;
  }

  window.Tana = {
    mount, unmount, OBJECTS, objectSVG, hookPos,
    _debug: () => state
  };
})();
