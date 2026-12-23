/* =====================================================================
   IL PONTE DI IRIDE
   Funzione allenata: memoria di lavoro visuo-spaziale (tenere in mente una
   strada in ordine e poi rifarla) e inibizione (aspettare la fine della
   dimostrazione prima di partire).

   Iride, la dea gentile dell'arcobaleno, ha nascosto i colori nelle pietre del
   fiume. La sua farfalla mostra su quali pietre saltare; il cucciolo le rifà
   nello stesso ordine, ogni pietra giusta si colora, e all'arrivo i colori si
   alzano in un arcobaleno su cui il cucciolo scivola fino al nido.
   L'errore è piccolo e sempre uguale ("blub", la pietra dondola); la farfalla
   rifà vedere la strada da dove è il cucciolo; al secondo errore lo accompagna.
   Una partita = 3 attraversamenti = 3 gemme. Non si perde mai.

   Livelli (il bambino non li vede), una variabile per livello:
   1  2 pietre, solo in avanti
   2  3 pietre, almeno un passo di lato
   3  3 pietre e una pausa di 3 secondi prima di partire
   4  4 pietre, con la pausa
   5  4 pietre, durante la pausa passa una barchetta o salta un pesce
   6  3 pietre, il ritorno: la farfalla mostra la strada al contrario
   La dimostrazione è sempre a 1,2 s per pietra (1,4 s nel primissimo attraversamento).
   ===================================================================== */
(function () {
  const ID = 'ponte', LAND = 'ponte';
  const NS = 'http://www.w3.org/2000/svg';
  const CROSSINGS = 3;
  const LEVELS = {
    1: { n: 2, side: false, pause: false },
    2: { n: 3, side: true, pause: false },
    3: { n: 3, side: true, pause: true },
    4: { n: 4, side: true, pause: true },
    5: { n: 4, side: true, pause: true, distract: true },
    6: { n: 3, side: true, pause: true, back: true }
  };
  /* le 6 pietre: 3 colonne da 2 (P1..P6) */
  const STONES = [
    { x: 390, y: 300 }, { x: 420, y: 590 },
    { x: 600, y: 210 }, { x: 585, y: 500 },
    { x: 800, y: 340 }, { x: 790, y: 630 }
  ];
  const col = i => Math.floor(i / 2);
  const dist = (a, b) => Math.hypot(STONES[a].x - STONES[b].x, STONES[a].y - STONES[b].y);
  const IMAGES = ['foglia', 'luna', 'conchiglia', 'fiore', 'fungo', 'sole'];
  const PAINT = ['#F5A04A', '#F2CF3E', '#7CC96B', '#5AB4E6'];
  const NOTES = [523, 659, 784, 1047];
  const CUB0 = { x: 200, y: 470 }, NEST = { x: 110, y: 690 }, HEAD = { x: 120, y: 160 };
  const CRYSTAL = { drop: { x: 1030, y: 330 }, star: { x: 1030, y: 610 } }, GOAL = { x: 1010, y: 470 }, ARRIVE = { x: 935, y: 500 };
  const BOW = { cx: 600, cy: 520, rx: 350, ry: 390 };
  const DEMO = { fly: 500, rest: 700 }, DEMO_FIRST = { fly: 600, rest: 800 };
  const TAKEOFF = 600, TO_CRYSTAL = 600, PAUSE = 3000;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const HAND = 'M-10,-40 v60 m0,-30 c0,-10 18,-10 18,0 v20 m0,-14 c0,-10 16,-10 16,0 v16 m0,-10 c0,-8 14,-8 14,0 v24 c0,26 -18,40 -40,40 c-18,0 -26,-10 -34,-24 l-14,-26 c-6,-10 6,-16 14,-8 l10,10 v-48 c0,-12 26,-12 26,0';

  /* ---------------- suoni del ponte ---------------- */
  const S = {
    river() { Sound.noise(2.6, 'lowpass', 420, 0.7, 0.035, 0.6); },
    flutter() { Sound.noise(0.3, 'bandpass', 3200, 2, 0.04, 0.05); },
    tin(k) { const f = NOTES[k % 4]; Sound.tone('sine', f, f, 0.5, 0.08); Sound.tone('sine', f * 2, f * 2, 0.35, 0.02); },
    via() { Sound.tone('triangle', 784, 784, 0.18, 0.12); Sound.tone('triangle', 1047, 1047, 0.3, 0.12, 0.2); },
    plic(k) { Sound.noise(0.06, 'highpass', 2500, 1, 0.08); const f = NOTES[Math.min(k, 3)]; Sound.tone('sine', f, f, 0.3, 0.11, 0.03); },
    blub() { Sound.tone('sine', 150, 300, 0.15, 0.09); },
    tup() { Sound.tone('triangle', 300, 300, 0.1, 0.09); },
    ding() { Sound.tone('sine', 1760, 1760, 0.4, 0.08); Sound.tone('sine', 2637, 2637, 0.3, 0.04, 0.05); },
    sparkle() { [2093, 2637, 3136].forEach((f, i) => Sound.tone('sine', f, f, 0.18, 0.05, i * 0.07)); },
    harp(n) { [523, 587, 659, 784, 880, 1047].slice(0, n).forEach((f, i) => Sound.tone('triangle', f, f, 0.5, 0.08, i * 0.16)); },
    ting() { Sound.tone('sine', 2093, 2093, 0.5, 0.08); },
    mm() { Sound.tone('sine', 200, 240, 0.2, 0.1); Sound.tone('sine', 240, 300, 0.25, 0.1, 0.22); },
    wave() { Sound.noise(0.8, 'bandpass', 900, 1, 0.06, 0.2, 500); }
  };

  /* ---------------- disegni ---------------- */
  function starPoints(cx, cy, r) {
    let p = '';
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.48 : r;
      p += `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)} `;
    }
    return p;
  }
  /* cristallo: goccia azzurra o stella giallo pallido */
  function crystalSVG(kind, s) {
    if (kind === 'star') return `<polygon points="${starPoints(0, 0, s)}" fill="#FFE9A0" stroke="#D9A93A" stroke-width="${Math.max(3, s / 10)}" stroke-linejoin="round"/>
      <circle cx="${-s * 0.2}" cy="${-s * 0.2}" r="${s * 0.14}" fill="#fff" opacity=".7"/>`;
    return `<path d="M0,${-s} C${s * 0.5},${-s * 0.3} ${s * 0.75},${s * 0.05} ${s * 0.75},${s * 0.35} A${s * 0.75},${s * 0.65} 0 0 1 ${-s * 0.75},${s * 0.35} C${-s * 0.75},${s * 0.05} ${-s * 0.5},${-s * 0.3} 0,${-s} Z"
      fill="#9FDCF5" stroke="#3E9CC8" stroke-width="${Math.max(3, s / 10)}" stroke-linejoin="round"/>
      <ellipse cx="${-s * 0.25}" cy="${s * 0.15}" rx="${s * 0.12}" ry="${s * 0.22}" fill="#fff" opacity=".7"/>`;
  }
  /* le immagini delle pietre, circa 70 px */
  const PIC = {
    foglia: `<path d="M-30,24 C-34,-14 -4,-34 30,-30 C34,4 10,32 -30,24 Z" fill="#6DBE55" stroke="#2F6B2A" stroke-width="4" stroke-linejoin="round"/>
      <path d="M-26,20 C-6,4 10,-10 26,-26" fill="none" stroke="#2F6B2A" stroke-width="3.5" stroke-linecap="round"/>`,
    luna: `<path d="M8,-32 A33,33 0 1 0 8,32 A26,26 0 1 1 8,-32 Z" fill="#E6EEFF" stroke="#5A6E9A" stroke-width="4" stroke-linejoin="round"/>`,
    conchiglia: `<path d="M0,28 L-32,-6 C-26,-30 26,-30 32,-6 Z" fill="#F7B8C8" stroke="#B0506A" stroke-width="4" stroke-linejoin="round"/>
      <g stroke="#B0506A" stroke-width="3" stroke-linecap="round"><path d="M0,28 L-17,-22"/><path d="M0,28 L-5,-26"/><path d="M0,28 L7,-26"/><path d="M0,28 L18,-22"/></g>
      <rect x="-9" y="24" width="18" height="9" rx="3" fill="#F7B8C8" stroke="#B0506A" stroke-width="3"/>`,
    fiore: `<g fill="#B88BE0" stroke="#6B3E96" stroke-width="3">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-17" rx="11" ry="16" transform="rotate(${a})"/>`).join('')}</g>
      <circle r="10" fill="#F6D04D" stroke="#B08A1E" stroke-width="3"/>`,
    fungo: `<rect x="-10" y="0" width="20" height="28" rx="7" fill="#F4E6CC" stroke="#8A6A44" stroke-width="3.5"/>
      <path d="M-34,4 C-34,-30 34,-30 34,4 Z" fill="#B8693A" stroke="#6E3A1C" stroke-width="4" stroke-linejoin="round"/>
      <g fill="#fff"><circle cx="-16" cy="-10" r="5"/><circle cx="4" cy="-18" r="5"/><circle cx="18" cy="-6" r="4.5"/></g>`,
    sole: `<g stroke="#E08A1E" stroke-width="5" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M0,-22 V-34" transform="rotate(${a})"/>`).join('')}</g>
      <circle r="18" fill="#F7C33C" stroke="#E08A1E" stroke-width="4"/>`
  };
  function stoneSVG(i) {
    const s = STONES[i];
    return `<g class="stone" data-i="${i}" transform="translate(${s.x},${s.y})"><g class="wob">
      <ellipse class="halo" rx="94" ry="72" fill="#FFF6D8" opacity="0"/>
      <ellipse cx="0" cy="10" rx="78" ry="56" fill="#5F93B5" opacity=".45"/>
      <ellipse class="body" rx="75" ry="55" fill="#ECE8F0" stroke="#A9A2B4" stroke-width="5"/>
      <ellipse class="paint" rx="75" ry="55" fill="#F5A04A" opacity="0"/>
      <path d="M-58,-26 q14,-16 34,-12 q-8,10 -34,12 z" fill="#8DBF6A" opacity=".85"/>
      <g class="pic"></g>
    </g></g>`;
  }
  const CUB = `
    <g id="cubFlip"><g id="cubJump"><g id="cubInner">
      <path d="M-26,-28 C-50,-26 -60,-14 -66,-4 l-8,-10 l2,16 l14,2 C-50,-10 -40,-14 -24,-16 Z" fill="#4C9A48"/>
      <ellipse cx="-12" cy="-6" rx="9" ry="8" fill="#4C9A48"/><ellipse cx="14" cy="-6" rx="9" ry="8" fill="#4C9A48"/>
      <ellipse cx="0" cy="-34" rx="30" ry="26" fill="#5FAF5A"/>
      <ellipse cx="6" cy="-28" rx="18" ry="16" fill="#CFE8A8"/>
      <path d="M-14,-52 C-30,-80 -4,-78 -2,-58 Z" fill="#8FD07F"/>
      <g id="cubHead">
        <circle cx="22" cy="-68" r="24" fill="#5FAF5A"/>
        <ellipse cx="42" cy="-61" rx="15" ry="11" fill="#5FAF5A"/>
        <circle cx="50" cy="-64" r="2.5" fill="#2E5E2B"/>
        <path d="M10,-88 l4,-14 l8,12 z" fill="#F2C46D"/><path d="M24,-90 l6,-14 l6,14 z" fill="#F2C46D"/>
        <g class="cubEye"><circle cx="28" cy="-72" r="8" fill="#fff"/><circle cx="31" cy="-72" r="4.5" fill="#2B2440"/><circle cx="32.5" cy="-74" r="1.6" fill="#fff"/></g>
        <path class="cubEyeClosed" d="M21,-71 q7,6 14,0" fill="none" stroke="#2E5E2B" stroke-width="3" stroke-linecap="round"/>
        <path class="cubMouth" d="M38,-54 q6,4 12,0" fill="none" stroke="#2E5E2B" stroke-width="2.5" stroke-linecap="round"/>
        <ellipse class="cubO" cx="44" cy="-53" rx="4" ry="5" fill="#2E5E2B"/>
      </g>
    </g></g></g>
    <g id="carry" opacity="0" transform="translate(22,-120)"></g>`;
  const BUTTERFLY = `
    <g class="wings"><g class="wl"><ellipse cx="-16" cy="-10" rx="18" ry="14" fill="url(#iWing)" stroke="#7A5CA8" stroke-width="2.5"/>
      <ellipse cx="-12" cy="10" rx="12" ry="10" fill="url(#iWing2)" stroke="#7A5CA8" stroke-width="2.5"/></g>
      <g class="wr"><ellipse cx="16" cy="-10" rx="18" ry="14" fill="url(#iWing)" stroke="#7A5CA8" stroke-width="2.5"/>
      <ellipse cx="12" cy="10" rx="12" ry="10" fill="url(#iWing2)" stroke="#7A5CA8" stroke-width="2.5"/></g></g>
    <ellipse cx="0" cy="0" rx="4.5" ry="17" fill="#3E3352"/>
    <path d="M-2,-16 q-6,-12 -12,-14 M2,-16 q6,-12 12,-14" fill="none" stroke="#3E3352" stroke-width="2.5" stroke-linecap="round"/>`;
  function torchSVG(x, y, i, out) {
    return `<g class="torch${out ? ' out' : ''}" data-i="${i}" transform="translate(${x},${y})">
      <circle class="glowT" r="24" fill="#FFD27A" opacity=".35"/>
      <rect x="-5" y="0" width="10" height="34" rx="3" fill="#7A5434"/>
      <path d="M-11,2 h22 l-4,8 h-14 z" fill="#5A3E26"/>
      <g class="fire"><path d="M0,-26 C10,-14 12,-4 0,2 C-12,-4 -10,-14 0,-26 Z" fill="#F28A3B"/>
      <path d="M0,-16 C5,-9 6,-3 0,1 C-6,-3 -5,-9 0,-16 Z" fill="#FFE08A"/></g>
      <g class="wisp"><circle cx="0" cy="-16" r="7" fill="#BDB6CC"/><circle cx="4" cy="-28" r="5" fill="#BDB6CC"/></g>
    </g>`;
  }

  function sceneSVG(torches) {
    let current = '';
    [360, 470, 640, 720, 850].forEach((x, k) => {
      current += `<path class="cur c${k}" d="M${x},-40 q14,40 0,80 q-14,40 0,80" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".3"/>`;
    });
    return `
