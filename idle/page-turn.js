/* Real-time curved 3D parchment page-turn renderer aligned to the independent interactive book (100% offline Canvas 2D). */
window.PaperTurn = (() => {
 'use strict';
 const cache = new Map();
 const loadImg = src => {
  if (!src) return null;
  let rec = cache.get(src);
  if (!rec) {
   const img = new Image();
   img.decoding = 'async';
   img.src = src;
   rec = { img, ready: false };
   img.onload = () => { rec.ready = img.naturalWidth > 0; };
   if (img.complete && img.naturalWidth > 0) rec.ready = true;
   cache.set(src, rec);
  }
  return rec;
 };

 function preload(list) {
  for (const src of list) loadImg(src);
 }

 function releaseVistas(keep) {
  for (const url of cache.keys()) {
   if (url.startsWith('assets/vista-') && !keep.has(url)) cache.delete(url);
  }
 }

 const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
 const smooth = t => {
  const c = clamp(t, 0, 1);
  const s3 = c * c * (3 - 2 * c);
  const s5 = c * c * c * (c * (c * 6 - 15) + 10);
  return 0.45 * s3 + 0.55 * s5;
 };

 /* Compute exact inner parchment page trapezoid from either the live .book-open-base DOM rect or viewport fallback. */
 function bookGeometry(W, H, portrait, pageBox) {
  if (pageBox && pageBox.width > 120 && pageBox.height > 120) {
   const bx = pageBox.left, by = pageBox.top, bw = pageBox.width, bh = pageBox.height;
   return {
    spineX: bx + bw * 0.5,
    topY: by + bh * 0.036,
    botY: by + bh * 0.832,
    spineTopY: by + bh * 0.072,
    spineBotY: by + bh * 0.868,
    topHalfW: bw * 0.340,
    botHalfW: bw * 0.402,
    topLift: portrait ? 0.09 : 0.13,
    botLift: portrait ? 0.045 : 0.055
   };
  }
  if (portrait) {
   return {
    spineX: W * 0.5,
    topY: H * 0.08,
    botY: H * 0.90,
    spineTopY: H * 0.10,
    spineBotY: H * 0.88,
    topHalfW: W * 0.48,
    botHalfW: W * 0.49,
    topLift: 0.09,
    botLift: 0.045
   };
  }
  return {
   spineX: W * 0.5,
   topY: H * 0.08,
   botY: H * 0.88,
   spineTopY: H * 0.105,
   spineBotY: H * 0.90,
   topHalfW: W * 0.41,
   botHalfW: W * 0.46,
   topLift: 0.13,
   botLift: 0.055
  };
 }

 /* Draw a full-spread illustration cleanly mapped into the open book page trapezoid. */
 function drawPageArt(ctx, geo, W, H, imgRec, extra) {
  ctx.fillStyle = '#e7d7b4';
  ctx.fillRect(0, 0, W, H);
  const left = geo.spineX - geo.botHalfW;
  const top = geo.topY;
  const pw = geo.botHalfW * 2;
  const ph = geo.botY - geo.topY;
  if (imgRec && imgRec.ready) {
   if (extra === 'loading-art') {
    const nw = imgRec.img.naturalWidth, nh = imgRec.img.naturalHeight;
    ctx.drawImage(imgRec.img, nw * 0.14, nh * 0.11, nw * 0.72, nh * 0.69, left, top, pw, ph);
   } else if (extra === 'cover-full') {
    const nw = Math.max(1, imgRec.img.naturalWidth), nh = Math.max(1, imgRec.img.naturalHeight);
    const srcA = nw / nh, dstA = W / Math.max(1, H);
    let dw = W, dh = H, dx = 0, dy = 0;
    if (srcA > dstA) { dh = H; dw = H * srcA; dx = (W - dw) * 0.5; }
    else { dw = W; dh = W / srcA; dy = (H - dh) * 0.5; }
    ctx.drawImage(imgRec.img, dx, dy, dw, dh);
    return;
   } else if (extra === 'vista-full') {
    ctx.drawImage(imgRec.img, 0, 0, W, H);
    return;
   } else {
    ctx.drawImage(imgRec.img, left, top, pw, ph);
   }
  }
  if (extra === 'forest') {
   // Subtle folded-down silhouette of the forest diorama on the turning page
   const tav = loadImg('assets/tavern-building.webp');
   if (tav && tav.ready) {
    const ch = ph * 0.72, cw = ch * (tav.img.naturalWidth / tav.img.naturalHeight);
    ctx.drawImage(tav.img, geo.spineX + pw * 0.18 - cw * 0.5, geo.botY - ph * 0.14 - ch, cw, ch);
   }
  } else if (extra === 'tavern') {
   const walls = loadImg('assets/popup-tavern-walls.webp');
   if (walls && walls.ready) {
    const ww = pw * 0.88, wh = ww * (walls.img.naturalHeight / walls.img.naturalWidth);
    ctx.drawImage(walls.img, geo.spineX - ww * 0.5, geo.topY + ph * 0.04, ww, Math.min(wh, ph * 0.68));
   }
   const bar = loadImg('assets/popup-tavern-bar.webp');
   if (bar && bar.ready) {
    const bw = pw * 0.36, bh = bw * (bar.img.naturalHeight / bar.img.naturalWidth);
    ctx.drawImage(bar.img, geo.spineX - pw * 0.41, geo.topY + ph * 0.44, bw, bh);
   }
  }
  // Subtle antique spine crease shading
  const g = ctx.createLinearGradient(geo.spineX - 28, 0, geo.spineX + 28, 0);
  g.addColorStop(0, 'rgba(24,14,6,0)');
  g.addColorStop(0.5, 'rgba(24,14,6,0.34)');
  g.addColorStop(1, 'rgba(24,14,6,0)');
  ctx.fillStyle = g;
  ctx.fillRect(geo.spineX - 28, top, 56, ph);
 }

 /* Synthesize spread art or antique cotton-rag parchment chronicle page offscreen canvas. */
 function makeLeafCanvas(W, H, geo, kind, imgRec, extra) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (kind === 'page') {
   drawPageArt(ctx, geo, W, H, imgRec, extra);
   return c;
  }
  const g = ctx.createLinearGradient(0, 0, W, H);
  if (kind === 'endpaper') {
   g.addColorStop(0, '#c4a878');
   g.addColorStop(0.32, '#e8d4ac');
   g.addColorStop(0.75, '#dcc191');
   g.addColorStop(1, '#b39260');
  } else {
   g.addColorStop(0, '#ccb184');
   g.addColorStop(0.24, '#f5e7c9');
   g.addColorStop(0.62, '#faf0d8');
   g.addColorStop(0.88, '#e7d1a6');
   g.addColorStop(1, '#c1a06e');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative storybook chapter frame & crescent ornament
  ctx.save();
  ctx.strokeStyle = 'rgba(108, 72, 34, 0.25)';
  ctx.lineWidth = Math.max(1.1, W * 0.0012);
  const ph = geo.botY - geo.topY;
  for (const side of [-1, 1]) {
   const x0 = side < 0 ? geo.spineX - geo.topHalfW * 0.90 : geo.spineX + geo.topHalfW * 0.08;
   const x1 = side < 0 ? geo.spineX - geo.topHalfW * 0.08 : geo.spineX + geo.topHalfW * 0.90;
   const y0 = geo.topY + ph * 0.09, y1 = geo.botY - ph * 0.09;
   ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
   ctx.strokeRect(x0 + 5, y0 + 5, x1 - x0 - 10, y1 - y0 - 10);
   const cx = (x0 + x1) * 0.5, cy = y0 + (y1 - y0) * 0.16, rad = Math.min(x1 - x0, y1 - y0) * 0.065;
   ctx.beginPath();
   ctx.arc(cx, cy, rad, 0.45, Math.PI * 1.68);
   ctx.stroke();
   ctx.fillStyle = 'rgba(98, 64, 30, 0.12)';
   const lw = (x1 - x0) * 0.68, lx = x0 + (x1 - x0 - lw) * 0.5;
   for (let i = 0; i < 7; i++) {
    const ly = y0 + (y1 - y0) * (0.29 + i * 0.075);
    const wf = i === 6 ? 0.48 : (0.80 + ((i * 29) % 17) * 0.01);
    ctx.fillRect(lx, ly, lw * wf, Math.max(1.5, ph * 0.0045));
   }
  }
  ctx.restore();
  return c;
 }

 /* Affine-mapped textured triangle with tiny outward pad to prevent inter-strip hairline cracks. */
 function drawTexturedTri(ctx, img, sx0, sy0, sx1, sy1, sx2, sy2, dx0, dy0, dx1, dy1, dx2, dy2) {
  const denom = (sx0 - sx2) * (sy1 - sy2) - (sx1 - sx2) * (sy0 - sy2);
  if (Math.abs(denom) < 1e-4) return;
  const a = ((dx0 - dx2) * (sy1 - sy2) - (dx1 - dx2) * (sy0 - sy2)) / denom;
  const b = ((dy0 - dy2) * (sy1 - sy2) - (dy1 - dy2) * (sy0 - sy2)) / denom;
  const c = ((sx0 - sx2) * (dx1 - dx2) - (sx1 - sx2) * (dx0 - dx2)) / denom;
  const d = ((sx0 - sx2) * (dy1 - dy2) - (sx1 - sx2) * (dy0 - dy2)) / denom;
  const e = dx2 - a * sx2 - c * sy2;
  const f = dy2 - b * sx2 - d * sy2;

  const cx = (dx0 + dx1 + dx2) / 3, cy = (dy0 + dy1 + dy2) / 3;
  const pad = (x, y) => {
   const vx = x - cx, vy = y - cy, len = Math.hypot(vx, vy) || 1;
   return [x + (vx / len) * 0.72, y + (vy / len) * 0.72];
  };
  const [p0x, p0y] = pad(dx0, dy0);
  const [p1x, p1y] = pad(dx1, dy1);
  const [p2x, p2y] = pad(dx2, dy2);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p0x, p0y);
  ctx.lineTo(p1x, p1y);
  ctx.lineTo(p2x, p2y);
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
 }

 /* Inextensible curved paper integration preserving exact page arc length. */
 function samplePaperCurve(N, p, dir, halfW, spineX, spineY, edgeY, perspD, yLift, flex) {
  const pts = new Array(N + 1);
  const env = Math.sin(Math.PI * p);
  const bend = env * ((1 - p) * 2.02 - p * 1.38) * flex;
  const phi0 = Math.PI * p - env * (0.42 - 0.84 * p) * flex;
  const ds = halfW / N;
  let X = 0, Z = 0;

  for (let i = 0; i <= N; i++) {
   const s = i / N;
   const phi = clamp(phi0 + bend * Math.pow(s, 1.15), 0, Math.PI);
   const persp = perspD / (perspD - Z * 0.64);
   const flatY = spineY + (edgeY - spineY) * s;
   const bookArch = Math.sin(s * Math.PI) * (-4.0 * (1 - env * 0.55));
   const sx = spineX + dir * X * persp;
   const sy = flatY + bookArch - Z * yLift * persp;
   pts[i] = { s, sx, sy, x3: dir * X, z3: Z, phi };
   if (i < N) {
    const sMid = (i + 0.5) / N;
    const phiMid = clamp(phi0 + bend * Math.pow(sMid, 1.15), 0, Math.PI);
    X += Math.cos(phiMid) * ds;
    Z += Math.sin(phiMid) * ds;
   }
  }
  return pts;
 }

 /* Single-polygon continuous gradient shading (smooth paper curvature without strip banding). */
 function paintFaceLighting(ctx, run, dir, liftAmt) {
  if (run.length === 0) return;
  const Lx = -0.34, Lz = 0.94;
  let minX = Infinity, maxX = -Infinity;
  for (const st of run) {
   minX = Math.min(minX, st.t0.sx, st.t1.sx, st.b0.sx, st.b1.sx);
   maxX = Math.max(maxX, st.t0.sx, st.t1.sx, st.b0.sx, st.b1.sx);
  }
  const span = maxX - minX;
  if (span < 1.5) return;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(run[0].t0.sx, run[0].t0.sy);
  for (const st of run) ctx.lineTo(st.t1.sx, st.t1.sy);
  for (let i = run.length - 1; i >= 0; i--) ctx.lineTo(run[i].b1.sx, run[i].b1.sy);
  ctx.lineTo(run[0].b0.sx, run[0].b0.sy);
  ctx.closePath();
  ctx.clip();

  const samples = [];
  for (let i = 0; i < run.length; i++) {
   const st = run[i];
   const mx = (st.t0.sx + st.t1.sx + st.b0.sx + st.b1.sx) * 0.25;
   const u = clamp((mx - minX) / span, 0, 1);
   const phi = (st.t0.phi + st.t1.phi + st.b0.phi + st.b1.phi) * 0.25;
   const nx = (st.frontVisible ? dir : -dir) * Math.sin(phi);
   const nz = (st.frontVisible ? 1 : -1) * Math.cos(phi);
   const ndotl = clamp(nx * Lx + nz * Lz, 0, 1);
   const spineShadow = st.s0 < 0.15 ? (1 - st.s0 / 0.15) * 0.26 : 0;
   const shade = clamp((1 - ndotl) * 0.42 + spineShadow, 0, 0.56);
   const spec = Math.pow(ndotl, 4.2) * 0.16 * liftAmt;
   samples.push({ u, shade, spec });
  }
  samples.sort((a, b) => a.u - b.u);

  const gShade = ctx.createLinearGradient(minX, 0, maxX, 0);
  const gSpec = ctx.createLinearGradient(minX, 0, maxX, 0);
  let lastU = -1;
  for (const p of samples) {
   if (p.u - lastU < 0.02 && lastU >= 0) continue;
   lastU = p.u;
   gShade.addColorStop(p.u, `rgba(20, 11, 5, ${p.shade.toFixed(3)})`);
   gSpec.addColorStop(p.u, `rgba(255, 245, 214, ${p.spec.toFixed(3)})`);
  }
  ctx.fillStyle = gShade;
  ctx.fill();
  ctx.fillStyle = gSpec;
  ctx.fill();
  ctx.restore();
 }

 function clipHalfPath(ctx, geo, side) {
  ctx.beginPath();
  if (side < 0) {
   ctx.moveTo(geo.spineX - geo.topHalfW, geo.topY);
   ctx.lineTo(geo.spineX + 1, geo.spineTopY);
   ctx.lineTo(geo.spineX + 1, geo.spineBotY);
   ctx.lineTo(geo.spineX - geo.botHalfW, geo.botY);
  } else {
   ctx.moveTo(geo.spineX - 1, geo.spineTopY);
   ctx.lineTo(geo.spineX + geo.topHalfW, geo.topY);
   ctx.lineTo(geo.spineX + geo.botHalfW, geo.botY);
   ctx.lineTo(geo.spineX - 1, geo.spineBotY);
  }
  ctx.closePath();
 }

 function renderTurningSheet(ctx, geo, W, H, sheet, tRaw) {
  if (tRaw <= 0 || tRaw >= 1) return;
  const dir = sheet.dir || 1;
  const flex = sheet.flex ?? 0.96;
  const alpha = sheet.alpha ?? 1;
  const N = sheet.strips || 36;

  const lag = sheet.cornerLag ?? 0.11;
  const pBot = smooth(clamp(tRaw / (1 - lag * 0.65), 0, 1));
  const pTop = smooth(clamp((tRaw - lag) / (1 - lag), 0, 1));
  const pMid = (pBot + pTop) * 0.5;
  const perspD = Math.max(W, H) * 2.25;

  const topPts = samplePaperCurve(N, pTop, dir, geo.topHalfW, geo.spineX, geo.spineTopY, geo.topY, perspD, geo.topLift, flex);
  const botPts = samplePaperCurve(N, pBot, dir, geo.botHalfW, geo.spineX, geo.spineBotY, geo.botY, perspD, geo.botLift, flex);

  let maxZ = 0;
  for (let i = 0; i <= N; i++) {
   if (botPts[i].z3 > maxZ) maxZ = botPts[i].z3;
   if (topPts[i].z3 > maxZ) maxZ = topPts[i].z3;
  }
  const liftAmt = Math.sin(Math.PI * pMid);

  // Dynamic cast shadow strictly inside the open book page bounds
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(geo.spineX - geo.topHalfW, geo.topY);
  ctx.lineTo(geo.spineX + geo.topHalfW, geo.topY);
  ctx.lineTo(geo.spineX + geo.botHalfW, geo.botY);
  ctx.lineTo(geo.spineX - geo.botHalfW, geo.botY);
  ctx.closePath();
  ctx.clip();

  const edgeX = (topPts[N].sx + botPts[N].sx) * 0.5;
  const shadowSpan = Math.max(28, maxZ * 0.72 + 24);
  if (liftAmt > 0.01) {
   const sStart = clamp(edgeX, geo.spineX - geo.botHalfW, geo.spineX + geo.botHalfW);
   const sg = ctx.createLinearGradient(sStart - dir * shadowSpan * 0.35, 0, sStart + dir * shadowSpan, 0);
   const op = 0.42 * liftAmt * alpha;
   sg.addColorStop(0, 'rgba(10, 5, 2, 0)');
   sg.addColorStop(0.28, `rgba(10, 5, 2, ${(op * 0.92).toFixed(3)})`);
   sg.addColorStop(0.68, `rgba(16, 9, 4, ${(op * 0.42).toFixed(3)})`);
   sg.addColorStop(1, 'rgba(16, 9, 4, 0)');
   ctx.fillStyle = sg;
   ctx.fillRect(0, geo.topY - 8, W, geo.botY - geo.topY + 16);

   const gg = ctx.createLinearGradient(geo.spineX - 40, 0, geo.spineX + 40, 0);
   const gOp = (0.24 + 0.24 * liftAmt) * alpha;
   gg.addColorStop(0, 'rgba(8,4,2,0)');
   gg.addColorStop(0.5, `rgba(8,4,2,${gOp.toFixed(3)})`);
   gg.addColorStop(1, 'rgba(8,4,2,0)');
   ctx.fillStyle = gg;
   ctx.fillRect(geo.spineX - 40, geo.topY, 80, geo.botY - geo.topY);
  }
  ctx.restore();

  const strips = new Array(N);
  for (let i = 0; i < N; i++) {
   const t0 = topPts[i], t1 = topPts[i + 1];
   const b0 = botPts[i], b1 = botPts[i + 1];
   const avgZ = (t0.z3 + t1.z3 + b0.z3 + b1.z3) * 0.25;
   const dxMid = ((t1.sx + b1.sx) - (t0.sx + b0.sx)) * 0.5;
   const frontVisible = dir > 0 ? dxMid >= 0 : dxMid <= 0;
   strips[i] = { i, s0: i / N, s1: (i + 1) / N, t0, t1, b0, b1, avgZ, frontVisible };
  }
  const runs = [];
  for (const st of strips) {
   const prev = runs[runs.length - 1];
   if (prev && prev.frontVisible === st.frontVisible) {
    prev.items.push(st);
    prev.zSum += st.avgZ;
   } else {
    runs.push({ frontVisible: st.frontVisible, items: [st], zSum: st.avgZ });
   }
  }
  runs.sort((a, b) => (a.zSum / a.items.length) - (b.zSum / b.items.length));

  ctx.save();
  ctx.globalAlpha = alpha;
  for (const run of runs) {
   for (const st of run.items) {
    const { s0, s1, t0, t1, b0, b1, frontVisible } = st;
    const tex = frontVisible ? sheet.front : sheet.back;
    const sampleRight = (dir > 0 && frontVisible) || (dir < 0 && !frontVisible);
    const srcSide = sampleRight ? 1 : -1;
    const sxTop0 = geo.spineX + srcSide * geo.topHalfW * s0;
    const sxTop1 = geo.spineX + srcSide * geo.topHalfW * s1;
    const sxBot0 = geo.spineX + srcSide * geo.botHalfW * s0;
    const sxBot1 = geo.spineX + srcSide * geo.botHalfW * s1;
    const syTop0 = geo.spineTopY + (geo.topY - geo.spineTopY) * s0;
    const syTop1 = geo.spineTopY + (geo.topY - geo.spineTopY) * s1;
    const syBot0 = geo.spineBotY + (geo.botY - geo.spineBotY) * s0;
    const syBot1 = geo.spineBotY + (geo.botY - geo.spineBotY) * s1;

    drawTexturedTri(ctx, tex, sxTop0, syTop0, sxTop1, syTop1, sxBot0, syBot0, t0.sx, t0.sy, t1.sx, t1.sy, b0.sx, b0.sy);
    drawTexturedTri(ctx, tex, sxTop1, syTop1, sxBot1, syBot1, sxBot0, syBot0, t1.sx, t1.sy, b1.sx, b1.sy, b0.sx, b0.sy);
   }
   paintFaceLighting(ctx, run.items, dir, liftAmt);
  }

  if (liftAmt > 0.03) {
   ctx.beginPath();
   ctx.moveTo(topPts[N].sx, topPts[N].sy);
   ctx.lineTo(botPts[N].sx, botPts[N].sy);
   ctx.strokeStyle = `rgba(252, 238, 202, ${(0.72 * liftAmt).toFixed(3)})`;
   ctx.lineWidth = 1.7;
   ctx.stroke();

   ctx.beginPath();
   ctx.moveTo(topPts[0].sx, topPts[0].sy);
   for (let i = 1; i <= N; i++) ctx.lineTo(topPts[i].sx, topPts[i].sy);
   ctx.strokeStyle = `rgba(246, 228, 188, ${(0.36 * liftAmt).toFixed(3)})`;
   ctx.lineWidth = 1.1;
   ctx.stroke();

   ctx.beginPath();
   ctx.moveTo(botPts[0].sx, botPts[0].sy);
   for (let i = 1; i <= N; i++) ctx.lineTo(botPts[i].sx, botPts[i].sy);
   ctx.strokeStyle = `rgba(246, 228, 188, ${(0.44 * liftAmt).toFixed(3)})`;
   ctx.lineWidth = 1.25;
   ctx.stroke();
  }
  ctx.restore();
 }

 let activeCancel = null;
 function cancel() {
  if (activeCancel) {
   activeCancel();
   activeCancel = null;
  }
 }

 /* Play curved page-turn directly over the live open book pages (wooden desk & book shell stay 100% live & untouched!). */
 function play(host, opts = {}) {
  cancel();
  if (!host) return null;
  const mode = opts.mode || 'enter';
  const rect = host.getBoundingClientRect();
  const W = Math.max(320, Math.round(rect.width || window.innerWidth));
  const H = Math.max(320, Math.round(rect.height || window.innerHeight));
  const portrait = W <= H;
  const low = window.StageEngine?.quality === 'low';
  const dpr = Math.min(window.devicePixelRatio || 1, low ? 1.25 : 1.5);

  // Measure the live .book-open-base inside host so the turning page matches the real book pages pixel-for-pixel!
  let pageBox = null;
  const shellEl = host.querySelector('.book-open-base');
  if (shellEl) {
   const sb = shellEl.getBoundingClientRect();
   if (sb.width > 120 && sb.height > 120) {
    pageBox = { left: sb.left - rect.left, top: sb.top - rect.top, width: sb.width, height: sb.height };
   }
  }

  const stage = document.createElement('div');
  stage.className = 'book-flip-stage canvas-flip flip-' + mode;
  stage.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  canvas.className = 'book-flip-canvas';
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  stage.appendChild(canvas);
  host.appendChild(stage);

  const ctx = canvas.getContext('2d');
  if (!ctx) { stage.remove(); return null; }
  ctx.scale(dpr, dpr);

  const isArrive = mode === 'arrive';
  const geo = isArrive
   ? { spineX: W * 0.5, topY: 0, botY: H, spineTopY: 0, spineBotY: H, topHalfW: W * 0.5, botHalfW: W * 0.5, topLift: portrait ? 0.04 : 0.065, botLift: portrait ? 0.02 : 0.03 }
   : bookGeometry(W, H, portrait, pageBox);
  const imgForest = loadImg('assets/spread-forest-art.webp');
  const imgFloor = loadImg('assets/spread-tavern-floor.webp');
  const imgLoading = loadImg('assets/loading-book-spread.webp');
  const ch = opts.chapter ?? 0;
  const imgVista = isArrive && loadImg(ch === 1 ? 'assets/vista-city-nocturne.webp' : ch === 2 ? 'assets/vista-throne-ruins.webp' : 'assets/vista-woods.webp');
  const imgWoods = (isArrive || mode === 'rapid') && loadImg('assets/vista-woods.webp');
  loadImg('assets/tavern-building.webp');
  loadImg('assets/popup-tavern-walls.webp');
  loadImg('assets/popup-tavern-bar.webp');

  const endpaperC = makeLeafCanvas(W, H, geo, 'endpaper');
  const parchmentC = makeLeafCanvas(W, H, geo, 'parchment');
  const forestC = makeLeafCanvas(W, H, geo, 'page', imgForest, 'forest');
  const tavernC = makeLeafCanvas(W, H, geo, 'page', imgFloor, 'tavern');
  const loadingArtC = imgLoading && imgLoading.ready ? makeLeafCanvas(W, H, geo, 'page', imgLoading, 'loading-art') : parchmentC;
  const loadingFullC = isArrive && imgLoading?.ready ? makeLeafCanvas(W, H, geo, 'page', imgLoading, 'cover-full') : forestC;
  const vistaFullC = isArrive ? makeLeafCanvas(W, H, geo, 'page', imgVista?.ready ? imgVista : imgWoods, 'vista-full') : forestC;
  const woodsC = mode === 'rapid' ? makeLeafCanvas(W, H, geo, 'page', imgWoods, '') : null;

  let dir = 1, duration = 860, sheets = [], stayTransparent = false, underLeft = null, underRight = null;

  if (mode === 'flyleaf') {
   // Trailing parchment flyleaf fluttering right after the 3D hardcover swings open!
   duration = 760;
   dir = 1;
   stayTransparent = true;
   sheets = [
    { start: 0.00, end: 0.96, dir: 1, flex: 1.02, cornerLag: 0.13, alpha: 0.94, front: parchmentC, back: forestC, strips: 36 }
   ];
  } else if (mode === 'enter') {
   duration = 860;
   dir = 1;
   underLeft = forestC;
   underRight = null; // Live destination DOM right page shows cleanly underneath!
   sheets = [
    { start: 0.00, end: 0.95, dir: 1, flex: 0.98, cornerLag: 0.125, front: forestC, back: tavernC, strips: 40 }
   ];
  } else if (mode === 'depart') {
   // Forward page turn from tavern interior to the forest doorway departure scene (never backwards!).
   duration = 760;
   dir = 1;
   underLeft = tavernC;
   underRight = null;
   sheets = [
    { start: 0.00, end: 0.95, dir: 1, flex: 0.98, cornerLag: 0.12, front: tavernC, back: forestC, strips: 38 }
   ];
  } else if (mode === 'back') {
   duration = 800;
   dir = -1;
   underLeft = null;
   underRight = tavernC;
   sheets = [
    { start: 0.00, end: 0.95, dir: -1, flex: 0.96, cornerLag: 0.12, front: tavernC, back: forestC, strips: 38 }
   ];
  } else if (mode === 'turn') {
   duration = 720;
   dir = 1;
   underLeft = tavernC;
   underRight = null;
   sheets = [
    { start: 0.00, end: 0.84, dir: 1, flex: 1.02, cornerLag: 0.13, front: tavernC, back: parchmentC, strips: 36 },
    { start: 0.16, end: 1.00, dir: 1, flex: 0.98, cornerLag: 0.12, front: parchmentC, back: tavernC, strips: 36 }
   ];
  } else if (mode === 'to-loading') {
   duration = 620;
   dir = 1;
   underLeft = forestC;
   underRight = loadingArtC;
   sheets = [
    { start: 0.00, end: 0.96, dir: 1, flex: 0.98, cornerLag: 0.11, front: forestC, back: loadingArtC, strips: 36 }
   ];
  } else if (mode === 'rapid') {
   duration = 760;
   dir = 1;
   underLeft = forestC;
   underRight = woodsC;
   sheets = [
    { start: 0.00, end: 0.56, dir: 1, flex: 1.02, cornerLag: 0.12, front: forestC, back: parchmentC, strips: 34 },
    { start: 0.11, end: 0.67, dir: 1, flex: 1.06, cornerLag: 0.13, front: parchmentC, back: endpaperC, strips: 32 },
    { start: 0.22, end: 0.78, dir: 1, flex: 1.06, cornerLag: 0.13, front: endpaperC, back: parchmentC, strips: 32 },
    { start: 0.33, end: 0.89, dir: 1, flex: 1.04, cornerLag: 0.12, front: parchmentC, back: endpaperC, strips: 32 },
    { start: 0.44, end: 1.00, dir: 1, flex: 1.00, cornerLag: 0.11, front: parchmentC, back: woodsC, strips: 34 }
   ];
  } else {
   duration = 760;
   dir = 1;
   stayTransparent = false;
   underLeft = loadingFullC;
   underRight = null;
   sheets = [
    { start: 0.00, end: 0.82, dir: 1, flex: 0.98, cornerLag: 0.12, alpha: 1.0, front: loadingFullC, back: vistaFullC, strips: 36 }
   ];
  }

  let raf = 0, dead = false, revealed = false;
  let startAt = performance.now(), lastFrame = 0, suspendedAt = null;
  const observer = new MutationObserver(syncPlayback);
  observer.observe(document.body, {subtree:true, attributes:true, attributeFilter:['open']});
  document.addEventListener('visibilitychange', syncPlayback);
  function syncPlayback() {
   if (dead) return;
   if (document.hidden || document.querySelector('dialog[open]')) {
    suspendedAt ??= performance.now();
    cancelAnimationFrame(raf);
    raf = 0;
   } else if (!raf) {
    if (suspendedAt !== null) startAt += performance.now() - suspendedAt;
    suspendedAt = null;
    raf = requestAnimationFrame(drawFrame);
   }
  }
  const revealAt = opts.revealAt ?? 0.68;

  function cleanup() {
   if (dead) return;
   dead = true;
   cancelAnimationFrame(raf);
   observer.disconnect();
   document.removeEventListener('visibilitychange', syncPlayback);
   stage.remove();
   if (activeCancel === cleanup) activeCancel = null;
  }
  activeCancel = cleanup;

  function drawFrame(now) {
   if (dead) return;
   const interval = 1000 / (window.StageEngine?.quality === 'low' ? 30 : 60);
   if (now - lastFrame < interval - 0.5) {
    raf = requestAnimationFrame(drawFrame);
    return;
   }
   lastFrame = now;
   const t = clamp((now - startAt) / duration, 0, 1);

   if (!revealed && t >= revealAt) {
    revealed = true;
    opts.onReveal?.();
   }

   ctx.clearRect(0, 0, W, H);
   const tailFade = stayTransparent
    ? (t > 0.72 ? clamp(1 - (t - 0.72) / 0.28, 0, 1) : 1)
    : (t > 0.86 ? clamp(1 - (t - 0.86) / 0.14, 0, 1) : 1);

   ctx.save();
   ctx.globalAlpha = tailFade;

   // Only cover the old half of the book pages until the turning sheet lands on it (wooden desk & book shell stay 100% live!)
   if (!stayTransparent) {
    const drawHalf = (tex, side) => {
     if (!tex) return;
     ctx.save();
     clipHalfPath(ctx, geo, side);
     ctx.clip();
     ctx.drawImage(tex, 0, 0);
     ctx.restore();
    };
    const lastSheet = sheets[sheets.length - 1];
    if (t < lastSheet.end) {
     drawHalf(underLeft, -1);
     drawHalf(underRight, 1);
     for (let k = 0; k < sheets.length - 1; k++) {
      if ((sheets[k].alpha ?? 1) >= 0.85 && t >= sheets[k].end) {
       drawHalf(sheets[k].back, dir > 0 ? -1 : 1);
      }
     }
    }
   }

   // Subtle warm lantern glow spilling out when entering the tavern
   if (mode === 'enter' && t < 0.56) {
    const glow = Math.sin(Math.PI * (t / 0.56)) * 0.30;
    const rg = ctx.createRadialGradient(geo.spineX + geo.topHalfW * 0.15, (geo.topY + geo.botY) * 0.5, 10, geo.spineX, (geo.topY + geo.botY) * 0.5, geo.botHalfW);
    rg.addColorStop(0, `rgba(255, 224, 148, ${glow.toFixed(3)})`);
    rg.addColorStop(1, 'rgba(242, 168, 62, 0)');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
   }

   const active = [];
   for (let k = 0; k < sheets.length; k++) {
    const sh = sheets[k];
    if (t > sh.start && t < sh.end) {
     const localT = (t - sh.start) / (sh.end - sh.start);
     const sp = sh.startProgress || 0;
     active.push({ k, sh, prog: sp + localT * (1 - sp) });
    }
   }
   for (const item of active) {
    if (item.prog > 0.52) renderTurningSheet(ctx, geo, W, H, item.sh, item.prog);
   }
   for (let j = active.length - 1; j >= 0; j--) {
    if (active[j].prog <= 0.52) renderTurningSheet(ctx, geo, W, H, active[j].sh, active[j].prog);
   }

   ctx.restore();

   if (t < 1) {
    raf = requestAnimationFrame(drawFrame);
   } else {
    if (!revealed) { revealed = true; opts.onReveal?.(); }
    opts.onDone?.();
    cleanup();
   }
  }

  syncPlayback();
  return cleanup;
 }

 return { preload, releaseVistas, play, cancel, getGeometry: bookGeometry };
})();
