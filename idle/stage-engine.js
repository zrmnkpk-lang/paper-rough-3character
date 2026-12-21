/* Persistent Three.js (WebGL2) storybook stage bridge for《旅者之书：戈多雷的酒馆》.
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
  let transitionFrame = null, ultFrame = null, transitionFallback = null;
  let resizeTimer = 0, anchorObserver, dialogObserver, dialogOpen = false;
  let layoutDirty = true, frameDirty = false;
  const anchors = new Map();
  let frameCount = 0, lastSubmitMs = 0, lastDrawCalls = 0;
  let disposedMemory = { textures: 0, geometries: 0 };
  let ultPool = null, trailBatch = null, popupBatch = null;
  let generation = 0, battleGeneration = 0;
  const retiredLeaves = new Set();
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
  let ultActive = false;
  let ultBannerEl = null;
  let ultShakeEl = null;
  let activeTrails = []; // battle projectile light trails synced to battle clock
  let lastBattleClock = 0;

  // Ambient loop state (Phase 2)
  let ambientRaf = 0;
  let ambientRunning = false;
  let ambientTime = 0;
  let lastAmbientTs = 0, previousFrame = 0;
  let windImpulse = 0;
  let windOffset = 0;
  let candleLInt = 1.0;
  let candleRInt = 1.0;
  let atmosphereCfg = { candles: true, dust: true, mist: true };

  // Shared GPU resources (allocated once, disposed cleanly)
  let sharedSheetGeo = null;
  let sharedShadowGeo = null;
  let sharedPlaneGeo = null;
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
  let popupItems = []; // [{ id, spec, mesh, mat, shadowMesh, shadowMat, hover, hoverTarget, fold }]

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

  function canDraw() {
   return ready && mode === 'webgl' && !paused && !dialogOpen && !document.hidden &&
    currentScene !== 'cards' && currentScene !== 'finale';
  }

  function syncAmbientLoopState() {
   const want = canDraw() && (transitionActive || ultActive || sceneSupportsAmbient() || transientFXList.length) &&
    (!reducedMotion || layoutDirty || frameDirty);
   if (want && !ambientRunning) {
    ambientRunning = true;
    lastAmbientTs = previousFrame = 0;
    ambientRaf = global.requestAnimationFrame(ambientTick);
   } else if (!want && ambientRunning) {
    ambientRunning = false;
    global.cancelAnimationFrame(ambientRaf);
    ambientRaf = 0;
   }
   if (ready && !sceneSupportsAmbient() && !transitionActive && !ultActive && !transientFXList.length && layerMode !== 'idle') setLayerMode('idle');
  }

  function requestStillFrame() {
   if (!reducedMotion) return;
   frameDirty = true;
   syncAmbientLoopState();
  }

  function invalidateLayout() {
   layoutDirty = true;
   syncAmbientLoopState();
  }

  // Scene HTML is replaced immediately after setScene. Bind it once on the next paint.
  function measureAnchors() {
   layoutDirty = false;
   const selectors = popupItems.map(item => item.spec.selector);
   if (currentScene === 'cover') selectors.push('.book-cover .wax-seal-hit');
   if (currentScene === 'loading') selectors.push('.loading-bar-track');
   if (isBookScene()) selectors.push('.book-open-base');
   for (const [key, item] of anchors) {
    if (!item.el.isConnected || !selectors.includes(key)) {
     anchorObserver?.unobserve(item.el);
     anchors.delete(key);
    }
   }
   for (const key of selectors) {
    let item = anchors.get(key);
    if (!item) {
     const el = document.querySelector(key);
     if (!el) continue;
     item = { el };
     anchors.set(key, item);
     anchorObserver?.observe(el);
    }
    item.box = syncAnchorBox(item.el);
   }
   updateAtmosphereLayout();
  }

  function drawStage() {
   if (!canDraw()) return;
   const start = performance.now();
   renderer.render(scene, camera);
   lastSubmitMs = performance.now() - start;
   lastDrawCalls = renderer.info.render.calls;
   frameCount++;
  }

  function setLayerMode(next) {
   layerMode = next || 'idle';
   updateCanvasLayer();
   if (layerMode === 'idle' && renderer && scene && camera && !transitionActive) {
    renderer.clear();
    lastDrawCalls = 0;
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

  const isBookScene = () => ['tavern','prologue','departure'].includes(currentScene);
  function syncLayoutMode() {
   layoutMode = isBookScene() && vw <= vh ? (currentScene === 'tavern' ? 'portrait-tavern' : 'portrait-book')
    : currentScene === 'battle' || currentScene === 'loading' ? currentScene : 'desktop-book';
   document.body.dataset.stageLayout = layoutMode;
  }

  function reconcilePopups() {
   const key = !isBookScene() || layoutMode !== 'desktop-book' ? 'none' : currentScene === 'tavern' ? 'tavern' : 'forest';
   if (key === 'none') clearPopupMeshes();
   else if (key !== activePopupScene) buildPopupScene(key, transitionActive ? 0 : 1);
  }

  function evictLeaves(predicate) {
   for (const [key, tex] of leafTextures) {
    if (!predicate(key)) continue;
    leafTextures.delete(key);
    if (transitionActive) retiredLeaves.add(tex);
    else tex.dispose();
   }
  }

  function viewportBucket() {
   return ':' + Math.round(vw / vh * 100) + ':' + (vw <= vh ? 'P' : 'L') + ':' + quality;
  }

  function resize(nextW, nextH) {
   clearTimeout(resizeTimer);
   vw = Math.max(1, Math.round(nextW || global.innerWidth || VIRTUAL_W));
   vh = Math.max(1, Math.round(nextH || global.innerHeight || VIRTUAL_H));
   dpr = Math.min(global.devicePixelRatio || 1, quality === 'low' ? 1.25 : MAX_DPR);
   const previous = layoutMode;
   syncLayoutMode();
   if (!ready || !renderer || !camera) return;
   camera.aspect = vw / vh;
   camera.position.set(0, 0, CAM_DIST);
   camera.lookAt(0, 0, 0);
   camera.updateProjectionMatrix();
   camera.updateMatrixWorld();
   renderer.setDrawingBufferSize(vw, vh, dpr);
   dustMat.uniforms.uPixelRatio.value = dpr;
   dustMat.uniforms.uHalfSpan.value.set(WORLD_H * 0.5 * vw / vh, WORLD_H * 0.5);
   const rect = isBookScene() ? syncAnchorBox(document.querySelector('.book-open-base')) : null;
   const suffix = viewportBucket();
   evictLeaves(k => k.startsWith('vp:') ? !k.endsWith(suffix) :
    k.startsWith('openHalves:') && (!rect || !k.includes(':' + spreadBucket(rect) + ':' + quality + ':')));
   if (previous !== layoutMode) reconcilePopups();
   invalidateLayout();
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
     if (!inlineReady) { resolve(false); return; }
     // A separate inline cover keeps offline book turns current without shipping
     // another copy of the complete local-mode scenery bundle.
     const scripts = [];
     if (!global.StageInlineTextures['assets/book-cover-traveler.webp'])
      scripts.push('assets/stage-traveler-cover-inline.js?v=1');
     if (!global.StageInlineTextures['assets/book-cover-traveler-en.webp'])
      scripts.push('assets/stage-traveler-cover-en-inline.js?v=1');
     if (!global.StageInlineTextures['assets/spread-tavern-room.webp'])
      scripts.push('assets/stage-tavern-inline.js?v=1');
     Promise.all(scripts.map(src => new Promise(done => {
      const extra = document.createElement('script');
      extra.src = src;
      extra.async = true;
      extra.onload = extra.onerror = done;
      document.head.appendChild(extra);
     }))).then(() => resolve(inlineReady));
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
   if (rec && !rec.failed) return rec;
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

    // Typography matching《旅者之书：戈多雷的酒馆》serif aesthetic
    const isEn = global.PaperI18n ? Boolean(global.PaperI18n.isEn()) : (typeof document !== 'undefined' && document.documentElement.lang === 'en');
    const insideTitle = global.PaperI18n ? global.PaperI18n.t('stageInsideTitle') : (isEn ? "THE TRAVELER'S BOOK" : '折 昼 残 章');
    const insideSub = global.PaperI18n ? global.PaperI18n.t('stageInsideSub') : (isEn ? '· PROLOGUE · LANTERNS IN THE DARK WOODS ·' : '·  序  ·   暗 林 灯 火  ·');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f5dea6';
    ctx.font = '700 ' + Math.round(H * (isEn ? 0.040 : 0.056)) + 'px Georgia,"Noto Serif CJK SC","Songti SC",serif';
    ctx.fillText(insideTitle, W * 0.5, cy0 + ch * 0.39, cw * 0.90);
    ctx.fillStyle = 'rgba(218, 182, 114, 0.86)';
    ctx.font = '600 ' + Math.round(H * (isEn ? 0.017 : 0.022)) + 'px Georgia,"Noto Serif CJK SC",serif';
    ctx.fillText(insideSub, W * 0.5, cy0 + ch * 0.74, cw * 0.92);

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
    tex.userData = {
     hasArt: Boolean(forestRec && forestRec.ready && canUploadToWebGL('assets/spread-forest-art.webp')),
     lang: global.PaperI18n?.lang() || 'zh'
    };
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
    const curLang = global.PaperI18n?.lang() || 'zh';
    if (kind === 'innerCover' && (cached.userData?.lang !== curLang || (!cached.userData?.hasArt && canUploadToWebGL('assets/spread-forest-art.webp') && loadImageRecord('assets/spread-forest-art.webp').ready))) {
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
     ? { base: 'assets/spread-tavern-room.webp', extras: [{ url: 'assets/popup-tavern-bar.webp', mode: 'bar' }] }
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
  const spreadRatio = rect => rect?.width > 120 && rect.height > 120 ? rect.height / rect.width : 611 / 1072;
  const spreadBucket = rect => Math.round(100 * spreadRatio(rect));
  function getOpenSpreadHalves(artKind, openRect) {
   const shellUrl = 'assets/book-open-shell.webp';
   const artUrl = artKind === 'tavern' ? 'assets/spread-tavern-room.webp' : 'assets/spread-forest-art.webp';
   if (!canUploadToWebGL(shellUrl) || !canUploadToWebGL(artUrl)) return null;
   const shellRec = loadImageRecord(shellUrl);
   const artRec = loadImageRecord(artUrl);
   if (!shellRec.ready || !artRec.ready) return null;

   const ratio = spreadRatio(openRect);
   const cacheKey = `openHalves:${artKind}:${Math.round(ratio * 100)}:${quality}`;
   if (leafTextures.has(cacheKey + ':L') && leafTextures.has(cacheKey + ':R')) {
    return { left: leafTextures.get(cacheKey + ':L'), right: leafTextures.get(cacheKey + ':R') };
   }

   evictLeaves(k => k.startsWith('openHalves:' + artKind + ':'));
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
   const cacheKey = 'vp:' + kind + viewportBucket();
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

  function makeBatch(geo, mat, capacity, order) {
   const batch = new THREE.InstancedMesh(geo, mat, capacity);
   batch.frustumCulled = false;
   batch.renderOrder = order;
   batch.count = 0;
   batch.visible = false;
   batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
   return batch;
  }

  function disposeBatch(batch) {
   if (!batch) return;
   batch.dispose();
   batch.geometry.dispose();
   batch.material.dispose();
  }

  const qualityDefines = () => quality === 'low' ? { STAGE_LOW: 1 } : {};
  function initAtmosphere() {
   ambientGroup = new THREE.Group();
   scene.add(ambientGroup);

   // Real Three.js PointLights (exposed for future PBR layers & synced to shader uniforms).
   candleLightL = new THREE.PointLight(0xf6cf88, 1.0, 26, 1.6);
   candleLightR = new THREE.PointLight(0xf6c97e, 1.0, 26, 1.6);
   ambientGroup.add(candleLightL, candleLightR);

   candlePoolL = new THREE.Object3D();
   candlePoolR = new THREE.Object3D();
   const popupMat = new THREE.ShaderMaterial({
    uniforms: {
     uMaps: { value: [null,null,null,null] },
     uAmbient: { value: new THREE.Color(0.68, 0.72, 0.80) },
     uCandleLPos: { value: candleLightL.position },
     uCandleRPos: { value: candleLightR.position },
     uCandleColor: { value: new THREE.Color(1.0, 0.84, 0.56) },
     uCandleLInt: { value: 0.46 }, uCandleRInt: { value: 0.40 }
    },
    vertexShader: global.StageShaders.popupCard.vertex,
    fragmentShader: global.StageShaders.popupCard.fragment,
    premultipliedAlpha: true, side: THREE.DoubleSide, transparent: true, depthWrite: false
   });
   popupBatch = makeBatch(sharedPlaneGeo.clone(), popupMat, 10, 9);
   popupBatch.geometry.setAttribute('aLayer', new THREE.InstancedBufferAttribute(new Float32Array(30), 3));

   // Perlin fBM cool mist plane (low-saturation slate/indigo/pine ground depth).
   mistMat = new THREE.ShaderMaterial({
    defines: qualityDefines(),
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
   popupGroup.add(popupBatch);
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
     const bookBox = anchors.get('.book-open-base')?.box;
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
   const box = waxCustomRect || anchors.get('.book-cover .wax-seal-hit')?.box;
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
   const show = currentScene === 'loading' && !transitionActive && !ultActive && loadingPct > 0.5 && loadingPct < 99.5;
   if (!show && loadingSparkAlpha <= 0.01) {
    loadingSparkMesh.visible = false;
    return;
   }
   const box = loadingTrackRect || anchors.get('.loading-bar-track')?.box;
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
   if (popupBatch) {
    popupBatch.visible = false;
    popupBatch.material.uniforms.uMaps.value.fill(null);
   }
   popupItems = [];
   activePopupScene = 'none';
   document.body.classList.remove('stage-cutouts');
  }

  function buildPopupScene(sceneKey, initialFold = 1) {
   clearPopupMeshes();
   if (!ready || layoutMode !== 'desktop-book' || !POPUP_SPECS[sceneKey]) return;
   const specs = POPUP_SPECS[sceneKey];
   const maps = specs.map(spec => getImageTexture(spec.url));
   if (maps.some(tex => !tex)) return; // Leave the original DOM standees visible until all textures decode.
   activePopupScene = sceneKey;
   popupItems = specs.map(spec => ({
    id: spec.id, spec, mesh: new THREE.Object3D(), shadow: new THREE.Object3D(),
    hover: 0, hoverTarget: 0, fold: initialFold
   }));
   while (maps.length < 4) maps.push(maps[0]);
   popupBatch.material.uniforms.uMaps.value = maps;
   document.body.classList.add('stage-cutouts');
   invalidateLayout();
  }

  function syncPopupTransforms(dt) {
   if (!popupBatch) return;
   popupBatch.visible = !!popupItems.length && layoutMode === 'desktop-book' && isBookScene();
   if (!popupBatch.visible) return;
   const layers = popupBatch.geometry.attributes.aLayer;
   const u = popupBatch.material.uniforms;
   u.uCandleLInt.value = 0.44 * candleLInt;
   u.uCandleRInt.value = 0.38 * candleRInt;
   const skew = (candleRInt - candleLInt) * 3;
   let count = 0;
   function put(obj, index, alpha, param = 0) {
    obj.updateMatrix();
    popupBatch.setMatrixAt(count, obj.matrix);
    layers.setXYZ(count++, index, alpha, param);
   }
   if (candlePoolL.visible) {
    put(candlePoolL, -2, 0.21 * candleLInt);
    put(candlePoolR, -2, 0.19 * candleRInt);
   }
   for (const item of popupItems) {
    const {mesh, shadow, spec} = item;
    const box = anchors.get(spec.selector)?.box;
    const fold = clamp(item.fold, -0.05, 1.16);
    const amount = clamp(fold, 0, 1);
    mesh.visible = !!box && amount > 0.008;
    if (!mesh.visible) continue;
    item.hover += (item.hoverTarget - item.hover) * (reducedMotion ? 1 : 1 - Math.exp(-10 * dt));
    const px = WORLD_H / vh * (CAM_DIST - spec.zOffset) / CAM_DIST;
    const w = box.width * px, h = box.height * px;
    const pivot = screenToWorld(box.left + box.width / 2, box.top + box.height, spec.zOffset);
    mesh.position.set(pivot.x, pivot.y, spec.zOffset);
    mesh.scale.set(w, h, 1);
    mesh.rotation.x = -(1 - fold) * FOLD_RAD;
    // Limit idle sway to a subpixel at the tip. Hover highlights do not enlarge the hitbox.
    mesh.rotation.z = reducedMotion ? 0 : Math.sin(ambientTime * spec.swayFreq + spec.phase) *
     Math.min(spec.swayAmp, 0.65 / Math.hypot(box.height, box.width)) * amount;
    const shadowH = Math.max(0.14, h * 0.14 * (0.35 + 0.65 * amount));
    shadow.position.set(pivot.x + skew * 0.05, pivot.y + shadowH * 0.12, spec.zOffset - 0.02);
    shadow.scale.set(w * spec.shadowScale * (0.55 + 0.45 * amount), shadowH, 1);
    put(shadow, -1, 0.44 * amount * (1 + 0.16 * item.hover), skew);
   }
   for (const [i, item] of popupItems.entries()) {
    if (item.mesh.visible) put(item.mesh, i, clamp(item.fold / 0.28, 0, 1), item.hover);
   }
   popupBatch.count = count;
   popupBatch.instanceMatrix.needsUpdate = layers.needsUpdate = true;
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
    invalidateLayout();
    for (const item of popupItems) item.fold = targetFold;
    syncPopupTransforms(0);
   }
  }

  function setPopupHover(id, hovering) {
   const target = hovering ? 1 : 0;
   for (const item of popupItems) {
    if (item.id !== id) continue;
    item.hoverTarget = target;
    requestStillFrame();
   }
  }

  function setAtmosphere(cfg = {}) {
   if (typeof cfg.candles === 'boolean') atmosphereCfg.candles = cfg.candles;
   if (typeof cfg.dust === 'boolean') atmosphereCfg.dust = cfg.dust;
   if (typeof cfg.mist === 'boolean') atmosphereCfg.mist = cfg.mist;
   if (typeof cfg.windImpulse === 'number' && !reducedMotion) {
    windImpulse = clamp(windImpulse + cfg.windImpulse, -6, 6);
   }
   invalidateLayout();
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

   if (mistMat && mistMesh.visible) {
    mistMat.uniforms.uTime.value = ambientTime;
    mistMat.uniforms.uWindOffset.value = windOffset;
   }
   if (dustMat && dustPoints.visible) {
    dustMat.uniforms.uTime.value = ambientTime;
    dustMat.uniforms.uWindX.value = windOffset * 0.55;
   }
   // Phase 3: Wax halo hover interpolation (0.28s smooth settle) + slow 48s spin + loading spark fade
   const hoverRate = reducedMotion ? 1 : 1 - Math.exp(-9.5 * dt);
   waxHover += (waxHoverTarget - waxHover) * hoverRate;
   if (!reducedMotion) {
    waxSpinAngle += dt * ((Math.PI * 2) / 48) * (1.0 + 0.85 * waxHover);
   }
   const wantSpark = currentScene === 'loading' && !transitionActive && loadingPct > 0.5 && loadingPct < 99.5 ? 1 : 0;
   if (reducedMotion) loadingSparkAlpha = wantSpark;
   loadingSparkAlpha += (wantSpark - loadingSparkAlpha) * (1 - Math.exp(-12 * dt));
   syncWaxHaloLayout();
   syncLoadingSparkLayout();
   updateTransientFX(dt);
  }

  function ambientTick(now) {
   ambientRaf = 0;
   if (!ambientRunning || !canDraw()) { syncAmbientLoopState(); return; }
   const interval = 1000 / (quality === 'low' ? 30 : 60);
   if (lastAmbientTs && now - lastAmbientTs < interval - 0.5) {
    ambientRaf = global.requestAnimationFrame(ambientTick);
    return;
   }
   const elapsed = lastAmbientTs ? now - lastAmbientTs : interval;
   lastAmbientTs = now - Math.max(0, elapsed - interval) % interval;
   const dt = Math.min(0.15, previousFrame ? (now - previousFrame) / 1000 : interval / 1000);
   previousFrame = now;
   frameDirty = false;
   if (layoutDirty) measureAnchors();
   if (transitionFrame) transitionFrame(dt);
   else if (ultFrame) ultFrame(dt);
   else {
    updateAtmosphereUniforms(dt);
    syncPopupTransforms(dt);
    if (layerMode !== 'back') setLayerMode('back');
    drawStage();
   }
   syncAmbientLoopState();
   if (ambientRunning && !ambientRaf) ambientRaf = global.requestAnimationFrame(ambientTick);
  }

  /* ==================== Texture Preload & Lifecycle ==================== */

  function preload(urls = []) {
   if (!ready) return Promise.resolve();
   const epoch = generation, battleEpoch = battleGeneration;
   const list = Array.isArray(urls) ? urls : [];
   const needsPortraits = list.some(u => String(u).includes('battle-portraits/'));
   const loaders = [ensureInlineTexturesLoaded()];
   if (needsPortraits) loaders.push(ensurePortraitTexturesLoaded());
   return Promise.all(loaders).then(async () => {
    if (!ready || epoch !== generation) return;
    await Promise.all(list.map(u => {
     if (battleEpoch !== battleGeneration && isBattleAsset(u)) return;
     const rec = loadImageRecord(u);
     return rec.promise.catch(() => false);
    }));
    if (!ready || epoch !== generation) return;
    if (isBookScene() && !transitionActive) reconcilePopups();
    invalidateLayout();
   });
  }

  const isBattleAsset = url => /^assets\/(vista-|battle-portraits\/)/.test(url);
  function releaseUnused(keepUrls = []) {
   battleGeneration++;
   const keep = new Set(keepUrls.map(stripQuery));
   global.PaperTurn?.releaseVistas?.(keep);
   for (const [url, tex] of textures) {
    if (isBattleAsset(url) && !keep.has(url)) {
     tex.dispose();
     textures.delete(url);
    }
   }
   for (const url of rawImages.keys()) if (isBattleAsset(url) && !keep.has(url)) rawImages.delete(url);
   const vistas = ['woods','city-nocturne','throne-ruins'];
   evictLeaves(key => {
    const ch = key === 'woods' ? 0 : /^vp:battleVista:(\d+):/.exec(key)?.[1];
    return ch != null && !keep.has('assets/vista-' + vistas[ch] + '.webp');
   });
  }

  function clearActiveGroup() {
   transitionFrame = null;
   transitionFallback = null;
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
   for (const tex of retiredLeaves) tex.dispose();
   retiredLeaves.clear();
   invalidateLayout();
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
    defines: qualityDefines(),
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

  // One scheduler owns ambient frames, turns and ultimates, including pause and pacing.
  function runTransition(kind, state, duration, draw, opts, cleanup, revealed) {
   const field = kind === 'open' ? 'p' : 't';
   const finish = () => {
    if (!revealed()) opts.onReveal?.();
    for (const item of popupItems) item.fold = 1;
    cleanup();
    opts.onDone?.();
   };
   transitionFallback = () => {
    if (kind === 'open' || reducedMotion || revealed()) return finish();
    cleanup();
    fallbackTurn(opts.host, opts);
   };
   transitionFrame = dt => {
    state[field] = Math.min(1, state[field] + dt / Math.max(0.001, duration));
    draw(dt);
    if (state[field] >= 1 && transitionFrame) finish();
   };
   draw(0);
  }

  function openBook(opts = {}) {
   cancelTransition();
   const bookEl = opts.bookEl || document.querySelector('.book-open-base');
   const coverEl = opts.coverEl || document.querySelector('.book-front-cover');

   const coverAsset = global.PaperI18n ? global.PaperI18n.coverAsset() : 'assets/book-cover-traveler.webp';
   if (reducedMotion || mode !== 'webgl' || !ready || !bookEl || !canUploadToWebGL(coverAsset)) {
    const t1 = setTimeout(() => opts.onReveal?.(), reducedMotion ? 0 : 420);
    const t2 = setTimeout(() => opts.onDone?.(), reducedMotion ? 0 : 1060);
    const cancel = () => { clearTimeout(t1); clearTimeout(t2); };
    activeCleanup = cancel;
    return cancel;
   }

   const coverTex = getImageTexture(coverAsset);
   const openRect0 = syncAnchorBox(bookEl);
   const halves = getOpenSpreadHalves('forest', openRect0);
   if (!coverTex || !halves || !openRect0) {
    const t1 = setTimeout(() => opts.onReveal?.(), 420);
    const t2 = setTimeout(() => opts.onDone?.(), 1060);
    const cancel = () => { clearTimeout(t1); clearTimeout(t2); };
    activeCleanup = cancel;
    return cancel;
   }

   bookEl.classList.add('is-webgl-hidden');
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
   //    Front (+Z, visible 0° -> -90°): closed hardcover book-cover-traveler.webp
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

   const syncCoverTransform = frameDelta => {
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
    frontMesh.position.set(cw * frontCenterRatio, 0, 0);
    frontMat.uniforms.uOpenProgress.value = swing;

    // Back face (exact Image 3 left half!) spans [0, +cw] -> lands at [openSpine - openHalfW, openSpine] at -180°!
    backMesh.scale.set(cw, ch, 1);
    backMesh.position.set(cw * 0.5, 0, 0);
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
    rightBaseMesh.position.set(hingeW.x + rw * 0.5, hingeW.y, 0);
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
    updateAtmosphereUniforms(frameDelta);

    // Reveal hanging tavern sign, prologue note & left/right arrows once left page nears flat rest
    if (!revealed && p >= 0.78) {
     revealed = true;
     opts.onReveal?.();
    }
   };

   const renderFrame = (frameDelta) => {
    if (dead) return;
    syncCoverTransform(frameDelta);
    drawStage();
   };
   runTransition('open', state, duration, renderFrame, opts, cleanup, () => revealed);

   function cleanup() {
    if (dead) return;
    dead = true;
    clearActiveGroup();
    bookEl.classList.remove('is-webgl-hidden');
    if (coverEl && coverEl.isConnected) coverEl.classList.remove('is-webgl-hidden');
    if (sceneSupportsAmbient()) setLayerMode('back');
    else setLayerMode('idle');
    syncAmbientLoopState();
    if (activeCleanup === cleanup) activeCleanup = null;
   }
   activeCleanup = cleanup;
   invalidateLayout();
   return cleanup;
  }

  function resolveTurnSpec(turnMode) {
   const parchment = getLeafTexture('parchment');
   const endpaper = getLeafTexture('endpaper');
   const forest = getLeafTexture('forest');
   const tavern = getLeafTexture('tavern');
   const woods = turnMode === 'rapid' ? getLeafTexture('woods') : null;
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

   if (reducedMotion || mode !== 'webgl' || !ready || !host) {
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

   const renderFrame = (frameDelta) => {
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
    updateAtmosphereUniforms(frameDelta);
    syncPopupTransforms(0);
    drawStage();
   };

   runTransition('turn', state, duration, renderFrame, opts, cleanup, () => revealed);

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
   invalidateLayout();
   return cleanup;
  }

  /* ==================== Scene Switching ==================== */

  function setScene(nextScene, opts = {}) {
   if (transitionActive) cancelTransition();
   const prevScene = currentScene;
   anchorObserver?.disconnect();
   anchors.clear();
   layoutDirty = true;
   if (nextScene !== 'prologue') {
    for (const fx of transientFXList) fx.dispose();
    transientFXList = [];
   }
   currentScene = nextScene || 'cover';
   if (typeof opts.chapter === 'number') currentChapter = opts.chapter;
   syncLayoutMode();

   if (prevScene === 'battle' && currentScene !== 'battle') {
    clearBattleFX();
   }
   if (currentScene !== 'cover') {
    waxHoverTarget = 0;
    waxCustomRect = null;
   }
   if (ready && (currentScene === 'loading' || currentScene === 'battle')) {
    ensurePortraitTexturesLoaded();
   }
   if (currentScene === 'loading') {
    loadingPct = 0;
    loadingSparkAlpha = 0;
    loadingTrackRect = null;
   }

   if (ready && mode === 'webgl') {
    reconcilePopups();
    if (currentScene === 'loading' || currentScene === 'battle') warmUltimate();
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
   if (ready && currentScene === 'cover') {
    requestStillFrame();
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
    requestStillFrame();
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

  function warmUltimate() {
   if (ultPool) return ultPool;
   const vigMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 }, uFlash: { value: 0 } },
    vertexShader: global.StageShaders.ultVignette.vertex,
    fragmentShader: global.StageShaders.ultVignette.fragment,
    transparent: true, depthWrite: false
   });
   const flashMat = new THREE.ShaderMaterial({
    uniforms: { uProgress: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: global.StageShaders.waxBurst.vertex,
    fragmentShader: global.StageShaders.waxBurst.fragment,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
   });
   const cardMat = new THREE.ShaderMaterial({
    defines: qualityDefines(),
    uniforms: {
     uFrontTex: { value: null },
     uBackTex: { value: null },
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
   const mat = new THREE.ShaderMaterial({
    uniforms: { uAlpha: { value: 0 } },
    vertexShader: global.StageShaders.ultShard.vertex,
    fragmentShader: global.StageShaders.ultShard.fragment,
    side: THREE.DoubleSide, transparent: true, depthWrite: false
   });
   const batch = makeBatch(makeCrystalShardGeo(1), mat, 16, 58);
   batch.geometry.setAttribute('aTint', new THREE.InstancedBufferAttribute(
    Float32Array.from({length:16}, (_,i) => (i % 5) / 4), 1));
   const preview = new THREE.Group();
   for (const material of [vigMat, flashMat, cardMat]) preview.add(new THREE.Mesh(sharedPlaneGeo, material));
   preview.add(batch);
   renderer.compile(preview, camera, scene);
   preview.clear();
   ultPool = { vigMat, flashMat, cardMat, batch, transform: new THREE.Object3D() };
   return ultPool;
  }

  function disposeUltimate() {
   if (!ultPool) return;
   disposeBatch(ultPool.batch);
   for (const mat of [ultPool.vigMat, ultPool.flashMat, ultPool.cardMat]) mat.dispose();
   ultPool = null;
  }

  function clearUltEffect() {
   ultFrame = null;
   if (ultGroup) {
    ultPool.cardMat.uniforms.uFrontTex.value = null;
    ultPool.cardMat.uniforms.uBackTex.value = null;
    ultGroup.clear();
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
   if (reducedMotion || !ready || currentScene !== 'battle') return false;
   const normalUrl = heroData.normalUrl || ('assets/battle-portraits/' + heroData.id + '-normal.webp');
   const ultimateUrl = heroData.ultimateUrl || ('assets/battle-portraits/' + heroData.id + '-ultimate.webp');
   if (!canUploadToWebGL(normalUrl) || !canUploadToWebGL(ultimateUrl)) return false;
   const frontTex = getImageTexture(normalUrl);
   const backTex = getImageTexture(ultimateUrl);
   if (!frontTex || !backTex) return false;
   if (transitionActive) cancelTransition();
   clearUltEffect();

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
   const { vigMat, flashMat, cardMat, batch } = warmUltimate();
   const vigMesh = new THREE.Mesh(sharedPlaneGeo, vigMat);
   const vigScale = (CAM_DIST - 1.2) / CAM_DIST;
   vigMesh.position.set(0, 0, 1.2);
   vigMesh.scale.set(halfW * 2.12 * vigScale, WORLD_H * 1.06 * vigScale, 1);
   vigMesh.renderOrder = 50;
   ultGroup.add(vigMesh);

   // 2. Restrained cold-gold halo shock ring right behind the card at shatter apex
   flashMat.uniforms.uOpacity.value = 0;
   const flashMesh = new THREE.Mesh(sharedPlaneGeo, flashMat);
   flashMesh.position.set(0, 0.28, 2.05);
   flashMesh.renderOrder = 52;
   ultGroup.add(flashMesh);

   // 3. 3D Arched Ultimate Card (Front: antique gilt normal -> Flip 180deg -> Back: Cold-Gold Faceted Bevel + Voronoi Shattered Glass!)
   const cardH = portrait ? Math.min(WORLD_H * 0.46, (halfW * 1.15) / 0.60) : WORLD_H * 0.54;
   const cardW = cardH * 0.60;
   cardMat.uniforms.uFrontTex.value = frontTex;
   cardMat.uniforms.uBackTex.value = backTex;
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
   batch.count = shardCount;
   batch.visible = false;
   ultGroup.add(batch);
   for (let i = 0; i < shardCount; i++) {
    const ang = (i / shardCount) * Math.PI * 2 + (((i * 23) % 7) - 3) * 0.07;
    const rimX = Math.cos(ang) * cardW * (0.44 + (i % 3) * 0.05);
    const rimY = targetY + Math.sin(ang) * cardH * (0.44 + ((i + 1) % 3) * 0.04);
    const spd = (2.6 + ((i * 17) % 10) * 0.38) * (portrait ? 0.68 : 1.0);
    const sz = (0.24 + ((i * 11) % 6) * 0.065) * (portrait ? 0.78 : 1.0);
    shards.push({
     sz,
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
      const xf = ultPool.transform;
      xf.position.set(sh.x, sh.y, sh.z);
      xf.rotation.set(sh.rx, sh.ry, sh.rz);
      xf.scale.set(sh.sz * (0.6 + (i % 4) * 0.16), sh.sz, sh.sz);
      xf.updateMatrix();
      batch.setMatrixAt(i, xf.matrix);
     }
     batch.material.uniforms.uAlpha.value = sAlpha;
     batch.instanceMatrix.needsUpdate = true;
     batch.visible = true;
    } else batch.visible = false;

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

    drawStage();
   };

   ultFrame = dt => {
    state.p = Math.min(1, state.p + dt * Math.min(1.45, 0.85 + 0.15 * speed) / duration);
    renderUlt();
    if (state.p === 1) {
     dead = true;
     clearUltEffect();
     heroData.onDone?.();
    }
   };
   syncAmbientLoopState();
   return true;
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

   if (!trailBatch) {
    const geometry = sharedPlaneGeo.clone();
    for (const name of ['aEnvelope','aCore','aTail']) {
     geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(16 * 3), 3));
    }
    trailBatch = makeBatch(geometry, new THREE.ShaderMaterial({
     vertexShader: global.StageShaders.projectileTrail.vertex,
     fragmentShader: global.StageShaders.projectileTrail.fragment,
     transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    }), 16, 12);
    battleFXGroup.add(trailBatch);
   }
   const xf = new THREE.Object3D();
   xf.position.set((p0.x + p1.x) * 0.5, (p0.y + p1.y) * 0.5, 0.25);
   xf.rotation.z = Math.atan2(dy, dx);
   xf.scale.set(dist, ribW, 1);
   xf.updateMatrix();
   if (activeTrails.length >= 16) activeTrails.shift();
   activeTrails.push({
    matrix: xf.matrix, palette,
    startClock: cfg.startClock ?? lastBattleClock,
    duration: dur, tailHold: 0.14
   });
   updateBattleTrails(lastBattleClock);
  }

  function updateBattleTrails(clockNow) {
   if (!trailBatch || !activeTrails.length) return;
   const {aEnvelope, aCore, aTail} = trailBatch.geometry.attributes;
   let count = 0;
   for (const tr of activeTrails) {
    const elapsed = Math.max(0, clockNow - tr.startClock);
    if (elapsed >= tr.duration + tr.tailHold) continue;
    activeTrails[count] = tr;
    const head = clamp(elapsed / tr.duration, 0, 1);
    const tail = clamp((elapsed - tr.tailHold) / tr.duration, 0, 1);
    const fade = clamp(1 - (elapsed - tr.duration) / tr.tailHold, 0, 1);
    aEnvelope.setXYZ(count, head, tail, 0.78 * fade);
    aCore.setXYZ(count, ...tr.palette.core);
    aTail.setXYZ(count, ...tr.palette.tail);
    trailBatch.setMatrixAt(count++, tr.matrix);
   }
   activeTrails.length = trailBatch.count = count;
   trailBatch.visible = count > 0;
   trailBatch.instanceMatrix.needsUpdate = aEnvelope.needsUpdate = aCore.needsUpdate = aTail.needsUpdate = true;
  }

  function clearBattleFX() {
   clearUltEffect();
   activeTrails.length = 0;
   lastBattleClock = 0;
   if (trailBatch) { trailBatch.visible = false; trailBatch.count = 0; }
  }

  function pause() {
   paused = true;
   syncAmbientLoopState();
  }
  function resume() {
   paused = false;
   syncAmbientLoopState();
  }
  function setSpeed(mult) {
   speed = mult === 2 || mult === 3 ? mult : 1;
  }
  function stepBattleClock(visualTime, isPaused, mult) {
   if (paused !== Boolean(isPaused)) isPaused ? pause() : resume();
   if (mult) setSpeed(mult);
   if (Number.isFinite(visualTime)) {
    lastBattleClock = visualTime;
    updateBattleTrails(visualTime);
   }
  }

  function setQuality(q) {
   const next = q === 'low' ? 'low' : 'high';
   if (next === quality) return;
   quality = next;
   applyBodyMode();
   if (!ready) return;
   evictLeaves(() => true);
   mistMat.defines = qualityDefines();
   mistMat.needsUpdate = true;
   if (ultPool) {
    ultPool.cardMat.defines = qualityDefines();
    ultPool.cardMat.needsUpdate = true;
    const group = new THREE.Group();
    group.add(new THREE.Mesh(sharedPlaneGeo, ultPool.cardMat));
    renderer.compile(group, camera, scene);
   }
   buildDustPoints();
   resize();
  }

  function setReducedMotion(flag) {
   reducedMotion = Boolean(flag);
   if (reducedMotion) {
    transitionFallback?.();
    clearBattleFX();
    for (const fx of transientFXList) fx.dispose();
    transientFXList = [];
   }
   invalidateLayout();
  }

  function onContextLost(e) {
   e.preventDefault();
   const fallback = transitionFallback;
   dispose();
   fallback?.();
  }

  function onVisibilityChange() {
   dialogOpen = !!document.querySelector('dialog[open]');
   syncAmbientLoopState();
  }

  function onResize() {
   clearTimeout(resizeTimer);
   resizeTimer = setTimeout(() => resize(), 80);
  }

  function dispose() {
   ready = false;
   generation++;
   clearTimeout(resizeTimer);
   anchorObserver?.disconnect();
   dialogObserver?.disconnect();
   anchors.clear();
   anchorObserver = dialogObserver = null;
   cancelTransition();
   clearActiveGroup();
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
   rawImages.clear();
   disposeUltimate();
   disposeBatch(popupBatch);
   disposeBatch(trailBatch);
   popupBatch = trailBatch = null;
   for (const tex of leafTextures.values()) tex.dispose();
   leafTextures.clear();
   mistMat?.dispose();
   dustMat?.dispose();
   dustGeo?.dispose();
   waxHaloMat?.dispose();
   loadingSparkMat?.dispose();
   sharedSheetGeo?.dispose();
   sharedShadowGeo?.dispose();
   sharedPlaneGeo?.dispose();
   sharedSheetGeo = sharedShadowGeo = sharedPlaneGeo = null;
   dustGeo = dustMat = dustPoints = mistMesh = mistMat = null;
   waxHaloMat = waxHaloMesh = loadingSparkMat = loadingSparkMesh = null;
   popupGroup = transientFXGroup = battleFXGroup = ambientGroup = null;
   candlePoolL = candlePoolR = candleLightL = candleLightR = null;
   dustCount = lastDrawCalls = 0;
   layerMode = 'idle';
   // Snapshot Three's real counters before dropping the renderer, including any leak.
   if (renderer) disposedMemory = { ...renderer.info.memory };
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
   paused = false;
   dialogOpen = !!document.querySelector('dialog[open]');
   const initEpoch = generation;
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
    anchorObserver = new ResizeObserver(invalidateLayout);
    dialogObserver = new MutationObserver(onVisibilityChange);
    dialogObserver.observe(document.body, {subtree:true, attributes:true, attributeFilter:['open']});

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
     if (ok && ready && generation === initEpoch) {
      preload([
       global.PaperI18n ? global.PaperI18n.coverAsset() : 'assets/book-cover-traveler.webp',
       'assets/book-open-shell.webp',
       'assets/spread-forest-art.webp',
       'assets/tavern-building.webp',
       'assets/popup-pine-left.webp',
       'assets/popup-pine-right.webp',
       'assets/spread-tavern-room.webp',
       'assets/popup-tavern-bar.webp',
       'assets/tavern-keeper.webp',
       'assets/loading-book-spread.webp'
      ]);
     }
    });
    return true;
   } catch (err) {
    console.warn('Stage initialization failed', err);
    dispose();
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
    frameCount, lastSubmitMs, drawCalls: lastDrawCalls,
    memory: { ...(renderer?.info.memory ?? disposedMemory) },
    rawImages: rawImages.size, imageKeys: [...rawImages.keys()],
    leafTextures: leafTextures.size, leafKeys: [...leafTextures.keys()], retiredLeaves: retiredLeaves.size,
    precompiled: !!ultPool, shards: ultActive && ultPool.batch.visible ? ultPool.batch.count : 0,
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