<svg class="stage" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid meet" xmlns="${NS}">
  <defs>
    <linearGradient id="iSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE3F7"/><stop offset="1" stop-color="#EAF6FB"/></linearGradient>
    <linearGradient id="iWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8CCBEB"/><stop offset="1" stop-color="#5EAFD9"/></linearGradient>
    <linearGradient id="iWing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7A8B8"/><stop offset=".5" stop-color="#FFD58A"/><stop offset="1" stop-color="#A8E0C8"/></linearGradient>
    <linearGradient id="iWing2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A8C8F0"/><stop offset="1" stop-color="#CDB2F0"/></linearGradient>
    <radialGradient id="iGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF1B8" stop-opacity=".95"/><stop offset="1" stop-color="#FFF1B8" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="800" fill="url(#iSky)"/>
  <circle cx="1080" cy="90" r="40" fill="#FFF3C4" opacity=".8"/>
  <g id="cloud" opacity="0" transform="translate(600,92)"><ellipse cx="-30" cy="6" rx="40" ry="24" fill="#fff"/><ellipse cx="22" cy="0" rx="46" ry="30" fill="#fff"/><ellipse cx="0" cy="-16" rx="30" ry="22" fill="#fff"/>
    <circle cx="-8" cy="0" r="3.5" fill="#6B6478"/><circle cx="14" cy="0" r="3.5" fill="#6B6478"/><path d="M-6,10 q10,8 20,0" fill="none" stroke="#6B6478" stroke-width="3" stroke-linecap="round"/></g>
  <!-- fiume -->
  <path d="M300,250 C320,400 290,600 310,800 L890,800 C910,600 880,400 900,250 Z" fill="url(#iWater)"/>
  <rect x="300" y="250" width="600" height="20" fill="#8CCBEB"/>
  <g id="currents">${current}</g>
  <!-- rive -->
  <path d="M0,240 L300,240 C318,380 288,560 312,800 L0,800 Z" fill="#9CCB74"/>
  <path d="M1200,240 L900,240 C882,380 912,560 888,800 L1200,800 Z" fill="#9CCB74"/>
  <path d="M0,240 L300,240 M900,240 L1200,240" stroke="#7DB05A" stroke-width="6"/>
  <rect x="0" y="232" width="1200" height="12" fill="#B9DB92" opacity=".6"/>
  <g id="wave" opacity="0"><rect x="300" y="-90" width="600" height="90" fill="#fff" opacity=".55" rx="40"/></g>
  <!-- il drago grande, sdraiato sulla riva: la testa è l'aiuto -->
  <g id="bigD">
    <path d="M70,420 C20,500 40,600 120,600" stroke="#B8442C" stroke-width="26" fill="none" stroke-linecap="round"/>
    <ellipse cx="95" cy="330" rx="82" ry="112" fill="#D2553A"/>
    <path d="M40,250 C-10,200 0,300 30,320 Z" fill="#B8442C"/>
    <ellipse cx="122" cy="350" rx="44" ry="78" fill="#F2B880"/>
    <path d="M100,240 C100,215 110,195 115,180" stroke="#D2553A" stroke-width="48" fill="none" stroke-linecap="round"/>
    <g id="dHead">
      <circle id="helpGlow" cx="${HEAD.x}" cy="${HEAD.y}" r="70" fill="url(#iGlow)" opacity=".4"/>
      <circle cx="${HEAD.x}" cy="${HEAD.y}" r="46" fill="#D2553A"/>
      <ellipse cx="${HEAD.x + 44}" cy="${HEAD.y + 16}" rx="36" ry="24" fill="#D2553A"/>
      <circle cx="${HEAD.x + 68}" cy="${HEAD.y + 8}" r="3.5" fill="#5A1E12"/>
      <path d="M${HEAD.x - 16},${HEAD.y - 40} l-6,-28 l18,22 z M${HEAD.x + 4},${HEAD.y - 44} l10,-28 l8,28 z" fill="#F2C46D"/>
      <g class="dEyeOpen"><circle cx="${HEAD.x + 10}" cy="${HEAD.y - 12}" r="10" fill="#fff"/><circle cx="${HEAD.x + 14}" cy="${HEAD.y - 11}" r="5" fill="#2B2440"/></g>
      <path class="dEyeClosed" d="M${HEAD.x + 2},${HEAD.y - 10} q8,7 16,0" fill="none" stroke="#5A1E12" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M${HEAD.x + 40},${HEAD.y + 32} q18,8 34,-4" fill="none" stroke="#5A1E12" stroke-width="4" stroke-linecap="round"/>
    </g>
  </g>
  <!-- nido -->
  <g id="nest" transform="translate(${NEST.x},${NEST.y}) scale(1.2)">
    <circle id="nestLight" cx="0" cy="-20" r="90" fill="url(#iGlow)" opacity="0"/>
    <ellipse cx="0" cy="0" rx="58" ry="16" fill="#8A6A44"/>
    <path d="M-56,-4 q56,-26 112,0" stroke="#6B4A2E" stroke-width="7" fill="none"/>
    <g id="nestGems"></g>
    <path d="M-58,2 q58,22 116,0" stroke="#A88458" stroke-width="7" fill="none"/>
  </g>
  <!-- pietre -->
  <g id="stones">${STONES.map((s, i) => stoneSVG(i)).join('')}</g>
  <!-- arcobaleno della festa -->
  <g id="bow"></g>
  <!-- cristalli da scegliere -->
  <g id="crystals">
    <g class="crystal" data-k="drop" transform="translate(${CRYSTAL.drop.x},${CRYSTAL.drop.y})"><g class="cin"><circle class="cg" r="62" fill="url(#iGlow)" opacity=".6"/>${crystalSVG('drop', 44)}</g></g>
    <g class="crystal" data-k="star" transform="translate(${CRYSTAL.star.x},${CRYSTAL.star.y})"><g class="cin"><circle class="cg" r="62" fill="url(#iGlow)" opacity=".6"/>${crystalSVG('star', 46)}</g></g>
  </g>
  <!-- distrattori del livello 5 -->
  <g id="boat" opacity="0"><path d="M-34,0 L34,0 L22,16 L-22,16 Z" fill="#fff" stroke="#8A9AB0" stroke-width="3" stroke-linejoin="round"/><path d="M0,0 L0,-38 L24,-6 Z" fill="#fff" stroke="#8A9AB0" stroke-width="3" stroke-linejoin="round"/></g>
  <g id="fish" opacity="0"><ellipse rx="26" ry="14" fill="#F2913C" stroke="#B35A1A" stroke-width="3"/><path d="M22,0 L40,-14 L40,14 Z" fill="#F2913C" stroke="#B35A1A" stroke-width="3" stroke-linejoin="round"/><circle cx="-12" cy="-3" r="3" fill="#2B2440"/></g>
  <!-- cucciolo -->
  <g id="cub" transform="translate(${CUB0.x},${CUB0.y}) scale(1.15)" data-pose="idle">${CUB}</g>
  <!-- farfalla di Iride -->
  <g id="bfly" transform="translate(${CUB0.x + 30},${CUB0.y - 150})"><g id="bflyIn" transform="scale(1.45)">${BUTTERFLY}</g></g>
  ${torches}
  <g id="fly"></g>
  <g id="sparks"></g>
  <g id="handHint" opacity="0"><g id="handHintInner"><path d="${HAND}" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/></g></g>
  <rect id="night" width="1200" height="800" fill="#1E2346" opacity="0" pointer-events="none"/>
