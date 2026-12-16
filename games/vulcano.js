/* =====================================================================
   IL VULCANO TRANQUILLO: "La chiusa della lava"
   Funzione allenata: flessibilità guidata dal risultato (usare l'esito di un
   tentativo per aggiustare il successivo) e inibizione (fermarsi a guardare).

   Il vulcano è troppo pieno e gorgoglia. Il cucciolo fa scendere una palla di
   lava lungo un canale fino a uno stampo a forma di gemma. La leva decide
   quanto lontano arriva (più alta, più lontano); la maniglia la fa partire.
   L'esito dipende solo dalla leva. Un tiro che non riesce lascia una traccia
   sulla riva e la leva resta dov'era: servono per capire cosa cambiare.
   Dopo 3 tentativi il drago grande aiuta e il quarto riesce.
   Una partita = 3 gemme. Si finisce sempre su una gemma.

   Livelli (il bambino non li vede), una variabile per livello:
   1  stampo enorme, fisso
   2  stampo grande e lontano: dalla partenza si arriva corti, basta alzare la leva
   3  stampo più piccolo
   4  lo stampo cambia posto a ogni gemma
   5  la lava cambia una volta per partita (densa o fluida)
   6  la lava cambia a ogni gemma
   ===================================================================== */
(function () {
  const ID = 'vulcano', LAND = 'vulcano';
  const NS = 'http://www.w3.org/2000/svg';
  const GEMS_PER_GAME = 3;
  const LEVELS = {
    1: { mold: [3, 6] },
    2: { mold: [5, 7] },   // dalla leva su 4 il primo tiro arriva corto: basta alzarla, si impara la direzione
    3: { mold: [5, 6] },
    4: { move: true },
    5: { lava: 'once' },
    6: { lava: 'each' }
  };
  const MOLDS = { A: [2, 3], B: [4, 5], C: [6, 7] };
  const SHIFT = { n: 0, d: -1, f: 1 };                  // densa arriva una tacca meno lontano, fluida una in più
  const LAVA = { n: '#F28C28', d: '#B8441F', f: '#FFC94A' };
  const TIC = [0, 392, 440, 523, 587, 659, 784, 880];
  const START_T = 4;
  const BALL_Y = 664, BALL_R = 26, BANK_Y = 622;
  const CUB_X = 770, NEST_X = 905, ROCK_Y = 470;
  const HELP = { x: 1040, y: 140 }, HORN = { x: 220, y: 690 };
  const LEVER_X = 370, BUCKET_X = 490, HINGE_X = 600;
  const HANDLE_X = 610, HANDLE_Y0 = 250, HANDLE_RUN = 200, HANDLE_FIRE = 170;
  const EDGE_X = 0.07, EDGE_BOTTOM = 0.08;
  const GEM_COLORS = ['#4FB6E8', '#E8508A', '#5FCB7A', '#B07BE8', '#F2B632'];

  const stopX = (s) => (s <= 0 ? 615 : s >= 8 ? 1096 : 600 + 62 * s);
  const knobY = (t) => 740 - 80 * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const HAND = 'M-10,-40 v60 m0,-30 c0,-10 18,-10 18,0 v20 m0,-14 c0,-10 16,-10 16,0 v16 m0,-10 c0,-8 14,-8 14,0 v24 c0,26 -18,40 -40,40 c-18,0 -26,-10 -34,-24 l-14,-26 c-6,-10 6,-16 14,-8 l10,10 v-48 c0,-12 26,-12 26,0';

  /* ---------------- suoni del vulcano ---------------- */
  const S = {
    tic(t, vol) { Sound.noise(0.03, 'bandpass', 1800, 3, (vol || 0.12) * 0.8); Sound.tone('triangle', TIC[t], TIC[t], 0.06, vol || 0.12); },
    note(t) { Sound.tone('triangle', TIC[t], TIC[t], 0.12, 0.05); },
    cric(k) { Sound.tone('square', 300 + k * 60, 300 + k * 60, 0.03, 0.03); },
    clonk() { Sound.tone('triangle', 180, 90, 0.18, 0.2); Sound.noise(0.08, 'lowpass', 600, 1, 0.15); },
    swish() { Sound.noise(0.25, 'bandpass', 900, 1, 0.1, 0.05, 400); },
    gate() { Sound.tone('triangle', 260, 200, 0.12, 0.1); },
    rumble(dur) { Sound.noise(dur, 'lowpass', 220, 2, 0.32, 0.05, 90); },
    glu() { [0, 0.25, 0.5].forEach(w => Sound.tone('sine', 140, 90, 0.18, 0.08, w)); },
    ready() { Sound.tone('sine', 1200, 1500, 0.06, 0.08); },
    tok() { [0, 0.3, 0.6].forEach((w, i) => Sound.tone('sine', 520 - i * 20, 480, 0.08, 0.08 - i * 0.015, w)); },
    oooh() { Sound.tone('sine', 380, 640, 0.7, 0.1); Sound.tone('triangle', 760, 1280, 0.7, 0.03); },
    uh() { Sound.tone('triangle', 330, 440, 0.32, 0.11); },
    tss() { Sound.noise(0.35, 'highpass', 3000, 1, 0.15); },
    iuu() { Sound.tone('sine', 500, 1100, 0.35, 0.12); Sound.tone('sine', 700, 1400, 0.35, 0.1, 0.4); },
    plunk() { Sound.tone('sine', 220, 140, 0.3, 0.22); },
    tlin() { Sound.tone('sine', 1568, 1568, 0.5, 0.12); Sound.tone('sine', 2093, 2093, 0.6, 0.1, 0.08); },
    steam() { Sound.noise(1.0, 'highpass', 2200, 1, 0.12, 0.1); },
    crac() { Sound.noise(0.12, 'bandpass', 2400, 2, 0.25); },
    mmhm() { Sound.tone('sine', 220, 240, 0.18, 0.1); Sound.tone('sine', 260, 300, 0.22, 0.1, 0.22); },
    tump() { Sound.tone('triangle', 140, 100, 0.12, 0.18); },
    blow() { Sound.noise(0.6, 'bandpass', 700, 1, 0.16, 0.08, 400); },
    blob() { Sound.tone('sine', 160, 90, 0.22, 0.14); },
    plic() { Sound.tone('sine', 900, 1500, 0.08, 0.1); Sound.tone('sine', 1100, 1700, 0.08, 0.08, 0.1); },
    horn() { Sound.tone('sawtooth', 392, 392, 0.22, 0.06); Sound.tone('sine', 392, 392, 0.22, 0.1); Sound.tone('sawtooth', 523, 523, 0.36, 0.06, 0.26); Sound.tone('sine', 523, 523, 0.36, 0.1, 0.26); },
    sigh() { Sound.noise(1.3, 'bandpass', 700, 1.5, 0.18, 0.3, 300); Sound.tone('sine', 300, 200, 1.2, 0.05); },
    ting() { Sound.tone('sine', 2093, 2093, 0.25, 0.06); },
    pof() { Sound.noise(0.12, 'lowpass', 900, 1, 0.18); },
    bubble() { const f = 80 + Math.random() * 40; Sound.tone('sine', f, f * 0.7, 0.22, 0.045); },
    oh() { Sound.tone('sine', 420, 560, 0.25, 0.08); }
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
  /* sagoma della gemma: drago (testa di profilo) o stella */
  function shapeSVG(kind, size, fill, stroke, sw) {
    const s = size;
    if (kind === 'star') return `<polygon points="${starPoints(0, 0, s)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    return `<path d="M${-s},${s * 0.45} C${-s},${-s * 0.4} ${-s * 0.45},${-s * 0.85} ${s * 0.05},${-s * 0.75}
      L${-s * 0.15},${-s * 1.15} L${s * 0.25},${-s * 0.72} L${s * 0.35},${-s * 1.05} L${s * 0.5},${-s * 0.6}
      C${s * 0.85},${-s * 0.45} ${s * 1.05},${-s * 0.1} ${s},${s * 0.2} C${s * 0.95},${s * 0.5} ${s * 0.5},${s * 0.55} ${s * 0.2},${s * 0.5}
      L${-s * 0.1},${s} L${-s * 0.4},${s * 0.55} Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  }
  function gemSVG(kind, size, color) {
    return shapeSVG(kind, size, color, '#fff', Math.max(3, size / 9)) +
      `<circle cx="${-size * 0.25}" cy="${-size * 0.2}" r="${size * 0.18}" fill="#fff" opacity=".45"/>`;
  }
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
    let bands = '', notches = '', pebbles = '';
    for (let t = 1; t <= 7; t++) {
      bands += `<rect class="band" data-t="${t}" x="${LEVER_X - 63}" y="${knobY(t) - 38}" width="126" height="76" rx="14" fill="#FFE08A" opacity="0"/>`;
      notches += `<rect x="${LEVER_X - 55}" y="${knobY(t) - 3}" width="110" height="6" rx="3" fill="#5A3E26" opacity=".55"/>`;
      pebbles += `<ellipse cx="${stopX(t)}" cy="730" rx="9" ry="6" fill="#F4EFE6" stroke="#8C7B6E" stroke-width="2"/>`;
    }
    return `
<svg class="stage" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid meet" xmlns="${NS}">
  <defs>
    <linearGradient id="vSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3B58A"/><stop offset=".6" stop-color="#F8DDB6"/><stop offset="1" stop-color="#F4E7C8"/></linearGradient>
    <radialGradient id="vGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFD27A" stop-opacity=".9"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="800" fill="url(#vSky)"/>
  <path d="M380,520 Q560,420 760,500 T1200,470 V800 H380 Z" fill="#E9C9A0" opacity=".7"/>
  <rect x="0" y="596" width="1200" height="204" fill="#B39478"/>
  <rect x="0" y="742" width="1200" height="58" fill="#8C6E58"/>

  <!-- vulcano con la faccia gentile -->
  <g id="volcano">
    <g id="vsmoke" fill="#E9E3F0">
      <circle class="puff p1" cx="150" cy="80" r="20"/><circle class="puff p2" cx="172" cy="70" r="16"/><circle class="puff p3" cx="144" cy="72" r="14"/>
    </g>
    <path d="M-80,790 L100,118 Q160,100 220,118 L400,790 Z" fill="#8E6A55"/>
    <path d="M20,560 Q70,540 100,580 M200,470 Q240,460 260,490" stroke="#7A5846" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M100,118 Q160,100 220,118 L212,142 Q160,126 108,142 Z" fill="#6E5040"/>
    <ellipse id="crater" cx="160" cy="118" rx="54" ry="12" fill="#F28A3B"/>
    <circle id="craterGlow" cx="160" cy="110" r="90" fill="url(#vGlow)" opacity=".7"/>
    <path d="M200,104 L${BUCKET_X + 14},98 L${BUCKET_X + 14},124 L206,130 Z" fill="#6B4A2E"/>
    <path id="overflow" d="M206,114 L${BUCKET_X},110" stroke="#F28A3B" stroke-width="10" fill="none" stroke-linecap="round"/>
    <g id="vface">
      <g class="vEyesOpen">
        <path d="M100,320 q22,-16 44,0" fill="#fff" stroke="#4A3428" stroke-width="5"/><path d="M176,320 q22,-16 44,0" fill="#fff" stroke="#4A3428" stroke-width="5"/>
        <circle cx="125" cy="316" r="6" fill="#2B2440"/><circle cx="201" cy="316" r="6" fill="#2B2440"/>
        <path d="M98,320 h48 M174,320 h48" stroke="#4A3428" stroke-width="6" stroke-linecap="round"/>
      </g>
      <g class="vEyesClosed"><path d="M102,318 q20,14 40,0 M178,318 q20,14 40,0" fill="none" stroke="#4A3428" stroke-width="6" stroke-linecap="round"/></g>
      <ellipse cx="90" cy="360" rx="18" ry="10" fill="#C98A6E" opacity=".7"/><ellipse cx="232" cy="360" rx="18" ry="10" fill="#C98A6E" opacity=".7"/>
      <path class="vMouthFull" d="M146,370 q15,10 30,0" fill="none" stroke="#4A3428" stroke-width="5" stroke-linecap="round"/>
      <path class="vMouthSigh" d="M148,366 a12,10 0 1,0 24,0 a12,10 0 1,0 -24,0" fill="#4A3428"/>
    </g>
  </g>

  <!-- la leva: 7 tacche, la tacca decide quanto si alza la rampa -->
  <g id="leverZone">
    <rect x="${LEVER_X - 71}" y="126" width="142" height="628" rx="20" fill="#6B4A2E"/>
    <rect x="${LEVER_X - 59}" y="138" width="118" height="604" rx="14" fill="#A57A4E"/>
    ${bands}${notches}
  </g>
  <line id="stream" x1="${BUCKET_X}" y1="112" x2="${BUCKET_X}" y2="300" stroke="#F28A3B" stroke-width="10" stroke-linecap="round"/>
  <line id="ramp" x1="${BUCKET_X + 30}" y1="430" x2="${HINGE_X}" y2="690" stroke="#6B4A2E" stroke-width="20" stroke-linecap="round"/>
  <line id="ropeGate" x1="${HANDLE_X}" y1="60" x2="${BUCKET_X + 45}" y2="380" stroke="#C9A97A" stroke-width="4"/>
  <g id="rig">
    <rect id="arm" x="${LEVER_X + 50}" y="418" width="${BUCKET_X - LEVER_X - 80}" height="16" rx="6" fill="#5A3E26"/>
    <g id="bucket">
      <path d="M-46,-62 L46,-62 L38,0 L-38,0 Z" fill="#6E6E78" stroke="#3E3E48" stroke-width="5" stroke-linejoin="round"/>
      <ellipse id="lavaTop" cx="0" cy="-56" rx="40" ry="9" fill="${LAVA.n}"/>
      <g id="lavaBubbles" fill="#FFE08A" opacity=".8"><circle class="bb b1" cx="-16" cy="-57" r="4"/><circle class="bb b2" cx="10" cy="-56" r="3"/><circle class="bb b3" cx="22" cy="-58" r="3.5"/></g>
      <rect id="gate" x="38" y="-46" width="10" height="40" rx="3" fill="#3E3E48"/>
      <g id="twig" opacity="0"><path d="M-30,-120 L-4,-58" stroke="#7A5434" stroke-width="6" stroke-linecap="round"/><circle cx="-4" cy="-58" r="6" fill="${LAVA.n}" class="twigTip"/></g>
    </g>
    <g id="knob"><g id="knobInner">
      <rect class="knobGlow" x="-74" y="-49" width="148" height="98" rx="32" fill="#FFE08A" opacity="0"/>
      <rect x="-60" y="-35" width="120" height="70" rx="22" fill="#F2B632" stroke="#6B4A2E" stroke-width="6"/>
      <circle cx="0" cy="0" r="12" fill="#6B4A2E"/>
    </g></g>
  </g>
  <g id="knobSparks"></g>

  <!-- canale, sassolini e stampo -->
  <rect x="580" y="688" width="550" height="34" rx="10" fill="#6B5A50"/>
  <rect x="580" y="684" width="550" height="10" rx="5" fill="#8A776B"/>
  <g id="moldG"></g>
  ${pebbles}
  <rect x="1110" y="636" width="18" height="60" rx="6" fill="#5A4A44"/>
  <g id="traces"></g>
  <g id="steam" fill="#F4F0F8"></g>

  <!-- trave, corda e maniglia -->
  <rect x="${HANDLE_X - 170}" y="46" width="300" height="26" rx="10" fill="#6B4A2E"/>
  <circle cx="${HANDLE_X}" cy="60" r="16" fill="#3E3E48"/>
  <line id="rope" x1="${HANDLE_X}" y1="60" x2="${HANDLE_X}" y2="237" stroke="#C9A97A" stroke-width="6"/>
  <g id="handle" transform="translate(${HANDLE_X},${HANDLE_Y0})">
    <g id="handleInner">
      <circle class="readyGlow" r="70" fill="url(#vGlow)" opacity="0"/>
      <rect x="-72" y="-14" width="144" height="28" rx="14" fill="#C8693A" stroke="#6B3A1E" stroke-width="5"/>
      <rect x="-8" y="-26" width="16" height="16" rx="4" fill="#6B3A1E"/>
    </g>
  </g>

  <!-- masso, nido e cucciolo -->
  <path d="M660,600 C650,520 700,470 760,466 C830,458 920,462 960,490 C990,520 990,580 980,600 Z" fill="#9C8F86"/>
  <path d="M700,480 q40,-12 80,-6" stroke="#B9AEA6" stroke-width="7" fill="none" stroke-linecap="round"/>
  <g id="nest" transform="translate(${NEST_X},${ROCK_Y}) scale(1.2)">
    <circle id="nestLight" cx="0" cy="-20" r="90" fill="url(#vGlow)" opacity="0"/>
    <ellipse cx="0" cy="0" rx="58" ry="16" fill="#8A6A44"/>
    <path d="M-56,-4 q56,-26 112,0" stroke="#6B4A2E" stroke-width="7" fill="none"/>
    <g id="nestGems"></g>
    <path d="M-58,2 q58,22 116,0" stroke="#A88458" stroke-width="7" fill="none"/>
  </g>
  <g id="cub" transform="translate(${CUB_X},${ROCK_Y})" data-pose="idle">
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
      <g id="scratch"><ellipse cx="-2" cy="-88" rx="9" ry="7" fill="#4C9A48"/></g>
      <g id="idea"><polygon points="${starPoints(20, -122, 10)}" fill="#FFE08A" stroke="#E0A42A" stroke-width="2"/></g>
    </g></g></g>
    <g id="carry" opacity="0" transform="translate(24,-116)"></g>
  </g>

  <!-- il drago grande: la testa è l'aiuto -->
  <g id="bigD">
    <path d="M1180,560 C1230,600 1200,660 1150,650" stroke="#B8442C" stroke-width="30" fill="none" stroke-linecap="round"/>
    <ellipse cx="1110" cy="470" rx="105" ry="138" fill="#D2553A"/>
    <path d="M1150,360 C1220,330 1230,420 1190,470 Z" fill="#B8442C"/>
    <ellipse cx="1078" cy="500" rx="58" ry="95" fill="#F2B880"/>
    <path d="M1050,370 C1030,300 1030,240 1040,190" stroke="#D2553A" stroke-width="56" fill="none" stroke-linecap="round"/>
    <g id="dHead">
      <circle id="helpGlow" cx="1040" cy="140" r="70" fill="url(#vGlow)" opacity=".5"/>
      <circle cx="1040" cy="140" r="50" fill="#D2553A"/>
      <ellipse cx="992" cy="160" rx="38" ry="25" fill="#D2553A"/>
      <circle cx="968" cy="152" r="3.5" fill="#5A1E12"/>
      <path d="M1030,96 l6,-30 l14,26 z M1056,100 l14,-26 l6,30 z" fill="#F2C46D"/>
      <g class="dEyeOpen"><circle cx="1032" cy="126" r="10" fill="#fff"/><circle cx="1028" cy="127" r="5" fill="#2B2440"/></g>
      <path class="dSmile" d="M968,174 q22,12 44,-2" fill="none" stroke="#5A1E12" stroke-width="4" stroke-linecap="round"/>
    </g>
  </g>
  <g id="paw" opacity="0">
    <path id="pawArm" d="M1030,560 Q1000,640 960,650" stroke="#D2553A" stroke-width="30" fill="none" stroke-linecap="round"/>
    <g id="pawHand"><ellipse cx="0" cy="0" rx="30" ry="22" fill="#D2553A"/>
      <path d="M-26,8 l-8,10 M-12,16 l-4,12 M4,18 l0,12" stroke="#F2C46D" stroke-width="5" stroke-linecap="round"/></g>
  </g>
  <g id="gust" opacity="0" fill="#F4F0F8"></g>

  <!-- corno: con la "mano grande" la maniglia la tira l'adulto, il via lo dà il bambino -->
  <g id="horn" transform="translate(${HORN.x},${HORN.y})" opacity="0">
    <circle r="58" fill="#FFF3D6" stroke="#C9A97A" stroke-width="4"/>
    <g id="hornInner"><path d="M-34,14 C-20,-20 10,-30 34,-30 L34,10 C14,8 -8,20 -20,30 Z" fill="#E8B04A" stroke="#7A5434" stroke-width="5" stroke-linejoin="round"/>
    <ellipse cx="34" cy="-10" rx="8" ry="20" fill="#7A5434"/></g>
  </g>

  ${torches}
  <g id="tiles"></g>
  <g id="ball" opacity="0"><circle r="${BALL_R}" fill="${LAVA.n}" stroke="#C25A1E" stroke-width="4"/><circle cx="-8" cy="-8" r="7" fill="#FFE08A" opacity=".7"/></g>
  <g id="fly"></g>
  <g id="sparks"></g>
  <g id="handHint" opacity="0"><g id="handHintInner"><path d="${HAND}" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/></g></g>
  <rect id="night" width="1200" height="800" fill="#1E2346" opacity="0" pointer-events="none"/>
</svg>`;
  }

  const CSS = `
#g-vulcano { position:absolute; inset:0; background:#F4E7C8; overflow:hidden; }
#g-vulcano .puff { transform-box: fill-box; transform-origin: 50% 50%; animation: vpuff 3.2s ease-out infinite; }
#g-vulcano .p2 { animation-delay: 1.1s; } #g-vulcano .p3 { animation-delay: 2.1s; }
@keyframes vpuff { 0% { transform: translate(0,10px) scale(.5); opacity:0; } 30% { opacity:.9; } 100% { transform: translate(14px,-70px) scale(1.4); opacity:0; } }
#g-vulcano.calm .puff { animation-duration: 6s; opacity:.4; }
#g-vulcano #crater, #g-vulcano #craterGlow, #g-vulcano #overflow { transition: fill 2s, opacity 2s, stroke 2s; }
#g-vulcano.calm #crater { fill:#E9A46A; } #g-vulcano.calm #craterGlow { opacity:.25; } #g-vulcano.calm #overflow, #g-vulcano.calm #stream { opacity:0; }
#g-vulcano .vEyesClosed, #g-vulcano .vMouthSigh { display:none; }
#g-vulcano.calm .vEyesOpen, #g-vulcano.calm .vMouthFull { display:none; }
#g-vulcano.calm .vEyesClosed { display:inline; }
#g-vulcano.sigh .vMouthSigh { display:inline; } #g-vulcano.sigh .vMouthFull { display:none; }
#g-vulcano .bb { transform-box: fill-box; transform-origin: 50% 50%; animation: bb 1.4s ease-in-out infinite; }
#g-vulcano .b2 { animation-delay: .5s; } #g-vulcano .b3 { animation-delay: .9s; }
@keyframes bb { 0%,100% { transform: scale(.4); opacity:.2; } 50% { transform: scale(1.2); opacity:.9; } }
#g-vulcano.lava-f .bb { animation-duration: .6s; } #g-vulcano.lava-d .bb { animation-duration: 2.6s; }
#g-vulcano .band { transition: opacity .3s; }
#g-vulcano .band.lit { opacity:.6; animation: bandLit 1.2s ease-in-out infinite alternate; }
@keyframes bandLit { from { opacity:.35; } to { opacity:.75; } }
#g-vulcano #knobInner.wiggle, #g-vulcano #handleInner.wiggle, #g-vulcano #hornInner.wiggle { animation: wig .2s ease-in-out 1; transform-box: fill-box; transform-origin: 50% 50%; }
@keyframes wig { 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
#g-vulcano #handle .readyGlow { transition: opacity .3s; }
#g-vulcano #knob.attn .knobGlow { animation: knobAttn 1s ease-in-out infinite alternate; }
@keyframes knobAttn { from { opacity: .25; } to { opacity: .95; } }
#g-vulcano #handle.ready .readyGlow { opacity:.8; animation: rg 1.2s ease-in-out infinite alternate; }
@keyframes rg { from { opacity:.35; } to { opacity:.85; } }
#g-vulcano #handle.locked #handleInner rect:first-of-type { fill:#9C8F86; }
#g-vulcano #helpGlow { animation: hg 2.4s ease-in-out infinite alternate; }
@keyframes hg { from { opacity:.15; } to { opacity:.5; } }
#g-vulcano #dHead { transform-box: fill-box; transform-origin: 70% 90%; }
#g-vulcano #dHead.nod { animation: nod .5s ease-in-out 2; }
@keyframes nod { 50% { transform: rotate(-6deg); } }
#g-vulcano .dSmile { opacity:0; transition: opacity .6s; } #g-vulcano.calm .dSmile { opacity:1; }
#g-vulcano .moldHalf { transition: opacity .25s; }
#g-vulcano #moldG.shine .moldBody { fill:#F7C65A; transition: fill .3s; }
#g-vulcano .trace .crack { stroke:#FF9A3C; transition: stroke .4s, opacity .4s; }
#g-vulcano .trace.old { opacity:.6; } #g-vulcano .trace.old .crack { stroke:#7A6058; }
#g-vulcano .trace.pulse .ti { animation: tp .5s ease-in-out 3; transform-box: fill-box; transform-origin: 50% 100%; }
@keyframes tp { 50% { transform: scale(1.15); } }
#g-vulcano .trace.crumble .ti { animation: crumble .6s ease-in forwards; transform-box: fill-box; transform-origin: 50% 100%; }
@keyframes crumble { to { transform: scale(1.3, .1); opacity:0; } }
#g-vulcano .tile { cursor:pointer; }
#g-vulcano .tile.pulse rect { animation: tilePulse .5s ease-in-out 2; }
@keyframes tilePulse { 50% { fill:#FFE08A; } }
#g-vulcano #horn.pulse #hornInner { animation: wig .25s ease-in-out 2; transform-box: fill-box; transform-origin: 50% 50%; }
#g-vulcano #horn.armed circle { fill:#FFE08A; }
/* cucciolo */
#g-vulcano #cubJump, #g-vulcano #cubInner, #g-vulcano #cubHead { transform-box: fill-box; }
#g-vulcano #cubInner { transform-origin: 50% 100%; }
#g-vulcano #cubHead { transform-origin: 30% 90%; transition: transform .3s; }
#g-vulcano .cubEyeClosed, #g-vulcano .cubO, #g-vulcano #scratch, #g-vulcano #idea { display:none; }
#g-vulcano #cub[data-pose="idle"] #cubInner { animation: sway 2.4s ease-in-out infinite; }
@keyframes sway { 50% { transform: rotate(-3deg); } }
#g-vulcano #cub[data-pose="watch"] #cubHead { transform: rotate(14deg); }
#g-vulcano #cub[data-pose="joy"] #cubJump { animation: jump2 .6s ease-out 2; }
@keyframes jump2 { 40% { transform: translateY(-46px); } }
#g-vulcano #cub[data-pose="oh"] #cubJump { animation: jump1 .4s ease-out 1; }
#g-vulcano #cub[data-pose="oh"] .cubO, #g-vulcano #cub[data-pose="uh"] .cubO { display:inline; }
#g-vulcano #cub[data-pose="oh"] .cubMouth, #g-vulcano #cub[data-pose="uh"] .cubMouth { display:none; }
@keyframes jump1 { 40% { transform: translateY(-22px); } }
#g-vulcano #cub[data-pose="uh"] #cubHead { transform: rotate(-10deg); }
#g-vulcano #cub[data-pose="uh"] #scratch { display:inline; animation: scr .3s ease-in-out 3; }
#g-vulcano #cub[data-pose="uh"] #idea { display:inline; animation: idea .9s ease-out 1; transform-box: fill-box; transform-origin: 50% 50%; }
@keyframes scr { 50% { transform: translate(4px,-4px); } }
@keyframes idea { 0% { transform: scale(.2); opacity:0; } 50% { transform: scale(1.2); opacity:1; } 100% { transform: scale(1); opacity:1; } }
#g-vulcano #cub[data-pose="walk"] #cubJump { animation: hopw .35s ease-in-out infinite; }
@keyframes hopw { 50% { transform: translateY(-10px); } }
#g-vulcano #cub[data-pose="dance"] #cubInner { animation: dance .5s ease-in-out infinite alternate; }
@keyframes dance { from { transform: rotate(-10deg) translateY(0); } to { transform: rotate(10deg) translateY(-10px); } }
#g-vulcano #cub[data-pose="sleepy"] .cubEye { display:none; }
#g-vulcano #cub[data-pose="sleepy"] .cubEyeClosed { display:inline; }
#g-vulcano #cub[data-pose="sleepy"] #cubInner { transform: rotate(6deg) scale(1,.92); }
#g-vulcano #cub[data-pose="look"] #cubHead { transform: rotate(-18deg); }
#g-vulcano .nestGem.new { animation: nestIn .5s ease-out; transform-box: fill-box; transform-origin: 50% 50%; }
@keyframes nestIn { from { transform: scale(.2); } to { transform: scale(1); } }
#g-vulcano #sparks polygon { transform-box: fill-box; transform-origin: 50% 50%; }
/* torce */
#g-vulcano .torch .fire { transform-box: fill-box; transform-origin: 50% 100%; animation: vflick .4s ease-in-out infinite alternate; transition: opacity .9s; }
@keyframes vflick { to { transform: scale(1.06,.92); } }
#g-vulcano .torch.out .fire, #g-vulcano .torch.out .glowT { opacity:0; }
#g-vulcano .torch.last .glowT { transform-box: fill-box; transform-origin: 50% 50%; animation: lastGlow 1.1s ease-in-out infinite alternate; }
@keyframes lastGlow { from { transform: scale(.9); opacity: .3; } to { transform: scale(1.8); opacity: .8; } }
#g-vulcano #cub.yawning .cubO, #g-vulcano #cub.yawning .cubEyeClosed { display:inline; }
#g-vulcano #cub.yawning .cubEye, #g-vulcano #cub.yawning .cubMouth { display:none; }
#g-vulcano #cub.yawning .cubO { transform-box: fill-box; transform-origin: 50% 50%; transform: scale(1.3,1.6); }
#g-vulcano #cub.yawning #cubJump { animation: cubYawn 1.4s ease-in-out; }
@keyframes cubYawn { 30%, 70% { transform: scale(1.05, 1.1); } }
#g-vulcano .torch .wisp { opacity:0; }
#g-vulcano .torch.going .wisp { animation: vwisp 1.8s ease-out forwards; transform-box: fill-box; }
@keyframes vwisp { 0% { opacity:.9; transform: translateY(0); } 100% { opacity:0; transform: translateY(-40px); } }
/* pulsanti */
#g-vulcano .corner { top: calc(16px + env(safe-area-inset-top)); left: calc(16px + env(safe-area-inset-left)); width: 80px; height: 80px; }
#g-vulcano .startBox { position:absolute; left:50%; top:46%; transform: translate(-50%,-50%); display:flex; gap: 56px; }
#g-vulcano .startBox .kid-btn { position: static; width: 150px; height: 150px; flex-direction: column; }
#g-vulcano .startBox .kid-btn svg { width: 110px; height: 110px; }
#g-vulcano .startBox .kid-btn.last { box-shadow: 0 0 0 8px #FFE08A, 0 6px 0 rgba(0,0,0,.25); }
#g-vulcano .endBtns, #g-vulcano .askBox { position:absolute; left:50%; bottom: 12%; transform: translateX(-50%); display:none; gap: 48px; }
#g-vulcano .endBtns.show, #g-vulcano .askBox.show { display:flex; }
#g-vulcano .askBox { bottom: auto; top: 40%; }
#g-vulcano .endBtns .kid-btn, #g-vulcano .askBox .kid-btn, #g-vulcano .bigMap { position: static; width: 120px; height: 120px; }
#g-vulcano .endBtns .kid-btn svg, #g-vulcano .askBox .kid-btn svg, #g-vulcano .bigMap svg { width: 70px; height: 70px; }
#g-vulcano .askBox .easy { box-shadow: 0 0 0 8px #FFE08A, 0 6px 0 rgba(0,0,0,.25); animation: easyGlow 1.2s ease-in-out infinite alternate; }
@keyframes easyGlow { to { box-shadow: 0 0 0 14px #FFE08A, 0 6px 0 rgba(0,0,0,.25); } }
#g-vulcano .bigWrap { position:absolute; left:50%; bottom: 14%; transform: translateX(-50%); display:none; }
#g-vulcano .bigWrap.show { display:block; animation: vfade 1s ease-out; }
@keyframes vfade { from { opacity:0; } to { opacity:1; } }
#g-vulcano #night { transition: opacity 2s; }
`;

  const ICON_MAP = `<svg viewBox="0 0 64 64"><path d="M8,14 L24,8 L40,14 L56,8 V50 L40,56 L24,50 L8,56 Z" fill="#FFF7E0" stroke="#2B2440" stroke-width="4" stroke-linejoin="round"/><path d="M24,8 V50 M40,14 V56" stroke="#2B2440" stroke-width="4"/><circle cx="47" cy="28" r="5" fill="#D2553A"/></svg>`;
  const ICON_AGAIN = `<svg viewBox="0 0 64 64"><path d="M50,32 A18,18 0 1 1 40,16" fill="none" stroke="#2B2440" stroke-width="7" stroke-linecap="round"/><path d="M34,6 L46,16 L33,24 Z" fill="#2B2440"/></svg>`;
  const handIcon = (scale) => `<svg viewBox="0 0 120 120"><path d="M70,30 L104,52 L70,74 Z" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/>
    <g transform="translate(42,${scale > 1 ? 70 : 76}) scale(${0.42 * scale})"><path d="${HAND}" fill="#fff" stroke="#2B2440" stroke-width="${10 / scale}" stroke-linejoin="round"/></g></svg>`;
  const ICON_EASY = `<svg viewBox="0 0 64 64">${'<g transform="translate(32,34)">' + gemSVG('star', 22, '#F2B632') + '</g>'}</svg>`;

  /* ===================================================================== */
  let root, svg, els, state, onExit, timers = [], drag = null, rafs = [];

  const later = (fn, ms) => { const t = setTimeout(() => { if (state) fn(); }, ms); timers.push(t); return t; };
  const store = () => Store.game(ID);
  const now = () => performance.now();
  /* piccola animazione: fn(k) con k da 0 a 1 */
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

  function mount(container, ctx) {
    onExit = ctx.exit;
    const g = store();
    if (!document.getElementById('css-vulcano')) {
      const st = document.createElement('style'); st.id = 'css-vulcano'; st.textContent = CSS; document.head.appendChild(st);
    }
    const ds = Games.day(LAND);
    let torches = '';
    if (ds.limit > 0) {
      const w = 56, x0 = 900 - (ds.limit - 1) * w / 2;
      for (let i = 0; i < ds.limit; i++) torches += torchSVG(x0 + i * w, 44, i, i < ds.done);
    }
    container.innerHTML = `<div id="g-vulcano">${sceneSVG(torches)}
      <button class="kid-btn corner" aria-label="Mappa">${ICON_MAP}</button>
      <div class="startBox">
        <button class="kid-btn start child${g.puller !== 'adult' ? ' last' : ''}" aria-label="Gioca">${handIcon(1)}</button>
        <button class="kid-btn start adult${g.puller === 'adult' ? ' last' : ''}" aria-label="Gioca insieme">${handIcon(1.5)}</button>
      </div>
      <div class="askBox"><button class="kid-btn easy" aria-label="Ancora una">${ICON_EASY}</button><button class="kid-btn askMap" aria-label="Mappa">${ICON_MAP}</button></div>
      <div class="endBtns"><button class="kid-btn again" aria-label="Ancora">${ICON_AGAIN}</button><button class="kid-btn home" aria-label="Mappa">${ICON_MAP}</button></div>
      <div class="bigWrap"><button class="kid-btn bigMap" aria-label="Mappa">${ICON_MAP}</button></div>
    </div>`;
    root = container.querySelector('#g-vulcano');
    svg = root.querySelector('svg');
    const q = (s) => svg.querySelector(s);
    els = {
      knob: q('#knob'), knobInner: q('#knobInner'), arm: q('#arm'), bucket: q('#bucket'), lavaTop: q('#lavaTop'), gate: q('#gate'), twig: q('#twig'),
      ramp: q('#ramp'), stream: q('#stream'), ropeGate: q('#ropeGate'), rope: q('#rope'), handle: q('#handle'), handleInner: q('#handleInner'),
      moldG: q('#moldG'), traces: q('#traces'), steam: q('#steam'), ball: q('#ball'), fly: q('#fly'), sparks: q('#sparks'),
      cub: q('#cub'), cubFlip: q('#cubFlip'), carry: q('#carry'), nestGems: q('#nestGems'), nestLight: q('#nestLight'),
      dHead: q('#dHead'), paw: q('#paw'), pawHand: q('#pawHand'), pawArm: q('#pawArm'), gust: q('#gust'),
      horn: q('#horn'), hornInner: q('#hornInner'), tiles: q('#tiles'), handHint: q('#handHint'), handHintInner: q('#handHintInner'), night: q('#night'), knobSparks: q('#knobSparks'),
      startBox: root.querySelector('.startBox'), askBox: root.querySelector('.askBox'),
      endBtns: root.querySelector('.endBtns'), bigWrap: root.querySelector('.bigWrap')
    };
    drawNest(0);
    const lastKind = Games.lastGame(LAND);
    // ultima partita di oggi: l'ultima torcia accesa pulsa per tutta la partita
    if (lastKind === 'day') { const t = svg.querySelector(`.torch[data-i="${ds.done}"]`); if (t) t.classList.add('last'); }

    state = {
      mode: ds.asleep ? 'night' : 'ready', level: g.level, first: g.sessions.length === 0, lastKind,
      puller: 'child', hornArmed: false,
      t: START_T, tVis: START_T, leverLocked: true, handleOff: 0, rechargeUntil: 0,
      gemIdx: 0, gems: 0, mold: [3, 6], lava: 'n', prevLava: 'n', moldPos: null,
      shape: 'dragon', shapeChosen: false,
      shots: 0, fails: 0, lastShotT: null, lastOutcome: null, afterFail: false, firstMoveJudged: true,
      lit: [], paw: false, easyOffered: false, easyFinal: false,
      traceAt: 0, firstTouchAt: 0, hint: null,
      m: { perGem: [], adjRight: 0, adjAfterFail: 0, adj: { giusta: 0, sbagliata: 0, ferma: 0, oltre: 0 }, repeats: 0,
        helpAsked: 0, helpAuto: 0, pawGems: 0, lavaFirstOk: 0, lavaFirstTotal: 0, halfPulls: 0,
        pauses: [], exitAfterFail: false, easyAccepted: false },
      startedAt: Date.now(), logged: false
    };
    setLever(START_T, true);
    setHandle(0);
    els.handle.classList.add('locked');

    root.querySelector('.corner').addEventListener('click', () => leave());
    els.endBtns.querySelector('.home').addEventListener('click', () => leave());
    root.querySelector('.bigMap').addEventListener('click', () => leave());
    els.endBtns.querySelector('.again').addEventListener('click', () => {
      Sound.tap(); const c = ctx, who = state.puller; unmount(); mount(container, c); startGame(who);
    });
    root.querySelector('.start.child').addEventListener('click', () => { Sound.unlock(); startGame('child'); });
    root.querySelector('.start.adult').addEventListener('click', () => { Sound.unlock(); startGame('adult'); });
    root.querySelector('.easy').addEventListener('click', () => acceptEasy());
    root.querySelector('.askMap').addEventListener('click', () => { Sound.tap(); state.m.exitAfterFail = true; exitNow(); });

    svg.addEventListener('pointerdown', onDown);
    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerup', onUp);
    svg.addEventListener('pointercancel', onUp);
    svg.addEventListener('contextmenu', e => e.preventDefault());

    if (ds.asleep) showAsleep(ds.night);
  }

  /* ---------------- disegno dinamico ---------------- */
  function setLever(tv, instant) {
    // tv può essere frazionario durante l'animazione
    const y = 740 - 80 * tv;
    els.knob.setAttribute('transform', `translate(${LEVER_X},${y})`);
    els.arm.setAttribute('y', y - 8);
    els.bucket.setAttribute('transform', `translate(${BUCKET_X},${y + 10})`);
    els.ramp.setAttribute('x1', BUCKET_X + 30); els.ramp.setAttribute('y1', y + 14);
    els.stream.setAttribute('y2', y - 52);
    els.ropeGate.setAttribute('x2', BUCKET_X + 45); els.ropeGate.setAttribute('y2', y - 16);
    state.tVis = tv;
  }
  function setHandle(off) {
    state.handleOff = off;
    els.handle.setAttribute('transform', `translate(${HANDLE_X},${HANDLE_Y0 + off})`);
    els.rope.setAttribute('y2', HANDLE_Y0 + off - 13);
  }
  function svgPt(e) {
    const m = svg.getScreenCTM();
    if (!m) return { x: -1, y: -1 };
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const r = p.matrixTransform(m.inverse());
    return { x: r.x, y: r.y };
  }
  function onEdge(e) {
    const w = window.innerWidth, h = window.innerHeight;
    return e.clientX < w * EDGE_X || e.clientX > w * (1 - EDGE_X) || e.clientY > h * (1 - EDGE_BOTTOM);
  }
  const lavaShift = () => SHIFT[state.lava];
  const validT = () => { const a = []; for (let t = 1; t <= 7; t++) { const s = t + lavaShift(); if (s >= state.mold[0] && s <= state.mold[1]) a.push(t); } return a; };
  const moldLR = () => [stopX(state.mold[0]) - 31, stopX(state.mold[1]) + 31];

  function drawMold() {
    const [L, R] = moldLR(), c = (L + R) / 2;
    els.moldG.innerHTML = `
      <rect class="moldBody" x="${L}" y="684" width="${R - L}" height="58" rx="14" fill="#3A2A26"/>
      <rect class="moldHalf near" x="${L}" y="684" width="${(R - L) / 2}" height="58" rx="14" fill="#F7C65A" opacity="0"/>
      <rect class="moldHalf far" x="${c}" y="684" width="${(R - L) / 2}" height="58" rx="14" fill="#F7C65A" opacity="0"/>
      <g transform="translate(${c},716)">${shapeSVG(state.shape, 17, 'none', '#8C6E58', 4)}</g>`;
    els.moldG.classList.remove('shine');
  }
  function drawNest(n) {
    let s = '';
    [-32, 0, 32].forEach((x, i) => {
      s += `<g transform="translate(${x},-12)">` + (i < n
        ? `<g class="nestGem${i === n - 1 ? ' new' : ''}">${gemSVG(state ? (state.nestShapes || [])[i] || 'dragon' : 'dragon', 15, GEM_COLORS[i % GEM_COLORS.length])}</g>`
        : `<polygon points="0,-14 12,-4 8,14 -8,14 -12,-4" fill="none" stroke="#C9A97A" stroke-width="3" stroke-dasharray="5 5" stroke-linejoin="round"/>`) + '</g>';
    });
    els.nestGems.innerHTML = s;
    els.nestLight.setAttribute('opacity', n / GEMS_PER_GAME);
  }
  function setLavaLook() {
    root.classList.remove('lava-n', 'lava-d', 'lava-f');
    root.classList.add('lava-' + state.lava);
    els.lavaTop.setAttribute('fill', LAVA[state.lava]);
    els.ball.querySelector('circle').setAttribute('fill', LAVA[state.lava]);
    els.twig.querySelector('.twigTip').setAttribute('fill', LAVA[state.lava]);
    ['#overflow', '#stream'].forEach(s => svg.querySelector(s).setAttribute('stroke', LAVA[state.lava]));
  }
  function setPose(p) { els.cub.setAttribute('data-pose', p); }
  function placeCub(x) { els.cub.setAttribute('transform', `translate(${x},${ROCK_Y})`); }
  function sparks(x, y, n) {
    for (let i = 0; i < (n || 7); i++) {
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
  function steamPuffs() {
    const [L, R] = moldLR(), c = (L + R) / 2;
    for (let i = 0; i < 3; i++) {
      const p = document.createElementNS(NS, 'circle');
      p.setAttribute('cx', c + (i - 1) * 30); p.setAttribute('cy', 680); p.setAttribute('r', 16);
      els.steam.appendChild(p);
      try { p.animate([{ transform: 'translate(0,0) scale(.5)', opacity: 0.9 }, { transform: 'translate(0,-90px) scale(1.6)', opacity: 0 }],
        { duration: 1200, delay: i * 200, easing: 'ease-out', fill: 'forwards' }); } catch (_) {}
      later(() => p.remove(), 1500);
    }
  }
  function wiggle(el) { el.classList.remove('wiggle'); void el.getBBox(); el.classList.add('wiggle'); later(() => el.classList.remove('wiggle'), 260); }
  function pulse(el, cls) { el.classList.remove(cls || 'pulse'); void el.getBBox(); el.classList.add(cls || 'pulse'); later(() => el.classList.remove(cls || 'pulse'), 1100); }

  /* ---------------- partita ---------------- */
  function startGame(who) {
    if (!state || state.mode !== 'ready') return;
    const g = store();
    state.puller = who; g.puller = who; Store.save();
    els.startBox.style.display = 'none';
    state.mode = 'aim';
    els.horn.setAttribute('opacity', who === 'adult' ? 1 : 0);
    bubbling();
    newGem();
    // ultima partita: il cucciolo sbadiglia una volta, all'inizio
    if (state.lastKind) later(() => {
      els.cub.classList.add('yawning'); Sound.cubYawn();
      later(() => els.cub.classList.remove('yawning'), 1400);
    }, 500);
  }

  /* gorgoglio di fondo, fino a quando il vulcano si calma */
  function bubbling() {
    if (!state || state.calm) return;
    S.bubble();
    later(bubbling, 1300 + Math.random() * 600);
  }

  /* dove va lo stampo e che lava c'è, per la gemma che comincia */
  function planGem() {
    const lv = LEVELS[state.level] || LEVELS[1], i = state.gemIdx;
    state.prevLava = state.lava;
    if (state.easyFinal) return;
    if (lv.mold) { state.mold = lv.mold.slice(); state.lava = 'n'; return; }
    if (lv.move) {
      // prima gemma sempre in A (con la leva su 4 è al peggio un quasi), poi mai lo stesso posto
      const pos = i === 0 ? 'A' : pick(['A', 'B', 'C'].filter(p => p !== state.moldPos));
      state.moldPos = pos; state.mold = MOLDS[pos].slice(); state.lava = 'n'; return;
    }
    state.mold = MOLDS.B.slice();
    const breaks = (lava) => { const s = state.t + SHIFT[lava]; return s < state.mold[0] || s > state.mold[1]; };
    if (lv.lava === 'once') {
      if (i === 0) state.lava = 'n';
      else if (i === 1) { const c = ['d', 'f'].filter(breaks); state.lava = pick(c.length ? c : ['d', 'f']); }
      // gemma 3: resta la lava della gemma 2
    } else {
      // livello 6: diversa dalla precedente, a caso, senza garanzia
      state.lava = pick(['n', 'd', 'f'].filter(l => l !== (i === 0 ? 'n' : state.prevLava)));
    }
  }

  function newGem() {
    state.leverCall = false; els.knob.classList.remove('attn');
    // la maniglia, rimasta giù dopo la gemma, risale da sola
    if (state.handleOff > 0) { const from = state.handleOff; tween(600, k => setHandle(from * (1 - k))); }
    planGem();
    state.shots = 0; state.fails = 0; state.lastShotT = null; state.lastOutcome = null;
    state.afterFail = false; state.firstMoveJudged = true; state.lit = []; litBands();
    state.lavaChanged = state.lava !== state.prevLava;
    state.gemRec = { mold: state.mold.slice(), lava: state.lava, shots: [], shape: null };
    // prima partita in assoluto, prima gemma: niente scelta della forma
    const skipShape = state.first && state.gemIdx === 0;
    state.shape = skipShape ? 'dragon' : state.shape;
    state.shapeChosen = skipShape;
    drawMold();
    setLavaLook();
    state.leverLocked = false;
    let wait = 0;
    if (state.lavaChanged && state.gemIdx > 0) {
      // il cucciolo guarda il secchio: la lava è cambiata. La maniglia aspetta.
      wait = 1500;
      setPose('look');
      els.twig.setAttribute('opacity', 1);
      try { els.twig.animate([{ transform: 'translate(0,-30px)' }, { transform: 'translate(0,0)' }, { transform: 'translate(0,0)' }, { transform: 'translate(0,-30px)' }], { duration: 1400 }); } catch (_) {}
      (state.lava === 'd' ? S.blob : state.lava === 'f' ? S.plic : S.glu)();
      later(() => { els.twig.setAttribute('opacity', 0); setPose('idle'); }, 1450);
    }
    state.rechargeUntil = now() + wait;
    if (!skipShape) showTiles();
    later(updateHandle, wait + 20);
    // aiuti della prima partita: una mano mostra il gesto, una volta sola
    if (skipShape) state.gemRec.shape = 'dragon';
    if (state.first && state.gemIdx === 0) showHint('rope');
    if (state.first && state.gemIdx === 1) showHint('lever');
  }

  function showTiles() {
    const [L, R] = moldLR(), c = clamp((L + R) / 2, 640, 1000);
    els.tiles.innerHTML = ['dragon', 'star'].map((k, i) => `<g class="tile" data-shape="${k}" transform="translate(${c + (i ? 72 : -72)},560)">
      <rect x="-60" y="-60" width="120" height="120" rx="22" fill="#FFF7E0" stroke="#6B4A2E" stroke-width="5"/>
      <g>${shapeSVG(k, 34, '#C8693A', '#6B3A1E', 4)}</g></g>`).join('');
  }
  function chooseShape(kind) {
    state.shape = kind; state.shapeChosen = true; state.gemRec.shape = kind;
    els.tiles.innerHTML = '';
    S.pof();
    drawMold();
    updateHandle();
  }

  function handleLocked() {
    return state.mode !== 'aim' || now() < state.rechargeUntil || !state.shapeChosen || (state.puller === 'adult' && !state.hornArmed);
  }
  function updateHandle() {
    if (!state) return;
    const locked = handleLocked();
    els.handle.classList.toggle('locked', locked);
    // dopo un tiro non riuscito la maniglia si ricarica in silenzio: a chiamare è la leva
    els.handle.classList.toggle('ready', !locked && !state.leverCall);
    if (!locked && state.wasLocked && !state.leverCall) S.ready();
    state.wasLocked = locked;
  }

  function showHint(kind) {
    state.hint = kind;
    const h = els.handHint, hi = els.handHintInner;
    h.setAttribute('opacity', 1);
    try { hi.getAnimations().forEach(a => a.cancel()); } catch (_) {}
    if (kind === 'rope') {
      h.setAttribute('transform', `translate(${HANDLE_X + 50},300)`);
      try { hi.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(0,150px)' }, { transform: 'translate(0,150px)' }], { duration: 1600, iterations: Infinity }); } catch (_) {}
    } else {
      h.setAttribute('transform', `translate(${LEVER_X + 75},${knobY(state.t) + 20})`);
      try { hi.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(0,-80px)' }, { transform: 'translate(0,0)' }, { transform: 'translate(0,80px)' }, { transform: 'translate(0,0)' }], { duration: 2400, iterations: Infinity }); } catch (_) {}
    }
  }
  function hideHint(kind) {
    if (state.hint !== kind) return;
    state.hint = null;
    els.handHint.setAttribute('opacity', 0);
    try { els.handHintInner.getAnimations().forEach(a => a.cancel()); } catch (_) {}
  }

  /* ---------------- tocchi ---------------- */
  function onDown(e) {
    if (!state || !['aim', 'roll', 'react'].includes(state.mode)) return;
    Sound.unlock();
    if (onEdge(e)) return;
    const p = svgPt(e);
    // scelta della forma
    const tile = e.target.closest && e.target.closest('.tile');
    if (tile) { chooseShape(tile.dataset.shape); return; }
    // aiuto: la testa del drago
    if (Math.hypot(p.x - HELP.x, p.y - HELP.y) < 72) { askHelp(); return; }
    // corno: il via per l'adulto
    if (state.puller === 'adult' && Math.hypot(p.x - HORN.x, p.y - HORN.y) < 62) { blowHorn(); return; }
    // leva
    if (p.x > LEVER_X - 76 && p.x < LEVER_X + 76 && p.y > 110 && p.y < 760) {
      if (state.leverLocked || state.mode !== 'aim') { wiggle(els.knobInner); return; }
      drag = { type: 'lever', id: e.pointerId };
      try { svg.setPointerCapture(e.pointerId); } catch (_) {}
      if (!state.firstTouchAt && state.traceAt) state.firstTouchAt = now();
      if (state.leverCall) { state.wasLocked = true; callLever(false); }
      leverTo(tFromY(p.y), true);
      return;
    }
    // maniglia
    if (Math.abs(p.x - HANDLE_X) < 90 && Math.abs(p.y - (HANDLE_Y0 + state.handleOff)) < 70) {
      if (handleLocked()) {
        if (state.mode === 'aim' && !state.shapeChosen) [...els.tiles.querySelectorAll('.tile')].forEach(t => pulse(t));
        else if (state.mode === 'aim' && state.puller === 'adult' && !state.hornArmed) pulse(els.horn);
        else wiggle(els.handleInner);
        return;
      }
      drag = { type: 'handle', id: e.pointerId, y0: p.y };
      try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    }
  }
  function onMove(e) {
    if (!drag || !state || e.pointerId !== drag.id) return;
    const p = svgPt(e);
    if (drag.type === 'lever') leverTo(tFromY(p.y), false);
    else if (drag.type === 'handle') {
      const off = clamp(p.y - drag.y0, 0, HANDLE_RUN);
      const kOld = Math.floor(state.handleOff / 40), kNew = Math.floor(off / 40);
      if (kNew > kOld) S.cric(kNew);
      setHandle(off);
      if (off >= HANDLE_FIRE) { drag = null; fire(); }
    }
  }
  function onUp(e) {
    if (!drag || !state || e.pointerId !== drag.id) return;
    if (drag.type === 'handle' && state.handleOff > 0) {
      // lasciata a metà: risale, non conta come tentativo
      state.m.halfPulls++;
      S.swish();
      const from = state.handleOff;
      tween(300, k => setHandle(from * (1 - k)));
    }
    drag = null;
  }
  const tFromY = (y) => clamp(Math.round((740 - y) / 80), 1, 7);

  /* la leva va a una tacca: suona ogni tacca attraversata */
  function leverTo(t, tap) {
    if (t === state.t) return;
    const from = state.t, dir = t > from ? 1 : -1;
    judgeMove(from, t);
    state.t = t;
    hideHint('lever');
    if (tap) {
      for (let k = from + dir, i = 0; dir > 0 ? k <= t : k >= t; k += dir, i++) later(((kk) => () => S.tic(kk))(k), i * 40);
      const vFrom = state.tVis;
      tween(150, k => setLever(vFrom + (t - vFrom) * k));
    } else {
      S.tic(t);
      setLever(t);
    }
  }
  /* "ting": solo se il primo spostamento dopo un tiro non riuscito va dalla parte giusta */
  function judgeMove(from, to) {
    if (!state.afterFail || state.firstMoveJudged) return;
    state.firstMoveJudged = true;
    const wantUp = state.lastOutcome === 'short' || state.lastOutcome === 'nearShort';
    if ((wantUp && to > from) || (!wantUp && to < from)) {
      S.ting();
      sparks(LEVER_X, knobY(to), 3);
    }
  }

  function askHelp() {
    if (state.mode !== 'aim') return;
    S.mmhm();
    els.dHead.classList.remove('nod'); void els.dHead.getBBox(); els.dHead.classList.add('nod');
    const v = validT();
    if (state.shots === 0) {
      state.m.helpAsked++;
      state.gemRec.helpBefore = true;
      if (v.length >= 3) state.lit = v.slice();
      else {
        const lo = clamp(v[0] - (v[0] > 1 ? 1 : 0), 1, 5);
        state.lit = [lo, lo + 1, lo + 2].filter(t => t >= 1 && t <= 7);
        if (!v.every(t => state.lit.includes(t))) state.lit = [v[0], v[0] + 1, v[0] + 2].filter(t => t <= 7);
      }
    } else {
      state.m.helpAsked++;
      state.gemRec.helpAfter = true;
      const ref = state.lastShotT;
      state.lit = [v.slice().sort((a, b) => Math.abs(a - ref) - Math.abs(b - ref))[0]];
    }
    litBands();
  }
  function litBands() {
    svg.querySelectorAll('.band').forEach(b => b.classList.toggle('lit', state.lit.includes(+b.dataset.t)));
  }
  function blowHorn() {
    if (state.mode !== 'aim' || state.hornArmed) return;
    S.horn();
    state.hornArmed = true;
    els.horn.classList.add('armed');
    updateHandle();
  }

  /* ---------------- il tiro ---------------- */
  function outcomeOf(s) {
    const [a, b] = state.mold;
    if (s >= a && s <= b) return 'in';
    if (s === a - 1) return 'nearShort';
    if (s === b + 1) return 'nearLong';
    return s < a ? 'short' : 'long';
  }

  function fire() {
    const t = state.t, s = t + lavaShift(), out = outcomeOf(s);
    state.mode = 'roll';
    state.leverLocked = true;
    state.hornArmed = false; els.horn.classList.remove('armed');
    hideHint(state.hint);
    state.leverCall = false; els.knob.classList.remove('attn');
    els.handle.classList.remove('ready'); els.handle.classList.add('locked'); state.wasLocked = true;
    setHandle(HANDLE_RUN);
    S.clonk();
    // misure: com'è cambiata la leva rispetto al tiro prima, dopo un tiro non riuscito
    const m = state.m;
    if (state.traceAt) { m.pauses.push(Math.round(now() - state.traceAt)); state.traceAt = 0; state.firstTouchAt = 0; }
    if (state.afterFail && state.lastShotT !== null) {
      m.adjAfterFail++;
      const wantUp = state.lastOutcome === 'short' || state.lastOutcome === 'nearShort';
      const prev = state.lastShotT;
      let kind;
      if (t === prev) { kind = 'ferma'; m.repeats++; }
      else if ((wantUp && t > prev) || (!wantUp && t < prev)) {
        kind = (wantUp && out !== 'in' && (out === 'long' || out === 'nearLong')) || (!wantUp && (out === 'short' || out === 'nearShort')) ? 'oltre' : 'giusta';
        m.adjRight++;
      } else kind = 'sbagliata';
      m.adj[kind]++;
    }
    if (state.shots === 0 && state.lavaChanged && state.gemIdx > 0) { m.lavaFirstTotal++; if (out === 'in') m.lavaFirstOk++; }
    state.shots++;
    state.gemRec.shots.push([t, out]);
    state.lit = []; litBands();
    roll(t, s, out);
  }

  function roll(t, s, out) {
    const [L, R] = moldLR();
    const top = { x: BUCKET_X + 44, y: 740 - 80 * t - 18 };
    const ball = els.ball;
    const place = (x, y) => ball.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
    els.ball.querySelector('circle').setAttribute('fill', LAVA[state.lava]);
    place(top.x, top.y); ball.setAttribute('opacity', 1);
    S.gate();
    els.gate.setAttribute('opacity', 0);
    setPose('watch');
    // dove si ferma (con la zampa, la palla finisce sempre nello stampo)
    let xt;
    if (state.paw) xt = (out === 'long' || out === 'nearLong') ? R + 6 : (out === 'in' ? clamp(stopX(s), L + 30, R - 30) : (out === 'nearShort' ? L - 16 : stopX(s)));
    else if (out === 'in') xt = clamp(stopX(s), L + 30, R - 30);
    else if (out === 'nearShort') xt = L - 16;
    else if (out === 'nearLong') xt = R + 16;
    else xt = stopX(s);
    const crosses = xt > R;
    later(() => {
      // giù per la rampa
      tween(500, k => { const kk = k * k; place(top.x + (HINGE_X - top.x) * kk, top.y + (BALL_Y - top.y) * kk); }, () => {
        const D = xt - HINGE_X, dur = 500 + 3.5 * Math.abs(D);
        S.rumble(dur / 1000);
        let lastS = 0;
        tween(dur, k => {
          const x = HINGE_X + D * (1 - Math.pow(1 - k, 2.2));
          let y = BALL_Y;
          if (crosses && x > L && x < R) y -= 25 * Math.sin(Math.PI * (x - L) / (R - L));
          place(x, y);
          // i sassolini suonano le stesse note della leva
          for (let q = lastS + 1; q <= 7; q++) if (x >= stopX(q)) { lastS = q; if (!(x > L && x < R && out === 'in')) S.note(q); }
        }, () => landed(t, s, out, xt, place));
      });
    }, 250);
  }

  function landed(t, s, out, xt, place) {
    const [L, R] = moldLR();
    if (out === 'in' || state.paw) {
      if (out === 'in') { tween(200, k => place(xt, BALL_Y + 34 * k), () => gemMade(xt)); return; }
      // con la zampa: sobrio, meno di un secondo
      const c = (L + R) / 2;
      if (out === 'long' || out === 'nearLong') {
        S.tump();
        tween(500, k => place(xt + (c - xt) * k, BALL_Y + (k > 0.7 ? (k - 0.7) / 0.3 * 34 : 0)), () => gemMade(c));
      } else {
        S.blow(); showGust(xt);
        tween(600, k => place(xt + (c - xt) * k, BALL_Y + (k > 0.75 ? (k - 0.75) / 0.25 * 34 : 0)), () => gemMade(c));
      }
      return;
    }
    // non è entrata: reazione breve, poi la traccia sulla riva
    let reactMs = 1200;
    if (out === 'nearShort' || out === 'nearLong') {
      // il quasi: dondolio e "Oooh!" insieme, al massimo 1,5 secondi
      reactMs = 1100;
      S.tok(); S.oooh();
      setPose('oh');
      svg.querySelector(out === 'nearShort' ? '.moldHalf.near' : '.moldHalf.far').setAttribute('opacity', 0.6);
      tween(900, k => place(xt + Math.sin(k * Math.PI * 6) * (10 - 6 * k), BALL_Y));
      later(() => svg.querySelectorAll('.moldHalf').forEach(h => h.setAttribute('opacity', 0)), 1100);
    } else {
      S.uh();
      setPose('uh');
    }
    state.mode = 'react';
    later(() => {
      S.tss();
      try { els.ball.querySelector('circle').animate([{ fill: LAVA[state.lava] }, { fill: '#5A4A44' }], { duration: 400, fill: 'forwards' }); } catch (_) {}
      later(() => toBank(t, xt, place, out), 400);
    }, out.startsWith('near') ? 900 : 300);
    later(() => setPose('idle'), reactMs);
  }

  /* la palla indurita sale sulla riva. Una sola traccia per tacca: se c'è già, si riaccende */
  function toBank(t, x, place, out) {
    const y0 = BALL_Y;
    tween(300, k => place(x, y0 + (BANK_Y - y0) * k), () => {
      els.ball.setAttribute('opacity', 0);
      try { els.ball.querySelector('circle').getAnimations().forEach(a => a.cancel()); } catch (_) {}
      els.traces.querySelectorAll('.trace').forEach(tr => tr.classList.add('old'));
      let tr = els.traces.querySelector(`.trace[data-t="${t}"][data-lava="${state.lava}"]`);
      if (tr) { tr.classList.remove('old'); pulse(tr); }
      else {
        tr = document.createElementNS(NS, 'g');
        tr.setAttribute('class', 'trace');
        tr.dataset.t = t; tr.dataset.lava = state.lava;
        tr.setAttribute('transform', `translate(${x.toFixed(0)},${BANK_Y})`);
        tr.innerHTML = `<g class="ti"><ellipse cx="0" cy="0" rx="${BALL_R}" ry="${BALL_R * 0.8}" fill="#5A4A44" stroke="#3E302C" stroke-width="3"/>
          <path class="crack" d="M-12,-6 l8,6 l-4,8 M6,-12 l4,8 l8,2" fill="none" stroke-width="3" stroke-linecap="round"/></g>`;
        els.traces.appendChild(tr);
      }
      afterFail(out);
    });
  }

  function afterFail(out) {
    state.fails++;
    state.lastShotT = state.t;
    state.lastOutcome = out;
    state.afterFail = true;
    state.firstMoveJudged = false;
    state.traceAt = now();
    state.mode = 'aim';
    state.leverLocked = false;
    els.gate.setAttribute('opacity', 1);
    // ricarica: la lava cola nel secchio, la maniglia risale piano
    state.rechargeUntil = now() + 1000;
    S.glu();
    tween(1000, k => setHandle(HANDLE_RUN * (1 - k)));
    later(updateHandle, 1020);
    // l'attenzione va alla leva: il pomo si accende e il cucciolo la guarda
    callLever(true);
    setPose('look'); later(() => { if (state && state.mode === 'aim') setPose('idle'); }, 1300);
    // dopo 3 tentativi non riusciti: aiuto preciso e zampa del drago
    if (state.fails >= 3 && !state.paw) autoHelp();
    if (state.pendingLeave) { state.pendingLeave = false; leave(); }
  }

  /* richiamo sulla leva dopo un tiro non riuscito: finisce al primo tocco della leva o al tiro */
  function callLever(on) {
    state.leverCall = on;
    els.knob.classList.toggle('attn', on);
    updateHandle();
  }

  function autoHelp() {
    state.m.helpAuto++;
    state.gemRec.auto = true;
    const v = validT(), ref = state.lastShotT;
    state.lit = [v.slice().sort((a, b) => Math.abs(a - ref) - Math.abs(b - ref))[0]];
    litBands();
    showPaw();
  }
  function showPaw() {
    state.paw = true;
    const [, R] = moldLR();
    const px = R + 40;
    els.pawHand.setAttribute('transform', `translate(${px},${BALL_Y})`);
    els.pawArm.setAttribute('d', `M1040,560 Q${(1040 + px) / 2 + 20},${BALL_Y - 40} ${px + 14},${BALL_Y - 6}`);
    S.mmhm();
    tween(500, k => els.paw.setAttribute('opacity', k));
  }
  function hidePaw() {
    if (!state.paw) return;
    state.paw = false;
    tween(400, k => els.paw.setAttribute('opacity', 1 - k));
  }
  function showGust(x) {
    els.gust.innerHTML = [0, 1, 2].map(i => `<circle cx="${x - 30 - i * 26}" cy="${BALL_Y - 10 + (i % 2) * 8}" r="${10 - i * 2}"/>`).join('');
    els.gust.setAttribute('opacity', 0.9);
    later(() => els.gust.setAttribute('opacity', 0), 600);
  }

  /* ---------------- gemma ---------------- */
  function gemMade(x) {
    state.mode = 'gem';
    if (state.pendingLeave) { state.pendingLeave = false; later(() => exitNow(), 600); }
    const [L, R] = moldLR(), c = (L + R) / 2;
    S.plunk();
    els.moldG.classList.add('shine');
    later(() => { S.tlin(); S.steam(); steamPuffs(); }, 200);
    setPose('joy'); S.iuu();
    const rec = state.gemRec;
    rec.paw = state.paw;
    if (state.paw) state.m.pawGems++;
    state.m.perGem.push(rec);
    // le tracce si sbriciolano, la leva resta dov'è
    els.traces.querySelectorAll('.trace').forEach(tr => tr.classList.add('crumble'));
    later(() => { els.traces.innerHTML = ''; }, 650);
    hidePaw();
    state.lit = []; litBands();
    later(() => {
      S.crac();
      els.ball.setAttribute('opacity', 0);
      els.gate.setAttribute('opacity', 1);
      els.moldG.classList.remove('shine');
      const color = GEM_COLORS[state.gemIdx % GEM_COLORS.length];
      const gem = document.createElementNS(NS, 'g');
      gem.innerHTML = gemSVG(state.shape, 30, color);
      els.fly.appendChild(gem);
      const x1 = CUB_X + 24, y1 = ROCK_Y - 116;
      tween(600, k => {
        const gx = c + (x1 - c) * k, gy = 700 + (y1 - 700) * k - 120 * Math.sin(Math.PI * k);
        gem.setAttribute('transform', `translate(${gx.toFixed(1)},${gy.toFixed(1)}) scale(${(1.2 - 0.4 * k).toFixed(2)})`);
      }, () => {
        gem.remove();
        Store.addGems(1);
        state.gems++;
        state.nestShapes = (state.nestShapes || []).concat(state.shape);
        els.carry.innerHTML = gemSVG(state.shape, 18, color);
        els.carry.setAttribute('opacity', 1);
        Sound.gem();
        toNest();
      });
    }, 900);
  }

  function toNest() {
    setPose('walk'); Sound.wheee();
    const x0 = CUB_X, x1 = NEST_X - 70;
    tween(1500, k => placeCub(x0 + (x1 - x0) * k), () => {
      els.carry.setAttribute('opacity', 0);
      drawNest(state.gems);
      Sound.melody(state.gems === 1 ? 3 : state.gems === 2 ? 5 : 8);
      sparks(NEST_X, ROCK_Y - 30);
      setPose('joy');
      later(() => {
        if (state.gems >= GEMS_PER_GAME || state.easyFinal) { finish(); return; }
        els.cubFlip.setAttribute('transform', 'scale(-1,1)');
        setPose('walk');
        tween(1000, k => placeCub(x1 + (x0 - x1) * k), () => {
          els.cubFlip.removeAttribute('transform');
          setPose('idle');
          state.gemIdx++;
          state.mode = 'aim';
          newGem();
        });
      }, 1300);
    });
  }

  /* ---------------- fine partita ---------------- */
  function finish() {
    state.mode = 'end';
    setPose('dance');
    logSession(true);
    Store.countPlayed(LAND);
    const ds = Games.day(LAND);
    later(() => {
      setPose('idle');
      // il vulcano si calma: la lava diventa un bagliore tiepido, sospiro
      state.calm = true;
      root.classList.add('calm');
      later(() => { root.classList.add('sigh'); S.sigh(); }, 1200);
      later(() => root.classList.remove('sigh'), 2600);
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
      }, 2800);
    }, 1900);
  }

  /* ultima partita della giornata: ninna nanna, poi la mappa (che è di notte) */
  function goodnight() {
    state.mode = 'ritual';
    els.night.setAttribute('opacity', 0.45);
    setPose('sleepy');
    Sound.lullaby();
    later(() => els.bigWrap.classList.add('show'), 10000);
  }
  /* il vulcano dorme fino a domani */
  function showAsleep(night) {
    els.startBox.style.display = 'none';
    state.calm = true;
    root.classList.add('calm');
    if (night) { els.night.style.transition = 'none'; els.night.setAttribute('opacity', 0.45); }
    placeCub(NEST_X - 70); setPose('sleepy');
    els.bigWrap.classList.add('show');
    Sound.lullaby(true);
  }

  /* ---------------- uscita a metà ---------------- */
  function leave() {
    Sound.tap();
    if (!state) return;
    // durante il rotolamento si aspetta la fine del tiro, poi si decide
    if (state.mode === 'roll' || state.mode === 'react') { state.pendingLeave = true; return; }
    const midFail = state.mode === 'aim' && state.fails > 0;
    if (midFail && !state.easyOffered) {
      state.easyOffered = true;
      state.prevMode = state.mode;
      state.mode = 'ask';
      els.askBox.classList.add('show');
      return;
    }
    if (midFail) state.m.exitAfterFail = true;
    exitNow();
  }
  /* "un'ultima facile": lo stampo si allarga intorno alla leva, la zampa aiuta, e la partita finisce */
  function acceptEasy() {
    Sound.tap();
    els.askBox.classList.remove('show');
    state.m.exitAfterFail = true;
    state.m.easyAccepted = true;
    state.easyFinal = true;
    const s = state.t + lavaShift();
    const a = clamp(s - 1, 1, 4);
    state.mold = [a, a + 3];
    drawMold();
    els.traces.innerHTML = '';
    state.lit = [state.t]; litBands();
    showPaw();
    state.mode = 'aim';
    state.shapeChosen = true;
    els.tiles.innerHTML = '';
    updateHandle();
  }
  function exitNow() {
    if (state && ['aim', 'react', 'roll', 'gem', 'ask'].includes(state.mode)) logSession(false);
    if (state && state.mode === 'end') logSession(true);
    unmount();
    onExit && onExit();
  }

  /* ---------------- livello e misure ---------------- */
  function triesPerGem() {
    const pg = state.m.perGem;
    if (!pg.length) return null;
    const total = pg.reduce((a, g) => a + (g.paw ? Math.max(4, g.shots.length) : g.shots.length), 0);
    return total / pg.length;
  }
  /* Sale dopo 2 partite di fila con media di al massimo 2 tiri per gemma e nessuna
     uscita dopo un tentativo non riuscito (al massimo una volta al giorno); scende se
     la media supera 3 o se è uscito subito dopo un tentativo non riuscito. */
  function adapt(completed) {
    const g = store();
    if (!g.auto) return;
    const tries = triesPerGem();
    if (state.m.exitAfterFail || (tries !== null && tries > 3)) {
      if (g.level > 1) g.level--;
      g.streak = 0;
    } else if (completed && tries !== null && tries <= 2) {
      g.streak = (g.streak || 0) + 1;
      if (g.streak >= 2 && g.level < Object.keys(LEVELS).length && g.lastUp !== Store.today()) {
        g.level++; g.streak = 0; g.lastUp = Store.today();
      }
    } else g.streak = 0;
    Store.save();
  }

  function logSession(completed) {
    if (!state || state.logged) return;
    const m = state.m;
    const anyShot = m.perGem.length || (state.gemRec && state.gemRec.shots.length);
    if (!completed && !anyShot) return;
    state.logged = true;
    const perGem = m.perGem.slice();
    if (!completed && state.gemRec && state.gemRec.shots.length && !perGem.includes(state.gemRec)) perGem.push(Object.assign({ unfinished: true }, state.gemRec));
    const shotsTotal = perGem.reduce((a, gg) => a + gg.shots.length, 0);
    Store.logSession(ID, {
      date: new Date().toISOString(),
      level: state.level,
      completed,
      gems: state.gems,
      seconds: Math.round((Date.now() - state.startedAt) / 1000),
      puller: state.puller,
      shots: shotsTotal,
      triesPerGem: triesPerGem(),
      adjRight: m.adjRight, adjAfterFail: m.adjAfterFail, adj: m.adj, repeats: m.repeats,
      helpAsked: m.helpAsked, helpAuto: m.helpAuto, pawGems: m.pawGems,
      lavaFirstOk: m.lavaFirstOk, lavaFirstTotal: m.lavaFirstTotal,
      halfPulls: m.halfPulls,
      avgPause: m.pauses.length ? Math.round(m.pauses.reduce((a, b) => a + b, 0) / m.pauses.length) : null,
      exitAfterFail: m.exitAfterFail, easyAccepted: m.easyAccepted,
      perGem: perGem.map(gg => ({ mold: gg.mold, lava: gg.lava, shape: gg.shape, shots: gg.shots, paw: !!gg.paw, unfinished: !!gg.unfinished }))
    });
    adapt(completed);
  }

  function unmount() {
    rafs.forEach(cancelAnimationFrame); rafs = [];
    timers.forEach(clearTimeout); timers = [];
    drag = null;
    if (root) root.remove();
    root = svg = els = state = null;
  }

  /* tabella per l'area genitori */
  function parentsTable(sessions, fmtDate) {
    const lavaLabel = (s) => (s.lavaFirstTotal ? `${s.lavaFirstOk}/${s.lavaFirstTotal}` : '-');
    const rows = sessions.map(s => `<tr>
      <td>${fmtDate(s.date)}</td><td>${s.level}</td>
      <td>${s.gems}${s.completed ? '' : ' (uscito)'}${s.easyAccepted ? ' (ultima facile)' : ''}</td>
      <td>${s.triesPerGem === null || s.triesPerGem === undefined ? '-' : (Math.round(s.triesPerGem * 10) / 10)}</td>
      <td>${s.adjAfterFail ? `${s.adjRight}/${s.adjAfterFail}` : '-'}</td>
      <td>${s.repeats || 0}</td>
      <td>${s.helpAsked || 0} / ${s.helpAuto || 0}</td>
      <td>${lavaLabel(s)}</td>
      <td>${s.exitAfterFail ? 'sì' : '-'}</td>
      <td>${Math.round(s.seconds / 60 * 10) / 10} min</td></tr>`).join('');
    return `<div style="overflow-x:auto"><table>
      <thead><tr><th>Quando</th><th>Liv.</th><th>Gemme</th><th>Tiri per gemma</th><th>Leva dalla parte giusta</th><th>Stessa tacca</th><th>Aiuti chiesti / arrivati da soli</th><th>Cambio di lava: primo tiro dentro</th><th>Uscito dopo un tiro non riuscito</th><th>Durata</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
      <p class="muted" style="margin-top:12px;font-size:14px">
      <b>Tiri per gemma</b>: una gemma presa con la zampa del drago conta 4. La gemma è uguale dopo 1 o 4 tiri.
      <b>Leva dalla parte giusta</b>: dopo un tiro non riuscito, volte in cui al tiro successivo la leva era stata spostata nella direzione giusta (più su dopo un tiro corto, più giù dopo uno lungo), su tutte le volte. È la misura principale: conta come cambia nel tempo.
      <b>Stessa tacca</b>: ha ritirato dalla stessa tacca dopo un tiro non riuscito.
      <b>Aiuti</b>: chiesti toccando la testa del drago / arrivati da soli dopo 3 tiri non riusciti. Chiedere aiuto è una scelta, non un errore; se lo chiede sempre prima di provare, è un'informazione per voi.
      <b>Cambio di lava</b> (livelli 4-5): quando la lava cambia, volte in cui il primo tiro è entrato.
      <b>Uscito dopo un tiro non riuscito</b>: il segnale da guardare di più.</p>`;
  }

  Games.register({
    id: ID,
    title: 'Il vulcano tranquillo',
    skill: 'Riprovare e aggiustare (flessibilità)',
    levels: LEVELS,
    mount, unmount, parentsTable,
    _debug: () => state,   // solo per i test automatici
    guide: [
      'Il cucciolo vuole riempire uno stampo di lava: la leva decide quanto lontano arriva la palla (più alta, più lontano), la maniglia la fa partire. Il risultato dipende solo dalla leva, mai da come si tira la maniglia.',
      'Un tiro che non riesce lascia un sasso sulla riva e la leva resta dov\'era, con il pomo che si illumina finché il bambino non la tocca: servono per capire cosa cambiare. La gemma è uguale dopo uno o quattro tiri, e il bambino non vede mai un conteggio.',
      'Dopo tre tiri non riusciti il drago grande aiuta e il quarto riesce. Toccando la testa del drago si chiede un aiuto: illumina la leva, non tira mai al posto suo. Chiamarlo è una scelta.',
      'All\'inizio il bambino sceglie chi tira la maniglia: mano piccola, tira lui; mano grande, tirate voi, ma solo dopo che lui ha suonato il corno. Il "via!" è suo. Ogni tanto sbagliate una volta con calma e riprovate.',
      'Quando non riesce, non dite "hai sbagliato" e non date la soluzione: dite "È arrivata quasi lì. Cosa cambiamo?". Altre frasi: "Hai provato un altro modo, ed è servito." "Sì, è difficile. Il vulcano è fatto così. Ancora una o aiuto?"',
      'Da evitare: "sei un campione", "dai, è facile!", dire la tacca giusta. Se dà la colpa al gioco o a voi, non dategli ragione e non discutete.',
      'Il numero di partite lo decidete voi prima di cominciare, non quando lui vuole smettere. Se esce subito dopo un tiro non riuscito, il gioco offre una volta "un\'ultima facile"; se rifiuta, si esce senza commenti.',
      'Il gioco serve davvero se "Quasi! Cosa cambio?" si dice anche fuori dallo schermo (canestro, costruzioni, vestirsi), mai dopo un rimprovero. Altri bambini giocano solo se li invita lui: fanno il tifo, mai a turni sulla leva.',
      'Livelli: 1 stampo grande; 2 stampo grande ma più lontano, si impara in che verso spostare la leva; 3 stampo piccolo; 4 lo stampo cambia posto; 5 la lava cambia una volta (densa, rosso scuro, va meno lontano; fluida, gialla, va più lontano); 6 la lava cambia a ogni gemma. Sale dopo due partite di fila con al massimo 2 tiri per gemma, al massimo una volta al giorno; scende se servono più di 3 tiri per gemma o se esce dopo un tiro non riuscito.'
    ]
  });
})();
