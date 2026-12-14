/* =====================================================================
   IL DRAGO CHE DORME
   Funzione allenata: inibizione della risposta e attesa (fermarsi al segnale,
   restare fermi finché il segnale dura).

   Come si gioca: il cucciolo di drago vuole prendere le gemme del drago grande.
   Si tiene premuto lo schermo per camminare, solo mentre il drago dorme.
   Quando il drago si sveglia bisogna staccare il dito e aspettare.
   Se il drago vede il cucciolo muoversi, sbuffa una nuvola di fumo e il cucciolo
   rotola indietro di qualche passo. Non si perde mai e le gemme prese restano.
   Una partita = 3 gemme.

   Livelli (il bambino non li vede: cambiano da soli o dall'area genitori):
   1  segnali lunghi e chiari, il drago resta sveglio poco
   2  preavviso più corto
   3  compaiono i falsi allarmi: il drago sbuffa nel sonno ma non si sveglia
   4  preavviso breve, attese da sveglio più lunghe
   5  preavviso minimo, attese fino a 8 secondi
   ===================================================================== */
(function () {
  const LEVELS = {
    1: { speed: 9,  warn: 1600, awake: [2000, 3000], sleep: [3500, 5500], grace: 900, stir: 0 },
    2: { speed: 10, warn: 1100, awake: [2000, 4500], sleep: [2500, 5000], grace: 800, stir: 0 },
    3: { speed: 10, warn: 900,  awake: [2500, 5000], sleep: [2000, 4500], grace: 700, stir: 0.35 },
    4: { speed: 11, warn: 600,  awake: [3000, 6500], sleep: [1500, 4500], grace: 650, stir: 0.35 },
    5: { speed: 12, warn: 350,  awake: [3000, 8000], sleep: [1500, 4000], grace: 600, stir: 0.4 }
  };
  const GEMS_PER_GAME = 3;
  const PATH_X0 = 130, PATH_X1 = 700;   // dove cammina il cucciolo, in unità SVG
  const GROUND_Y = 668;
  const GEM_COLORS = ['#4FB6E8', '#E8508A', '#5FCB7A', '#B07BE8', '#F2B632'];

  const rand = (a, b) => a + Math.random() * (b - a);
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------------- disegno della scena ---------------- */
  function sceneSVG() {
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
    <linearGradient id="caveWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2A2240"/>
      <stop offset="1" stop-color="#4A3E63"/>
    </linearGradient>
  </defs>

  <!-- grotta -->
  <rect width="1200" height="800" fill="url(#caveWall)"/>
  <path d="M0,0 H1200 V120 Q1100,60 1000,110 Q900,40 780,100 Q650,30 520,95 Q400,35 280,100 Q150,40 0,110 Z" fill="#1E1830"/>
  <g fill="#1E1830" opacity=".9">
    <path d="M210,95 l18,70 l16,-72 z"/><path d="M470,92 l12,48 l14,-50 z"/>
    <path d="M700,98 l20,80 l18,-82 z"/><path d="M960,104 l14,52 l12,-54 z"/>
  </g>
  <ellipse cx="980" cy="560" rx="330" ry="230" fill="url(#glow)"/>

  <!-- torce -->
  <g class="torch" transform="translate(70,330)">
    <circle r="90" fill="url(#torchGlow)"/>
    <rect x="-7" y="0" width="14" height="70" rx="4" fill="#6B4A2E"/>
    <path class="flame" d="M0,-42 C18,-18 14,0 0,4 C-14,0 -18,-18 0,-42 Z" fill="#FFB347"/>
    <path class="flame inner" d="M0,-24 C8,-10 6,0 0,2 C-6,0 -8,-10 0,-24 Z" fill="#FFE08A"/>
  </g>
  <g class="torch" transform="translate(560,300)">
    <circle r="90" fill="url(#torchGlow)"/>
    <rect x="-7" y="0" width="14" height="70" rx="4" fill="#6B4A2E"/>
    <path class="flame" d="M0,-42 C18,-18 14,0 0,4 C-14,0 -18,-18 0,-42 Z" fill="#FFB347"/>
    <path class="flame inner" d="M0,-24 C8,-10 6,0 0,2 C-6,0 -8,-10 0,-24 Z" fill="#FFE08A"/>
  </g>

  <!-- pavimento e sentiero di pietre -->
  <path d="M0,640 Q300,620 600,640 T1200,630 V800 H0 Z" fill="#3A304D"/>
  <path d="M0,700 Q400,680 800,705 T1200,690 V800 H0 Z" fill="#2F2740"/>
  <g id="path" fill="#5C5072"></g>

  <!-- mucchio del tesoro -->
  <g id="treasure">
    <path d="M760,672 Q800,560 900,548 Q980,520 1060,545 Q1160,560 1190,672 Z" fill="#E0A42A"/>
    <path d="M790,672 Q830,590 910,580 Q990,560 1060,580 Q1140,595 1170,672 Z" fill="#F2C14A"/>
    <g id="pileGems"></g>
  </g>

  <!-- il drago grande -->
  <g id="big" class="sleep">
    <!-- coda -->
    <g id="tail">
      <path d="M1120,610 C1200,640 1180,700 1080,705 C980,710 900,700 860,688" fill="none" stroke="#C04A31" stroke-width="34" stroke-linecap="round"/>
      <g id="tailTip"><path d="M860,688 l-40,-22 l12,26 l-14,24 z" fill="#C04A31"/></g>
    </g>
    <!-- corpo che respira -->
    <g id="body">
      <ellipse cx="985" cy="590" rx="175" ry="88" fill="#D2553A"/>
      <ellipse cx="960" cy="628" rx="140" ry="42" fill="#F2C46D"/>
      <g fill="#A8402C">
        <path d="M850,532 l14,-34 l16,30 z"/><path d="M900,512 l16,-38 l18,34 z"/>
        <path d="M955,503 l17,-40 l19,38 z"/><path d="M1012,503 l17,-40 l19,38 z"/>
        <path d="M1068,512 l16,-36 l18,34 z"/><path d="M1118,532 l14,-30 l16,28 z"/>
      </g>
      <!-- ala ripiegata -->
      <path d="M930,560 C950,500 1000,470 1060,480 C1040,505 1080,505 1095,520 C1060,525 1075,550 1050,565 C1010,560 970,575 930,560 Z" fill="#A8402C"/>
      <!-- zampe -->
      <ellipse cx="870" cy="660" rx="40" ry="18" fill="#C04A31"/>
      <ellipse cx="1050" cy="672" rx="44" ry="18" fill="#C04A31"/>
    </g>
    <!-- collo e testa -->
    <g id="head">
      <path d="M900,560 C870,540 850,530 820,532 L830,590 C860,590 880,590 905,600 Z" fill="#D2553A"/>
      <path d="M800,500 l22,-52 l14,52 z" fill="#F2C46D"/>
      <path d="M770,505 l10,-40 l18,42 z" fill="#F2C46D"/>
      <ellipse cx="790" cy="548" rx="72" ry="52" fill="#D2553A"/>
      <ellipse cx="728" cy="568" rx="52" ry="32" fill="#D2553A"/>
      <ellipse cx="732" cy="584" rx="44" ry="14" fill="#F2C46D"/>
      <ellipse cx="694" cy="560" rx="5" ry="4" fill="#7A2A1A"/>
      <ellipse cx="710" cy="556" rx="5" ry="4" fill="#7A2A1A"/>
      <path id="mouth" d="M690,585 Q730,592 770,580" fill="none" stroke="#7A2A1A" stroke-width="4" stroke-linecap="round"/>
      <ellipse id="yawnMouth" cx="728" cy="590" rx="28" ry="16" fill="#5A1E12"/>
      <!-- occhio: chiuso, socchiuso, aperto -->
      <path class="eye eye-closed" d="M772,530 q18,12 36,0" fill="none" stroke="#5A1E12" stroke-width="5" stroke-linecap="round"/>
      <g class="eye eye-half">
        <ellipse cx="790" cy="532" rx="17" ry="6" fill="#FFF7E0"/>
        <circle cx="783" cy="532" r="5" fill="#2B2440"/>
        <path d="M772,529 q18,-6 36,0" fill="none" stroke="#5A1E12" stroke-width="5" stroke-linecap="round"/>
      </g>
      <g class="eye eye-open">
        <ellipse cx="790" cy="528" rx="18" ry="16" fill="#FFF7E0"/>
        <circle cx="781" cy="531" r="9" fill="#2B2440"/>
        <circle cx="778" cy="527" r="3" fill="#fff"/>
        <path d="M772,504 q18,-14 36,0" fill="none" stroke="#5A1E12" stroke-width="5" stroke-linecap="round"/>
      </g>
      <!-- Zzz -->
      <g id="zzz" fill="#E9E1FF" font-family="Avenir Next, Nunito, sans-serif" font-weight="800">
        <text class="z z1" x="820" y="470" font-size="30">z</text>
        <text class="z z2" x="845" y="440" font-size="40">Z</text>
        <text class="z z3" x="878" y="400" font-size="52">Z</text>
      </g>
      <!-- punto esclamativo del risveglio -->
      <g id="alert"><circle cx="760" cy="440" r="26" fill="#FFF7E0"/><text x="760" y="455" text-anchor="middle" font-size="40" font-weight="900" fill="#D2553A" font-family="Avenir Next, Nunito, sans-serif">!</text></g>
    </g>
    <!-- fumo -->
    <g id="smoke" opacity="0">
      <circle cx="660" cy="560" r="26" fill="#D9D3E6"/>
      <circle cx="630" cy="545" r="32" fill="#E6E1F0"/>
      <circle cx="600" cy="565" r="28" fill="#D9D3E6"/>
      <circle cx="575" cy="548" r="22" fill="#EFEBF6"/>
    </g>
  </g>

  <!-- il cucciolo -->
  <g id="hero" transform="translate(${PATH_X0},${GROUND_Y})">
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
      <circle cx="28" cy="-72" r="8" fill="#fff"/>
      <circle cx="31" cy="-72" r="4.5" fill="#2B2440"/>
      <circle cx="32.5" cy="-74" r="1.6" fill="#fff"/>
      <path d="M38,-54 q6,4 12,0" fill="none" stroke="#2E5E2B" stroke-width="2.5" stroke-linecap="round"/>
      <g id="carry" opacity="0"><polygon points="22,-118 34,-106 22,-94 10,-106" fill="#4FB6E8" stroke="#fff" stroke-width="3"/></g>
    </g>
  </g>

  <!-- gemme della partita -->
  <g id="slots" transform="translate(600,60)"></g>

  <!-- mano che suggerisce di tenere premuto -->
  <g id="hint" transform="translate(600,560)">
    <circle class="ripple" r="60" fill="none" stroke="#fff" stroke-width="6" opacity=".7"/>
    <path d="M-10,-40 v60 m0,-30 c0,-10 18,-10 18,0 v20 m0,-14 c0,-10 16,-10 16,0 v16 m0,-10 c0,-8 14,-8 14,0 v24 c0,26 -18,40 -40,40 c-18,0 -26,-10 -34,-24 l-14,-26 c-6,-10 6,-16 14,-8 l10,10 v-48 c0,-12 26,-12 26,0" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/>
  </g>

  <!-- fine partita -->
  <g id="finale" opacity="0" pointer-events="none">
    <rect width="1200" height="800" fill="#1E1830" opacity=".55"/>
    <g id="finaleGems" transform="translate(600,360)"></g>
  </g>
</svg>`;
  }

  const CSS = `
#g-drago { position:absolute; inset:0; background:#1E1830; overflow:hidden; }
#g-drago .torch .flame { transform-box: fill-box; transform-origin: 50% 100%; animation: flick .35s ease-in-out infinite alternate; }
#g-drago .torch .inner { animation-duration: .27s; }
@keyframes flick { from { transform: scale(1,1); } to { transform: scale(.88,1.12); } }

#g-drago #body { transform-box: view-box; transform-origin: 985px 670px; }
#g-drago #big.sleep #body, #g-drago #big.stir #body { animation: breathe 2.6s ease-in-out infinite; }
@keyframes breathe { 0%,100% { transform: scale(1,1); } 45% { transform: scale(1.015,1.045); } }

#g-drago #head { transform-box: view-box; transform-origin: 900px 590px; transition: transform .5s cubic-bezier(.3,1.4,.6,1); }
#g-drago #big.warn #head  { transform: rotate(-4deg) translate(0,-8px); }
#g-drago #big.awake #head { transform: rotate(-9deg) translate(-6px,-26px); }
#g-drago #big.yawn #head  { transform: rotate(-6deg) translate(0,-14px); }
#g-drago #big.stir #head  { animation: stirHead .9s ease-in-out; }
@keyframes stirHead { 30% { transform: rotate(3deg) translate(4px,4px); } 60% { transform: rotate(-2deg); } }

#g-drago .eye { display:none; }
#g-drago #big.sleep .eye-closed, #g-drago #big.stir .eye-closed { display:inline; }
#g-drago #big.warn .eye-half { display:inline; }
#g-drago #big.awake .eye-open { display:inline; }
#g-drago #big.yawn .eye-half { display:inline; }

#g-drago #yawnMouth { display:none; }
#g-drago #big.yawn #yawnMouth { display:inline; }
#g-drago #big.yawn #mouth { display:none; }

#g-drago #zzz { transition: opacity .3s; opacity:0; }
#g-drago #big.sleep #zzz, #g-drago #big.stir #zzz { opacity:1; }
#g-drago .z { animation: zfloat 2.6s ease-in-out infinite; }
#g-drago .z2 { animation-delay: .4s; } #g-drago .z3 { animation-delay: .8s; }
@keyframes zfloat { 0% { opacity:0; transform: translate(0,10px); } 40% { opacity:1; } 100% { opacity:0; transform: translate(14px,-18px); } }

#g-drago #alert { opacity:0; transform-box: fill-box; transform-origin: 50% 100%; }
#g-drago #big.warn #alert { animation: pop .4s ease-out forwards, wobble .5s .4s ease-in-out infinite alternate; }
@keyframes pop { from { opacity:0; transform: scale(.3); } to { opacity:1; transform: scale(1); } }
@keyframes wobble { from { opacity:1; transform: rotate(-8deg); } to { opacity:1; transform: rotate(8deg); } }

#g-drago #tailTip { transform-box: view-box; transform-origin: 860px 688px; }
#g-drago #big.warn #tailTip { animation: twitch .25s ease-in-out infinite alternate; }
#g-drago #big.stir #tailTip { animation: twitch .2s ease-in-out 4 alternate; }
@keyframes twitch { from { transform: rotate(-12deg); } to { transform: rotate(14deg); } }

#g-drago #smoke { transform-box: view-box; transform-origin: 680px 560px; }
#g-drago #smoke.go { animation: smoke 1.1s ease-out forwards; }
@keyframes smoke { 0% { opacity:.95; transform: translate(0,0) scale(.4); } 60% { opacity:.9; } 100% { opacity:0; transform: translate(-170px,-10px) scale(1.6); } }

#g-drago #heroInner { transform-box: fill-box; transform-origin: 50% 100%; }
#g-drago #hero.walking .legA { animation: stepA .32s linear infinite; }
#g-drago #hero.walking .legB { animation: stepA .32s linear infinite reverse; }
#g-drago #hero.walking #heroInner { animation: bob .32s ease-in-out infinite; }
@keyframes stepA { 0%,100% { transform: translate(-4px,0); } 50% { transform: translate(4px,-6px); } }
@keyframes bob { 50% { transform: translateY(-4px); } }
#g-drago #hero.tumble #heroInner { transform-origin: 50% 55%; animation: tumble .8s ease-in-out; }
@keyframes tumble { 0% { transform: translateY(0) rotate(0); } 50% { transform: translateY(-70px) rotate(-180deg); } 100% { transform: translateY(0) rotate(-360deg); } }
#g-drago #hero.freeze #heroInner { animation: none; }

#g-drago #hint { transition: opacity .4s; }
#g-drago #hint .ripple { transform-box: fill-box; transform-origin: 50% 50%; animation: ripple 1.4s ease-out infinite; }
@keyframes ripple { from { transform: scale(.6); opacity:.9; } to { transform: scale(1.6); opacity:0; } }

#g-drago .slot { transition: transform .4s cubic-bezier(.3,1.6,.6,1); transform-box: fill-box; transform-origin: 50% 50%; }
#g-drago .slot.full { transform: scale(1.15); }
#g-drago #finale { transition: opacity .5s; }
#g-drago .bigGem { transform-box: fill-box; transform-origin: 50% 50%; animation: gemIn .6s cubic-bezier(.3,1.6,.6,1) backwards; }
@keyframes gemIn { from { transform: scale(0) rotate(-90deg); } to { transform: scale(1) rotate(0); } }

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
#g-drago .endBtns .kid-btn { position: static; width: 120px; height: 120px; }
#g-drago .endBtns .kid-btn svg { width: 64px; height: 64px; }
`;

  function gemShape(size, color) {
    const s = size;
    return `<polygon points="0,${-s} ${s * 0.85},${-s * 0.25} ${s * 0.55},${s} ${-s * 0.55},${s} ${-s * 0.85},${-s * 0.25}" fill="${color}" stroke="#fff" stroke-width="${Math.max(2, s / 8)}" stroke-linejoin="round"/>
      <polygon points="0,${-s * 0.55} ${s * 0.4},${-s * 0.15} 0,${s * 0.3} ${-s * 0.4},${-s * 0.15}" fill="#fff" opacity=".35"/>`;
  }

  const ICON_MAP = `<svg viewBox="0 0 64 64"><path d="M8,14 L24,8 L40,14 L56,8 V50 L40,56 L24,50 L8,56 Z" fill="#FFF7E0" stroke="#2B2440" stroke-width="4" stroke-linejoin="round"/><path d="M24,8 V50 M40,14 V56" stroke="#2B2440" stroke-width="4"/><circle cx="47" cy="28" r="5" fill="#D2553A"/></svg>`;
  const ICON_PLAY = `<svg viewBox="0 0 64 64"><path d="M14,8 L56,32 L14,56 Z" fill="#fff" stroke="#2B2440" stroke-width="5" stroke-linejoin="round"/></svg>`;
  const ICON_AGAIN = `<svg viewBox="0 0 64 64"><path d="M50,32 A18,18 0 1 1 40,16" fill="none" stroke="#2B2440" stroke-width="7" stroke-linecap="round"/><path d="M34,6 L46,16 L33,24 Z" fill="#2B2440"/></svg>`;

  /* ---------------- logica del gioco ---------------- */
  let root, svg, els, state, raf, onExit;

  function mount(container, ctx) {
    onExit = ctx.exit;
    const cfg = Store.game('drago');
    if (!document.getElementById('css-drago')) {
      const st = document.createElement('style'); st.id = 'css-drago'; st.textContent = CSS;
      document.head.appendChild(st);
    }
    container.innerHTML = `<div id="g-drago">${sceneSVG()}
      <button class="kid-btn corner" aria-label="Mappa">${ICON_MAP}</button>
      <button class="start" aria-label="Inizia">${ICON_PLAY}</button>
      <div class="endBtns"><button class="kid-btn again" aria-label="Ancora">${ICON_AGAIN}</button><button class="kid-btn home" aria-label="Mappa">${ICON_MAP}</button></div>
    </div>`;
    root = container.querySelector('#g-drago');
    svg = root.querySelector('svg');
    els = {
      big: svg.querySelector('#big'), smoke: svg.querySelector('#smoke'),
      hero: svg.querySelector('#hero'), carry: svg.querySelector('#carry'),
      slots: svg.querySelector('#slots'), hint: svg.querySelector('#hint'),
      finale: svg.querySelector('#finale'), finaleGems: svg.querySelector('#finaleGems'),
      pileGems: svg.querySelector('#pileGems'), path: svg.querySelector('#path'),
      start: root.querySelector('.start'), endBtns: root.querySelector('.endBtns')
    };

    // pietre del sentiero
    let stones = '';
    for (let x = PATH_X0 - 20; x < PATH_X1 + 40; x += 58) {
      stones += `<ellipse cx="${x}" cy="${GROUND_Y + 6 + (x % 3) * 2}" rx="24" ry="9"/>`;
    }
    els.path.innerHTML = stones;
    // gemme sparse sul mucchio
    let pile = '';
    [[830, 640, 0], [880, 610, 1], [930, 625, 2], [1100, 615, 3], [1140, 645, 4], [800, 660, 1], [1000, 660, 2], [1170, 662, 0]].forEach(([x, y, c]) => {
      pile += `<g transform="translate(${x},${y})">${gemShape(12, GEM_COLORS[c])}</g>`;
    });
    els.pileGems.innerHTML = pile;
    drawSlots(0);

    state = {
      level: cfg.level, cfg: LEVELS[cfg.level],
      running: false, paused: false, pointers: new Set(),
      x: 0, gems: 0, phase: 'sleep', phaseEnd: 0, phaseStart: 0,
      lockedUntil: 0, needsRelease: false, celebrating: false,
      lastStep: 0, last: 0, firstSleep: true,
      // misure per i genitori
      m: { awakes: 0, stops: 0, still: 0, caught: 0, stirs: 0, stirStops: 0, reactions: [] },
      awakeRec: null, stirHolding: false, startedAt: Date.now(), logged: false
    };
    setPhase('sleep', 0);

    root.querySelector('.corner').addEventListener('click', () => leave());
    els.endBtns.querySelector('.home').addEventListener('click', () => leave());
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
  }

  function drawSlots(n) {
    let s = '';
    for (let i = 0; i < GEMS_PER_GAME; i++) {
      const x = (i - (GEMS_PER_GAME - 1) / 2) * 80;
      s += `<g transform="translate(${x},0)">` + (i < n
        ? `<g class="slot full">${gemShape(24, GEM_COLORS[i % GEM_COLORS.length])}</g>`
        : `<g class="slot"><polygon points="0,-24 20,-6 13,24 -13,24 -20,-6" fill="none" stroke="#8C80A8" stroke-width="4" stroke-dasharray="6 6" stroke-linejoin="round"/></g>`) + '</g>';
    }
    els.slots.innerHTML = s;
  }

  function startGame() {
    els.start.style.display = 'none';
    state.running = true;
    state.last = performance.now();
    // il primo sonno è lungo: la prima esperienza deve riuscire
    setPhase('sleep', state.level === 1 ? 6000 : 4500);
    Sound.startSnore();
    raf = requestAnimationFrame(loop);
  }

  function setPhase(p, dur) {
    const now = performance.now();
    const prev = state.phase;
    state.phase = p; state.phaseStart = now; state.phaseEnd = now + dur;
    els.big.setAttribute('class', p);
    if (!state.running) return;

    if (p === 'sleep') { Sound.startSnore(); }
    if (p === 'stir')  { Sound.snort(); state.m.stirs++; state.stirHolding = holding(); }
    if (p === 'warn')  { Sound.stopSnore(); Sound.stirring(); }
    if (p === 'awake') {
      Sound.awake();
      state.m.awakes++;
      state.awakeRec = { holding: holding(), caught: false, done: false };
      if (!state.awakeRec.holding) { state.m.still++; state.awakeRec.done = true; }
    }
    if (p === 'yawn')  { Sound.yawn(); }
    if (prev === 'awake' && state.awakeRec && !state.awakeRec.done) {
      // è rimasto premuto per tutta la veglia senza essere visto (succede solo se era bloccato dal rotolone)
      state.awakeRec.done = true;
    }
  }

  function nextPhase() {
    const c = state.cfg;
    switch (state.phase) {
      case 'sleep':
        if (Math.random() < c.stir && !state.firstSleep) setPhase('stir', 900);
        else setPhase('warn', c.warn);
        state.firstSleep = false;
        break;
      case 'stir':
        setPhase('sleep', rand(c.sleep[0] * 0.5, c.sleep[1] * 0.6));
        break;
      case 'warn':
        setPhase('awake', rand(c.awake[0], c.awake[1]));
        break;
      case 'awake':
        setPhase('yawn', 900);
        break;
      case 'yawn':
        setPhase('sleep', rand(c.sleep[0], c.sleep[1]));
        break;
    }
  }

  const holding = () => state.pointers.size > 0;

  function onDown(e) {
    if (e.target.closest && e.target.closest('button')) return;
    Sound.unlock();
    try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    state.pointers.add(e.pointerId);
    state.holdStart = performance.now();
    els.hint.style.opacity = 0;
  }

  function onUp(e) {
    state.pointers.delete(e.pointerId);
    if (holding()) return;
    state.needsRelease = false;
    const now = performance.now();
    // rilascio durante la veglia: misuro il tempo di reazione
    if (state.phase === 'awake' && state.awakeRec && !state.awakeRec.done && state.awakeRec.holding) {
      state.m.stops++;
      state.m.reactions.push(Math.round(now - state.phaseStart));
      state.awakeRec.done = true;
    }
    // rilascio durante il preavviso: si è fermato in tempo, ottimo
    if (state.phase === 'warn') state.stoppedOnWarn = true;
    if (state.phase === 'stir' && state.stirHolding) { state.m.stirStops++; state.stirHolding = false; }
  }

  function clearPointers() { state && state.pointers.clear(); }

  function onVisibility() {
    if (!state) return;
    if (document.hidden) {
      state.paused = true; state.pausedAt = performance.now();
      Sound.stopSnore(); clearPointers();
    } else if (state.running && state.paused) {
      // riprende da dove era: sposto in avanti i tempi della fase corrente
      const now = performance.now();
      const gap = now - state.pausedAt;
      state.phaseStart += gap; state.phaseEnd += gap; state.lockedUntil += gap;
      state.paused = false; state.last = now;
      if (state.phase === 'sleep' || state.phase === 'stir') Sound.startSnore();
    }
  }

  function caught(now) {
    state.m.caught++;
    if (state.awakeRec) { state.awakeRec.caught = true; state.awakeRec.done = true; }
    Sound.puff();
    els.smoke.classList.remove('go'); void els.smoke.getBBox(); els.smoke.classList.add('go');
    els.hero.classList.remove('walking');
    els.hero.classList.add('tumble');
    state.lockedUntil = now + 1300;
    state.needsRelease = true;
    const from = state.x, to = Math.max(0, state.x - 18), t0 = now;
    const slide = (t) => {
      if (!state) return;
      const k = Math.min(1, (t - t0) / 700);
      state.x = from + (to - from) * (1 - Math.pow(1 - k, 3));
      placeHero();
      if (k < 1) requestAnimationFrame(slide);
    };
    requestAnimationFrame(slide);
    setTimeout(() => els && els.hero.classList.remove('tumble'), 820);
  }

  function placeHero() {
    const px = PATH_X0 + (PATH_X1 - PATH_X0) * (state.x / 100);
    els.hero.setAttribute('transform', `translate(${px.toFixed(1)},${GROUND_Y})`);
  }

  function grabGem(now) {
    state.celebrating = true;
    els.hero.classList.remove('walking');
    const color = GEM_COLORS[state.gems % GEM_COLORS.length];
    els.carry.querySelector('polygon').setAttribute('fill', color);
    els.carry.setAttribute('opacity', 1);
    Sound.gem();
    state.gems++;
    Store.addGems(1);
    setTimeout(() => {
      if (!els) return;
      drawSlots(state.gems);
      els.carry.setAttribute('opacity', 0);
      if (state.gems >= GEMS_PER_GAME) return finish();
      // il cucciolo torna all'inizio del sentiero
      state.x = 0; placeHero();
      state.celebrating = false;
      state.needsRelease = true;
    }, 1400);
  }

  function finish() {
    state.running = false;
    Sound.stopSnore();
    Sound.fanfare();
    let g = '';
    for (let i = 0; i < GEMS_PER_GAME; i++) {
      const x = (i - (GEMS_PER_GAME - 1) / 2) * 170;
      g += `<g transform="translate(${x},0)"><g class="bigGem" style="animation-delay:${i * 0.25}s">${gemShape(60, GEM_COLORS[i % GEM_COLORS.length])}</g></g>`;
    }
    els.finaleGems.innerHTML = g;
    els.finale.setAttribute('opacity', 1);
    els.endBtns.classList.add('show');
    logSession(true);
  }

  function loop(now) {
    if (!state || !state.running) return;
    const dt = Math.min(0.05, (now - state.last) / 1000);
    state.last = now;
    if (state.paused) { raf = requestAnimationFrame(loop); return; }

    if (now >= state.phaseEnd) nextPhase();

    const canMove = holding() && !state.needsRelease && !state.celebrating && now >= state.lockedUntil;

    // il drago vede chi si muove mentre è sveglio
    if (state.phase === 'awake' && holding() && state.awakeRec && !state.awakeRec.caught && now >= state.lockedUntil && !state.celebrating) {
      const sinceAwake = now - state.phaseStart;
      const pressedAfter = state.holdStart > state.phaseStart;
      const limit = pressedAfter ? 250 : state.cfg.grace;
      const sincePress = now - Math.max(state.phaseStart, state.holdStart);
      if ((pressedAfter ? sincePress : sinceAwake) > limit) caught(now);
    }

    if (canMove && state.phase !== 'awake') {
      state.x = Math.min(100, state.x + state.cfg.speed * dt);
      els.hero.classList.add('walking');
      placeHero();
      if (now - state.lastStep > 320) { Sound.step(); state.lastStep = now; }
      if (state.x >= 100) grabGem(now);
    } else if (!els.hero.classList.contains('tumble')) {
      els.hero.classList.remove('walking');
    }

    raf = requestAnimationFrame(loop);
  }

  /* Livello automatico: sale se la partita è andata liscia, scende se il drago
     lo ha visto spesso. Il bambino non vede mai il numero del livello. */
  function adapt() {
    const g = Store.game('drago');
    if (!g.auto) return;
    const m = state.m;
    if (m.caught <= 1 && m.awakes >= 3 && g.level < 5) g.level++;
    else if (m.caught >= 5 && g.level > 1) g.level--;
    Store.save();
  }

  function logSession(completed) {
    if (state.logged) return;
    if (state.m.awakes === 0 && state.gems === 0) return;
    state.logged = true;
    const r = state.m.reactions;
    Store.logSession('drago', {
      date: new Date().toISOString(),
      level: state.level,
      completed,
      gems: state.gems,
      seconds: Math.round((Date.now() - state.startedAt) / 1000),
      awakes: state.m.awakes,
      stops: state.m.stops,
      still: state.m.still,
      caught: state.m.caught,
      stirs: state.m.stirs,
      stirStops: state.m.stirStops,
      avgReaction: r.length ? Math.round(r.reduce((a, b) => a + b, 0) / r.length) : null
    });
    if (completed) adapt();
  }

  function leave() {
    Sound.tap();
    if (state && state.running) logSession(false);
    unmount();
    onExit && onExit();
  }

  function unmount() {
    cancelAnimationFrame(raf);
    Sound.stopSnore();
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('blur', clearPointers);
    if (root) root.remove();
    root = svg = els = state = null;
  }

  Games.register({
    id: 'drago',
    title: 'Il drago che dorme',
    skill: 'Inibizione e attesa',
    levels: LEVELS,
    mount, unmount,
    _debug: () => state,   // solo per i test automatici
    /* testo per l'area genitori */
    guide: [
      'Si tiene premuto lo schermo per far camminare il cucciolo. Quando il drago si sveglia si stacca il dito e si aspetta che torni a dormire.',
      'Segnali del risveglio: smette di russare, compare il punto esclamativo, la coda si agita e l\'occhio si socchiude. Poi l\'occhio si apre.',
      'Se il drago lo vede muoversi, sbuffa una nuvola e il cucciolo rotola indietro di qualche passo. Non si perde mai e le gemme prese restano.',
      'Dal livello 3 il drago a volte sbuffa nel sonno senza svegliarsi: si può continuare a camminare. Fermarsi lo stesso non è un errore.',
      'Il livello sale da solo se la partita va liscia (al massimo un rotolone) e scende se i rotoloni sono 5 o più.'
    ]
  });
})();