</svg>`;
  }

  const CSS = `
#g-ponte { position:absolute; inset:0; background:#EAF6FB; overflow:hidden; }
#g-ponte .cur { animation: curDown 6s linear infinite; }
#g-ponte .c1 { animation-delay: -1.3s; } #g-ponte .c2 { animation-delay: -2.6s; } #g-ponte .c3 { animation-delay: -3.9s; } #g-ponte .c4 { animation-delay: -5s; }
@keyframes curDown { from { transform: translateY(240px); opacity: 0; } 15% { opacity: .3; } 85% { opacity: .3; } to { transform: translateY(800px); opacity: 0; } }
#g-ponte .stone .wob { transform-box: fill-box; transform-origin: 50% 50%; }
#g-ponte .stone.wobble .wob { animation: wob .7s ease-in-out 1; }
@keyframes wob { 16% { transform: rotate(-6deg); } 33% { transform: rotate(6deg); } 50% { transform: rotate(-6deg); } 66% { transform: rotate(6deg); } 83% { transform: rotate(-3deg); } }
#g-ponte .stone .body { transition: fill .15s; }
#g-ponte .stone.dark .body { fill: #8E8898; }
#g-ponte .stone .paint { transition: opacity .3s; }
#g-ponte .stone .halo { transition: opacity .2s; }
#g-ponte .stone.shine .paint { animation: shine .5s ease-in-out 2 alternate; }
@keyframes shine { to { opacity: 1; } }
#g-ponte .stone .pic { transition: opacity .3s; }
#g-ponte .stone .pic.hide { opacity: 0; }
#g-ponte .wings .wl, #g-ponte .wings .wr { transform-box: fill-box; }
#g-ponte .wings .wl { transform-origin: 100% 50%; } #g-ponte .wings .wr { transform-origin: 0% 50%; }
#g-ponte #bfly .wl { animation: flapL 1s ease-in-out infinite; } #g-ponte #bfly .wr { animation: flapR 1s ease-in-out infinite; }
#g-ponte #bfly.flying .wl, #g-ponte #bfly.flying .wr { animation-duration: .25s; }
#g-ponte #bfly.drink .wl, #g-ponte #bfly.drink .wr { animation-duration: 2s; }
#g-ponte #bfly.wait .wl, #g-ponte #bfly.wait .wr { animation-duration: 1.4s; }
#g-ponte #bfly.closed .wl, #g-ponte #bfly.closed .wr { animation: none; transform: scaleX(.55); }
@keyframes flapL { 50% { transform: scaleX(.35); } }
@keyframes flapR { 50% { transform: scaleX(.35); } }
#g-ponte #bflyIn { transform-box: fill-box; }
#g-ponte .crystal { cursor: pointer; }
#g-ponte .crystal .cin { transform-box: fill-box; transform-origin: 50% 50%; transition: transform .4s, opacity .4s; }
#g-ponte .crystal.pulse .cin { animation: cPulse .7s ease-in-out 1; }
@keyframes cPulse { 50% { transform: scale(1.08); } }
#g-ponte .crystal.sleep .cin { transform: scale(.7); opacity: .4; }
#g-ponte .crystal.flash .cg { animation: cFlash .5s ease-out 1; }
@keyframes cFlash { 0% { opacity: 1; } 100% { opacity: .6; } }
#g-ponte .crystal.drink .cg { animation: cDrink 3s ease-in-out 1 forwards; }
@keyframes cDrink { from { opacity: .4; } to { opacity: 1; } }
#g-ponte #helpGlow { animation: hg 2.4s ease-in-out infinite alternate; }
@keyframes hg { from { opacity:.15; } to { opacity:.45; } }
#g-ponte #dHead { transform-box: fill-box; transform-origin: 30% 90%; }
#g-ponte #dHead.nod { animation: dnod .5s ease-in-out 2; }
@keyframes dnod { 50% { transform: rotate(-6deg) translateY(-6px); } }
#g-ponte .dEyeClosed { display:none; }
#g-ponte.night .dEyeOpen { display:none; } #g-ponte.night .dEyeClosed { display:inline; }
#g-ponte #handHintInner { animation: handP .8s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 50%; }
@keyframes handP { 50% { transform: scale(1.1); } }
/* cucciolo */
#g-ponte #cubJump, #g-ponte #cubInner, #g-ponte #cubHead { transform-box: fill-box; }
#g-ponte #cubInner { transform-origin: 50% 100%; }
#g-ponte #cubHead { transform-origin: 30% 90%; transition: transform .25s; }
#g-ponte .cubEyeClosed, #g-ponte .cubO { display:none; }
#g-ponte #cub[data-pose="idle"] #cubInner { animation: sway 2.4s ease-in-out infinite; }
@keyframes sway { 50% { transform: rotate(-3deg); } }
#g-ponte #cub[data-pose="sit"] #cubInner { transform: scale(1, .94); }
#g-ponte #cub[data-pose="ready"] #cubInner { animation: wag .25s ease-in-out 4 alternate; }
@keyframes wag { from { transform: rotate(-5deg); } to { transform: rotate(5deg); } }
#g-ponte #cub[data-pose="joy"] #cubJump { animation: jump2 .6s ease-out 2; }
@keyframes jump2 { 40% { transform: translateY(-46px); } }
#g-ponte #cub[data-pose="oh"] .cubO { display:inline; } #g-ponte #cub[data-pose="oh"] .cubMouth { display:none; }
#g-ponte #cub[data-pose="dance"] #cubInner { animation: dance .5s ease-in-out infinite alternate; }
@keyframes dance { from { transform: rotate(-10deg) translateY(0); } to { transform: rotate(10deg) translateY(-10px); } }
#g-ponte #cub[data-pose="sleepy"] .cubEye { display:none; }
#g-ponte #cub[data-pose="sleepy"] .cubEyeClosed { display:inline; }
#g-ponte #cub[data-pose="sleepy"] #cubInner { transform: rotate(6deg) scale(1,.92); }
#g-ponte #cub.yawning .cubO, #g-ponte #cub.yawning .cubEyeClosed { display:inline; }
#g-ponte #cub.yawning .cubEye, #g-ponte #cub.yawning .cubMouth { display:none; }
#g-ponte #cub.yawning .cubO { transform-box: fill-box; transform-origin: 50% 50%; transform: scale(1.3,1.6); }
#g-ponte #cub.yawning #cubJump { animation: cubYawn 1.4s ease-in-out; }
@keyframes cubYawn { 30%, 70% { transform: scale(1.05, 1.1); } }
#g-ponte .nestGem.new { animation: nestIn .5s ease-out; transform-box: fill-box; transform-origin: 50% 50%; }
@keyframes nestIn { from { transform: scale(.2); } to { transform: scale(1); } }
#g-ponte #sparks polygon { transform-box: fill-box; transform-origin: 50% 50%; }
/* torce */
#g-ponte .torch .fire { transform-box: fill-box; transform-origin: 50% 100%; animation: pflick .4s ease-in-out infinite alternate; transition: opacity .9s; }
@keyframes pflick { to { transform: scale(1.06,.92); } }
#g-ponte .torch.out .fire, #g-ponte .torch.out .glowT { opacity:0; }
#g-ponte .torch.last .glowT { transform-box: fill-box; transform-origin: 50% 50%; animation: lastGlow 1.1s ease-in-out infinite alternate; }
@keyframes lastGlow { from { transform: scale(.9); opacity: .3; } to { transform: scale(1.8); opacity: .8; } }
#g-ponte .torch .wisp { opacity:0; }
#g-ponte .torch.going .wisp { animation: pwisp 1.8s ease-out forwards; transform-box: fill-box; }
@keyframes pwisp { 0% { opacity:.9; transform: translateY(0); } 100% { opacity:0; transform: translateY(-40px); } }
/* pulsanti */
#g-ponte .corner { top: calc(16px + env(safe-area-inset-top)); left: calc(16px + env(safe-area-inset-left)); width: 80px; height: 80px; }
#g-ponte .startBox { position:absolute; left:50%; top:46%; transform: translate(-50%,-50%); display:flex; gap: 56px; }
#g-ponte .startBox .kid-btn { position: static; width: 150px; height: 150px; flex-direction: column; }
#g-ponte .startBox .kid-btn svg { width: 110px; height: 110px; }
#g-ponte .startBox .kid-btn.last { box-shadow: 0 0 0 8px #FFE08A, 0 6px 0 rgba(0,0,0,.25); }
#g-ponte .endBtns, #g-ponte .askBox { position:absolute; left:50%; bottom: 12%; transform: translateX(-50%); display:none; gap: 48px; }
#g-ponte .endBtns.show, #g-ponte .askBox.show { display:flex; }
#g-ponte .askBox { bottom: auto; top: 40%; }
#g-ponte .endBtns .kid-btn, #g-ponte .askBox .kid-btn, #g-ponte .bigMap { position: static; width: 120px; height: 120px; }
#g-ponte .endBtns .kid-btn svg, #g-ponte .askBox .kid-btn svg, #g-ponte .bigMap svg { width: 70px; height: 70px; }
#g-ponte .askBox .easy { box-shadow: 0 0 0 8px #FFE08A, 0 6px 0 rgba(0,0,0,.25); animation: easyGlow 1.2s ease-in-out infinite alternate; }
@keyframes easyGlow { to { box-shadow: 0 0 0 14px #FFE08A, 0 6px 0 rgba(0,0,0,.25); } }
#g-ponte .bigWrap { position:absolute; left:50%; bottom: 14%; transform: translateX(-50%); display:none; }
#g-ponte .bigWrap.show { display:block; animation: pfade 1s ease-out; }
@keyframes pfade { from { opacity:0; } to { opacity:1; } }
#g-ponte #night { transition: opacity 3s; }
#g-ponte #bow path { transition: opacity .8s; }
`;

  const ICON_MAP = `<svg viewBox="0 0 64 64"><path d="M8,14 L24,8 L40,14 L56,8 V50 L40,56 L24,50 L8,56 Z" fill="#FFF7E0" stroke="#2B2440" stroke-width="4" stroke-linejoin="round"/><path d="M24,8 V50 M40,14 V56" stroke="#2B2440" stroke-width="4"/><circle cx="47" cy="28" r="5" fill="#D2553A"/></svg>`;
  const ICON_AGAIN = `<svg viewBox="0 0 64 64"><path d="M50,32 A18,18 0 1 1 40,16" fill="none" stroke="#2B2440" stroke-width="7" stroke-linecap="round"/><path d="M34,6 L46,16 L33,24 Z" fill="#2B2440"/></svg>`;
  const ICON_PLAY = `<svg viewBox="0 0 120 120"><path d="M70,30 L104,52 L70,74 Z" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/>
    <g transform="translate(42,76) scale(.42)"><path d="${HAND}" fill="#fff" stroke="#2B2440" stroke-width="10" stroke-linejoin="round"/></g></svg>`;
  const ICON_EASY = `<svg viewBox="0 0 64 64"><g transform="translate(32,34)">${crystalSVG('star', 29)}</g></svg>`;

  /* ===================================================================== */
  let root, svg, els, state, onExit, timers = [], rafs = [];
  const later = (fn, ms) => { const t = setTimeout(() => { if (state) fn(); }, ms); timers.push(t); return t; };
  const store = () => Store.game(ID);
  const now = () => performance.now();
  function tween(dur, fn, done) {
    const t0 = now();
    const step = () => {
      if (!state) return;
      const k = Math.min(1, (now() - t0) / dur);
      fn(k);
      if (k < 1) rafs.push(requestAnimationFrame(step)); else if (done) done();
    };
    rafs.push(requestAnimationFrame(step));
  }
  const ease = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

  /* ---------------- percorsi ---------------- */
  /* tutti i percorsi validi di n pietre: mai verso una colonna più indietro, ogni pietra una volta,
     salti al massimo di 430; con side: almeno un passo di lato (con 4 pietre al massimo due) */
  function allPaths(n, side) {
    const out = [];
    const go = (p) => {
      if (p.length === n) {
        const sides = p.slice(1).filter((s, k) => col(s) === col(p[k])).length;
        if (side ? (sides >= 1 && (n < 4 || sides <= 2)) : sides === 0) out.push(p.slice());
        return;
      }
      for (let j = 0; j < 6; j++) {
        if (p.includes(j)) continue;
        if (p.length) {
          const last = p[p.length - 1];
          if (col(j) < col(last) || dist(last, j) > 430) continue;
          if (col(j) === col(last) && p.length >= 2 && col(p[p.length - 2]) === col(last)) continue;
        }
        p.push(j); go(p); p.pop();
      }
    };
    go([]);
    return out;
  }
  /* controllo indipendente da allPaths: il percorso si può fare? (mai una situazione impossibile) */
  function pathOk(p, n, side) {
    if (!Array.isArray(p) || p.length !== n || new Set(p).size !== n) return false;
    if (!p.every(j => Number.isInteger(j) && j >= 0 && j < STONES.length)) return false;
    let sides = 0;
    for (let k = 1; k < n; k++) {
      const a = p[k - 1], b = p[k];
      if (col(b) < col(a) || dist(a, b) > 430) return false;
      if (col(b) === col(a)) {
        sides++;
        if (k >= 2 && col(p[k - 2]) === col(a)) return false;
      }
    }
    return side ? (sides >= 1 && (n < 4 || sides <= 2)) : sides === 0;
  }
  const FIRST = [1, 3];   // il primo attraversamento in assoluto, sempre uguale
  const differs = (a, b) => !b || a.length !== b.length || a.filter((x, k) => x !== b[k]).length >= 2;
  function pathFor(level, lastPath) {
    const lv = LEVELS[level] || LEVELS[1];
    let cands = allPaths(lv.n, lv.side).filter(p => pathOk(p, lv.n, lv.side));
    // riserva: se un livello restasse senza percorsi (pietre o regole cambiate), quelli del livello 1
    if (!cands.length) cands = allPaths(LEVELS[1].n, LEVELS[1].side).filter(p => pathOk(p, LEVELS[1].n, LEVELS[1].side));
    if (!cands.length) return FIRST.slice();
    const ok = cands.filter(p => differs(p, lastPath));
    if (ok.length) cands = ok;
    return pick(cands);
  }
  const newPath = () => pathFor(state.level, state.lastPath);
  /* per la prova automatica: per ogni livello quanti percorsi ci sono e quanti non vanno */
  function checkLevels() {
    const out = {};
    Object.entries(LEVELS).forEach(([k, lv]) => {
      const all = allPaths(lv.n, lv.side);
      out[k] = { paths: all.length, bad: all.filter(p => !pathOk(p, lv.n, lv.side)).length };
    });
    out.first = pathOk(FIRST, LEVELS[1].n, LEVELS[1].side);
    return out;
  }

  /* ---------------- montaggio ---------------- */
  function mount(container, ctx) {
    onExit = ctx.exit;
    const g = store();
    if (!document.getElementById('css-ponte')) {
      const st = document.createElement('style'); st.id = 'css-ponte'; st.textContent = CSS; document.head.appendChild(st);
    }
    const ds = Games.day(LAND);
    if (!ds.asleep && g.level < Object.keys(LEVELS).length && Store.takeRise(ID)) rise(g);   // salita rimasta in sospeso ieri
    let torches = '';
    if (ds.limit > 0) {
      const w = 56, x0 = 880 - (ds.limit - 1) * w / 2;
      for (let i = 0; i < ds.limit; i++) torches += torchSVG(x0 + i * w, 44, i, i < ds.done);
    }
    container.innerHTML = `<div id="g-ponte">${sceneSVG(torches)}
      <button class="kid-btn corner" aria-label="Mappa">${ICON_MAP}</button>
      <div class="startBox"><button class="kid-btn start last" aria-label="Gioca">${ICON_PLAY}</button></div>
      <div class="askBox"><button class="kid-btn easy" aria-label="Ancora una">${ICON_EASY}</button><button class="kid-btn askMap" aria-label="Mappa">${ICON_MAP}</button></div>
      <div class="endBtns"><button class="kid-btn again" aria-label="Ancora">${ICON_AGAIN}</button><button class="kid-btn home" aria-label="Mappa">${ICON_MAP}</button></div>
      <div class="bigWrap"><button class="kid-btn bigMap" aria-label="Mappa">${ICON_MAP}</button></div>
    </div>`;
    root = container.querySelector('#g-ponte');
    svg = root.querySelector('svg');
    const q = s => svg.querySelector(s);
    els = {
      cub: q('#cub'), cubFlip: q('#cubFlip'), cubHead: q('#cubHead'), carry: q('#carry'), bfly: q('#bfly'),
      stones: [...svg.querySelectorAll('.stone')], crystals: { drop: q('.crystal[data-k="drop"]'), star: q('.crystal[data-k="star"]') },
      bow: q('#bow'), cloud: q('#cloud'), wave: q('#wave'), boat: q('#boat'), fish: q('#fish'), dHead: q('#dHead'),
      nestGems: q('#nestGems'), nestLight: q('#nestLight'), fly: q('#fly'), sparks: q('#sparks'), hand: q('#handHint'), night: q('#night'),
      startBox: root.querySelector('.startBox'), askBox: root.querySelector('.askBox'), endBtns: root.querySelector('.endBtns'), bigWrap: root.querySelector('.bigWrap')
    };
    const lastKind = Games.lastGame(LAND);
    if (lastKind === 'day') { const t = svg.querySelector(`.torch[data-i="${ds.done}"]`); if (t) t.classList.add('last'); }
    const first = !g.firstDone && !Store.skipIntro();
    state = {
      phase: ds.asleep ? 'night' : 'ready', level: g.level in LEVELS ? +g.level : 1, first, lastKind,
      crossing: 0, gems: 0, nestKinds: [], lastPath: g.lastPath || null,
      cub: { x: CUB0.x, y: CUB0.y }, bf: { x: CUB0.x + 30, y: CUB0.y - 150 },
      path: [], pos: -1, errors: 0, accompany: false, choice: null, easyOffered: false, easyFinal: false,
      lock: true, goAt: 0, lastStepAt: 0, distract: null,
      m: { crossings: [], demoTaps: 0, distractorTaps: 0, exitAfterFail: false, easyAccepted: false },
      rec: null, startedAt: Date.now(), logged: false
    };
    shuffleImages(true);
    setBfly(state.bf.x, state.bf.y);
    setPose('sit');

    root.querySelector('.corner').addEventListener('click', () => leave());
    els.endBtns.querySelector('.home').addEventListener('click', () => leave());
    root.querySelector('.bigMap').addEventListener('click', () => leave());
    els.endBtns.querySelector('.again').addEventListener('click', () => { Sound.tap(); const c = ctx; unmount(); mount(container, c); startGame(); });
    root.querySelector('.start').addEventListener('click', () => { Sound.unlock(); startGame(); });
    root.querySelector('.easy').addEventListener('click', () => acceptEasy());
    root.querySelector('.askMap').addEventListener('click', () => { Sound.tap(); state.m.exitAfterFail = true; exitNow(); });
    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('contextmenu', e => e.preventDefault());
    drawNest(0);
    if (ds.asleep) showAsleep(ds.night);
  }

  /* ---------------- disegno dinamico ---------------- */
  function setPose(p) { els.cub.setAttribute('data-pose', p); }
  function placeCub(x, y) { state.cub = { x, y }; els.cub.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(1.15)`); }
  function setBfly(x, y) { state.bf = { x, y }; els.bfly.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`); }
  function bflyMode(m) { els.bfly.classList.remove('flying', 'drink', 'wait', 'closed'); if (m) els.bfly.classList.add(m); }
  const standAt = i => ({ x: STONES[i].x - 10, y: STONES[i].y + 22 });
  const cubPos = () => (state.pos < 0 ? { x: CUB0.x, y: CUB0.y } : standAt(state.path[state.pos]));
  const headOf = p => ({ x: p.x + 30, y: p.y - 160 });
  function lookAt(x, y) {
    const dx = x - state.cub.x, dy = y - (state.cub.y - 80);
    const a = clamp(Math.atan2(dy, Math.abs(dx) + 1) * 180 / Math.PI * 0.5, -22, 22);
    els.cubHead.style.transform = `rotate(${a.toFixed(1)}deg)`;
  }
  function stopLook() { els.cubHead.style.transform = ''; }
  function drawNest(n) {
    let s = '';
    [-32, 0, 32].forEach((x, i) => {
      s += `<g transform="translate(${x},-14)">` + (i < n
        ? `<g class="nestGem${i === n - 1 ? ' new' : ''}">${crystalSVG(state ? state.nestKinds[i] || 'drop' : 'drop', 14)}</g>`
        : `<polygon points="0,-14 12,-4 8,14 -8,14 -12,-4" fill="none" stroke="#C9A97A" stroke-width="3" stroke-dasharray="5 5" stroke-linejoin="round"/>`) + '</g>';
    });
    els.nestGems.innerHTML = s;
    els.nestLight.setAttribute('opacity', n / CROSSINGS);
  }
  function sparks(x, y, n) {
    for (let i = 0; i < (n || 7); i++) {
      const p = document.createElementNS(NS, 'polygon');
      const a = i / (n || 7) * Math.PI * 2, r = 50 + Math.random() * 30;
      p.setAttribute('points', starPoints(0, 0, 8));
      p.setAttribute('fill', ['#FFE08A', '#F7A8B8', '#A8E0C8', '#A8C8F0'][i % 4]);
      p.setAttribute('transform', `translate(${x},${y})`);
      els.sparks.appendChild(p);
      tween(700, k => p.setAttribute('transform', `translate(${(x + Math.cos(a) * r * k).toFixed(1)},${(y + Math.sin(a) * r * k).toFixed(1)}) scale(${(1 - k * 0.7).toFixed(2)})`), () => p.remove());
    }
  }
  /* immagini nuove sulle pietre: nessuna pietra tiene la sua */
  function shuffleImages(firstTime) {
    let imgs;
    for (let t = 0; t < 50; t++) {
      imgs = IMAGES.slice().sort(() => Math.random() - 0.5);
      if (firstTime || !state.images || imgs.every((x, i) => x !== state.images[i])) break;
    }
    state.images = imgs;
    els.stones.forEach((g, i) => { g.querySelector('.pic').innerHTML = PIC[imgs[i]]; });
  }
  function paint(i, k) {
    const p = els.stones[i].querySelector('.paint');
    p.setAttribute('fill', PAINT[k % PAINT.length]);
    p.setAttribute('opacity', 0.85);
  }
  function unpaintAll() { els.stones.forEach(g => g.querySelector('.paint').setAttribute('opacity', 0)); }
  function halo(i, on) { els.stones[i].querySelector('.halo').setAttribute('opacity', on ? 0.95 : 0); }
  function showHand(i) {
    const s = STONES[i];
    els.hand.setAttribute('transform', `translate(${s.x + 30},${s.y + 40}) scale(.9)`);
    els.hand.setAttribute('opacity', 1);
  }
  function hideHand() { els.hand.setAttribute('opacity', 0); }

  /* ---------------- partita ---------------- */
  function startGame() {
    if (!state || state.phase !== 'ready') return;
    els.startBox.style.display = 'none';
    river();
    if (state.lastKind) later(() => {
      els.cub.classList.add('yawning'); Sound.cubYawn();
      later(() => els.cub.classList.remove('yawning'), 1400);
    }, 500);
    later(newCrossing, state.lastKind ? 1500 : 300);
  }
  function river() { if (!state || state.phase === 'night') return; S.river(); later(river, 2400); }

  /* inizio di un attraversamento: onda che rimescola le immagini, poi la scelta del cristallo */
  function newCrossing() {
    state.phase = 'shuffle'; state.lock = true;
    state.pos = -1; state.errors = 0; state.accompany = false;
    state.path = state.first && state.crossing === 0 ? FIRST.slice() : newPath();
    state.backGuide = state.level === 6 && !store().backGuided && !Store.skipIntro();
    state.rec = { path: state.path.slice(), images: [], choice: null, errors: [], fastErr: false, accompanied: false,
      rivedi: 0, rivisto: 0, demoTaps: 0, distractorTaps: 0, firstTouchMs: null, stepMs: [] };
    placeCub(CUB0.x, CUB0.y); setPose('sit'); stopLook();
    setBfly(headOf(state.cub).x, headOf(state.cub).y); bflyMode(null);
    // i cristalli tornano al loro posto
    Object.entries(els.crystals).forEach(([k, el]) => {
      el.classList.remove('sleep'); el.style.display = '';
      el.setAttribute('transform', `translate(${CRYSTAL[k].x},${CRYSTAL[k].y})`);
    });
    S.wave();
    els.wave.setAttribute('opacity', 1);
    tween(800, k => els.wave.setAttribute('transform', `translate(0,${(k * 900).toFixed(0)})`), () => els.wave.setAttribute('opacity', 0));
    els.stones.forEach(g => g.querySelector('.pic').classList.add('hide'));
    later(() => {
      shuffleImages(false);
      state.rec.images = state.path.map(i => state.images[i]);
      els.stones.forEach(g => g.querySelector('.pic').classList.remove('hide'));
    }, 400);
    later(() => {
      if (state.first && state.crossing === 0) { choose('drop', true); return; }
      state.phase = 'choose';
      pulseCrystals();
    }, 850);
  }
  function pulseCrystals() {
    if (!state || state.phase !== 'choose') return;
    const k = state.pulseK = ((state.pulseK || 0) + 1) % 2;
    const el = els.crystals[k ? 'drop' : 'star'];
    el.classList.remove('pulse'); void el.getBBox(); el.classList.add('pulse');
    later(pulseCrystals, 700);
  }
  function choose(kind, auto) {
    state.phase = 'chosen';
    state.choice = kind; state.rec.choice = kind;
    if (!auto) { Sound.unlock(); kind === 'drop' ? S.ding() : S.sparkle(); }
    const el = els.crystals[kind], other = els.crystals[kind === 'drop' ? 'star' : 'drop'];
    other.classList.add('sleep');
    const from = CRYSTAL[kind];
    tween(auto ? 1 : 500, k => {
      const e = ease(k);
      el.setAttribute('transform', `translate(${(from.x + (GOAL.x - from.x) * e).toFixed(1)},${(from.y + (GOAL.y - from.y) * e).toFixed(1)})`);
    }, () => later(() => demo('first'), auto ? 300 : 400));
  }

  /* ---------------- dimostrazione ---------------- */
  /* kind: 'first' (la prima, con la pausa se il livello la prevede), 'again' (rivedi: tutta, senza pausa),
     'rest' (dopo un errore o un aiuto: dal punto del cucciolo) */
  function demo(kind) {
    state.phase = 'demo'; state.lock = true;
    setPose('sit');
    const lv = LEVELS[state.level], back = !!lv.back;
    const T = state.first && state.crossing === 0 ? DEMO_FIRST : DEMO;
    const rest = kind === 'rest' ? state.path.slice(state.pos + 1) : state.path.slice();
    const seq = back ? rest.slice().reverse() : rest;
    const steps = [];
    const me = cubPos(), meHead = headOf(me);
    if (back) {
      // il ritorno: dal cristallo verso il cucciolo, poi dritta sul cristallo
      if (dist2(state.bf, crystalPt()) > 10) steps.push({ to: crystalPt(), dur: TAKEOFF });
      seq.forEach((i, k) => steps.push({ to: onStone(i), dur: T.fly, rest: T.rest, stone: i, note: k }));
      steps.push({ to: state.pos < 0 ? meHead : onStone(state.path[state.pos]), dur: T.fly, rest: T.rest * 0.6 });
      steps.push({ to: crystalPt(), dur: TO_CRYSTAL });
    } else {
      if (kind === 'rest') steps.push({ to: state.pos < 0 ? meHead : onStone(state.path[state.pos]), dur: TAKEOFF, rest: 200 });
      else if (dist2(state.bf, meHead) > 10) steps.push({ to: meHead, dur: TAKEOFF, rest: 200 });
      seq.forEach((i, k) => steps.push({ to: onStone(i), dur: k === 0 && kind !== 'rest' ? TAKEOFF : T.fly, rest: T.rest, stone: i, note: k }));
      steps.push({ to: crystalPt(), dur: TO_CRYSTAL });
    }
    runSteps(steps, () => {
      bflyMode(null); stopLook();
      if (kind === 'first' && lv.pause) pause(); else go();
    });
  }
  const dist2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const onStone = i => ({ x: STONES[i].x + 8, y: STONES[i].y - 36 });
  const crystalPt = () => ({ x: GOAL.x - 10, y: GOAL.y - 58 });
  function runSteps(steps, done) {
    if (!state) return;
    if (!steps.length) { done(); return; }
    const st = steps.shift(), from = { x: state.bf.x, y: state.bf.y };
    bflyMode('flying'); S.flutter();
    tween(st.dur, k => {
      const e = ease(k), lift = Math.sin(Math.PI * k) * 40;
      const x = from.x + (st.to.x - from.x) * e, y = from.y + (st.to.y - from.y) * e - lift;
      setBfly(x, y); lookAt(x, y);
    }, () => {
      if (st.stone !== undefined) { halo(st.stone, true); S.tin(st.note); }
      bflyMode(null);
      later(() => { if (st.stone !== undefined) halo(st.stone, false); runSteps(steps, done); }, st.rest || 0);
    });
  }
  /* la pausa (dal livello 3): la farfalla beve la luce sul cristallo; al livello 5 passa un distrattore */
  function pause() {
    state.phase = 'pause';
    bflyMode('drink');
    const c = els.crystals[state.choice];
    c.classList.remove('drink'); void c.getBBox(); c.classList.add('drink');
    if (LEVELS[state.level].distract) distractor();
    later(() => { c.classList.remove('drink'); go(); }, PAUSE);
  }
  function distractor() {
    if (state.crossing === 1) {
      // il pesce salta tra le colonne
      later(() => {
        els.fish.setAttribute('opacity', 1);
        state.distract = { el: 'fish', x: 0, y: 0 };
        tween(1000, k => {
          const x = 470 + 230 * k, y = 720 - 300 * Math.sin(Math.PI * k);
          state.distract.x = x; state.distract.y = y;
          els.fish.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(-40 + 80 * k).toFixed(0)})`);
        }, () => { els.fish.setAttribute('opacity', 0); state.distract = null; Sound.tone('sine', 300, 200, 0.12, 0.06); });
      }, 900);
    } else {
      els.boat.setAttribute('opacity', 1);
      state.distract = { el: 'boat', x: 690, y: -60 };
      tween(PAUSE, k => {
        const y = -60 + 920 * k, x = 690 + Math.sin(k * 6) * 12;
        state.distract.x = x; state.distract.y = y;
        els.boat.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(Math.sin(k * 9) * 6).toFixed(1)})`);
      }, () => { els.boat.setAttribute('opacity', 0); state.distract = null; });
    }
  }
  /* via: il cristallo lampeggia, due note, il cucciolo si alza e scodinzola */
  function go() {
    bflyMode(state.accompany ? 'wait' : null);
    const c = els.crystals[state.choice];
    c.classList.remove('flash'); void c.getBBox(); c.classList.add('flash');
    S.via();
    setPose('ready');
    later(() => { if (state.phase === 'go') setPose('idle'); }, 1100);
    state.phase = 'go'; state.lock = false;
    state.goAt = now(); state.lastStepAt = state.goAt;
    if (state.pos < 0 && (state.first && state.crossing === 0 || state.backGuide)) showHand(state.path[0]);
  }

  /* ---------------- tocchi ---------------- */
  function svgPt(e) {
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  function stoneAt(p) {
    for (let i = 0; i < 6; i++) {
      const s = STONES[i], dx = (p.x - s.x) / 95, dy = (p.y - s.y) / 75;
      if (dx * dx + dy * dy <= 1) return i;
    }
    return -1;
  }
  function onDown(e) {
    if (!state) return;
    Sound.unlock();
    const p = svgPt(e);
    // distrattore: toccarlo non fa niente, si conta
    if (state.distract && Math.hypot(p.x - state.distract.x, p.y - state.distract.y) < 60) { state.rec.distractorTaps++; state.m.distractorTaps++; return; }
    if (state.phase === 'choose') {
      const k = Object.keys(CRYSTAL).find(k => Math.hypot(p.x - CRYSTAL[k].x, p.y - CRYSTAL[k].y) < 80);
      if (k) choose(k);
      return;
    }
    const st = stoneAt(p);
    if (['demo', 'pause', 'shuffle', 'chosen'].includes(state.phase)) {
      if (st >= 0 && state.phase !== 'shuffle') { state.rec.demoTaps++; state.m.demoTaps++; }
      return;
    }
    // aiuto: la testa del drago
    if (Math.abs(p.x - HEAD.x - 20) < 85 && Math.abs(p.y - HEAD.y) < 85) { if (state.phase === 'go' && !state.lock && !state.accompany) askHelp(); return; }
    if (state.phase !== 'go' || state.lock || st < 0) return;
    if (st === (state.pos >= 0 ? state.path[state.pos] : -1) || state.path.slice(0, state.pos + 1).includes(st)) return;   // pietra dove sta, o già fatta: niente
    const expected = state.path[state.pos + 1];
    const t = now();
    if (state.rec.firstTouchMs === null) state.rec.firstTouchMs = Math.round(t - state.goAt);
    if (state.accompany) {
      if (st === expected) { state.rec.stepMs.push(Math.round(t - state.lastStepAt)); state.lastStepAt = t; jump(st, true); }
      else { state.rec.wrongInAccompany = (state.rec.wrongInAccompany || 0) + 1; }
      return;
    }
    if (st === expected) { hideHand(); state.rec.stepMs.push(Math.round(t - state.lastStepAt)); state.lastStepAt = t; jump(st, false); }
    else wrong(st, t);
  }

  /* ---------------- passi ---------------- */
  function jump(i, accompanied) {
    state.lock = true; state.phase = 'jump';
    const from = { x: state.cub.x, y: state.cub.y }, to = standAt(i);
    const dur = accompanied ? 600 : 400, h = 60;
    setPose('idle');
    if (accompanied) S.tup();
    tween(dur, k => placeCub(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k - h * Math.sin(Math.PI * k)), () => {
      state.pos++;
      paint(i, state.pos);
      if (!accompanied) S.plic(state.pos);
      if (state.pos >= state.path.length - 1) { later(arrive, accompanied ? 500 : 250); return; }
      state.phase = 'go';
      if (state.pendingLeave) { state.pendingLeave = false; state.lock = false; leave(); return; }
      if (accompanied) later(() => { state.lock = false; accompanyNext(); }, 400);
      else state.lock = false;
    });
  }
  function wrong(i, t) {
    state.lock = true; state.phase = 'error';
    hideHand();
    const n = state.path.length, k = state.pos + 1;
    state.errors++;
    state.rec.errors.push({ step: k, pos: k === 0 ? 'inizio' : k === n - 1 ? 'fine' : 'metà' });
    if (k === 0 && t - state.goAt < 1000) state.rec.fastErr = true;
    const g = els.stones[i];
    g.classList.add('dark'); S.blub();
    later(() => g.classList.remove('dark'), 150);
    g.classList.remove('wobble'); void g.getBBox(); g.classList.add('wobble');
    setPose('oh');
    later(() => {
      g.classList.remove('wobble');
      setPose('idle');
      if (state.errors >= 2) { state.accompany = true; state.rec.accompanied = true; state.phase = 'go'; state.lock = false; accompanyNext(); }
      else if (state.pendingLeave) { state.pendingLeave = false; state.phase = 'go'; leave(); }
      else demo('rest');
    }, 900);
  }
  /* accompagnamento: la farfalla si posa sulla pietra successiva e aspetta */
  function accompanyNext() {
    const i = state.path[state.pos + 1];
    state.lock = true;
    runSteps([{ to: onStone(i), dur: 600 }], () => { bflyMode('wait'); state.lock = false; state.phase = 'go'; });
  }
  /* aiuto chiesto: prima del primo passo "rivedi" tutta la strada; dopo, "rivisto" dal punto del cucciolo */
  function askHelp() {
    els.dHead.classList.remove('nod'); void els.dHead.getBBox(); els.dHead.classList.add('nod');
    S.mm();
    hideHand();
    if (state.pos < 0) { state.rec.rivedi++; demo('again'); }
    else { state.rec.rivisto++; demo('rest'); }
  }

  /* ---------------- arrivo e festa ---------------- */
  function arrive() {
    state.phase = 'arrive'; state.lock = true;
    bflyMode(null);
    runSteps([{ to: crystalPt(), dur: 400 }], () => {});
    const from = { x: state.cub.x, y: state.cub.y };
    tween(500, k => placeCub(from.x + (ARRIVE.x - from.x) * k, from.y + (ARRIVE.y - from.y) * k - 50 * Math.sin(Math.PI * k)), () => {
      // prende il cristallo: la gemma è già nel forziere
      const c = els.crystals[state.choice];
      c.style.display = 'none';
      els.carry.innerHTML = crystalSVG(state.choice, 22);
      els.carry.setAttribute('opacity', 1);
      Store.addGems(1);
      state.gems++;
      state.nestKinds.push(state.choice);
      Sound.gem();
      setPose('joy');
      sparks(ARRIVE.x + 20, ARRIVE.y - 120);
      state.m.crossings.push(closeRec());
      if (state.first && state.crossing === 0) { const g = store(); g.firstDone = true; Store.save(); }
      if (state.backGuide) { const g = store(); g.backGuided = true; Store.save(); }
      state.lastPath = state.path.slice();
      const g = store(); g.lastPath = state.lastPath; Store.save();
      later(festa, 700);
    });
  }
  function closeRec() {
    const r = state.rec;
    r.kind = r.accompanied ? 'accompagnato' : r.errors.length ? 'errore' : r.rivisto ? 'rivisto' : 'pulito';
    return r;
  }
  function bandSet(n) {
    const all = [['#F08A7A', 'corallo'], ['#F5A04A'], ['#F2CF3E'], ['#7CC96B'], ['#5AB4E6'], ['#9B7BD8']];
    if (n === 3) return { cols: [all[1], all[2], all[3]], w: 12 };
    if (n === 5) return { cols: all.slice(1), w: 16 };
    return { cols: all, w: 20 };
  }
  function festa() {
    state.phase = 'festa';
    const idx = state.gems - 1, n = [3, 5, 6][Math.min(idx, 2)];
    const { cols, w } = bandSet(n);
    // le pietre colorate brillano
    state.path.forEach(i => { const g = els.stones[i]; g.classList.remove('shine'); void g.getBBox(); g.classList.add('shine'); });
    let html = '';
    cols.forEach((c, k) => {
      const rx = BOW.rx - k * w, ry = BOW.ry - k * w;
      html += `<path d="M${BOW.cx - rx},${BOW.cy} A${rx},${ry} 0 0 1 ${BOW.cx + rx},${BOW.cy}" fill="none" stroke="${c[0]}" stroke-width="${w + 1}" stroke-linecap="butt"/>`;
    });
    els.bow.innerHTML = html;
    const paths = [...els.bow.querySelectorAll('path')];
    const lens = paths.map(pp => pp.getTotalLength());
    paths.forEach((pp, k) => { pp.style.strokeDasharray = lens[k]; pp.style.strokeDashoffset = lens[k]; });
    S.harp(n);
    tween(1200, k => paths.forEach((pp, j) => { pp.style.strokeDashoffset = (lens[j] * (1 - ease(k))).toFixed(1); }), () => {
      if (idx === 2) { els.cloud.setAttribute('opacity', 1); }
      // scivolata da destra a sinistra
      els.cubFlip.setAttribute('transform', 'scale(-1,1)');
      setPose('idle');
      Sound.wheee();
      const top = BOW.ry + 6;
      const startPt = { x: state.cub.x, y: state.cub.y };
      tween(300, k => placeCub(startPt.x + (BOW.cx + BOW.rx - 10 - startPt.x) * k, startPt.y + (BOW.cy - 10 - startPt.y) * k), () => {
        tween(1600, k => {
          const th = Math.PI * ease(k);
          placeCub(BOW.cx + (BOW.rx - 10) * Math.cos(th), BOW.cy - top * Math.sin(th) + 4);
        }, () => {
          const a = { x: state.cub.x, y: state.cub.y };
          tween(600, k => placeCub(a.x + (NEST.x + 40 - a.x) * k, a.y + (NEST.y - 20 - a.y) * k - 40 * Math.sin(Math.PI * k)), () => {
            els.cubFlip.removeAttribute('transform');
            els.carry.setAttribute('opacity', 0);
            drawNest(state.gems);
            S.ting();
            later(() => Sound.melody(state.gems === 1 ? 3 : state.gems === 2 ? 5 : 8), 250);
            sparks(NEST.x, NEST.y - 40);
            setPose('joy');
            const last = state.gems >= CROSSINGS || state.easyFinal;
            later(() => afterFesta(last), last ? 1800 : 1300);
          });
        });
      });
    });
  }
  function afterFesta(last) {
    if (last) { finish(); return; }
    // le pietre tornano perla, l'arco sfuma
    unpaintAll();
    els.bow.querySelectorAll('path').forEach(pp => { pp.style.opacity = 0; });
    els.cloud.setAttribute('opacity', 0);
    later(() => { els.bow.innerHTML = ''; }, 800);
    setPose('idle');
    const a = { x: state.cub.x, y: state.cub.y };
    tween(500, k => placeCub(a.x + (CUB0.x - a.x) * k, a.y + (CUB0.y - a.y) * k - 30 * Math.sin(Math.PI * k)), () => {
      state.crossing++;
      if (state.pendingLeave) { state.pendingLeave = false; exitNow(); return; }
      newCrossing();
    });
  }

  /* ---------------- fine partita ---------------- */
  function finish() {
    state.phase = 'end';
    setPose('dance');
    logSession(true);
    Store.countPlayed(LAND);
    const ds = Games.day(LAND);
    // l'arcobaleno resta 2 s e sfuma in 2 s; la farfalla si posa sul naso del cucciolo
    later(() => {
      els.bow.querySelectorAll('path').forEach(pp => { pp.style.transition = 'opacity 2s'; pp.style.opacity = 0; });
      unpaintAll();
      els.cloud.setAttribute('opacity', 0);
      setPose('idle');
      runSteps([{ to: { x: state.cub.x + 62, y: state.cub.y - 96 }, dur: 900 }], () => bflyMode('wait'));
    }, 2000);
    later(() => {
      if (ds.limit > 0) {
        const tq = svg.querySelector(`.torch[data-i="${ds.done - 1}"]`);
        if (tq) { tq.classList.add('going', 'out'); Sound.torchOut(); }
      }
      later(() => {
        if (ds.night) goodnight();
        else if (ds.asleep) { setPose('sleepy'); els.bigWrap.classList.add('show'); }
        else els.endBtns.classList.add('show');
      }, 1400);
    }, 4200);
  }
  /* ultima partita della giornata: notte, la farfalla chiude le ali, il cucciolo si accoccola, ninna nanna */
  function goodnight() {
    state.phase = 'ritual';
    els.night.setAttribute('opacity', 0.45);
    root.classList.add('night');
    runSteps([{ to: onStone(3), dur: 1500 }], () => bflyMode('closed'));
    const a = { x: state.cub.x, y: state.cub.y };
    tween(900, k => placeCub(a.x + (NEST.x + 40 - a.x) * k, a.y + (NEST.y - 16 - a.y) * k), () => setPose('sleepy'));
    Sound.lullaby();
    later(() => els.bigWrap.classList.add('show'), 10000);
  }
  /* il ponte dorme fino a domani */
  function showAsleep(night) {
    els.startBox.style.display = 'none';
    if (night) { els.night.style.transition = 'none'; els.night.setAttribute('opacity', 0.45); root.classList.add('night'); }
    placeCub(NEST.x + 40, NEST.y - 16); setPose('sleepy');
    setBfly(onStone(3).x, onStone(3).y); bflyMode('closed');
    els.bigWrap.classList.add('show');
    Sound.lullaby(true);
  }

  /* ---------------- uscita a metà ---------------- */
  function leave() {
    Sound.tap();
    if (!state) return;
    // durante un salto o un errore si aspetta un momento, poi si decide
    if (['jump', 'error'].includes(state.phase)) { state.pendingLeave = true; return; }
    const midFail = ['go', 'demo', 'pause'].includes(state.phase) && state.errors > 0 && !state.accompany;
    if (midFail && !state.easyOffered) {
      state.easyOffered = true;
      state.prevPhase = state.phase;
      state.phase = 'ask'; state.lock = true;
      // tutto si ferma (dimostrazione, pausa, barchetta) finché non si sceglie
      rafs.forEach(cancelAnimationFrame); rafs = [];
      timers.forEach(clearTimeout); timers = [];
      state.path.forEach(i => halo(i, false));
      els.boat.setAttribute('opacity', 0); els.fish.setAttribute('opacity', 0); state.distract = null;
      stopLook(); bflyMode('wait'); setPose('idle');
      els.askBox.classList.add('show');
      return;
    }
    if (midFail) state.m.exitAfterFail = true;
    exitNow();
  }
  /* "un'ultima facile": la farfalla accompagna fino al cristallo, e la partita finisce */
  function acceptEasy() {
    Sound.tap();
    els.askBox.classList.remove('show');
    state.m.exitAfterFail = true;
    state.m.easyAccepted = true;
    state.easyFinal = true;
    river();
    state.accompany = true; state.rec.accompanied = true; state.rec.easy = true;
    state.phase = 'go'; state.lock = false;
    accompanyNext();
  }
  function exitNow() {
    if (state && ['go', 'jump', 'error', 'demo', 'pause', 'ask', 'chosen', 'choose', 'shuffle', 'arrive', 'festa'].includes(state.phase) && (state.gems > 0 || state.rec)) logSession(false);
    if (state && state.phase === 'end') logSession(true);
    unmount();
    onExit && onExit();
  }

  /* ---------------- livello e misure ---------------- */
  /* Sale dopo 2 partite finite di fila con almeno 2 attraversamenti su 3 puliti (nessun errore, nessun
     accompagnamento, nessun "rivisto"; il "rivedi" prima di partire non toglie il pulito), al massimo
     una volta al giorno. Scende se in una partita 2 attraversamenti su 3 sono accompagnati.
     Le partite lasciate a metà non contano. */
  const rise = g => { g.level++; g.streak = 0; g.lastUp = Store.today(); Store.save(); };
  function adapt(completed) {
    const g = store();
    if (!g.auto || !completed) return;
    const cr = state.m.crossings, clean = cr.filter(c => c.kind === 'pulito').length, acc = cr.filter(c => c.accompanied).length;
    if (acc >= 2) {
      if (g.level > 1) g.level--;
      g.streak = 0;
    } else if (clean >= 2) {
      g.streak = (g.streak || 0) + 1;
      if (g.streak >= 2 && g.level < Object.keys(LEVELS).length && g.lastUp !== Store.today()) {
        if (Store.riseAllowed()) rise(g); else Store.holdRise(ID);   // un livello nuovo al giorno in tutta la mappa
      }
    } else g.streak = 0;
    Store.save();
  }
  function logSession(completed) {
    if (!state || state.logged) return;
    const cr = state.m.crossings.slice();
    if (!completed && state.rec && !cr.includes(state.rec) && (state.rec.errors.length || state.rec.stepMs.length)) cr.push(Object.assign({ unfinished: true }, state.rec, { kind: 'non finito' }));
    if (!completed && !cr.length) return;
    state.logged = true;
    const count = k => cr.filter(c => c.kind === k).length;
    Store.logSession(ID, {
      date: new Date().toISOString(),
      level: state.level,
      completed,
      gems: state.gems,
      seconds: Math.round((Date.now() - state.startedAt) / 1000),
      clean: count('pulito'), revisto: count('rivisto'), withError: count('errore'), accompanied: count('accompagnato'),
      rivedi: cr.reduce((a, c) => a + c.rivedi, 0), rivisto: cr.reduce((a, c) => a + c.rivisto, 0),
      demoTaps: state.m.demoTaps, distractorTaps: state.m.distractorTaps,
      fastErr: cr.filter(c => c.fastErr).length,
      exitAfterFail: state.m.exitAfterFail, easyAccepted: state.m.easyAccepted,
      crossings: cr.map(c => ({ path: c.path, images: c.images, choice: c.choice, kind: c.kind, errors: c.errors, fastErr: c.fastErr,
        rivedi: c.rivedi, rivisto: c.rivisto, demoTaps: c.demoTaps, distractorTaps: c.distractorTaps,
        firstTouchMs: c.firstTouchMs, stepMs: c.stepMs, easy: !!c.easy }))
    });
    adapt(completed);
  }

  function unmount() {
    rafs.forEach(cancelAnimationFrame); rafs = [];
    timers.forEach(clearTimeout); timers = [];
    if (root) root.remove();
    root = svg = els = state = null;
  }

  /* tabella per l'area genitori */
  const KINDS = [
    { k: 'clean', label: 'Puliti', color: '#3E8E5A' },
    { k: 'revisto', label: 'Rivisto', color: '#9CD08A' },
    { k: 'withError', label: 'Con un errore', color: '#E3C36B' },
    { k: 'accompanied', label: 'Accompagnati', color: '#CFC6B4' }
  ];
  function parentsTable(sessions, fmtDate) {
    const bar = s => {
      const tot = KINDS.reduce((a, x) => a + (s[x.k] || 0), 0);
      if (!tot) return '';
      return `<div class="bar">${KINDS.map(x => (s[x.k] ? `<span style="width:${(s[x.k] / tot * 100).toFixed(1)}%;background:${x.color}"></span>` : '')).join('')}</div>`;
    };
    const rows = sessions.map(s => `<tr>
      <td>${fmtDate(s.date)}</td><td>${s.level}</td>
      <td>${s.gems}${s.completed ? '' : ' (uscito)'}${s.easyAccepted ? ' (ultima facile)' : ''}</td>
      <td>${s.clean || 0} / ${s.revisto || 0} / ${s.withError || 0} / ${s.accompanied || 0}</td>
      <td>${bar(s)}</td>
      <td>${s.rivedi || 0} / ${s.rivisto || 0}</td>
      <td>${s.demoTaps || 0}</td>
      <td>${Math.round(s.seconds / 60 * 10) / 10} min</td></tr>`).join('');
    return `<div style="overflow-x:auto"><table>
      <thead><tr><th>Quando</th><th>Liv.</th><th>Gemme</th><th>Attraversamenti: puliti / rivisto / con errore / accompagnati</th><th>Andamento</th><th>Aiuti: rivedi / rivisto</th><th>Tocchi mentre la farfalla mostra</th><th>Durata</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
      <p class="muted" style="margin-top:12px;font-size:14px">
      <b>Pulito</b>: arrivato senza errori e senza chiedere di rivedere a metà strada (chiedere "rivedi" prima di partire va bene).
      <b>Rivisto</b>: senza errori, ma ha chiesto alla testa del drago di rivedere la strada dopo il primo passo. Chiedere aiuto è una strategia, non un errore: non fa mai scendere il livello.
      <b>Con un errore</b>: una pietra sbagliata, poi arrivato da solo dopo che la farfalla gli ha rifatto vedere il resto.
      <b>Accompagnato</b>: al secondo errore la farfalla lo accompagna una pietra alla volta. La gemma è la stessa.
      <b>Andamento</b>: le quattro voci in proporzione: ${KINDS.map(x => `<span class="dot" style="background:${x.color}"></span>${x.label.toLowerCase()}`).join(', ')}. Conta come cambiano nel tempo, mai "quante pietre ricorda".
      <b>Tocchi mentre la farfalla mostra</b>: non fanno niente nel gioco. Se sono tanti, è il "gesto più veloce del pensiero": "Prima si guarda tutto, poi tocca a te."
      Nei dati mandati ci sono anche il percorso, dove cade l'errore (inizio, metà, fine), gli errori al primo passo entro un secondo dal via, i tocchi sulla barchetta e i tempi: i tempi non contano mai per il livello.</p>`;
  }

  Games.register({
    id: ID,
    title: 'Il ponte di Iride',
    skill: 'Tenere a mente una strada (memoria di lavoro)',
    levels: LEVELS,
    mount, unmount, parentsTable,
    _debug: () => state,   // solo per i test automatici
    _paths: allPaths, _pathOk: pathOk, _checkLevels: checkLevels, _pathFor: pathFor,
    guide: [
      'La farfalla di Iride mostra una strada sulle pietre del fiume; il bambino la tiene in mente e la rifà toccando le pietre nello stesso ordine. Allena a ricordare un percorso e ad aspettare la fine prima di partire. Non si perde mai: se sbaglia, la pietra fa "blub" e la farfalla rifà vedere la strada da dove è il cucciolo; dopo il secondo errore lo accompagna una pietra alla volta. La gemma è sempre la stessa.',
      'Prima di ogni attraversamento il bambino sceglie il cristallo da portare a casa: la goccia o la stella. Mentre la farfalla mostra la strada, toccare le pietre non fa niente. La testa del drago grande è l\'aiuto: prima di partire fa rivedere tutta la strada, dopo il primo passo la fa rivedere da dove è il cucciolo.',
      'La prima volta sedetevi accanto a lui e guardate insieme la farfalla. Potete dire a voce le immagini delle pietre ("foglia, luna"). Non toccate le pietre e non indicatele.',
      'Frasi da dire: "Prima si guarda tutto, poi tocca a te." "Hai detto le pietre a voce: è un trucco furbo." "Hai chiesto di rivederla: anche questo è un modo." Dopo un errore: "La farfalla te la rifà vedere. Guardiamola insieme."',
      'Da evitare: "Hai sbagliato", "Che memoria, sei un genio", "Dai, è facile!", "Attento!" prima di ogni tocco, suggerire o indicare la pietra giusta.',
      'Iride, se volete raccontarla: "È la dea gentile dell\'arcobaleno: ha nascosto i colori nelle pietre del fiume, e la sua farfalla sa dove sono." Per capire come funziona: un bicchiere d\'acqua al sole fa un piccolo arcobaleno sul muro, perché la luce dentro l\'acqua si divide in colori.',
      'Se ci sono altri bambini, guardano e fanno il tifo solo se li invita chi sta giocando, e non suggeriscono le pietre. Il numero di partite lo decidete voi prima di cominciare. Se esce subito dopo un errore, il gioco offre una volta "un\'ultima facile" (la farfalla lo accompagna fino al cristallo).',
      'Nella vita di tutti i giorni: "Guardo, lo dico, lo faccio." Per esempio: "Tre cose: calze, maglia, scarpe. Me le ridici?" Nei momenti tranquilli, mai come rimprovero e mai quando siete in ritardo. Il gioco migliora soprattutto i compiti simili: nella vita serve la frase usata fuori dallo schermo (Melby-Lervåg e Hulme, 2013).',
      'Livelli: 1 due pietre; 2 tre pietre, con un passo di lato; 3 tre pietre e una pausa di 3 secondi prima di partire; 4 quattro pietre con la pausa; 5 durante la pausa passa una barchetta o salta un pesce (toccarli non conta); 6 il ritorno: la farfalla mostra la strada al contrario, dall\'altra riva verso il cucciolo. Sale dopo due partite di fila con almeno 2 attraversamenti puliti su 3, al massimo una volta al giorno; scende se in una partita 2 attraversamenti su 3 sono accompagnati.'
    ]
  });
})();
