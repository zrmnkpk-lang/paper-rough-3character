/* Persistent Three.js (WebGL2) + GSAP storybook stage bridge for《折昼残章 · 同行之书》.
 * Phase 1: Single-spine 3D hardcover opening + GLSL inextensible curved page-turn + coordinate sync.
 * Phase 2: 3D origami pop-up cutouts (0° <-> 82° fold + back.out(1.35)), dual flickering candles (±6%),
 *          GPU warm-gold floating dust (with page-turn wind impulse), and Perlin cool mist shader.
 * Automatically falls back to DOM + Canvas 2D PaperTurn when WebGL2 or inline file:// textures are unavailable. */
(function (global) {
 'use strict';

 const FOV_DEG = 30;
 const VIRTUAL_W = 1920;
 const VIRTUAL_H = 1080;
 const WORLD_H = 10.8; // 1 world unit = 100 virtual px at 1080p
 const HALF_FOV_TAN = Math.tan((FOV_DEG * Math.PI) / 360);
 const CAM_DIST = (WORLD_H * 0.5) / HALF_FOV_TAN;
 const MAX_DPR = 2;
 const SHEET_SEG_X = 44;
 const SHEET_SEG_Y = 44;
 const FOLD_RAD = (82 * Math.PI) / 180; // 0° upright <-> 82° folded onto page

 const isFileProtocol = () => global.location && global.location.protocol === 'file:';

 // Asymmetric cotton-rag page-turn ease: slight corner lift resistance -> quick crest sweep -> damped landing.
 function paperEase(t) {
  const c = Math.max(0, Math.min(1, t));
  if (c < 0.25) return 0.16 * Math.pow(c / 0.25, 1.45);
  if (c < 0.72) {
   const u = (c - 0.25) / 0.47;
   return 0.16 + 0.68 * (u * u * (3 - 2 * u));
  }
  const u = (c - 0.72) / 0.28;
  return 0.84 + 0.16 * (1 - Math.pow(1 - u, 2.6));
 }

 function backOut(t, overshoot = 1.35) {
  const c = Math.max(0, Math.min(1, t)) - 1;
  return 1 + (overshoot + 1) * c * c * c + overshoot * c * c;
 }

 function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
 }

 function lerp(a, b, t) {
  return a + (b - a) * t;
 }

 function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
 }

 // Pop-up scene definitions anchored to live DOM elements (keeps hitboxes & accessibility intact).
 const POPUP_SPECS = Object.freeze({
  forest: [
   { id: 'pine-mid', url: 'assets/popup-pine-right.webp', selector: '.origami-pine.pine-mid img', zOrder: 1, zOffset: -0.06, swayAmp: 0.018, swayFreq: 0.85, phase: 1.7, foldDelay: 0.03, shadowScale: 0.78 },
   { id: 'tavern-bldg', url: 'assets/tavern-building.webp', selector: '.tavern-hotspot .tavern-card-img', zOrder: 2, zOffset: 0.0, swayAmp: 0.011, swayFreq: 1.15, phase: 0.4, foldDelay: 0.06, shadowScale: 0.92 },
   { id: 'pine-left', url: 'assets/popup-pine-left.webp', selector: '.origami-pine.pine-left img', zOrder: 3, zOffset: 0.06, swayAmp: 0.016, swayFreq: 0.78, phase: 0.0, foldDelay: 0.10, shadowScale: 0.84 },
   { id: 'pine-right', url: 'assets/popup-pine-right.webp', selector: '.origami-pine.pine-right img', zOrder: 3, zOffset: 0.06, swayAmp: 0.017, swayFreq: 0.72, phase: 2.4, foldDelay: 0.14, shadowScale: 0.84 }
  ],
  tavern: [
   { id: 'tavern-walls', url: 'assets/popup-tavern-walls.webp', selector: '.origami-tavern-walls img', zOrder: 1, zOffset: -0.08, swayAmp: 0.0, swayFreq: 0.0, phase: 0.0, foldDelay: 0.02, shadowScale: 0.88 },
   { id: 'tavern-keeper', url: 'assets/tavern-keeper.webp', selector: '.tavern-keeper-img', zOrder: 2, zOffset: 0.0, swayAmp: 0.016, swayFreq: 1.05, phase: 0.9, foldDelay: 0.12, shadowScale: 0.65 },
   { id: 'tavern-bar', url: 'assets/popup-tavern-bar.webp', selector: '.origami-tavern-bar img', zOrder: 3, zOffset: 0.07, swayAmp: 0.0, swayFreq: 0.0, phase: 0.0, foldDelay: 0.18, shadowScale: 0.86 }
  ]
 });

 const MIST_COLORS = Object.freeze({
  forest: [0.35, 0.45, 0.52],
  ch0: [0.31, 0.42, 0.45],
  ch1: [0.30, 0.36, 0.50],
  ch2: [0.39, 0.35, 0.46]
 });

 function createStageEngine() {
  let canvas = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let ready = false;
  let mode = 'fallback';
  let quality = 'high';
  let reducedMotion = false;
  let layerMode = 'idle';
  let currentScene = 'cover';
  let currentChapter = 0;
  let layoutMode = 'desktop-book';
  let paused = false;
  let speed = 1;
  let vw = 1280;
  let vh = 720;
  let dpr = 1;

  let inlinePromise = null;
  let inlineReady = false;
  let portraitInlinePromise = null;
  let portraitInlineReady = false;
  let activeCleanup = null;
  let activeTl = null;
  let renderTicker = null;
  let transitionActive = false;

  // Phase 3 interactive & combat VFX state
  let waxHaloMesh = null;
  let waxHaloMat = null;
  let waxHover = 0;
  let waxHoverTarget = 0;
  let waxSpinAngle = 0;
  let waxHaloEnabled = true;
  let waxCustomRect = null;
  let loadingSparkMesh = null;
  let loadingSparkMat = null;
  let loadingPct = 0;
  let loadingTrackRect = null;
  let loadingSparkAlpha = 0;
  let transientFXGroup = null;
  let transientFXList = []; // wax burst shockwave + ember particles
  let ultGroup = null;
  let ultTl = null;
  let ultTicker = null;
  let ultActive = false;
  let ultBannerEl = null;
  let ultShakeEl = null;
  let activeTrails = []; // battle projectile light trails synced to battle clock
  let lastBattleClock = 0;

  // Ambient loop state (Phase 2)
  let ambientRaf = 0;
  let ambientRunning = false;
  let ambientTime = 0;
  let lastAmbientTs = 0;
  let windImpulse = 0;
  let windOffset = 0;
  let candleLInt = 1.0;
  let candleRInt = 1.0;
  let atmosphereCfg = { candles: true, dust: true, mist: true };

  // Shared GPU resources (allocated once, disposed cleanly)
  let sharedSheetGeo = null;
  let sharedShadowGeo = null;
  let sharedPlaneGeo = null;
  let sharedPopupGeo = null; // bottom-pivoted [x:-0.5..0.5, y:0..1]
  let sharedBoxGeo = null;
  let maxAnisotropy = 1;

  // Scene hierarchy groups
  let candleLightL = null;
  let candleLightR = null;
  let ambientGroup = null;
  let candlePoolL = null;
  let candlePoolR = null;
  let mistMesh = null;
  let mistMat = null;
  let dustPoints = null;
  let dustMat = null;
  let dustGeo = null;
  let dustCount = 0;
  let popupGroup = null;
  let activePopupScene = 'none';
  let popupFoldGlobal = 1.0;
  let popupItems = []; // [{ id, spec, mesh, mat, shadowMesh, shadowMat, hover, hoverTarget, fold }]
  let popupTween = null;

  const rawImages = new Map();     // url -> { img, ready, promise, failed }
  const textures = new Map();      // cacheKey -> THREE.Texture
  const leafTextures = new Map();  // key -> THREE.CanvasTexture
  let battleFXGroup = null;
  let activeGroup = null;

  function applyBodyMode() {
   if (!global.document || !document.body) return;
   document.body.classList.toggle('stage-webgl', mode === 'webgl');
   document.body.dataset.stageMode = mode;
   document.body.dataset.stageQuality = quality;
  }

  function updateCanvasLayer() {
   if (!canvas) return;
   canvas.dataset.layer = layerMode;
   if (layerMode === 'overlay') {
    canvas.style.zIndex = currentScene === 'battle' ? '48' : '35';
   } else if (layerMode === 'ult') {
    canvas.style.zIndex = '60';
   } else if (layerMode === 'back') {
    if (currentScene === 'prologue' || currentScene === 'tavern' || currentScene === 'departure') {
     // Above .book-open-base (z:2), below .tavern-cast / .depart-trail / .tavern-hotspot (z:14+) & HUD arrows (z:26)
     canvas.style.zIndex = '10';
    } else if (currentScene === 'cover') {
     // Wax halo + floating study dust above cover book (below .cover-desk-props at z:22)
     canvas.style.zIndex = '14';
    } else if (currentScene === 'loading') {
     // Loading-bar GLSL spark bead + subtle study dust above .loading-bar-wrap (z:14), below .desk-bar (z:30)
     canvas.style.zIndex = '25';
    } else {
     // Battle: above .plate (0) and .world::before corner clear (1), below .stage-props (4) & .board (6)
     canvas.style.zIndex = '2';
    }
   } else {
    canvas.style.zIndex = '0';
   }
  }

  function sceneSupportsAmbient() {
   if (!ready || mode !== 'webgl') return false;
   if (layoutMode === 'portrait-tavern' || layoutMode === 'portrait-book') return currentScene === 'battle' || currentScene === 'loading' || currentScene === 'cover';
   return currentScene === 'cover' || currentScene === 'prologue' || currentScene === 'tavern' || currentScene === 'departure' || currentScene === 'loading' || currentScene === 'battle';
  }

  function syncAmbientLoopState() {
   const want = (sceneSupportsAmbient() || transientFXList.length > 0) && !paused && !(global.document && document.hidden);
   if (want && !ambientRunning) {
    ambientRunning = true;
    lastAmbientTs = performance.now();
    ambientRaf = global.requestAnimationFrame(ambientTick);
   } else if (!want && ambientRunning) {
    ambientRunning = false;
    global.cancelAnimationFrame(ambientRaf);
    ambientRaf = 0;
   }
   // If scene doesn't use ambient and no transition/ult is active, clear cleanly to save power.
   if (!sceneSupportsAmbient() && !transitionActive && !ultActive && !transientFXList.length && renderer && scene && camera) {
    setLayerMode('idle');
    renderer.clear();
   }
  }

  function setLayerMode(next) {
   layerMode = next || 'idle';
   updateCanvasLayer();
   if (layerMode === 'idle' && renderer && scene && camera && !transitionActive) {
    renderer.clear();
   }
  }

  function screenToWorld(px, py, planeZ = 0) {
   const aspect = vw / Math.max(1, vh);
   const halfH = WORLD_H * 0.5;
   const halfW = halfH * aspect;
   const ndcX = (px / Math.max(1, vw)) * 2 - 1;
   const ndcY = -(py / Math.max(1, vh)) * 2 + 1;
   const scale = (CAM_DIST - planeZ) / CAM_DIST;
   return { x: ndcX * halfW * scale, y: ndcY * halfH * scale, z: planeZ };
  }

  function worldToScreen(vec3) {
   if (!camera) return { x: 0, y: 0, visible: false };
   const v = new THREE.Vector3(vec3.x, vec3.y, vec3.z || 0);
   v.project(camera);
   return {
    x: (v.x * 0.5 + 0.5) * vw,
    y: (-v.y * 0.5 + 0.5) * vh,
    visible: v.z >= -1 && v.z <= 1
   };
  }

  function syncAnchorBox(el) {
   if (!el || !el.getBoundingClientRect) return null;
   const b = el.getBoundingClientRect();
   if (b.width <= 1 || b.height <= 1) return null;
   return { left: b.left, top: b.top, width: b.width, height: b.height };
  }

  function getBookGeoWorld(pageBox, fullBleed = false) {
   const portrait = vw <= vh;
   let raw;
   if (fullBleed) {
    const pad = 1.003;
    raw = {
     spineX: vw * 0.5,
     topY: 0,
     botY: vh,
     spineTopY: 0,
     spineBotY: vh,
     topHalfW: vw * 0.5 * pad,
     botHalfW: vw * 0.5 * pad,
     topLift: portrait ? 0.04 : 0.065,
     botLift: portrait ? 0.02 : 0.03
    };
   } else {
    raw = global.PaperTurn?.getGeometry && !pageBox
     ? global.PaperTurn.getGeometry(vw, vh, portrait, pageBox)
     : (pageBox && pageBox.width > 120 && pageBox.height > 120
      ? {
       spineX: pageBox.left + pageBox.width * 0.5,
       topY: pageBox.top + pageBox.height * 0.059,
       botY: pageBox.top + pageBox.height * 0.828,
       spineTopY: pageBox.top + pageBox.height * 0.082,
       spineBotY: pageBox.top + pageBox.height * 0.870,
       topHalfW: pageBox.width * 0.332,
       botHalfW: pageBox.width * 0.398,
       topLift: portrait ? 0.09 : 0.13,
       botLift: portrait ? 0.045 : 0.055
      }
      : {
       spineX: vw * 0.5,
       topY: vh * 0.08,
       botY: vh * 0.88,
       spineTopY: vh * 0.105,
       spineBotY: vh * 0.90,
       topHalfW: vw * (portrait ? 0.48 : 0.41),
       botHalfW: vw * (portrait ? 0.49 : 0.46),
       topLift: portrait ? 0.09 : 0.13,
       botLift: portrait ? 0.045 : 0.055
      });
   }

   const pxToW = WORLD_H / Math.max(1, vh);
   const pTop = screenToWorld(raw.spineX, raw.topY, 0);
   const pBot = screenToWorld(raw.spineX, raw.botY, 0);
   const pSpTop = screenToWorld(raw.spineX, raw.spineTopY, 0);
   const pSpBot = screenToWorld(raw.spineX, raw.spineBotY, 0);
   return {
    raw,
    spineX: pTop.x,
    topY: pTop.y,
    botY: pBot.y,
    spineTopY: pSpTop.y,
    spineBotY: pSpBot.y,
    topHalfW: raw.topHalfW * pxToW,
    botHalfW: raw.botHalfW * pxToW,
    topLift: raw.topLift,
    botLift: raw.botLift,
    spineArch: fullBleed ? 0 : (pTop.y - pBot.y) * 0.0115
   };
  }

  function resize(nextW, nextH) {
   vw = Math.max(320, Math.round(nextW || global.innerWidth || VIRTUAL_W));
   vh = Math.max(320, Math.round(nextH || global.innerHeight || VIRTUAL_H));
   dpr = Math.min(global.devicePixelRatio || 1, quality === 'low' ? 1.25 : MAX_DPR);
   if (currentScene === 'tavern') layoutMode = vw <= vh ? 'portrait-tavern' : 'desktop-book';
   else if (currentScene === 'prologue' || currentScene === 'departure') layoutMode = vw <= vh ? 'portrait-book' : 'desktop-book';
   if (global.document && document.body) {
    document.body.dataset.stageLayout = layoutMode;
   }
   if (!renderer || !camera) return;
   camera.aspect = vw / vh;
   camera.position.set(0, 0, CAM_DIST);
   camera.lookAt(0, 0, 0);
   camera.updateProjectionMatrix();
   renderer.setPixelRatio(dpr);
   renderer.setSize(vw, vh, false);
   if (dustMat) {
    dustMat.uniforms.uPixelRatio.value = dpr;
    dustMat.uniforms.uHalfSpan.value.set((WORLD_H * 0.5) * (vw / Math.max(1, vh)), WORLD_H * 0.5);
   }
   updateAtmosphereLayout();
   syncPopupTransforms(0);
   if (transitionActive || sceneSupportsAmbient()) {
    renderer.render(scene, camera);
   }
   syncAmbientLoopState();
  }

  function ensureInlineTexturesLoaded() {
   if (!isFileProtocol()) {
    inlineReady = true;
    return Promise.resolve(true);
   }
   if (global.StageInlineTextures) {
    inlineReady = true;
    return Promise.resolve(true);
   }
   if (inlinePromise) return inlinePromise;
   inlinePromise = new Promise(resolve => {
    const s = document.createElement('script');
    s.src = 'assets/stage-textures-inline.js?v=4';
    s.async = true;
    s.onload = () => {
     inlineReady = Boolean(global.StageInlineTextures);
     resolve(inlineReady);
    };
    s.onerror = () => {
     inlineReady = false;
     resolve(false);
    };
    document.head.appendChild(s);
   });
   return inlinePromise;
  }

  function ensurePortraitTexturesLoaded() {
   if (!isFileProtocol()) {
    portraitInlineReady = true;
    return Promise.resolve(true);
   }
   if (global.StageInlinePortraits) {
    portraitInlineReady = true;
    return Promise.resolve(true);
   }
   if (portraitInlinePromise) return portraitInlinePromise;
   portraitInlinePromise = new Promise(resolve => {
    const s = document.createElement('script');
    s.src = 'assets/stage-portraits-inline.js?v=1';
    s.async = true;
    s.onload = () => {
     portraitInlineReady = Boolean(global.StageInlinePortraits);
     resolve(portraitInlineReady);
    };
    s.onerror = () => {
     portraitInlineReady = false;
     resolve(false);
    };
    document.head.appendChild(s);
   });
   return portraitInlinePromise;
  }

  function stripQuery(url) {
   return String(url || '').split('?')[0];
  }

  function resolveSourceURL(url) {
   if (!url) return '';
   if (isFileProtocol()) {
    const bare = stripQuery(url);
    if (global.StageInlineTextures && global.StageInlineTextures[bare]) return global.StageInlineTextures[bare];
    if (global.StageInlinePortraits && global.StageInlinePortraits[bare]) return global.StageInlinePortraits[bare];
   }
   return url;
  }

  function canUploadToWebGL(url) {
   if (!isFileProtocol()) return true;
   const bare = stripQuery(url);
   return Boolean(
    (global.StageInlineTextures && global.StageInlineTextures[bare]) ||
    (global.StageInlinePortraits && global.StageInlinePortraits[bare])
   );
  }

  function loadImageRecord(url) {
   const bare = stripQuery(url);
   let rec = rawImages.get(bare);
   if (rec && (!rec.failed || (inlineReady && canUploadToWebGL(bare)))) {
    if (!rec.failed) return rec;
   }
   const img = new Image();
   img.decoding = 'async';
   let resolveP;
   const promise = new Promise(res => { resolveP = res; });
   rec = { img, ready: false, failed: false, srcUsed: '', promise };
   rawImages.set(bare, rec);

   const src = resolveSourceURL(url);
   rec.srcUsed = src;
   img.onload = () => {
    rec.ready = img.naturalWidth > 0;
    rec.failed = !rec.ready;
    resolveP(rec.ready);
   };
   img.onerror = () => {
    rec.failed = true;
    resolveP(false);
   };
   img.src = src;
   if (img.complete && img.naturalWidth > 0) {
    rec.ready = true;
    resolveP(true);
   }
   return rec;
  }

  function configureTex(tex, clampEdge = true) {
   // Raw sRGB bytes for ShaderMaterial outputs (exact parity with DOM art).
   tex.colorSpace = THREE.NoColorSpace;
   tex.anisotropy = maxAnisotropy;
   tex.wrapS = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
   tex.wrapT = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
   tex.minFilter = THREE.LinearMipmapLinearFilter;
   tex.magFilter = THREE.LinearFilter;
   tex.generateMipmaps = true;
   tex.needsUpdate = true;
   return tex;
  }

  function getImageTexture(url) {
   const bare = stripQuery(url);
   if (textures.has(bare)) return textures.get(bare);
   if (!canUploadToWebGL(bare)) return null;
   const rec = loadImageRecord(url);
   if (!rec.ready) return null;
   const tex = configureTex(new THREE.Texture(rec.img), true);
   tex.flipY = true;
   textures.set(bare, tex);
   return tex;
  }

  function drawAntiqueLeaf(kind) {
   const W = quality === 'low' ? 768 : 1024;
   const H = quality === 'low' ? 460 : 614;
   const c = document.createElement('canvas');
   c.width = W;
   c.height = H;
   const ctx = c.getContext('2d');

   if (kind === 'innerCover') {
    // Collector's-edition dark morocco leather turn-in + gilded marbled mat + tipped-in moonlit forest frontispiece.
    ctx.fillStyle = '#151a27';
    ctx.fillRect(0, 0, W, H);
    // Subtle leather grain speckle
    for (let i = 0; i < 650; i++) {
     const lx = ((i * 271.7) % 1) * W;
     const ly = ((i * 521.3) % 1) * H;
     ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 158, 0.032)' : 'rgba(4, 6, 12, 0.16)';
     ctx.fillRect(lx, ly, 2, 2);
    }

    const padX = W * 0.052, padY = H * 0.042;
    const iw = W - padX * 2, ih = H - padY * 2;
    // Deep nocturnal indigo-slate marbled endpaper panel
    const mg = ctx.createRadialGradient(W * 0.5, H * 0.44, W * 0.06, W * 0.5, H * 0.5, W * 0.64);
    mg.addColorStop(0, '#243044');
    mg.addColorStop(0.58, '#1a2232');
    mg.addColorStop(1, '#121622');
    ctx.fillStyle = mg;
    ctx.fillRect(padX, padY, iw, ih);

    // Delicate antique gold-leaf marbling ribbons
    ctx.save();
    ctx.beginPath();
    ctx.rect(padX, padY, iw, ih);
    ctx.clip();
    for (let k = 0; k < 14; k++) {
     ctx.strokeStyle = k % 3 === 0 ? 'rgba(218, 178, 98, 0.13)' : 'rgba(128, 152, 184, 0.09)';
     ctx.lineWidth = k % 3 === 0 ? 1.4 : 2.2;
     ctx.beginPath();
     const yBase = padY + (k / 13) * ih;
     for (let x = padX; x <= padX + iw; x += 28) {
      const t = (x - padX) / iw;
      const y = yBase + Math.sin(t * 7.5 + k * 0.9) * 26 + Math.cos(t * 13.0 - k * 0.6) * 10;
      if (x === padX) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
     }
     ctx.stroke();
    }
    ctx.restore();

    // Tipped-in moonlit forest frontispiece (left half of actual spread-forest-art.webp!)
    const fx = padX + iw * 0.075, fy = padY + ih * 0.085;
    const fw = iw * 0.85, fh = ih * 0.64;
    const forestRec = loadImageRecord('assets/spread-forest-art.webp');
    ctx.save();
    // Soft warm parchment mat backing around the tipped-in illustration
    ctx.fillStyle = 'rgba(222, 198, 148, 0.92)';
    ctx.fillRect(fx - 7, fy - 7, fw + 14, fh + 14);
    ctx.beginPath();
    ctx.rect(fx, fy, fw, fh);
    ctx.clip();
    if (forestRec && forestRec.ready && canUploadToWebGL('assets/spread-forest-art.webp')) {
     const srcW = forestRec.img.naturalWidth * 0.5;
     const srcH = forestRec.img.naturalHeight;
     // Object-cover crop so the crescent moon, starry clouds, misted pines & stone path fill crisply
     const dstAspect = fw / fh;
     const srcAspect = srcW / Math.max(1, srcH);
     let sx = 0, sy = 0, sw = srcW, sh = srcH;
     if (srcAspect > dstAspect) {
      sw = srcH * dstAspect;
      sx = (srcW - sw) * 0.42;
     } else {
      sh = srcW / dstAspect;
      sy = (srcH - sh) * 0.25;
     }
     ctx.drawImage(forestRec.img, sx, sy, sw, sh, fx, fy, fw, fh);
     // Subtle antique folio tint + warm vignette matching book palette
     const tint = ctx.createLinearGradient(fx, fy, fx, fy + fh);
     tint.addColorStop(0, 'rgba(14, 22, 38, 0.26)');
     tint.addColorStop(0.55, 'rgba(20, 26, 34, 0.10)');
     tint.addColorStop(1, 'rgba(26, 18, 12, 0.44)');
     ctx.fillStyle = tint;
     ctx.fillRect(fx, fy, fw, fh);
    } else {
     const fallbackG = ctx.createLinearGradient(fx, fy, fx, fy + fh);
     fallbackG.addColorStop(0, '#1f2e47');
     fallbackG.addColorStop(1, '#1c2a2c');
     ctx.fillStyle = fallbackG;
     ctx.fillRect(fx, fy, fw, fh);
    }
    // Delicate antique gold astrolabe / compass lines over the tipped-in sky
    const acx = fx + fw * 0.5, acy = fy + fh * 0.47, ar = Math.min(fw, fh) * 0.34;
    ctx.strokeStyle = 'rgba(232, 194, 114, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(acx, acy, ar, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.arc(acx, acy, ar * 1.16, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // Cardinal ticks
    for (let a = 0; a < 8; a++) {
     const ang = (a / 8) * Math.PI * 2;
     ctx.beginPath();
     ctx.moveTo(acx + Math.cos(ang) * ar * 0.94, acy + Math.sin(ang) * ar * 0.94);
     ctx.lineTo(acx + Math.cos(ang) * ar * 1.22, acy + Math.sin(ang) * ar * 1.22);
     ctx.stroke();
    }
    // Inner dark edge vignette
    const vg = ctx.createRadialGradient(acx, acy, ar * 0.6, acx, acy, Math.max(fw, fh) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(8, 10, 18, 0.52)');
    ctx.fillStyle = vg;
    ctx.fillRect(fx, fy, fw, fh);
    ctx.restore();

    // Inner double gold border around tipped-in plate
    ctx.strokeStyle = 'rgba(218, 178, 102, 0.88)';
    ctx.lineWidth = Math.max(1.8, W * 0.0024);
    ctx.strokeRect(fx, fy, fw, fh);
    ctx.strokeStyle = 'rgba(130, 92, 42, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(fx - 7, fy - 7, fw + 14, fh + 14);

    // Lower collector's ex-libris cartouche plaque
    const cw = iw * 0.78, ch = ih * 0.145;
    const cx0 = W * 0.5 - cw * 0.5, cy0 = fy + fh + ih * 0.048;
    const cg = ctx.createLinearGradient(cx0, cy0, cx0, cy0 + ch);
    cg.addColorStop(0, '#232b3e');
    cg.addColorStop(1, '#141926');
    ctx.fillStyle = cg;
    ctx.fillRect(cx0, cy0, cw, ch);
    ctx.strokeStyle = 'rgba(220, 182, 104, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(cx0, cy0, cw, ch);
    ctx.strokeStyle = 'rgba(164, 122, 58, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx0 + 5, cy0 + 5, cw - 10, ch - 10);

    // Typography matching《折昼残章 · 同行之书》serif aesthetic
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f5dea6';
    ctx.font = '700 ' + Math.round(H * 0.056) + 'px "Noto Serif CJK SC","Songti SC",Georgia,serif';
    ctx.fillText('折 昼 残 章', W * 0.5, cy0 + ch * 0.39);
    ctx.fillStyle = 'rgba(218, 182, 114, 0.86)';
    ctx.font = '600 ' + Math.round(H * 0.022) + 'px Georgia,"Noto Serif CJK SC",serif';
    ctx.fillText('·  序  ·   暗 林 灯 火  ·', W * 0.5, cy0 + ch * 0.74);

    // Outer gilt leather tooling lines + ornate corner diamonds
    ctx.strokeStyle = 'rgba(212, 170, 92, 0.82)';
    ctx.lineWidth = Math.max(2.0, W * 0.0026);
    ctx.strokeRect(padX, padY, iw, ih);
    ctx.strokeStyle = 'rgba(176, 134, 68, 0.44)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(padX - 6, padY - 6, iw + 12, ih + 12);
    ctx.setLineDash([]);

    // Small crimson wax rosette echo above cartouche
    const wx = W * 0.5, wy = fy + fh + 2;
    const wg = ctx.createRadialGradient(wx - 4, wy - 4, 2, wx, wy, H * 0.028);
    wg.addColorStop(0, '#c83c30');
    wg.addColorStop(0.6, '#7e1a18');
    wg.addColorStop(1, '#410a0a');
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.arc(wx, wy, H * 0.025, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(232, 176, 102, 0.78)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(wx, wy, H * 0.017, 0, Math.PI * 2); ctx.stroke();

    // Right-edge deep spine binding shadow
    const sp = ctx.createLinearGradient(W * 0.82, 0, W, 0);
    sp.addColorStop(0, 'rgba(10, 6, 4, 0)');
    sp.addColorStop(1, 'rgba(6, 4, 2, 0.56)');
    ctx.fillStyle = sp;
    ctx.fillRect(W * 0.82, 0, W * 0.18, H);

    // Antique brass corner caps (left top & bottom)
    const drawCorner = (x, y, sx, sy) => {
     const cs = W * 0.072;
     const bg = ctx.createLinearGradient(x, y, x + sx * cs, y + sy * cs);
     bg.addColorStop(0, '#d8b46d');
     bg.addColorStop(0.55, '#9d7437');
     bg.addColorStop(1, '#583d18');
     ctx.fillStyle = bg;
     ctx.beginPath();
     ctx.moveTo(x, y);
     ctx.lineTo(x + sx * cs, y);
     ctx.lineTo(x, y + sy * cs * 0.88);
     ctx.closePath();
     ctx.fill();
     ctx.strokeStyle = 'rgba(252, 226, 160, 0.45)';
     ctx.lineWidth = 1.2;
     ctx.stroke();
    };
    drawCorner(0, 0, 1, 1);
    drawCorner(0, H, 1, -1);

    const tex = configureTex(new THREE.CanvasTexture(c), true);
    tex.userData = { hasArt: Boolean(forestRec && forestRec.ready && canUploadToWebGL('assets/spread-forest-art.webp')) };
    return tex;
   }

   const g = ctx.createLinearGradient(0, 0, W, H);
   if (kind === 'endpaper') {
    g.addColorStop(0, '#c0a272');
    g.addColorStop(0.32, '#e6d1a6');
    g.addColorStop(0.75, '#d9bd8b');
    g.addColorStop(1, '#ae8c59');
   } else {
    g.addColorStop(0, '#cbb082');
    g.addColorStop(0.24, '#f3e5c5');
    g.addColorStop(0.62, '#f9efd6');
    g.addColorStop(0.88, '#e5cea1');
    g.addColorStop(1, '#be9d6b');
   }
   ctx.fillStyle = g;
   ctx.fillRect(0, 0, W, H);

   ctx.fillStyle = 'rgba(110, 74, 34, 0.045)';
   for (let i = 0; i < 420; i++) {
    const x = ((i * 197.3) % 1) * W;
    const y = ((i * 419.7) % 1) * H;
    ctx.fillRect(x, y, 1 + ((i * 13) % 5), 1);
   }

   ctx.save();
   ctx.strokeStyle = kind === 'endpaper' ? 'rgba(126, 86, 38, 0.34)' : 'rgba(108, 72, 34, 0.24)';
   ctx.lineWidth = Math.max(1.2, W * 0.0014);
   for (const side of [-1, 1]) {
    const x0 = side < 0 ? W * 0.075 : W * 0.545;
    const x1 = side < 0 ? W * 0.455 : W * 0.925;
    const y0 = H * 0.095;
    const y1 = H * 0.905;
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    ctx.strokeRect(x0 + 5, y0 + 5, x1 - x0 - 10, y1 - y0 - 10);
    const cx = (x0 + x1) * 0.5;
    const cy = y0 + (y1 - y0) * 0.16;
    const rad = Math.min(x1 - x0, y1 - y0) * 0.068;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0.45, Math.PI * 1.68);
    ctx.stroke();

   if (kind !== 'endpaper') {
     ctx.fillStyle = 'rgba(98, 64, 30, 0.12)';
     const lw = (x1 - x0) * 0.68;
     const lx = x0 + (x1 - x0 - lw) * 0.5;
     for (let i = 0; i < 8; i++) {
      const ly = y0 + (y1 - y0) * (0.29 + i * 0.072);
      const wf = i === 7 ? 0.48 : 0.78 + ((i * 29) % 17) * 0.011;
      ctx.fillRect(lx, ly, lw * wf, Math.max(1.4, H * 0.0042));
     }
     // Subtle compass rose ornament on parchment flyleaf so it never reads as empty blank paper
     ctx.strokeStyle = 'rgba(116, 78, 36, 0.20)';
     ctx.lineWidth = Math.max(1.0, W * 0.0012);
     const rx = (x0 + x1) * 0.5, ry = y0 + (y1 - y0) * 0.16, rr = Math.min(x1 - x0, y1 - y0) * 0.11;
     ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.stroke();
     ctx.beginPath(); ctx.moveTo(rx - rr * 1.25, ry); ctx.lineTo(rx + rr * 1.25, ry); ctx.moveTo(rx, ry - rr * 1.25); ctx.lineTo(rx, ry + rr * 1.25); ctx.stroke();
     // Corner quarter-arcs
     const q = Math.min(x1 - x0, y1 - y0) * 0.08;
     ctx.beginPath(); ctx.arc(x0 + 5, y0 + 5, q, 0, Math.PI * 0.5); ctx.stroke();
     ctx.beginPath(); ctx.arc(x1 - 5, y0 + 5, q, Math.PI * 0.5, Math.PI); ctx.stroke();
     ctx.beginPath(); ctx.arc(x0 + 5, y1 - 5, q, -Math.PI * 0.5, 0); ctx.stroke();
     ctx.beginPath(); ctx.arc(x1 - 5, y1 - 5, q, Math.PI, Math.PI * 1.5); ctx.stroke();
    }
   }
   const sg = ctx.createLinearGradient(W * 0.46, 0, W * 0.54, 0);
   sg.addColorStop(0, 'rgba(34, 18, 6, 0)');
   sg.addColorStop(0.5, 'rgba(28, 14, 4, 0.28)');
   sg.addColorStop(1, 'rgba(34, 18, 6, 0)');
   ctx.fillStyle = sg;
   ctx.fillRect(W * 0.46, 0, W * 0.08, H);
   ctx.restore();

   return configureTex(new THREE.CanvasTexture(c), true);
  }

  function getLeafTexture(kind) {
   if (leafTextures.has(kind)) {
    const cached = leafTextures.get(kind);
    if (kind === 'innerCover' && !cached.userData?.hasArt && canUploadToWebGL('assets/spread-forest-art.webp') && loadImageRecord('assets/spread-forest-art.webp').ready) {
     cached.dispose();
     leafTextures.delete(kind);
    } else {
     return cached;
    }
   }
   if (kind === 'parchment' || kind === 'endpaper' || kind === 'innerCover') {
    const tex = drawAntiqueLeaf(kind);
    leafTextures.set(kind, tex);
    return tex;
   }

   const spec = kind === 'forest'
    ? { base: 'assets/spread-forest-art.webp', extras: [{ url: 'assets/tavern-building.webp', mode: 'tavern-ext' }] }
    : kind === 'tavern'
     ? { base: 'assets/spread-tavern-floor.webp', extras: [{ url: 'assets/popup-tavern-walls.webp', mode: 'walls' }, { url: 'assets/popup-tavern-bar.webp', mode: 'bar' }] }
     : kind === 'loadingArt'
      ? { base: 'assets/loading-book-spread.webp', crop: [0.14, 0.11, 0.72, 0.69], extras: [] }
      : kind === 'woods'
       ? { base: 'assets/vista-woods.webp', extras: [] }
       : null;

   if (!spec || !canUploadToWebGL(spec.base)) return null;
   const baseRec = loadImageRecord(spec.base);
   if (!baseRec.ready) return null;

   const W = quality === 'low' ? 768 : 1024;
   const H = quality === 'low' ? 460 : 614;
   const c = document.createElement('canvas');
   c.width = W;
   c.height = H;
   const ctx = c.getContext('2d');
   ctx.fillStyle = '#181e2c';
   ctx.fillRect(0, 0, W, H);
   if (spec.crop) {
    const nw = baseRec.img.naturalWidth;
    const nh = baseRec.img.naturalHeight;
    ctx.drawImage(baseRec.img, nw * spec.crop[0], nh * spec.crop[1], nw * spec.crop[2], nh * spec.crop[3], 0, 0, W, H);
   } else {
    ctx.drawImage(baseRec.img, 0, 0, W, H);
   }

   for (const ex of spec.extras) {
    if (!canUploadToWebGL(ex.url)) continue;
    const rec = loadImageRecord(ex.url);
    if (!rec.ready) continue;
    if (ex.mode === 'tavern-ext') {
     const ch = H * 0.72;
     const cw = ch * (rec.img.naturalWidth / Math.max(1, rec.img.naturalHeight));
     ctx.drawImage(rec.img, W * 0.68 - cw * 0.5, H * 0.86 - ch, cw, ch);
    } else if (ex.mode === 'walls') {
     const ww = W * 0.88;
     const wh = ww * (rec.img.naturalHeight / Math.max(1, rec.img.naturalWidth));
     ctx.drawImage(rec.img, W * 0.5 - ww * 0.5, H * 0.04, ww, Math.min(wh, H * 0.68));
    } else if (ex.mode === 'bar') {
     const bw = W * 0.36;
     const bh = bw * (rec.img.naturalHeight / Math.max(1, rec.img.naturalWidth));
     ctx.drawImage(rec.img, W * 0.09, H * 0.44, bw, bh);
    }
   }

   const sg = ctx.createLinearGradient(W * 0.465, 0, W * 0.535, 0);
   sg.addColorStop(0, 'rgba(20, 11, 4, 0)');
   sg.addColorStop(0.5, 'rgba(20, 11, 4, 0.34)');
   sg.addColorStop(1, 'rgba(20, 11, 4, 0)');
   ctx.fillStyle = sg;
   ctx.fillRect(W * 0.465, 0, W * 0.07, H);

   const tex = configureTex(new THREE.CanvasTexture(c), true);
   leafTextures.set(kind, tex);
   return tex;
  }

  // Exact 18-point .book-spread-art clip polygon from style.css (pixel-identical handoff to DOM .book-open-base!).
  const SPREAD_CLIP_POLY = [
   [16.8, 5.9], [22.5, 4.5], [31, 3.0], [39, 2.3], [46.6, 4.2], [50, 8.2],
   [53.4, 4.2], [61, 2.3], [69, 3.0], [77.5, 4.5], [83.2, 5.9], [89.8, 82.8],
   [77, 81.5], [62, 82.6], [50, 87.0], [38, 82.6], [23, 81.5], [10.0, 82.8]
  ];

  // Composite book-open-shell.webp + clipped spread art + spine crease at exact openRect aspect ratio,
  // then split cleanly down the spine into transparent RGBA left/right half textures matching Image 3 pixel-for-pixel.
  function getOpenSpreadHalves(artKind, openRect) {
   const shellUrl = 'assets/book-open-shell.webp';
   const artUrl = artKind === 'tavern' ? 'assets/spread-tavern-floor.webp' : 'assets/spread-forest-art.webp';
   if (!canUploadToWebGL(shellUrl) || !canUploadToWebGL(artUrl)) return null;
   const shellRec = loadImageRecord(shellUrl);
   const artRec = loadImageRecord(artUrl);
   if (!shellRec.ready || !artRec.ready) return null;

   const ratio = openRect && openRect.width > 120 && openRect.height > 120
    ? openRect.height / openRect.width
    : 611 / 1072;
   const cacheKey = `openHalves:${artKind}:${Math.round(ratio * 100)}:${quality}`;
   if (leafTextures.has(cacheKey + ':L') && leafTextures.has(cacheKey + ':R')) {
    return { left: leafTextures.get(cacheKey + ':L'), right: leafTextures.get(cacheKey + ':R') };
   }

   const W = quality === 'low' ? 960 : 1280;
   const H = Math.max(320, Math.round(W * ratio));
   const full = document.createElement('canvas');
   full.width = W;
   full.height = H;
   const ctx = full.getContext('2d');

   // 1. Open book shell (transparent outer desk margins preserved!)
   ctx.clearRect(0, 0, W, H);
   ctx.drawImage(shellRec.img, 0, 0, W, H);

   // 2. Clipped spread art (exact CSS background-size: cover; background-position: 50% 50%)
   ctx.save();
   ctx.beginPath();
   for (let i = 0; i < SPREAD_CLIP_POLY.length; i++) {
    const px = (SPREAD_CLIP_POLY[i][0] / 100) * W;
    const py = (SPREAD_CLIP_POLY[i][1] / 100) * H;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
   }
   ctx.closePath();
   ctx.clip();
   const srcAspect = artRec.img.naturalWidth / Math.max(1, artRec.img.naturalHeight);
   const dstAspect = W / H;
   let dw = W, dh = H, dx = 0, dy = 0;
   if (srcAspect > dstAspect) {
    dh = H;
    dw = H * srcAspect;
    dx = (W - dw) * 0.5;
   } else {
    dw = W;
    dh = W / srcAspect;
    dy = (H - dh) * 0.5;
   }
   ctx.drawImage(artRec.img, dx, dy, dw, dh);
   ctx.restore();

   // 3. Exact .book-spine-crease shadow matching DOM
   const creaseW = Math.max(24, (openRect?.width ? 52 * (W / openRect.width) : W * 0.044));
   const spTop = H * 0.05;
   const spH = H * 0.81;
   const sg = ctx.createLinearGradient(W * 0.5 - creaseW * 0.5, 0, W * 0.5 + creaseW * 0.5, 0);
   sg.addColorStop(0, 'rgba(20, 10, 4, 0)');
   sg.addColorStop(0.44, 'rgba(20, 10, 4, 0.37)');
   sg.addColorStop(0.50, 'rgba(8, 4, 1, 0.60)');
   sg.addColorStop(0.56, 'rgba(20, 10, 4, 0.33)');
   sg.addColorStop(1, 'rgba(20, 10, 4, 0)');
   ctx.fillStyle = sg;
   ctx.fillRect(W * 0.5 - creaseW * 0.5, spTop, creaseW, spH);

   // 4. Slice cleanly down spine into left & right RGBA half canvases
   const halfW = W >> 1;
   const leftC = document.createElement('canvas');
   leftC.width = halfW; leftC.height = H;
   leftC.getContext('2d').drawImage(full, 0, 0, halfW, H, 0, 0, halfW, H);

   const rightC = document.createElement('canvas');
   rightC.width = halfW; rightC.height = H;
   rightC.getContext('2d').drawImage(full, halfW, 0, halfW, H, 0, 0, halfW, H);

   const leftTex = configureTex(new THREE.CanvasTexture(leftC), true);
   const rightTex = configureTex(new THREE.CanvasTexture(rightC), true);
   leafTextures.set(cacheKey + ':L', leftTex);
   leafTextures.set(cacheKey + ':R', rightTex);
   return { left: leftTex, right: rightTex };
  }

  // Viewport-aspect full-bleed textures for seamless loading-spread -> battle-vista page turn (zero blank parchment!).
  function getViewportTexture(kind) {
   const aspect = vw / Math.max(1, vh);
   const portrait = vw <= vh;
   const bucket = Math.round(aspect * 100);
   const cacheKey = `vp:${kind}:${bucket}:${portrait ? 'P' : 'L'}:${quality}`;
   if (leafTextures.has(cacheKey)) return leafTextures.get(cacheKey);

   let url = '';
   let ch = 0;
   if (kind === 'loadingFull') {
    url = 'assets/loading-book-spread.webp';
   } else if (kind.startsWith('battleVista:')) {
    ch = Number(kind.split(':')[1]) || 0;
    url = ch === 1 ? 'assets/vista-city-nocturne.webp'
     : ch === 2 ? 'assets/vista-throne-ruins.webp'
      : 'assets/vista-woods.webp';
   } else {
    return null;
   }

   if (!canUploadToWebGL(url)) return null;
   const rec = loadImageRecord(url);
   if (!rec.ready) return null;

   const maxW = quality === 'low' ? 960 : 1280;
   const W = portrait ? Math.max(360, Math.round(Math.min(maxW, 768 * aspect))) : maxW;
   const H = Math.max(360, Math.round(W / Math.max(0.35, aspect)));
   const c = document.createElement('canvas');
   c.width = W;
   c.height = H;
   const ctx = c.getContext('2d');
   ctx.fillStyle = '#141720';
   ctx.fillRect(0, 0, W, H);

   const nw = Math.max(1, rec.img.naturalWidth);
   const nh = Math.max(1, rec.img.naturalHeight);
   const srcAspect = nw / nh;

   if (kind === 'loadingFull') {
    // Exact CSS object-fit: cover; object-position: 50% 50% parity with .loading-bg-img
    let dw = W, dh = H, dx = 0, dy = 0;
    if (srcAspect > aspect) {
     dh = H; dw = H * srcAspect; dx = (W - dw) * 0.5;
    } else {
     dw = W; dh = W / srcAspect; dy = (H - dh) * 0.5;
    }
    ctx.drawImage(rec.img, dx, dy, dw, dh);
   } else {
    // Exact CSS .scene .plate parity: desktop 100% 100%, portrait auto 100% (ch0 26% center, others 50% center)
    ctx.save();
    if (ch === 0) ctx.filter = 'saturate(0.88) brightness(0.95)';
    if (portrait) {
     const dh = H;
     const dw = H * srcAspect;
     const posX = ch === 0 ? 0.26 : 0.50;
     const dx = (W - dw) * posX;
     ctx.drawImage(rec.img, dx, 0, dw, dh);
    } else {
     ctx.drawImage(rec.img, 0, 0, W, H);
    }
    ctx.restore();
    // Exact .scene .plate:after vertical vignette parity
    const vg = ctx.createLinearGradient(0, 0, 0, H);
    vg.addColorStop(0.00, 'rgba(18, 21, 35, 0.40)');
    vg.addColorStop(0.22, 'rgba(18, 21, 35, 0.00)');
    vg.addColorStop(0.90, 'rgba(30, 22, 22, 0.00)');
    vg.addColorStop(1.00, 'rgba(30, 22, 22, 0.16)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
   }

   const tex = configureTex(new THREE.CanvasTexture(c), true);
   leafTextures.set(cacheKey, tex);
   return tex;
  }

  /* ==================== Phase 2: Atmosphere (Candles, Mist, Warm Dust) ==================== */

  function initAtmosphere() {
   ambientGroup = new THREE.Group();
   scene.add(ambientGroup);

   // Real Three.js PointLights (exposed for future PBR layers & synced to shader uniforms).
   candleLightL = new THREE.PointLight(0xf6cf88, 1.0, 26, 1.6);
   candleLightR = new THREE.PointLight(0xf6c97e, 1.0, 26, 1.6);
   ambientGroup.add(candleLightL, candleLightR);

   const poolMatL = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0.22 }, uColor: { value: new THREE.Color(0.98, 0.78, 0.40) } },
    vertexShader: global.StageShaders.candlePool.vertex,
    fragmentShader: global.StageShaders.candlePool.fragment,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
   });
   const poolMatR = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0.20 }, uColor: { value: new THREE.Color(0.98, 0.74, 0.36) } },
    vertexShader: global.StageShaders.candlePool.vertex,
    fragmentShader: global.StageShaders.candlePool.fragment,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
   });
   candlePoolL = new THREE.Mesh(sharedPlaneGeo, poolMatL);
   candlePoolR = new THREE.Mesh(sharedPlaneGeo, poolMatR);
   candlePoolL.renderOrder = 2;
   candlePoolR.renderOrder = 2;
   ambientGroup.add(candlePoolL, candlePoolR);

   // Perlin fBM cool mist plane (low-saturation slate/indigo/pine ground depth).
   mistMat = new THREE.ShaderMaterial({
    uniforms: {
     uTime: { value: 0 },
     uOpacity: { value: 0 },
     uWindOffset: { value: 0 },
     uMistColor: { value: new THREE.Color(...MIST_COLORS.forest) },
     uHeightFade: { value: 0.62 }
    },
    vertexShader: global.StageShaders.coolMist.vertex,
    fragmentShader: global.StageShaders.coolMist.fragment,
    transparent: true, depthWrite: false
   });
   mistMesh = new THREE.Mesh(sharedPlaneGeo, mistMat);
   mistMesh.renderOrder = 6;
   ambientGroup.add(mistMesh);

   buildDustPoints();

   // Phase 3: Cover red wax seal flowing candle-gold halo
   waxHaloMat = new THREE.ShaderMaterial({
    uniforms: {
     uTime: { value: 0 },
     uHover: { value: 0 },
     uOpacity: { value: 0 },
     uSpin: { value: 0 }
    },
    vertexShader: global.StageShaders.waxHalo.vertex,
    fragmentShader: global.StageShaders.waxHalo.fragment,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
   });
   waxHaloMesh = new THREE.Mesh(sharedPlaneGeo, waxHaloMat);
   waxHaloMesh.renderOrder = 18;
   waxHaloMesh.visible = false;
   ambientGroup.add(waxHaloMesh);

   // Phase 3: Loading progress bar flowing warm-gold spark bead
   loadingSparkMat = new THREE.ShaderMaterial({
    uniforms: {
     uTime: { value: 0 },
     uOpacity: { value: 0 }
    },
    vertexShader: global.StageShaders.loadingSpark.vertex,
    fragmentShader: global.StageShaders.loadingSpark.fragment,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
   });
   loadingSparkMesh = new THREE.Mesh(sharedPlaneGeo, loadingSparkMat);
   loadingSparkMesh.renderOrder = 20;
   loadingSparkMesh.visible = false;
   ambientGroup.add(loadingSparkMesh);

   transientFXGroup = new THREE.Group();
   scene.add(transientFXGroup);

   popupGroup = new THREE.Group();
   scene.add(popupGroup);

   updateAtmosphereLayout();
  }

  function buildDustPoints() {
   if (dustPoints) {
    ambientGroup.remove(dustPoints);
    dustGeo?.dispose();
    dustMat?.dispose();
    dustPoints = null;
   }
   dustCount = quality === 'low' ? 18 : 42;
   const positions = new Float32Array(dustCount * 3);
   const seeds = new Float32Array(dustCount * 4);
   const halfH = WORLD_H * 0.5;
   const halfW = halfH * (vw / Math.max(1, vh));

   for (let i = 0; i < dustCount; i++) {
    // Deterministic low-discrepancy distribution (clean, unclustered study motes).
    const rx = ((i * 0.6180339887) % 1) * 2 - 1;
    const ry = ((i * 0.3819660113 + 0.17) % 1) * 2 - 1;
    const rz = ((i * 0.293) % 1) * 1.6 - 0.3;
    positions[i * 3 + 0] = rx * halfW * 0.92;
    positions[i * 3 + 1] = ry * halfH * 0.88;
    positions[i * 3 + 2] = rz;
    seeds[i * 4 + 0] = i * 1.713;                      // phase
    seeds[i * 4 + 1] = 0.42 + ((i * 17) % 11) * 0.065; // speed
    seeds[i * 4 + 2] = 3.2 + ((i * 7) % 5) * 1.15;     // size px
    seeds[i * 4 + 3] = 0.35 + ((i * 13) % 7) * 0.09;   // driftAmp
   }

   dustGeo = new THREE.BufferGeometry();
   dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
   dustGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
   dustMat = new THREE.ShaderMaterial({
    uniforms: {
     uTime: { value: ambientTime },
     uWindX: { value: windOffset },
     uPixelRatio: { value: dpr },
     uHalfSpan: { value: new THREE.Vector2(halfW, halfH) },
     uOpacity: { value: 0.42 }
    },
    vertexShader: global.StageShaders.warmDust.vertex,
    fragmentShader: global.StageShaders.warmDust.fragment,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
   });
   dustPoints = new THREE.Points(dustGeo, dustMat);
   dustPoints.frustumCulled = false;
   dustPoints.renderOrder = 14;
   ambientGroup.add(dustPoints);
  }

  function updateAtmosphereLayout() {
   if (!ambientGroup || !camera) return;
   const isCover = currentScene === 'cover';
   const isLoading = currentScene === 'loading';
   const isBook = currentScene === 'prologue' || currentScene === 'tavern' || currentScene === 'departure';
   const isBattle = currentScene === 'battle';
   const showCandles = atmosphereCfg.candles && (isBook && layoutMode === 'desktop-book') && !ultActive;
   const showDust = atmosphereCfg.dust && (isCover || isLoading || (isBook && layoutMode === 'desktop-book') || isBattle) && !ultActive;
   const showMist = atmosphereCfg.mist && (((currentScene === 'prologue' || currentScene === 'departure') && layoutMode === 'desktop-book') || (isBattle && !transitionActive)) && !ultActive;

   // Dual desk candles flanking upper-left / upper-right of the study desk
   const lPos = screenToWorld(vw * (isCover ? 0.302 : 0.255), vh * (isCover ? 0.115 : 0.045), 1.6);
   const rPos = screenToWorld(vw * (isCover ? 0.758 : 0.785), vh * (isCover ? 0.122 : 0.045), 1.6);
   candleLightL.position.set(lPos.x, lPos.y, 4.2);
   candleLightR.position.set(rPos.x, rPos.y, 4.2);

   const pxToW = WORLD_H / Math.max(1, vh);
   const poolSize = Math.min(vw * 0.26, 360) * pxToW;
   candlePoolL.visible = Boolean(showCandles);
   candlePoolR.visible = Boolean(showCandles);
   candlePoolL.position.set(lPos.x, lPos.y, -0.35);
   candlePoolR.position.set(rPos.x, rPos.y, -0.35);
   candlePoolL.scale.set(poolSize, poolSize, 1);
   candlePoolR.scale.set(poolSize * 0.96, poolSize * 0.96, 1);

   // Cool Perlin mist hugs the forest path inside the open book OR the horizon ground of battle vistas
   mistMesh.visible = Boolean(showMist);
   if (showMist) {
    if (isBattle) {
     const wW = WORLD_H * (vw / Math.max(1, vh));
     mistMesh.position.set(0, -WORLD_H * 0.06, 0.05);
     mistMesh.scale.set(wW * 1.04, WORLD_H * 0.88, 1);
     const col = currentChapter === 1 ? MIST_COLORS.ch1 : currentChapter === 2 ? MIST_COLORS.ch2 : MIST_COLORS.ch0;
     mistMat.uniforms.uMistColor.value.setRGB(col[0], col[1], col[2]);
     mistMat.uniforms.uOpacity.value = quality === 'low' ? 0.11 : 0.18;
     mistMat.uniforms.uHeightFade.value = 0.62;
    } else {
     const bookBox = syncAnchorBox(document.querySelector('.book-open-base'));
     const geo = getBookGeoWorld(bookBox);
     const spanW = geo.botHalfW * 2.02;
     const spanH = (geo.topY - geo.botY) * 0.68;
     mistMesh.position.set(geo.spineX, geo.botY + spanH * 0.46, 0.14);
     mistMesh.scale.set(spanW, spanH, 1);
     mistMat.uniforms.uMistColor.value.setRGB(...MIST_COLORS.forest);
     mistMat.uniforms.uOpacity.value = quality === 'low' ? 0.10 : 0.17;
     mistMat.uniforms.uHeightFade.value = 0.68;
    }
   }

   if (dustPoints) {
    dustPoints.visible = Boolean(showDust);
    dustMat.uniforms.uOpacity.value = isBattle ? 0.30 : isLoading ? 0.34 : isCover ? 0.38 : 0.44;
   }
   if (battleFXGroup) {
    battleFXGroup.visible = isBattle && !transitionActive && !ultActive;
   }
   syncWaxHaloLayout();
   syncLoadingSparkLayout();
  }

  function syncWaxHaloLayout() {
   if (!waxHaloMesh || !waxHaloMat) return;
   const show = currentScene === 'cover' && waxHaloEnabled && !transitionActive && !ultActive;
   if (!show) {
    waxHaloMesh.visible = false;
    return;
   }
   const hitEl = document.querySelector('.book-cover .wax-seal-hit');
   const box = waxCustomRect || syncAnchorBox(hitEl);
   if (!box) {
    waxHaloMesh.visible = false;
    return;
   }
   const pxToW = WORLD_H / Math.max(1, vh);
   const centerW = screenToWorld(box.left + box.width * 0.5, box.top + box.height * 0.5, 0.25);
   const wave = reducedMotion ? 0.5 : (0.5 + 0.5 * Math.sin((ambientTime / 3.6) * Math.PI * 2 - Math.PI * 0.5));
   const breatheScale = (0.985 + (1.035 - 0.985) * wave) + 0.06 * waxHover;
   const diamW = Math.max(box.width, box.height) * 1.94 * breatheScale * pxToW;
   waxHaloMesh.visible = true;
   waxHaloMesh.position.set(centerW.x, centerW.y, 0.25);
   waxHaloMesh.scale.set(diamW, diamW, 1);
   waxHaloMat.uniforms.uTime.value = ambientTime;
   waxHaloMat.uniforms.uHover.value = waxHover;
   waxHaloMat.uniforms.uSpin.value = waxSpinAngle;
   waxHaloMat.uniforms.uOpacity.value = Math.min(1.0, (0.58 + (0.92 - 0.58) * wave) + 0.14 * waxHover);
  }

  function syncLoadingSparkLayout() {
   if (!loadingSparkMesh || !loadingSparkMat) return;
   const finishing = Boolean(document.querySelector('.book-loading.is-finishing'));
   const show = currentScene === 'loading' && !transitionActive && !ultActive && !finishing && loadingPct > 0.5 && loadingPct < 99.5;
   if (!show && loadingSparkAlpha <= 0.01) {
    loadingSparkMesh.visible = false;
    return;
   }
   const trackEl = document.querySelector('.loading-bar-track');
   const box = syncAnchorBox(trackEl) || loadingTrackRect;
   if (!box) {
    loadingSparkMesh.visible = false;
    return;
   }
   const pxToW = WORLD_H / Math.max(1, vh);
   const tipX = box.left + box.width * (loadingPct / 100);
   const tipY = box.top + box.height * 0.5;
   const tipW = screenToWorld(tipX, tipY, 0.22);
   const breathe = reducedMotion ? 1.0 : (0.92 + 0.16 * (0.5 + 0.5 * Math.sin(ambientTime * 4.4)));
   const sizeW = Math.max(box.height * 3.4, box.width * 0.155) * breathe * pxToW;
   loadingSparkMesh.visible = true;
   loadingSparkMesh.position.set(tipW.x, tipW.y, 0.22);
   loadingSparkMesh.scale.set(sizeW * 1.25, sizeW * 0.92, 1);
   loadingSparkMat.uniforms.uTime.value = ambientTime;
   loadingSparkMat.uniforms.uOpacity.value = clamp(loadingSparkAlpha, 0, 1);
  }

  function updateTransientFX(dt) {
   if (!transientFXList.length) return;
   const next = [];
   for (let i = 0; i < transientFXList.length; i++) {
    const fx = transientFXList[i];
    fx.elapsed += dt;
    const p = clamp(fx.elapsed / fx.duration, 0, 1);
    if (fx.update) fx.update(p, dt);
    if (p < 1) {
     next.push(fx);
    } else {
     fx.dispose?.();
     fx.onDone?.();
    }
   }
   transientFXList = next;
  }

  /* ==================== Phase 2: 3D Pop-up Cutouts & Folding ==================== */

  function clearPopupMeshes() {
   if (popupTween) { popupTween.kill(); popupTween = null; }
   if (!popupGroup) return;
   for (const item of popupItems) {
    item.mat.dispose();
    item.shadowMat.dispose();
    popupGroup.remove(item.mesh);
    popupGroup.remove(item.shadowMesh);
   }
   popupItems = [];
   activePopupScene = 'none';
  }

  function buildPopupScene(sceneKey, initialFold = 1) {
   clearPopupMeshes();
   if (!ready || mode !== 'webgl' || layoutMode === 'portrait-tavern' || layoutMode === 'portrait-book') return;
   const specs = POPUP_SPECS[sceneKey];
   if (!specs || !popupGroup) return;

   activePopupScene = sceneKey;
   popupFoldGlobal = initialFold;

   for (const spec of specs) {
    const tex = getImageTexture(spec.url);
    if (!tex) continue;

    const mat = new THREE.ShaderMaterial({
     uniforms: {
      uMap: { value: tex },
      uAlpha: { value: initialFold > 0.01 ? 1.0 : 0.0 },
      uHover: { value: 0.0 },
      uFlipX: { value: 1.0 },
      uAmbient: { value: new THREE.Color(0.68, 0.72, 0.80) },
      uCandleLPos: { value: candleLightL.position.clone() },
      uCandleRPos: { value: candleLightR.position.clone() },
      uCandleColor: { value: new THREE.Color(1.0, 0.84, 0.56) },
      uCandleLInt: { value: 0.46 },
      uCandleRInt: { value: 0.40 }
     },
     vertexShader: global.StageShaders.popupCard.vertex,
     fragmentShader: global.StageShaders.popupCard.fragment,
     side: THREE.DoubleSide,
     transparent: true,
     depthWrite: false
    });
    const mesh = new THREE.Mesh(sharedPopupGeo, mat);
    mesh.renderOrder = 8 + spec.zOrder;
    popupGroup.add(mesh);

    const shadowMat = new THREE.ShaderMaterial({
     uniforms: { uOpacity: { value: 0.44 * initialFold }, uSkew: { value: 0.0 } },
     vertexShader: global.StageShaders.contactShadow.vertex,
     fragmentShader: global.StageShaders.contactShadow.fragment,
     transparent: true, depthWrite: false
    });
    const shadowMesh = new THREE.Mesh(sharedPlaneGeo, shadowMat);
    shadowMesh.renderOrder = 4 + spec.zOrder * 0.5;
    popupGroup.add(shadowMesh);

    popupItems.push({
     id: spec.id,
     spec,
     mesh,
     mat,
     shadowMesh,
     shadowMat,
     hover: 0,
     hoverTarget: 0,
     fold: initialFold
    });
   }
   syncPopupTransforms(0);
  }

  function syncPopupTransforms(dt) {
   if (!popupItems.length || layoutMode === 'portrait-tavern' || layoutMode === 'portrait-book') {
    if (popupGroup) popupGroup.visible = false;
    return;
   }
   const isOpenBook = currentScene === 'prologue' || currentScene === 'tavern' || currentScene === 'departure';
   if (!isOpenBook) {
    popupGroup.visible = false;
    return;
   }
   popupGroup.visible = true;
   const pxToW = WORLD_H / Math.max(1, vh);
   const skew = (candleRInt - candleLInt) * 3.0;

   for (const item of popupItems) {
    const el = document.querySelector(item.spec.selector);
    const box = syncAnchorBox(el);
    if (!box) {
     item.mesh.visible = false;
     item.shadowMesh.visible = false;
     continue;
    }

    // Smooth hover transition
    if (dt > 0) {
     const k = 1 - Math.exp(-10 * dt);
     item.hover += (item.hoverTarget - item.hover) * k;
    }

    const fold = clamp(item.fold, -0.05, 1.16);
    const visibleAmt = clamp(fold, 0, 1);
    const wWorld = box.width * pxToW * (1 + item.hover * 0.042);
    const hWorld = box.height * pxToW * (1 + item.hover * 0.042);
    const liftY = item.hover * hWorld * 0.025;
    const pivotW = screenToWorld(box.left + box.width * 0.5, box.top + box.height, item.spec.zOffset);

    item.mesh.visible = visibleAmt > 0.008;
    item.mesh.position.set(pivotW.x, pivotW.y + liftY, item.spec.zOffset);
    item.mesh.scale.set(wWorld, hWorld, 1);
    // Negative X rotation folds the upright card backward toward the page crease (0° upright <-> -82° flat).
    item.mesh.rotation.x = -(1 - fold) * FOLD_RAD;
    item.mesh.rotation.z = (!reducedMotion && item.spec.swayAmp > 0)
     ? Math.sin(ambientTime * item.spec.swayFreq + item.spec.phase) * item.spec.swayAmp * visibleAmt
     : 0;

    item.mat.uniforms.uAlpha.value = clamp(visibleAmt / 0.28, 0, 1);
    item.mat.uniforms.uHover.value = item.hover;
    item.mat.uniforms.uCandleLPos.value.copy(candleLightL.position);
    item.mat.uniforms.uCandleRPos.value.copy(candleLightR.position);
    item.mat.uniforms.uCandleLInt.value = 0.44 * candleLInt;
    item.mat.uniforms.uCandleRInt.value = 0.38 * candleRInt;

    // Soft elliptical contact shadow glued to the fold crease; narrows smoothly when folded flat.
    const shScaleW = wWorld * item.spec.shadowScale * (0.55 + 0.45 * visibleAmt);
    const shScaleH = Math.max(0.14, hWorld * 0.14 * (0.35 + 0.65 * visibleAmt));
    item.shadowMesh.visible = visibleAmt > 0.02;
    item.shadowMesh.position.set(pivotW.x + skew * 0.05, pivotW.y + shScaleH * 0.12, item.spec.zOffset - 0.02);
    item.shadowMesh.scale.set(shScaleW, shScaleH, 1);
    item.shadowMat.uniforms.uOpacity.value = 0.44 * visibleAmt * (1 + 0.16 * item.hover);
    item.shadowMat.uniforms.uSkew.value = skew;
   }
  }

  function animatePopupsFold(targetFold, duration = 0.52, ease = 'back.out(1.35)', stagger = 0.055) {
   if (popupTween) { popupTween.kill(); popupTween = null; }
   if (!popupItems.length) return;
   if (reducedMotion || !global.gsap) {
    for (const item of popupItems) item.fold = targetFold;
    popupFoldGlobal = targetFold;
    syncPopupTransforms(0);
    return;
   }
   popupFoldGlobal = targetFold;
   const tl = global.gsap.timeline({
    onUpdate: () => syncPopupTransforms(0)
   });
   popupItems.forEach((item, idx) => {
    tl.to(item, {
     fold: targetFold,
     duration: Math.max(0.18, duration),
     ease: targetFold > 0.5 ? ease : 'power2.in'
    }, idx * stagger);
   });
   popupTween = tl;
  }

  function setPopups(cfg = {}) {
   if (!ready || mode !== 'webgl') return;
   const key = cfg.scene === 'prologue' || cfg.scene === 'departure' ? 'forest' : cfg.scene === 'tavern' ? 'tavern' : 'none';
   if (key === 'none' || layoutMode === 'portrait-tavern') {
    clearPopupMeshes();
    return;
   }
   const targetFold = cfg.foldProgress ?? 1;
   if (activePopupScene !== key || !popupItems.length) {
    buildPopupScene(key, targetFold);
   } else {
    popupFoldGlobal = targetFold;
    for (const item of popupItems) item.fold = targetFold;
    syncPopupTransforms(0);
   }
  }

  function setPopupHover(id, hovering) {
   const target = hovering ? 1 : 0;
   for (const item of popupItems) {
    if (item.id === id) item.hoverTarget = target;
   }
  }

  function setAtmosphere(cfg = {}) {
   if (typeof cfg.candles === 'boolean') atmosphereCfg.candles = cfg.candles;
   if (typeof cfg.dust === 'boolean') atmosphereCfg.dust = cfg.dust;
   if (typeof cfg.mist === 'boolean') atmosphereCfg.mist = cfg.mist;
   if (typeof cfg.windImpulse === 'number' && !reducedMotion) {
    windImpulse = clamp(windImpulse + cfg.windImpulse, -6, 6);
   }
   updateAtmosphereLayout();
   syncAmbientLoopState();
  }

  function triggerWindBurst(dir = 1) {
   if (reducedMotion) return;
   windImpulse = clamp(windImpulse - dir * 1.9, -4.5, 4.5);
  }

  function updateAtmosphereUniforms(dt) {
   if (!reducedMotion) {
    ambientTime += dt;
    windImpulse *= Math.exp(-2.4 * dt);
    windOffset += windImpulse * dt * 1.35;
   }
   // Low-frequency organic candle flicker strictly bounded within ±6% (0.94 <-> 1.06).
   if (atmosphereCfg.candles && !reducedMotion) {
    candleLInt = 1.0 + 0.032 * Math.sin(ambientTime * 0.71) + 0.018 * Math.sin(ambientTime * 1.93 + 0.8) + 0.010 * Math.sin(ambientTime * 3.17);
    candleRInt = 1.0 + 0.030 * Math.sin(ambientTime * 0.64 + 2.1) + 0.020 * Math.sin(ambientTime * 1.77 + 1.4) + 0.010 * Math.sin(ambientTime * 2.89 + 0.5);
   } else {
    candleLInt = 1.0;
    candleRInt = 1.0;
   }
   candleLightL.intensity = candleLInt;
   candleLightR.intensity = candleRInt;
   candlePoolL.material.uniforms.uOpacity.value = 0.21 * candleLInt;
   candlePoolR.material.uniforms.uOpacity.value = 0.19 * candleRInt;

   if (mistMat && mistMesh.visible) {
    mistMat.uniforms.uTime.value = ambientTime;
    mistMat.uniforms.uWindOffset.value = windOffset;
   }
   if (dustMat && dustPoints.visible) {
    dustMat.uniforms.uTime.value = ambientTime;
    dustMat.uniforms.uWindX.value = windOffset * 0.55;
   }
   // Phase 3: Wax halo hover interpolation (0.28s smooth settle) + slow 48s spin + loading spark fade
   const hoverRate = 1 - Math.exp(-9.5 * dt);
   waxHover += (waxHoverTarget - waxHover) * hoverRate;
   if (!reducedMotion) {
    waxSpinAngle += dt * ((Math.PI * 2) / 48) * (1.0 + 0.85 * waxHover);
   }
   const finishing = Boolean(document.querySelector('.book-loading.is-finishing'));
   const wantSpark = currentScene === 'loading' && !transitionActive && !finishing && loadingPct > 0.5 && loadingPct < 99.5 ? 1 : 0;
   loadingSparkAlpha += (wantSpark - loadingSparkAlpha) * (1 - Math.exp(-12 * dt));
   syncWaxHaloLayout();
   syncLoadingSparkLayout();
   updateTransientFX(dt);
  }

  function ambientTick(now) {
   if (!ambientRunning) return;
   const dt = Math.min(0.05, Math.max(0, (now - lastAmbientTs) / 1000));
   lastAmbientTs = now;

   if (!transitionActive && !ultActive && ready && mode === 'webgl') {
    updateAtmosphereLayout();
    updateAtmosphereUniforms(dt);
    syncPopupTransforms(dt);
    if (layerMode !== 'back') setLayerMode('back');
    renderer.render(scene, camera);
   }
   ambientRaf = global.requestAnimationFrame(ambientTick);
  }

  /* ==================== Texture Preload & Lifecycle ==================== */

  function preload(urls = []) {
   const list = Array.isArray(urls) ? urls : [];
   const needsPortraits = list.some(u => String(u).includes('battle-portraits/'));
   const loaders = [ensureInlineTexturesLoaded()];
   if (needsPortraits) loaders.push(ensurePortraitTexturesLoaded());
   return Promise.all(loaders).then(async () => {
    await Promise.all(list.map(u => {
     const rec = loadImageRecord(u);
     return rec.promise.catch(() => false);
    }));
    if (ready && mode === 'webgl') {
     for (const k of ['parchment', 'endpaper', 'innerCover', 'forest', 'tavern', 'loadingArt', 'woods']) getLeafTexture(k);
     // Rebuild pop-ups if current scene waited for inline textures
     const wantKey = (currentScene === 'prologue' || currentScene === 'departure') ? 'forest' : currentScene === 'tavern' ? 'tavern' : 'none';
     if (wantKey !== 'none' && activePopupScene !== wantKey && layoutMode !== 'portrait-tavern') {
      buildPopupScene(wantKey, transitionActive ? 0 : 1);
     }
    }
   });
  }

  function releaseUnused(keepUrls = []) {
   const keep = new Set(keepUrls.map(stripQuery));
   for (const [k, tex] of textures.entries()) {
    if (!keep.has(k)) {
     tex.dispose();
     textures.delete(k);
    }
   }
  }

  function clearActiveGroup() {
   if (activeTl) {
    activeTl.kill();
    activeTl = null;
   }
   if (renderTicker) {
    global.gsap?.ticker?.remove(renderTicker);
    renderTicker = null;
   }
   if (activeGroup) {
    activeGroup.traverse(obj => {
     if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) m.dispose();
     }
    });
    scene?.remove(activeGroup);
    activeGroup = null;
   }
   transitionActive = false;
  }

  function cancelTransition() {
   if (activeCleanup) {
    const fn = activeCleanup;
    activeCleanup = null;
    fn();
   }
   clearUltEffect();
   global.PaperTurn?.cancel?.();
  }

  /* ==================== Phase 1: Book Opening & GLSL Page Turns ==================== */

  function makeSheetMaterial(frontTex, backTex, geo, opts) {
   return new THREE.ShaderMaterial({
    uniforms: {
     uFrontTex: { value: frontTex },
     uBackTex: { value: backTex },
     uProgress: { value: opts.startProgress || 0 },
     uDir: { value: opts.dir || 1 },
     uFlex: { value: opts.flex ?? 0.98 },
     uCornerLag: { value: opts.cornerLag ?? 0.125 },
     uSpineX: { value: geo.spineX },
     uSpineTopY: { value: geo.spineTopY },
     uSpineBotY: { value: geo.spineBotY },
     uTopY: { value: geo.topY },
     uBotY: { value: geo.botY },
     uTopHalfW: { value: geo.topHalfW },
     uBotHalfW: { value: geo.botHalfW },
     uTopLift: { value: geo.topLift },
     uBotLift: { value: geo.botLift },
     uSpineArch: { value: geo.spineArch },
     uDepthScale: { value: opts.depthScale ?? 0.68 },
     uBaseZ: { value: opts.baseZ ?? 0.02 },
     uAlpha: { value: opts.alpha ?? 1 },
     uLiftAmount: { value: 0 },
     uBleed: { value: opts.bleed ?? 0.24 },
     uFlatMatch: { value: opts.flatMatch ?? 0.0 },
     uCandleColor: { value: new THREE.Color(1.0, 0.87, 0.66) },
     uAmbientColor: { value: new THREE.Color(0.50, 0.50, 0.56) },
     uLightDir: { value: new THREE.Vector3(-0.34, 0.42, 0.84) },
     uLightDirR: { value: new THREE.Vector3(0.46, 0.36, 0.81) }
    },
    vertexShader: global.StageShaders.pageTurn.vertex,
    fragmentShader: global.StageShaders.pageTurn.fragment,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: true
   });
  }

  function makeShadowMaterial(underLeftTex, underRightTex, geo, opts = {}) {
   const fallbackTex = getLeafTexture('parchment');
   return new THREE.ShaderMaterial({
    uniforms: {
     uUnderLeftTex: { value: underLeftTex || fallbackTex },
     uUnderRightTex: { value: underRightTex || fallbackTex },
     uHasLeft: { value: underLeftTex ? 1.0 : 0.0 },
     uHasRight: { value: underRightTex ? 1.0 : 0.0 },
     uSpineX: { value: geo.spineX },
     uSpineTopY: { value: geo.spineTopY },
     uSpineBotY: { value: geo.spineBotY },
     uTopY: { value: geo.topY },
     uBotY: { value: geo.botY },
     uTopHalfW: { value: geo.topHalfW },
     uBotHalfW: { value: geo.botHalfW },
     uSpineArch: { value: geo.spineArch },
     uZ: { value: opts.z ?? -0.02 },
     uAlpha: { value: 1.0 },
     uLift: { value: 0.0 },
     uEdgeNorm: { value: opts.dir < 0 ? -1.0 : 1.0 },
     uDir: { value: opts.dir || 1 },
     uGutterAO: { value: opts.gutterAO ?? 0.24 },
     uLanternGlow: { value: 0.0 }
    },
    vertexShader: global.StageShaders.pageShadow.vertex,
    fragmentShader: global.StageShaders.pageShadow.fragment,
    transparent: true,
    depthWrite: false
   });
  }

  function updateSheetGeoUniforms(mat, geo) {
   const u = mat.uniforms;
   u.uSpineX.value = geo.spineX;
   u.uSpineTopY.value = geo.spineTopY;
   u.uSpineBotY.value = geo.spineBotY;
   u.uTopY.value = geo.topY;
   u.uBotY.value = geo.botY;
   u.uTopHalfW.value = geo.topHalfW;
   u.uBotHalfW.value = geo.botHalfW;
   if (u.uTopLift) u.uTopLift.value = geo.topLift;
   if (u.uBotLift) u.uBotLift.value = geo.botLift;
   if (u.uSpineArch) u.uSpineArch.value = geo.spineArch;
  }

  function fallbackTurn(host, opts) {
   if (reducedMotion || !global.PaperTurn) {
    opts.onReveal?.();
    opts.onDone?.();
    return () => {};
   }
   return global.PaperTurn.play(host || document.querySelector('#app > section'), opts) || (() => {});
  }

  function openBook(opts = {}) {
   cancelTransition();
   const bookEl = opts.bookEl || document.querySelector('.book-open-base');
   const coverEl = opts.coverEl || document.querySelector('.book-front-cover');

   if (reducedMotion || mode !== 'webgl' || !ready || !global.gsap || !bookEl || !canUploadToWebGL('assets/book-cover-front.webp')) {
    const t1 = setTimeout(() => opts.onReveal?.(), reducedMotion ? 0 : 420);
    const t2 = setTimeout(() => opts.onDone?.(), reducedMotion ? 0 : 1060);
    const cancel = () => { clearTimeout(t1); clearTimeout(t2); };
    activeCleanup = cancel;
    return cancel;
   }

   const coverTex = getImageTexture('assets/book-cover-front.webp');
   const openRect0 = syncAnchorBox(bookEl);
   const halves = getOpenSpreadHalves('forest', openRect0);
   if (!coverTex || !halves || !openRect0) {
    const t1 = setTimeout(() => opts.onReveal?.(), 420);
    const t2 = setTimeout(() => opts.onDone?.(), 1060);
    const cancel = () => { clearTimeout(t1); clearTimeout(t2); };
    activeCleanup = cancel;
    return cancel;
   }

   if (coverEl) coverEl.classList.add('is-webgl-hidden');
   // Prepare forest pop-ups folded flat (desktop only) so right side & left side unfold cleanly as each page settles!
   if (vw > vh) {
    layoutMode = 'desktop-book';
    if (global.document && document.body) document.body.dataset.stageLayout = layoutMode;
    buildPopupScene('forest', 0);
   }
   triggerWindBurst(1);

   const duration = opts.duration ?? 0.98;
   let dead = false;
   let revealed = false;

   // Starting closed-cover rect (captured before switching is-closed -> is-open!)
   const startBox = opts.closedCoverRect || {
    left: openRect0.left + openRect0.width * 0.50,
    top: openRect0.top + openRect0.height * 0.052,
    width: openRect0.width * 0.42,
    height: openRect0.height * 0.84
   };

   activeGroup = new THREE.Group();
   scene.add(activeGroup);

   // 1. Stationary right half of the open forest spread (tucked invisibly behind the closed cover at p = 0,
   //    then uncovered cleanly with dynamic lifting shadow as the cover opens 0° -> -90°!).
   const rightBaseMat = new THREE.ShaderMaterial({
    uniforms: {
     uMap: { value: halves.right },
     uAlpha: { value: 0.0 },
     uOpenProgress: { value: 0.0 },
     uShadeWeight: { value: 0.55 },
     uShadowAmt: { value: 0.0 },
     uCandleColor: { value: new THREE.Color(1.0, 0.88, 0.65) }
    },
    vertexShader: global.StageShaders.coverLeaf.vertex,
    fragmentShader: global.StageShaders.coverLeaf.fragment,
    side: THREE.FrontSide,
    transparent: true,
    depthWrite: false
   });
   const rightBaseMesh = new THREE.Mesh(sharedPlaneGeo, rightBaseMat);
   rightBaseMesh.renderOrder = 2;
   activeGroup.add(rightBaseMesh);

   // 2. Single-spine swinging cover assembly:
   //    Front (+Z, visible 0° -> -90°): closed hardcover book-cover-front.webp
   //    Back  (-Z, visible -90° -> -180°): EXACT left half of the open forest spread (Image 3 left side!)
   const coverPivot = new THREE.Group();
   activeGroup.add(coverPivot);

   const frontMat = new THREE.ShaderMaterial({
    uniforms: {
     uMap: { value: coverTex },
     uAlpha: { value: 1.0 },
     uOpenProgress: { value: 0.0 },
     uShadeWeight: { value: 0.88 },
     uShadowAmt: { value: 0.0 },
     uCandleColor: { value: new THREE.Color(1.0, 0.88, 0.65) }
    },
    vertexShader: global.StageShaders.coverLeaf.vertex,
    fragmentShader: global.StageShaders.coverLeaf.fragment,
    side: THREE.FrontSide,
    transparent: true,
    depthWrite: false
   });
   const frontMesh = new THREE.Mesh(sharedPlaneGeo, frontMat);
   frontMesh.renderOrder = 20;
   coverPivot.add(frontMesh);

   const backMat = new THREE.ShaderMaterial({
    uniforms: {
     uMap: { value: halves.left },
     uAlpha: { value: 1.0 },
     uOpenProgress: { value: 0.0 },
     uShadeWeight: { value: 0.75 },
     uShadowAmt: { value: 0.0 },
     uCandleColor: { value: new THREE.Color(1.0, 0.88, 0.65) }
    },
    vertexShader: global.StageShaders.coverLeaf.vertex,
    fragmentShader: global.StageShaders.coverLeaf.fragment,
    side: THREE.FrontSide,
    transparent: true,
    depthWrite: false
   });
   const backMesh = new THREE.Mesh(sharedPlaneGeo, backMat);
   // Rotate 180° around Y so when coverPivot rotates -180°, backMesh faces +Z upright from outer left (u=0) to spine (u=1)!
   backMesh.rotation.y = Math.PI;
   backMesh.renderOrder = 3; // Below springing pop-ups (9..11), above rightBaseMesh (2)!
   coverPivot.add(backMesh);

   // Subtle dark-indigo leather spine bevel visible only mid-swing (fades to 0 before flat landing)
   const spineEdgeMat = new THREE.MeshBasicMaterial({ color: 0x1a1e2e, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
   const spineEdgeMesh = new THREE.Mesh(sharedPlaneGeo, spineEdgeMat);
   spineEdgeMesh.rotation.y = Math.PI * 0.5;
   spineEdgeMesh.renderOrder = 19;
   coverPivot.add(spineEdgeMesh);

   setLayerMode('overlay');
   transitionActive = true;

   const state = { p: 0 };
   const lerp = (a, b, t) => a + (b - a) * t;
   const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / Math.max(1e-5, e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
   };

   const syncCoverTransform = () => {
    if (dead) return;
    const p = state.p;
    const swing = paperEase(p);
    const rect = syncAnchorBox(bookEl) || openRect0;
    const pxToW = WORLD_H / Math.max(1, vh);

    // Closed cover spine & dims (p = 0) -> exact open book spine & half-spread dims (p = 1)
    const startSpinePx = startBox.left + startBox.width * 0.03;
    const startCenterY = startBox.top + startBox.height * 0.5;
    const endSpinePx = rect.left + rect.width * 0.5;
    const endCenterY = rect.top + rect.height * 0.5;
    const endHalfWpx = rect.width * 0.5;
    const endHpx = rect.height;

    const spinePx = lerp(startSpinePx, endSpinePx, swing);
    const centerYPx = lerp(startCenterY, endCenterY, swing);
    const curWpx = lerp(startBox.width, endHalfWpx, swing);
    const curHpx = lerp(startBox.height, endHpx, swing);

    const hingeW = screenToWorld(spinePx, centerYPx, 0.0);
    const cw = curWpx * pxToW;
    const ch = curHpx * pxToW;

    // 1. Update single-spine cover pivot (0° -> exact -180° flat match!)
    coverPivot.position.set(hingeW.x, hingeW.y, 0.0);
    coverPivot.rotation.y = -swing * Math.PI;

    // Front cover keeps its 3% spine overhang at p=0 and blends seamlessly to spine at p=0.5
    const frontCenterRatio = lerp(0.47, 0.50, smoothstep(0, 0.5, swing));
    frontMesh.scale.set(cw, ch, 1);
    frontMesh.position.set(cw * frontCenterRatio, 0, 0.015);
    frontMat.uniforms.uOpenProgress.value = swing;

    // Back face (exact Image 3 left half!) spans [0, +cw] -> lands at [openSpine - openHalfW, openSpine] at -180°!
    backMesh.scale.set(cw, ch, 1);
    backMesh.position.set(cw * 0.5, 0, -0.008);
    backMat.uniforms.uOpenProgress.value = swing;
    // Blend shading smoothly down to 0 so landed colors match DOM .book-open-base 100.0% identically!
    const shadeFade = 1.0 - smoothstep(0.70, 0.98, p);
    backMat.uniforms.uShadeWeight.value = 0.72 * shadeFade;

    // Subtle spine thickness only during mid-air swing
    spineEdgeMesh.scale.set(Math.max(0.04, cw * 0.022), ch * 0.92, 1);
    spineEdgeMesh.position.set(0, 0, 0);
    spineEdgeMat.opacity = Math.sin(Math.PI * swing) * 0.85;

    // 2. Stationary right half of Image 3: tucked strictly behind closed cover at p=0 (ZERO peeking corners!),
    //    smoothly expands to exact open right half as cover swings off it!
    const rightReveal = smoothstep(0.02, 0.52, p);
    const rw = lerp(startBox.width * 0.93, endHalfWpx, rightReveal) * pxToW;
    const rh = lerp(startBox.height * 0.93, endHpx, rightReveal) * pxToW;
    rightBaseMesh.position.set(hingeW.x + rw * 0.5, hingeW.y, -0.02);
    rightBaseMesh.scale.set(rw, rh, 1);
    rightBaseMat.uniforms.uAlpha.value = smoothstep(0.0, 0.08, p);
    rightBaseMat.uniforms.uOpenProgress.value = swing;
    rightBaseMat.uniforms.uShadeWeight.value = 0.55 * shadeFade;
    // Moving cast shadow on right page peaks while cover lifts 0° -> -90°, clears by p = 0.78
    rightBaseMat.uniforms.uShadowAmt.value = Math.sin(Math.PI * clamp(p / 0.76, 0, 1)) * 0.95;

    // 3. Staggered 3D pop-up unfolding: right page pop-ups first (0.48 -> 0.92), left page pop-ups after left lands (0.74 -> 1.00)!
    for (let i = 0; i < popupItems.length; i++) {
     const item = popupItems[i];
     const isLeft = item.id === 'pine-left' || item.id === 'pine-mid';
     if (isLeft) {
      const delay = item.id === 'pine-left' ? 0.04 : 0.0;
      const local = clamp((p - (0.74 + delay)) / (0.26 - delay), 0, 1);
      item.fold = local > 0 ? backOut(local, 1.35) : 0;
     } else {
      const delay = item.id === 'pine-right' ? 0.06 : 0.0;
      const local = clamp((p - (0.48 + delay)) / (0.44 - delay), 0, 1);
      item.fold = local > 0 ? backOut(local, 1.35) : 0;
     }
    }
    syncPopupTransforms(0);
    updateAtmosphereLayout();
    updateAtmosphereUniforms(0.016);

    // Reveal hanging tavern sign, prologue note & left/right arrows once left page nears flat rest
    if (!revealed && p >= 0.78) {
     revealed = true;
     opts.onReveal?.();
    }
   };

   const renderFrame = () => {
    if (dead) return;
    syncCoverTransform();
    renderer.render(scene, camera);
   };
   renderTicker = renderFrame;
   global.gsap.ticker.add(renderFrame);

   activeTl = global.gsap.to(state, {
    p: 1,
    duration,
    ease: 'none',
    onComplete: () => {
     if (!revealed) {
      revealed = true;
      opts.onReveal?.();
     }
     for (const item of popupItems) item.fold = 1;
     opts.onDone?.();
     cleanup();
    }
   });

   function cleanup() {
    if (dead) return;
    dead = true;
    clearActiveGroup();
    if (coverEl && coverEl.isConnected) coverEl.classList.remove('is-webgl-hidden');
    if (sceneSupportsAmbient()) setLayerMode('back');
    else setLayerMode('idle');
    syncAmbientLoopState();
    if (activeCleanup === cleanup) activeCleanup = null;
   }
   activeCleanup = cleanup;
   renderFrame();
   return cleanup;
  }

  function resolveTurnSpec(turnMode) {
   const parchment = getLeafTexture('parchment');
   const endpaper = getLeafTexture('endpaper');
   const forest = getLeafTexture('forest');
   const tavern = getLeafTexture('tavern');
   const woods = getLeafTexture('woods');
   if (!parchment || !endpaper) return null;

   const need = {
    enter: [forest, tavern],
    depart: [tavern, forest],
    back: [tavern, forest],
    turn: [tavern],
    'to-loading': [forest],
    rapid: [forest, woods],
    flyleaf: [forest]
   }[turnMode] || [];
   if (need.some(t => !t)) return null;

   if (turnMode === 'flyleaf') {
    return {
     dir: 1, duration: 0.76, stayTransparent: true, underLeft: null, underRight: null, targetPopups: 'forest',
     sheets: [{ start: 0.0, end: 0.96, dir: 1, flex: 1.02, cornerLag: 0.13, alpha: 0.94, front: parchment, back: forest, bleed: 0.16 }]
    };
   }
   if (turnMode === 'enter') {
    return {
     dir: 1, duration: 0.84, stayTransparent: false, underLeft: forest, underRight: null, lanternGlow: true,
     exitPopups: 'forest', targetPopups: 'tavern',
     sheets: [{ start: 0.0, end: 0.96, dir: 1, flex: 0.98, cornerLag: 0.13, alpha: 1.0, front: forest, back: tavern, bleed: 0.24 }]
    };
   }
   if (turnMode === 'depart') {
    return {
     dir: 1, duration: 0.78, stayTransparent: false, underLeft: tavern, underRight: null,
     exitPopups: 'tavern', targetPopups: 'forest',
     sheets: [{ start: 0.0, end: 0.96, dir: 1, flex: 0.98, cornerLag: 0.125, alpha: 1.0, front: tavern, back: forest, bleed: 0.24 }]
    };
   }
   if (turnMode === 'back') {
    return {
     dir: -1, duration: 0.80, stayTransparent: false, underLeft: null, underRight: tavern,
     exitPopups: 'tavern', targetPopups: 'forest',
     sheets: [{ start: 0.0, end: 0.96, dir: -1, flex: 0.96, cornerLag: 0.125, alpha: 1.0, front: tavern, back: forest, bleed: 0.24 }]
    };
   }
   if (turnMode === 'turn') {
    return {
     dir: 1, duration: 0.78, stayTransparent: false, underLeft: tavern, underRight: null,
     exitPopups: 'tavern', targetPopups: 'tavern',
     sheets: [
      { start: 0.0, end: 0.84, dir: 1, flex: 1.02, cornerLag: 0.13, alpha: 1.0, front: tavern, back: parchment, bleed: 0.22 },
      { start: 0.16, end: 1.0, dir: 1, flex: 0.98, cornerLag: 0.12, alpha: 1.0, front: parchment, back: tavern, bleed: 0.20 }
     ]
    };
   }
   if (turnMode === 'to-loading') {
    const loadingArt = getLeafTexture('loadingArt') || parchment;
    return {
     dir: 1, duration: 0.68, stayTransparent: false, underLeft: forest, underRight: loadingArt,
     exitPopups: 'forest', targetPopups: 'none', dissolveStart: 1.01,
     sheets: [{ start: 0.0, end: 1.0, dir: 1, flex: 0.98, cornerLag: 0.115, alpha: 1.0, front: forest, back: loadingArt, bleed: 0.16, holdToEnd: true }]
    };
   }
   if (turnMode === 'rapid') {
    return {
     dir: 1, duration: 0.80, stayTransparent: false, underLeft: forest, underRight: woods, targetPopups: 'none',
     sheets: [
      { start: 0.0, end: 0.56, dir: 1, flex: 1.02, cornerLag: 0.12, alpha: 1.0, front: forest, back: parchment },
      { start: 0.11, end: 0.67, dir: 1, flex: 1.06, cornerLag: 0.13, alpha: 1.0, front: parchment, back: endpaper },
      { start: 0.22, end: 0.78, dir: 1, flex: 1.06, cornerLag: 0.13, alpha: 1.0, front: endpaper, back: parchment },
      { start: 0.33, end: 0.89, dir: 1, flex: 1.04, cornerLag: 0.12, alpha: 1.0, front: parchment, back: endpaper },
      { start: 0.44, end: 1.0, dir: 1, flex: 1.00, cornerLag: 0.11, alpha: 1.0, front: parchment, back: woods }
     ]
    };
   }
   // 'arrive' (loading -> battle): full-bleed seamless turn from loading moonlit spread directly into the chapter battle vista!
   const loadingFull = getViewportTexture('loadingFull');
   const battleVista = getViewportTexture('battleVista:' + currentChapter) || woods;
   const arriveFront = loadingFull || forest || parchment;
   const arriveBack = battleVista || forest || endpaper;
   const fullBleed = Boolean(loadingFull && battleVista);
   const halfWWorld = (WORLD_H * 0.5) * (vw / Math.max(1, vh));
   const fullBleedDepth = Math.min(0.42, 1.55 / Math.max(1.5, halfWWorld));
   return {
    dir: 1, duration: 0.84, fullBleed, stayTransparent: false,
    underLeft: arriveFront, underRight: null, targetPopups: 'none',
    gutterAO: fullBleed ? 0.03 : 0.14,
    flatMatchMode: fullBleed ? 'edge' : 'none',
    dissolveStart: 0.70,
    sheets: [{
     start: 0.0, end: 0.70, dir: 1, flex: 1.04, cornerLag: 0.135,
     alpha: 1.0, front: arriveFront, back: arriveBack, bleed: 0.06,
     depthScale: fullBleed ? fullBleedDepth : 0.68,
     holdToEnd: true, baseZ: fullBleed ? 0.006 : 0.02
    }]
   };
  }

  function turnPage(fromSnap, toSnap, opts = {}) {
   cancelTransition();
   const host = opts.host || document.querySelector('#app > section');
   const turnMode = opts.mode || 'enter';

   if (reducedMotion || mode !== 'webgl' || !ready || !global.gsap || !host) {
    return fallbackTurn(host, { ...opts, mode: turnMode });
   }

   const spec = resolveTurnSpec(turnMode);
   if (!spec) {
    return fallbackTurn(host, { ...opts, mode: turnMode });
   }

   const dir = opts.dir ?? spec.dir;
   const duration = opts.duration ?? spec.duration;
   const revealAt = opts.revealAt ?? 0.68;

   triggerWindBurst(dir);

   const shellEl = spec.fullBleed ? null : (opts.bookEl || host.querySelector('.book-open-base'));
   const pageBox = spec.fullBleed ? null : (opts.bookRect || syncAnchorBox(shellEl));
   const geo = getBookGeoWorld(pageBox, Boolean(spec.fullBleed));

   // Keep current pop-ups active for 0%–25% fold-down if exiting scene matches; else prepare folded entry pop-ups.
   const hasExitPopups = spec.exitPopups && spec.exitPopups !== 'none' && activePopupScene === spec.exitPopups && popupItems.length > 0;
   let swappedToTarget = false;
   if (!hasExitPopups && spec.targetPopups && spec.targetPopups !== 'none' && layoutMode !== 'portrait-tavern') {
    buildPopupScene(spec.targetPopups, 0);
    swappedToTarget = true;
   }

   activeGroup = new THREE.Group();
   scene.add(activeGroup);

   const shadowMat = makeShadowMaterial(
    spec.stayTransparent ? null : spec.underLeft,
    spec.stayTransparent ? null : spec.underRight,
    geo,
    { dir, gutterAO: spec.gutterAO, z: spec.fullBleed ? 0.0 : -0.02 }
   );
   const shadowMesh = new THREE.Mesh(sharedShadowGeo, shadowMat);
   shadowMesh.renderOrder = 1;
   activeGroup.add(shadowMesh);

   const sheetEntries = spec.sheets.map((sh, idx) => {
    const frontTex = (idx === 0 && fromSnap instanceof THREE.Texture) ? fromSnap : sh.front;
    const backTex = (idx === spec.sheets.length - 1 && toSnap instanceof THREE.Texture) ? toSnap : sh.back;
    const mat = makeSheetMaterial(frontTex, backTex, geo, {
     dir,
     flex: sh.flex,
     cornerLag: sh.cornerLag,
     alpha: sh.alpha ?? 1,
     startProgress: sh.startProgress || 0,
     bleed: sh.bleed ?? 0.22,
     depthScale: sh.depthScale ?? 0.68,
     flatMatch: spec.flatMatchMode === 'edge' ? 1.0 : 0.0,
     baseZ: sh.baseZ ?? (0.02 + idx * 0.012)
    });
    const mesh = new THREE.Mesh(sharedSheetGeo, mat);
    mesh.visible = false;
    mesh.renderOrder = 15 + idx;
    activeGroup.add(mesh);
    return { sh, mat, mesh };
   });

   setLayerMode('overlay');
   transitionActive = true;

   let dead = false;
   let revealed = false;
   const state = { t: 0 };

   const renderFrame = () => {
    if (dead) return;
    const t = clamp(state.t, 0, 1);

    const liveBox = spec.fullBleed ? null : (shellEl?.isConnected ? syncAnchorBox(shellEl) : pageBox);
    const liveGeo = getBookGeoWorld(liveBox, Boolean(spec.fullBleed));
    updateSheetGeoUniforms(shadowMat, liveGeo);

    // Pop-up folding choreography coupled to page-turn progress:
    //   0%–25%: old scene pop-ups press flat down to paper crease (0° -> -82°).
    //  65%–100%: new scene pop-ups spring upright with back.out(1.35) bounce!
    if (!swappedToTarget && t < 0.25) {
     const down = 1 - t / 0.25;
     for (const item of popupItems) item.fold = down * down;
    } else if (!swappedToTarget && t >= 0.25) {
     swappedToTarget = true;
     if (spec.targetPopups && spec.targetPopups !== 'none' && layoutMode !== 'portrait-tavern') {
      buildPopupScene(spec.targetPopups, 0);
     } else {
      clearPopupMeshes();
     }
    }
    if (swappedToTarget && t >= 0.65 && popupItems.length > 0) {
     const raw = clamp((t - 0.65) / 0.35, 0, 1);
     for (let i = 0; i < popupItems.length; i++) {
      const local = clamp((raw - i * 0.05) / (1 - i * 0.05), 0, 1);
      popupItems[i].fold = backOut(local, 1.35);
     }
    }

    if (!revealed && t >= revealAt) {
     revealed = true;
     opts.onReveal?.();
    }

    const dissolveStart = spec.dissolveStart ?? (spec.stayTransparent ? 0.72 : 0.86);
    const tailFade = t > dissolveStart
     ? clamp(1 - (t - dissolveStart) / Math.max(0.01, 1 - dissolveStart), 0, 1)
     : 1;

    shadowMat.uniforms.uAlpha.value = tailFade;
    const lastSheet = spec.sheets[spec.sheets.length - 1];
    if (t >= lastSheet.end) {
     shadowMat.uniforms.uHasLeft.value = 0;
     shadowMat.uniforms.uHasRight.value = 0;
    }

    shadowMat.uniforms.uLanternGlow.value = (spec.lanternGlow && t < 0.56)
     ? Math.sin(Math.PI * (t / 0.56)) * 0.28
     : 0;

    let peakLift = 0;
    let leadEdgeNorm = dir > 0 ? 1 : -1;

    for (let i = 0; i < sheetEntries.length; i++) {
     const { sh, mat, mesh } = sheetEntries[i];
     updateSheetGeoUniforms(mat, liveGeo);
     if (t >= sh.start && (t < sh.end || sh.holdToEnd)) {
      const localRaw = clamp((t - sh.start) / Math.max(0.001, sh.end - sh.start), 0, 1);
      const localEased = paperEase(localRaw);
      const sp = sh.startProgress || 0;
      const prog = sp + localEased * (1 - sp);
      const lift = Math.sin(Math.PI * prog);

      mesh.visible = true;
      mesh.renderOrder = prog > 0.52 ? 18 + i : 24 - i;
      mat.uniforms.uProgress.value = prog;
      mat.uniforms.uLiftAmount.value = lift;
      mat.uniforms.uAlpha.value = (sh.alpha ?? 1) * tailFade;
      if (spec.flatMatchMode === 'edge') {
       mat.uniforms.uFlatMatch.value = 1.0 - clamp(lift * 1.65, 0.0, 1.0);
      }

      if (lift > peakLift) {
       peakLift = lift;
       leadEdgeNorm = dir * Math.cos(Math.PI * prog);
      }
     } else {
      mesh.visible = false;
      if (!spec.stayTransparent && i < sheetEntries.length - 1 && (sh.alpha ?? 1) >= 0.85 && t >= sh.end && t < lastSheet.end) {
       if (dir > 0) {
        shadowMat.uniforms.uUnderLeftTex.value = sh.back;
        shadowMat.uniforms.uHasLeft.value = 1;
       } else {
        shadowMat.uniforms.uUnderRightTex.value = sh.back;
        shadowMat.uniforms.uHasRight.value = 1;
       }
      }
     }
    }

    shadowMat.uniforms.uLift.value = peakLift;
    shadowMat.uniforms.uEdgeNorm.value = leadEdgeNorm;

    updateAtmosphereLayout();
    updateAtmosphereUniforms(0.016);
    syncPopupTransforms(0);
    renderer.render(scene, camera);
   };

   renderTicker = renderFrame;
   global.gsap.ticker.add(renderFrame);

   activeTl = global.gsap.to(state, {
    t: 1,
    duration,
    ease: 'none',
    onComplete: () => {
     if (!revealed) {
      revealed = true;
      opts.onReveal?.();
     }
     for (const item of popupItems) item.fold = 1;
     opts.onDone?.();
     cleanup();
    }
   });

   function cleanup() {
    if (dead) return;
    dead = true;
    clearActiveGroup();
    if (sceneSupportsAmbient()) setLayerMode('back');
    else setLayerMode('idle');
    syncAmbientLoopState();
    if (activeCleanup === cleanup) activeCleanup = null;
   }
   activeCleanup = cleanup;
   renderFrame();
   return cleanup;
  }

  /* ==================== Scene Switching & Phase 3 Stubs ==================== */

  function setScene(nextScene, opts = {}) {
   const prevScene = currentScene;
   currentScene = nextScene || 'cover';
   if (typeof opts.chapter === 'number') currentChapter = opts.chapter;
   if (opts.layout) layoutMode = opts.layout;
   else if (vw <= vh && currentScene === 'tavern') layoutMode = 'portrait-tavern';
   else if (vw <= vh && (currentScene === 'prologue' || currentScene === 'departure')) layoutMode = 'portrait-book';
   else layoutMode = currentScene === 'battle' ? 'battle' : currentScene === 'loading' ? 'loading' : 'desktop-book';
   if (global.document && document.body) {
    document.body.dataset.stageLayout = layoutMode;
   }

   if (prevScene === 'battle' && currentScene !== 'battle') {
    clearBattleFX();
   }
   if (currentScene !== 'cover') {
    waxHoverTarget = 0;
    waxCustomRect = null;
   }
   if (currentScene === 'loading' || currentScene === 'battle') {
    ensurePortraitTexturesLoaded();
   }
   if (currentScene === 'loading') {
    loadingPct = 0;
    loadingSparkAlpha = 0;
    loadingTrackRect = null;
   }

   if (ready && mode === 'webgl') {
    const wantKey = (currentScene === 'prologue' || currentScene === 'departure') ? 'forest' : currentScene === 'tavern' ? 'tavern' : 'none';
    if (wantKey === 'none' || layoutMode === 'portrait-tavern' || layoutMode === 'portrait-book') {
     clearPopupMeshes();
    } else if (activePopupScene !== wantKey) {
     buildPopupScene(wantKey, transitionActive ? 0 : 1);
    }
    updateAtmosphereLayout();
    if (!transitionActive && !ultActive) {
     setLayerMode(sceneSupportsAmbient() ? 'back' : 'idle');
    }
    syncAmbientLoopState();
   }
  }

  /* ==================== Phase 3: Wax Seal, Loading Spark, Ult Shatter & Trails ==================== */

  function setWaxHalo(opts = {}) {
   if (typeof opts.enabled === 'boolean') waxHaloEnabled = opts.enabled;
   if (typeof opts.hover === 'boolean') waxHoverTarget = opts.hover ? 1 : 0;
   else if (typeof opts.hoverWeight === 'number') waxHoverTarget = clamp(opts.hoverWeight, 0, 1);
   if (opts.rect !== undefined) waxCustomRect = opts.rect;
   if (ready && mode === 'webgl' && currentScene === 'cover') {
    syncWaxHaloLayout();
   }
  }

  function burstWaxSeal(arg) {
   const opts = typeof arg === 'function' ? { onDone: arg } : (arg || {});
   if (reducedMotion || mode !== 'webgl' || !ready || !transientFXGroup) {
    if (opts.onDone) setTimeout(opts.onDone, reducedMotion ? 0 : 320);
    return;
   }
   const hitEl = document.querySelector('.book-cover .wax-seal-hit');
   const box = opts.rect || syncAnchorBox(hitEl);
   if (!box) {
    if (opts.onDone) setTimeout(opts.onDone, 320);
    return;
   }
   const pxToW = WORLD_H / Math.max(1, vh);
   const centerW = screenToWorld(box.left + box.width * 0.5, box.top + box.height * 0.5, 0.36);
   const baseDiam = Math.max(box.width, box.height) * 2.05 * pxToW;

   const fxHolder = new THREE.Group();
   fxHolder.position.set(centerW.x, centerW.y, 0.36);
   transientFXGroup.add(fxHolder);

   // 1. Expanding antique candle-gold unseal shockwave ring (0.34s ease-out)
   const ringMat = new THREE.ShaderMaterial({
    uniforms: { uProgress: { value: 0 }, uOpacity: { value: 1.0 } },
    vertexShader: global.StageShaders.waxBurst.vertex,
    fragmentShader: global.StageShaders.waxBurst.fragment,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
   });
   const ringMesh = new THREE.Mesh(sharedPlaneGeo, ringMat);
   ringMesh.renderOrder = 34;
   fxHolder.add(ringMesh);

   // 2. 18 restrained warm-gold & burgundy wax embers radiating outward
   const count = quality === 'low' ? 10 : 18;
   const posArr = new Float32Array(count * 3);
   const seeds = new Float32Array(count * 4);
   const dirs = [];
   const startR = baseDiam * 0.22;
   for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (i % 3) * 0.14;
    const spd = baseDiam * (0.48 + ((i * 37) % 11) * 0.045);
    dirs.push({ vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r0: startR * (0.85 + (i % 4) * 0.08), a });
    posArr[i * 3 + 0] = Math.cos(a) * startR;
    posArr[i * 3 + 1] = Math.sin(a) * startR;
    posArr[i * 3 + 2] = 0.02;
    seeds[i * 4 + 0] = i * 1.13;
    seeds[i * 4 + 1] = 0.0;
    seeds[i * 4 + 2] = 4.2 + (i % 4) * 1.4;
    seeds[i * 4 + 3] = 0.0;
   }
   const embGeo = new THREE.BufferGeometry();
   embGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
   embGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
   const embMat = new THREE.ShaderMaterial({
    uniforms: {
     uTime: { value: 0 },
     uWindX: { value: 0 },
     uPixelRatio: { value: dpr },
     uHalfSpan: { value: new THREE.Vector2(WORLD_H * 2, WORLD_H * 2) },
     uOpacity: { value: 0.92 }
    },
    vertexShader: global.StageShaders.warmDust.vertex,
    fragmentShader: global.StageShaders.warmDust.fragment,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
   });
   const embPts = new THREE.Points(embGeo, embMat);
   embPts.renderOrder = 35;
   fxHolder.add(embPts);

   transientFXList.push({
    elapsed: 0,
    duration: 0.38,
    onDone: opts.onDone,
    update(p, dt) {
     const rp = clamp(p / 0.86, 0, 1);
     const ease = 1 - Math.pow(1 - rp, 3);
     const s = baseDiam * (1.02 + 0.42 * ease);
     ringMesh.scale.set(s, s, 1);
     ringMat.uniforms.uProgress.value = rp;
     ringMat.uniforms.uOpacity.value = 1.0 - smoothstep(0.65, 1.0, rp);

     const pos = embGeo.attributes.position.array;
     const drag = Math.exp(-3.2 * dt);
     for (let i = 0; i < count; i++) {
      const d = dirs[i];
      d.vx *= drag;
      d.vy *= drag;
      pos[i * 3 + 0] += d.vx * dt;
      pos[i * 3 + 1] += d.vy * dt + 0.12 * dt;
     }
     embGeo.attributes.position.needsUpdate = true;
     embMat.uniforms.uOpacity.value = (1 - p) * (1 - p) * 0.95;
    },
    dispose() {
     transientFXGroup?.remove(fxHolder);
     ringMat.dispose();
     embGeo.dispose();
     embMat.dispose();
    }
   });
   syncAmbientLoopState();
  }

  function setLoadingProgress(pct, trackRect) {
   loadingPct = clamp(Number(pct) || 0, 0, 100);
   if (trackRect) loadingTrackRect = trackRect;
   if (ready && mode === 'webgl' && currentScene === 'loading') {
    syncLoadingSparkLayout();
   }
  }

  function makeCrystalShardGeo(seed) {
   // Bespoke irregular faceted shard triangle/diamond centered at origin with UV for edge chamfer glow
   const g = new THREE.BufferGeometry();
   const r1 = 0.45 + ((seed * 19) % 7) * 0.08;
   const r2 = 0.35 + ((seed * 31) % 7) * 0.07;
   const r3 = 0.50 + ((seed * 43) % 7) * 0.07;
   const skew = (((seed * 13) % 9) - 4) * 0.08;
   const isQuad = seed % 3 !== 0;
   let verts, uvs;
   if (isQuad) {
    verts = new Float32Array([
     0, r1, 0.02,      -r2, skew, 0,    0, -r3, -0.01,
     0, r1, 0.02,       0, -r3, -0.01,  r2 * 0.92, -skew * 0.8, 0.01
    ]);
    uvs = new Float32Array([
     0.5, 1,   0, 0.5,   0.5, 0,
     0.5, 1,   0.5, 0,   1, 0.5
    ]);
   } else {
    verts = new Float32Array([
     skew, r1, 0.01,   -r2, -r3 * 0.72, 0,   r2 * 1.05, -r3 * 0.48, -0.01
    ]);
    uvs = new Float32Array([0.5, 1,  0, 0,  1, 0]);
   }
   g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
   g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
   g.computeVertexNormals();
   return g;
  }

  function clearUltEffect() {
   if (ultTl) {
    ultTl.kill();
    ultTl = null;
   }
   if (ultTicker) {
    global.gsap?.ticker?.remove(ultTicker);
    ultTicker = null;
   }
   if (ultGroup) {
    ultGroup.traverse(obj => {
     if (obj.userData?.ownGeo && obj.geometry) obj.geometry.dispose();
     if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) m.dispose();
     }
    });
    scene?.remove(ultGroup);
    ultGroup = null;
   }
   if (ultBannerEl) {
    ultBannerEl.remove();
    ultBannerEl = null;
   }
   if (ultShakeEl) {
    ultShakeEl.style.transform = '';
    ultShakeEl = null;
   }
   ultActive = false;
   if (ready && mode === 'webgl' && !transitionActive) {
    setLayerMode(sceneSupportsAmbient() ? 'back' : 'idle');
    updateAtmosphereLayout();
   }
  }

  function playUltimateCard(heroData = {}) {
   if (reducedMotion || mode !== 'webgl' || !ready || !global.gsap) {
    if (heroData.onDone) setTimeout(heroData.onDone, reducedMotion ? 0 : (heroData.duration || 1.0) * 1000);
    return;
   }
   if (transitionActive) cancelTransition();
   clearUltEffect();

   const normalUrl = heroData.normalUrl || ('assets/battle-portraits/' + heroData.id + '-normal.webp');
   const ultimateUrl = heroData.ultimateUrl || ('assets/battle-portraits/' + heroData.id + '-ultimate.webp');
   const fallbackTex = getLeafTexture('parchment');
   const frontTex = getImageTexture(normalUrl) || fallbackTex;
   const backTex = getImageTexture(ultimateUrl) || frontTex || fallbackTex;
   if (!frontTex || !backTex) {
    if (heroData.onDone) setTimeout(heroData.onDone, (heroData.duration || 1.0) * 1000);
    return;
   }

   const duration = clamp(Number(heroData.duration) || 1.02, 0.85, 1.25);
   ultGroup = new THREE.Group();
   scene.add(ultGroup);
   ultActive = true;
   setLayerMode('ult');
   updateAtmosphereLayout();

   const aspect = vw / Math.max(1, vh);
   const halfH = WORLD_H * 0.5;
   const halfW = halfH * aspect;
   const portrait = vw <= vh;

   // 1. Deep nocturnal indigo macro vignette (never dead black)
   const vigMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 }, uFlash: { value: 0 } },
    vertexShader: global.StageShaders.ultVignette.vertex,
    fragmentShader: global.StageShaders.ultVignette.fragment,
    transparent: true, depthWrite: false
   });
   const vigMesh = new THREE.Mesh(sharedPlaneGeo, vigMat);
   const vigScale = (CAM_DIST - 1.2) / CAM_DIST;
   vigMesh.position.set(0, 0, 1.2);
   vigMesh.scale.set(halfW * 2.12 * vigScale, WORLD_H * 1.06 * vigScale, 1);
   vigMesh.renderOrder = 50;
   ultGroup.add(vigMesh);

   // 2. Restrained cold-gold halo shock ring right behind the card at shatter apex
   const flashMat = new THREE.ShaderMaterial({
    uniforms: { uProgress: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: global.StageShaders.waxBurst.vertex,
    fragmentShader: global.StageShaders.waxBurst.fragment,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
   });
   const flashMesh = new THREE.Mesh(sharedPlaneGeo, flashMat);
   flashMesh.position.set(0, 0.28, 2.05);
   flashMesh.renderOrder = 52;
   ultGroup.add(flashMesh);

   // 3. 3D Arched Ultimate Card (Front: antique gilt normal -> Flip 180deg -> Back: Cold-Gold Faceted Bevel + Voronoi Shattered Glass!)
   const cardH = portrait ? Math.min(WORLD_H * 0.46, (halfW * 1.15) / 0.60) : WORLD_H * 0.54;
   const cardW = cardH * 0.60;
   const cardMat = new THREE.ShaderMaterial({
    uniforms: {
     uFrontTex: { value: frontTex },
     uBackTex: { value: backTex },
     uTime: { value: 0 },
     uShatterPulse: { value: 0 },
     uSheen: { value: -0.5 },
     uAlpha: { value: 1 },
     uRotAngle: { value: 0 }
    },
    vertexShader: global.StageShaders.ultCard.vertex,
    fragmentShader: global.StageShaders.ultCard.fragment,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: true
   });
   const cardMesh = new THREE.Mesh(sharedPlaneGeo, cardMat);
   cardMesh.scale.set(cardW, cardH, 1);
   cardMesh.renderOrder = 54;
   const cardPivot = new THREE.Group();
   cardPivot.add(cardMesh);
   ultGroup.add(cardPivot);

   const srcBox = heroData.sourceRect;
   const startW = srcBox
    ? screenToWorld(srcBox.left + srcBox.width * 0.5, srcBox.top + srcBox.height * 0.5, 2.45)
    : { x: 0, y: -halfH * 0.68, z: 2.45 };
   const targetY = portrait ? 0.34 : 0.26;
   const targetZ = 2.55;

   // 4. 16 physics-driven 3D stained-glass & cold-gold crystal shards bursting at shatter moment!
   const shardCount = quality === 'low' ? 10 : 16;
   const shards = [];
   for (let i = 0; i < shardCount; i++) {
    const geo = makeCrystalShardGeo(i + 1);
    const mat = new THREE.ShaderMaterial({
     uniforms: { uAlpha: { value: 0 }, uTint: { value: (i % 5) / 4 } },
     vertexShader: global.StageShaders.ultShard.vertex,
     fragmentShader: global.StageShaders.ultShard.fragment,
     side: THREE.DoubleSide,
     transparent: true,
     depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.ownGeo = true;
    mesh.visible = false;
    mesh.renderOrder = 58;
    const ang = (i / shardCount) * Math.PI * 2 + (((i * 23) % 7) - 3) * 0.07;
    const rimX = Math.cos(ang) * cardW * (0.44 + (i % 3) * 0.05);
    const rimY = targetY + Math.sin(ang) * cardH * (0.44 + ((i + 1) % 3) * 0.04);
    const spd = (2.6 + ((i * 17) % 10) * 0.38) * (portrait ? 0.68 : 1.0);
    const sz = (0.24 + ((i * 11) % 6) * 0.065) * (portrait ? 0.78 : 1.0);
    mesh.scale.set(sz, sz, sz);
    mesh.position.set(rimX, rimY, targetZ + 0.14);
    ultGroup.add(mesh);
    shards.push({
     mesh, mat,
     x: rimX, y: rimY, z: targetZ + 0.14,
     vx: Math.cos(ang) * spd,
     vy: Math.sin(ang) * spd * 0.88 + 0.95,
     vz: 0.9 + ((i * 7) % 5) * 0.42,
     rx: (i * 0.9) % 6.28, ry: (i * 1.4) % 6.28, rz: (i * 0.6) % 6.28,
     vrx: ((i % 2 ? 1 : -1) * (4.2 + (i % 5) * 1.3)),
     vry: (((i + 1) % 2 ? 1 : -1) * (5.0 + (i % 4) * 1.5)),
     vrz: ((i % 3 ? 1 : -1) * (3.2 + (i % 3) * 1.1))
    });
   }

   // 5. Refined DOM serif title caption below centered card (DOM handles Chinese typography cleanly)
   if (heroData.title || heroData.skillName) {
    const bEl = document.createElement('div');
    bEl.className = 'ult-stage-banner';
    bEl.setAttribute('aria-hidden', 'true');
    bEl.innerHTML =
     (heroData.title ? '<small>' + heroData.title + '</small>' : '') +
     (heroData.skillName ? '<strong>' + heroData.skillName + '</strong>' : '');
    document.body.appendChild(bEl);
    ultBannerEl = bEl;
   }

   ultShakeEl = document.querySelector('.scene .world');

   let dead = false;
   let prevP = 0;
   const state = { p: 0 };

   const renderUlt = () => {
    if (dead || !ultGroup) return;
    const p = clamp(state.p, 0, 1);
    const dp = Math.max(0, p - prevP);
    const dtSim = dp * duration;
    prevP = p;

    // Vignette envelope
    const vigIn = smoothstep(0.0, 0.16, p);
    const vigOut = 1.0 - smoothstep(0.76, 1.0, p);
    vigMat.uniforms.uOpacity.value = vigIn * vigOut;
    const flashPulse = p >= 0.26 && p <= 0.62 ? Math.sin(Math.PI * clamp((p - 0.26) / 0.36, 0, 1)) : 0;
    vigMat.uniforms.uFlash.value = flashPulse * flashPulse;

    // Expanding cold-gold ring behind card
    if (p >= 0.26 && p <= 0.70) {
     const fp = clamp((p - 0.26) / 0.44, 0, 1);
     const fSize = cardH * (0.95 + 0.85 * (1 - Math.pow(1 - fp, 3)));
     flashMesh.visible = true;
     flashMesh.scale.set(fSize, fSize, 1);
     flashMat.uniforms.uProgress.value = fp;
     flashMat.uniforms.uOpacity.value = 0.56 * (1 - fp);
    } else {
     flashMesh.visible = false;
    }

    // Card flight + crisp 3D flip (0 -> 180deg with heroic metallic settle)
    const rise = 1 - Math.pow(1 - clamp(p / 0.24, 0, 1), 3);
    const exitLift = smoothstep(0.78, 1.0, p);
    const cx = lerp(startW.x, 0, rise);
    const cy = lerp(startW.y, targetY, rise) + exitLift * 0.42;
    const cz = lerp(startW.z, targetZ, rise) + exitLift * 0.35;

    let rotY = 0;
    if (p < 0.14) {
     rotY = -0.22 * smoothstep(0, 0.14, p);
    } else if (p < 0.42) {
     const fp = clamp((p - 0.14) / 0.28, 0, 1);
     const eased = backOut(fp, 1.12);
     rotY = -0.22 + (Math.PI + 0.22) * eased;
    } else {
     rotY = Math.PI + 0.11 * smoothstep(0.42, 0.92, p);
    }
    const rotX = lerp(0.18, -0.05, rise) + 0.04 * Math.sin(p * Math.PI * 2);
    const rotZ = lerp(-0.08, 0.0, rise);
    const holdScale = 1.0 + 0.05 * smoothstep(0.32, 0.82, p) + 0.10 * exitLift;
    const scale = lerp(0.36, 1.0, rise) * holdScale;

    cardPivot.position.set(cx, cy, cz);
    cardPivot.rotation.set(rotX, rotY, rotZ);
    cardPivot.scale.set(scale, scale, 1);

    const shatterPulse = p >= 0.27 ? (0.18 + 0.82 * Math.exp(-5.4 * (p - 0.27))) : 0;
    const sheen = -0.45 + 2.15 * clamp((p - 0.26) / 0.56, 0, 1);
    cardMat.uniforms.uTime.value = p * duration;
    cardMat.uniforms.uShatterPulse.value = shatterPulse;
    cardMat.uniforms.uSheen.value = sheen;
    cardMat.uniforms.uRotAngle.value = rotY;
    cardMat.uniforms.uAlpha.value = smoothstep(0.0, 0.08, p) * (1.0 - exitLift);

    // 16 Glass shards erupt outward at shatter apex (p >= 0.28)
    if (p >= 0.28 && p < 0.96) {
     const sp = clamp((p - 0.28) / 0.68, 0, 1);
     const sAlpha = smoothstep(0.0, 0.06, sp) * (1.0 - smoothstep(0.42, 1.0, sp));
     const drag = Math.exp(-1.25 * dtSim);
     for (let i = 0; i < shards.length; i++) {
      const sh = shards[i];
      sh.vx *= drag;
      sh.vy = sh.vy * drag - 4.4 * dtSim;
      sh.vz *= drag;
      sh.x += sh.vx * dtSim;
      sh.y += sh.vy * dtSim;
      sh.z += sh.vz * dtSim;
      sh.rx += sh.vrx * dtSim;
      sh.ry += sh.vry * dtSim;
      sh.rz += sh.vrz * dtSim;
      sh.mesh.visible = true;
      sh.mesh.position.set(sh.x, sh.y, sh.z);
      sh.mesh.rotation.set(sh.rx, sh.ry, sh.rz);
      sh.mat.uniforms.uAlpha.value = sAlpha;
     }
    } else {
     for (let i = 0; i < shards.length; i++) shards[i].mesh.visible = false;
    }

    // Restrained damped micro screen shake right on shatter impact (0.28 -> 0.52)
    if (ultShakeEl && ultShakeEl.isConnected) {
     if (p >= 0.28 && p <= 0.54) {
      const sp = (p - 0.28) / 0.26;
      const amp = 4.2 * (1 - sp) * (1 - sp);
      const sx = Math.sin(sp * Math.PI * 7.5) * amp;
      const sy = Math.cos(sp * Math.PI * 5.8) * amp * 0.72;
      ultShakeEl.style.transform = `translate3d(${sx.toFixed(2)}px,${sy.toFixed(2)}px,0)`;
     } else {
      ultShakeEl.style.transform = '';
     }
    }

    // Sync DOM caption envelope (CSS translate:-50% 0 handles exact horizontal centering)
    if (ultBannerEl) {
     const bAlpha = smoothstep(0.22, 0.34, p) * (1.0 - smoothstep(0.76, 0.94, p));
     ultBannerEl.style.opacity = bAlpha.toFixed(3);
     ultBannerEl.style.transform = `translateY(${((1 - smoothstep(0.22, 0.36, p)) * 10).toFixed(2)}px)`;
    }

    renderer.render(scene, camera);
   };

   ultTicker = renderUlt;
   global.gsap.ticker.add(renderUlt);

   ultTl = global.gsap.to(state, {
    p: 1,
    duration,
    ease: 'none',
    onComplete: () => {
     dead = true;
     clearUltEffect();
     heroData.onDone?.();
    }
   });
   ultTl.timeScale(Math.min(1.45, 0.85 + 0.15 * speed));
   if (paused) ultTl.pause();
   renderUlt();
  }

  const TRAIL_THEMES = Object.freeze({
   fire:   { core: [1.00, 0.86, 0.56], tail: [0.88, 0.42, 0.14] },
   frost:  { core: [0.90, 0.96, 1.00], tail: [0.46, 0.72, 0.88] },
   holy:   { core: [1.00, 0.95, 0.76], tail: [0.86, 0.68, 0.34] },
   nature: { core: [0.86, 0.96, 0.84], tail: [0.42, 0.70, 0.54] },
   wind:   { core: [0.88, 0.94, 0.98], tail: [0.56, 0.70, 0.80] },
   arcane: { core: [0.90, 0.84, 0.98], tail: [0.58, 0.42, 0.74] },
   steel:  { core: [0.98, 0.91, 0.72], tail: [0.76, 0.58, 0.30] }
  });

  function playProjectileTrail(cfg = {}) {
   if (reducedMotion || mode !== 'webgl' || !ready || !battleFXGroup || !cfg.fromPx || !cfg.toPx) return;
   const dur = clamp(Number(cfg.duration) || 0.28, 0.08, 1.6);
   const p0 = screenToWorld(cfg.fromPx[0], cfg.fromPx[1], 0.25);
   const p1 = screenToWorld(cfg.toPx[0], cfg.toPx[1], 0.25);
   const dx = p1.x - p0.x;
   const dy = p1.y - p0.y;
   const dist = Math.hypot(dx, dy);
   if (dist < 0.12) return;

   const palette = TRAIL_THEMES[cfg.theme] || TRAIL_THEMES.steel;
   const pxToW = WORLD_H / Math.max(1, vh);
   const ribW = Math.max(14, Number(cfg.width) || 26) * pxToW;

   const mat = new THREE.ShaderMaterial({
    uniforms: {
     uHead: { value: 0.02 },
     uTail: { value: 0.0 },
     uOpacity: { value: 0.78 },
     uColorCore: { value: new THREE.Color(...palette.core) },
     uColorTail: { value: new THREE.Color(...palette.tail) }
    },
    vertexShader: global.StageShaders.projectileTrail.vertex,
    fragmentShader: global.StageShaders.projectileTrail.fragment,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
   });
   const mesh = new THREE.Mesh(sharedPlaneGeo, mat);
   mesh.position.set((p0.x + p1.x) * 0.5, (p0.y + p1.y) * 0.5, 0.25);
   mesh.rotation.z = Math.atan2(dy, dx);
   mesh.scale.set(dist, ribW, 1);
   mesh.renderOrder = 12;
   battleFXGroup.add(mesh);

   // Cap active trails at 16 for predictable low draw calls even in dense AoE volleys
   if (activeTrails.length >= 16) {
    const old = activeTrails.shift();
    battleFXGroup.remove(old.mesh);
    old.mat.dispose();
   }
   activeTrails.push({
    mesh, mat,
    startClock: typeof cfg.startClock === 'number' ? cfg.startClock : lastBattleClock,
    duration: dur,
    tailHold: 0.14
   });
  }

  function updateBattleTrails(clockNow) {
   if (!activeTrails.length) return;
   const keep = [];
   for (let i = 0; i < activeTrails.length; i++) {
    const tr = activeTrails[i];
    const elapsed = Math.max(0, clockNow - tr.startClock);
    const total = tr.duration + tr.tailHold;
    if (elapsed >= total) {
     battleFXGroup?.remove(tr.mesh);
     tr.mat.dispose();
     continue;
    }
    const head = clamp(elapsed / tr.duration, 0, 1);
    const tail = clamp((elapsed - tr.tailHold) / tr.duration, 0, 1);
    const fadeOut = elapsed > tr.duration ? clamp(1 - (elapsed - tr.duration) / tr.tailHold, 0, 1) : 1;
    tr.mat.uniforms.uHead.value = head;
    tr.mat.uniforms.uTail.value = tail;
    tr.mat.uniforms.uOpacity.value = 0.78 * fadeOut;
    keep.push(tr);
   }
   activeTrails = keep;
  }

  function clearBattleFX() {
   clearUltEffect();
   for (let i = 0; i < activeTrails.length; i++) {
    battleFXGroup?.remove(activeTrails[i].mesh);
    activeTrails[i].mat.dispose();
   }
   activeTrails = [];
   if (battleFXGroup) battleFXGroup.clear();
  }

  function pause() {
   paused = true;
   if (ultTl) ultTl.pause();
   syncAmbientLoopState();
  }
  function resume() {
   paused = false;
   if (ultTl) ultTl.resume();
   syncAmbientLoopState();
  }
  function setSpeed(mult) {
   speed = mult === 2 || mult === 3 ? mult : 1;
   if (ultTl) ultTl.timeScale(Math.min(1.45, 0.85 + 0.15 * speed));
  }
  function stepBattleClock(visualTime, isPaused, mult) {
   const wasPaused = paused;
   paused = Boolean(isPaused);
   if (mult) setSpeed(mult);
   if (ultTl) {
    if (paused && !wasPaused) ultTl.pause();
    else if (!paused && wasPaused) ultTl.resume();
   }
   if (typeof visualTime === 'number' && !Number.isNaN(visualTime)) {
    lastBattleClock = visualTime;
    updateBattleTrails(visualTime);
   }
   syncAmbientLoopState();
  }

  function setQuality(q) {
   quality = q === 'low' ? 'low' : 'high';
   applyBodyMode();
   if (ready && mode === 'webgl') buildDustPoints();
   resize();
  }

  function setReducedMotion(flag) {
   reducedMotion = Boolean(flag);
   if (reducedMotion) cancelTransition();
   syncAmbientLoopState();
  }

  function onContextLost(e) {
   e.preventDefault();
   mode = 'fallback';
   ready = false;
   clearActiveGroup();
   clearBattleFX();
   clearPopupMeshes();
   syncAmbientLoopState();
   applyBodyMode();
   setLayerMode('idle');
  }

  function onVisibilityChange() {
   syncAmbientLoopState();
  }

  function onResize() {
   resize(global.innerWidth, global.innerHeight);
  }

  function dispose() {
   cancelTransition();
   clearBattleFX();
   clearPopupMeshes();
   for (const fx of transientFXList) fx.dispose?.();
   transientFXList = [];
   ambientRunning = false;
   global.cancelAnimationFrame(ambientRaf);
   ambientRaf = 0;
   global.removeEventListener('resize', onResize);
   document.removeEventListener('visibilitychange', onVisibilityChange);
   if (canvas) {
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.remove();
    canvas = null;
   }
   for (const tex of textures.values()) tex.dispose();
   textures.clear();
   for (const tex of leafTextures.values()) tex.dispose();
   leafTextures.clear();
   mistMat?.dispose();
   dustMat?.dispose();
   dustGeo?.dispose();
   candlePoolL?.material?.dispose();
   candlePoolR?.material?.dispose();
   waxHaloMat?.dispose();
   loadingSparkMat?.dispose();
   sharedSheetGeo?.dispose();
   sharedShadowGeo?.dispose();
   sharedPlaneGeo?.dispose();
   sharedPopupGeo?.dispose();
   sharedBoxGeo?.dispose();
   sharedSheetGeo = sharedShadowGeo = sharedPlaneGeo = sharedPopupGeo = sharedBoxGeo = null;
   renderer?.dispose();
   renderer = null;
   scene = null;
   camera = null;
   ready = false;
   mode = 'fallback';
   applyBodyMode();
  }

  function init(opts = {}) {
   if (ready) return true;
   reducedMotion = Boolean(opts.reducedMotion);
   if (opts.quality === 'low' || opts.quality === 'high') quality = opts.quality;

   if (!global.THREE || !global.StageShaders) {
    mode = 'fallback';
    applyBodyMode();
    return false;
   }

   try {
    const mount = opts.mount || document.body;
    canvas = document.createElement('canvas');
    canvas.id = 'stage-canvas';
    canvas.className = 'stage-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    mount.appendChild(canvas);

    const ctx = canvas.getContext('webgl2', {
     alpha: true,
     antialias: quality === 'high',
     powerPreference: 'high-performance',
     premultipliedAlpha: true,
     preserveDrawingBuffer: false
    });
    if (!ctx) {
     canvas.remove();
     canvas = null;
     mode = 'fallback';
     applyBodyMode();
     return false;
    }

    renderer = new THREE.WebGLRenderer({ canvas, context: ctx, alpha: true, antialias: quality === 'high' });
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = true;
    maxAnisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy?.() || 1);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(FOV_DEG, 16 / 9, 0.1, 120);
    battleFXGroup = new THREE.Group();
    scene.add(battleFXGroup);

    sharedSheetGeo = new THREE.PlaneGeometry(1, 1, SHEET_SEG_X, SHEET_SEG_Y);
    sharedShadowGeo = new THREE.PlaneGeometry(1, 1, 24, 12);
    sharedPlaneGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
    sharedPopupGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
    // Anchor bottom edge at y = 0 so rotation.x folds directly along the paper crease!
    sharedPopupGeo.translate(0, 0.5, 0);
    sharedBoxGeo = new THREE.BoxGeometry(1, 1, 1);

    vw = Math.max(320, Math.round(global.innerWidth || VIRTUAL_W));
    vh = Math.max(320, Math.round(global.innerHeight || VIRTUAL_H));
    initAtmosphere();

    canvas.addEventListener('webglcontextlost', onContextLost, false);
    global.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    ready = true;
    mode = 'webgl';
    resize(global.innerWidth, global.innerHeight);
    applyBodyMode();
    setLayerMode('idle');

    ensureInlineTexturesLoaded().then(ok => {
     if (ok && ready) {
      preload([
       'assets/book-cover-front.webp',
       'assets/book-open-shell.webp',
       'assets/spread-forest-art.webp',
       'assets/tavern-building.webp',
       'assets/popup-pine-left.webp',
       'assets/popup-pine-right.webp',
       'assets/spread-tavern-floor.webp',
       'assets/popup-tavern-walls.webp',
       'assets/popup-tavern-bar.webp',
       'assets/tavern-keeper.webp',
       'assets/loading-book-spread.webp',
       'assets/vista-woods.webp'
      ]);
     }
    });
    return true;
   } catch (_err) {
    if (canvas) { canvas.remove(); canvas = null; }
    renderer = null;
    scene = null;
    camera = null;
    ready = false;
    mode = 'fallback';
    applyBodyMode();
    return false;
   }
  }

  function getDebugState() {
   return {
    ready, mode, quality, reducedMotion, layerMode, currentScene, currentChapter,
    layoutMode, paused, speed, transitionActive, inlineReady, ambientRunning,
    popupScene: activePopupScene,
    popupCount: popupItems.length,
    popupFolds: popupItems.map(i => ({ id: i.id, fold: +i.fold.toFixed(3), hover: +i.hover.toFixed(3) })),
    candleL: +candleLInt.toFixed(4),
    candleR: +candleRInt.toFixed(4),
    dustCount,
    mistVisible: Boolean(mistMesh?.visible),
    waxHaloVisible: Boolean(waxHaloMesh?.visible),
    waxHover: +waxHover.toFixed(3),
    loadingSparkVisible: Boolean(loadingSparkMesh?.visible),
    ultActive,
    activeTrails: activeTrails.length,
    transientFX: transientFXList.length,
    portraitInlineReady,
    windImpulse: +windImpulse.toFixed(3),
    viewport: { w: vw, h: vh, dpr },
    drawCalls: renderer?.info?.render?.calls ?? 0,
    textures: textures.size + leafTextures.size
   };
  }

  return {
   get ready() { return ready; },
   get mode() { return mode; },
   get quality() { return quality; },
   init, setQuality, setReducedMotion, resize, dispose,
   preload, releaseUnused,
   worldToScreen, screenToWorld, syncAnchorBox,
   setLayerMode, pause, resume, setSpeed, stepBattleClock,
   setScene, openBook, turnPage, cancelTransition,
   setPopups, setPopupHover, setAtmosphere, setWaxHalo, burstWaxSeal,
   setLoadingProgress, playUltimateCard, playProjectileTrail, clearBattleFX,
   getDebugState
  };
 }

 global.StageEngine = createStageEngine();
})(window);
