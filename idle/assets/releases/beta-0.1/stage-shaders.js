/* GLSL shader library for《旅者之书：戈多雷的酒馆》StageEngine (WebGL2 / Three.js r187).
 * Phase 1: Curved inextensible cotton-rag page-turn, dynamic cast shadow / gutter AO, hardcover shading.
 * Phase 2/3 namespaces reserved for cool mist, wax-seal shockwave, loading spark, and ult shattered glass. */
(function (global) {
 'use strict';

 const PAGE_TURN_VERT = /* glsl */ `
  uniform float uProgress;
  uniform float uDir;
  uniform float uFlex;
  uniform float uCornerLag;
  uniform float uSpineX;
  uniform float uSpineTopY;
  uniform float uSpineBotY;
  uniform float uTopY;
  uniform float uBotY;
  uniform float uTopHalfW;
  uniform float uBotHalfW;
  uniform float uTopLift;
  uniform float uBotLift;
  uniform float uSpineArch;
  uniform float uDepthScale;
  uniform float uBaseZ;

  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  varying float vHalfW;
  varying float vLiftNorm;
  varying float vS;
  varying float vV;

  vec3 evalSheetPos(float s, float v, out float liftOut) {
   float lag = clamp(uCornerLag, 0.0, 0.28);
   float spanBot = max(0.25, 1.0 - lag * 0.65);
   float spanTop = max(0.25, 1.0 - lag);
   float pBot = clamp(uProgress / spanBot, 0.0, 1.0);
   float pTop = clamp((uProgress - lag) / spanTop, 0.0, 1.0);
   // Quintic-cubic blend for heavy cotton-rag inertia at both ends
   float s3b = pBot * pBot * (3.0 - 2.0 * pBot);
   float s5b = pBot * pBot * pBot * (pBot * (pBot * 6.0 - 15.0) + 10.0);
   pBot = mix(s3b, s5b, 0.55);
   float s3t = pTop * pTop * (3.0 - 2.0 * pTop);
   float s5t = pTop * pTop * pTop * (pTop * (pTop * 6.0 - 15.0) + 10.0);
   pTop = mix(s3t, s5t, 0.55);

   float p = mix(pBot, pTop, v);
   float env = sin(3.14159265 * p);
   float bend = env * ((1.0 - p) * 2.15 - p * 1.42) * uFlex;
   float phi0 = 3.14159265 * p - env * (0.44 - 0.86 * p) * uFlex;

   float halfW = mix(uBotHalfW, uTopHalfW, v);
   // Match book-open-shell.webp's gently arched folio contour pixel-for-pixel (matches .book-spread-art clip-path)
   float archTop = sin(s * 3.14159265) * uSpineArch * 3.2;
   float archBot = sin(s * 3.14159265) * uSpineArch * 1.45;
   float spY = mix(uSpineBotY, uSpineTopY, v);
   float edgeY = mix(uBotY, uTopY, v);
   float yLift = mix(uBotLift, uTopLift, v);

   // Inextensible arc-length integration along s (prevents rubber stretching)
   #ifdef STAGE_LOW
   const int STEPS = 14;
   #else
   const int STEPS = 24;
   #endif
   float ds = s / float(STEPS);
   float accX = 0.0;
   float accZ = 0.0;
   for (int i = 0; i < STEPS; i++) {
    float sMid = (float(i) + 0.5) * ds;
    float phiMid = clamp(phi0 + bend * pow(max(sMid, 0.0001), 1.15), 0.0, 3.14159265);
    accX += cos(phiMid) * ds;
    accZ += sin(phiMid) * ds;
   }

   float X = uDir * accX * halfW;
   float Z = accZ * halfW * uDepthScale;
   float contourArch = mix(archBot, archTop, v) * (1.0 - env * 0.42);
   float Y = mix(spY, edgeY, s) + contourArch + Z * yLift;
   liftOut = clamp(Z / max(halfW * uDepthScale * 0.65, 0.001), 0.0, 1.0);
   return vec3(uSpineX + X, Y, uBaseZ + Z);
  }

  void main() {
   float s = clamp(uv.x, 0.0, 1.0);
   float v = clamp(uv.y, 0.0, 1.0);
   float lift = 0.0;
   vec3 pos = evalSheetPos(s, v, lift);

   // Finite-difference tangent frame for crisp curved specular lighting
   float eps = 0.012;
   float dummy = 0.0;
   float s0 = max(0.0, s - eps);
   float s1 = min(1.0, s + eps);
   float v0 = max(0.0, v - eps);
   float v1 = min(1.0, v + eps);
   vec3 pS0 = evalSheetPos(s0, v, dummy);
   vec3 pS1 = evalSheetPos(s1, v, dummy);
   vec3 pV0 = evalSheetPos(s, v0, dummy);
   vec3 pV1 = evalSheetPos(s, v1, dummy);
   vec3 dS = pS1 - pS0;
   vec3 dV = pV1 - pV0;
   vec3 nrm = normalize(cross(dS, dV) + vec3(0.0, 0.0, 0.00001));

   vUv = uv;
   vS = s;
   vV = v;
   vHalfW = mix(uBotHalfW, uTopHalfW, v);
   vLiftNorm = lift;
   vNormalW = nrm;
   vWorldPos = pos;
   gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
 `;

 const PAGE_TURN_FRAG = /* glsl */ `
  uniform sampler2D uFrontTex;
  uniform sampler2D uBackTex;
  uniform float uDir;
  uniform float uBotHalfW;
  uniform float uAlpha;
  uniform float uLiftAmount;
  uniform float uBleed;
  uniform float uFlatMatch;
  uniform vec3 uCandleColor;
  uniform vec3 uAmbientColor;
  uniform vec3 uLightDir;
  uniform vec3 uLightDirR;

  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  varying float vHalfW;
  varying float vLiftNorm;
  varying float vS;
  varying float vV;

  // Deterministic subtle cotton-rag paper grain
  float paperGrain(vec2 p) {
   vec2 i = floor(p);
   vec2 f = fract(p);
   f = f * f * (3.0 - 2.0 * f);
   float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
   float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
   float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
   float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
   return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
   bool isFront = (uDir > 0.0) ? gl_FrontFacing : !gl_FrontFacing;
   float sideRatio = vHalfW / max(uBotHalfW, 0.001);
   float srcSide = isFront ? uDir : -uDir;
   vec2 sampleUv = vec2(clamp(0.5 + srcSide * 0.5 * vS * sideRatio, 0.002, 0.998), clamp(vV, 0.002, 0.998));

   vec3 col;
   if (isFront) {
    col = texture2D(uFrontTex, sampleUv).rgb;
   } else {
    // Aged cotton-rag reverse side with faint translucent bleed-through of front ink (never raw mirrored!)
    vec3 backBase = texture2D(uBackTex, sampleUv).rgb;
    vec2 bleedUv = vec2(clamp(0.5 + uDir * 0.5 * vS * sideRatio, 0.002, 0.998), clamp(vV, 0.002, 0.998));
    vec3 frontInk = texture2D(uFrontTex, bleedUv).rgb;
    float inkLum = dot(frontInk, vec3(0.299, 0.587, 0.114));
    // Soft ink show-through tints parchment subtly darker where front art is deep indigo/charcoal
    float bleedAmt = uBleed * clamp(0.85 - inkLum, 0.0, 0.85);
    col = mix(backBase, backBase * vec3(0.68, 0.62, 0.54) + frontInk * 0.22, bleedAmt * 1.15);
   }

   // Subtle cotton fiber relief (smoothly eases out as uFlatMatch -> 1.0 for exact DOM handoff)
   float fxWeight = 1.0 - clamp(uFlatMatch, 0.0, 1.0);
   float grain = (paperGrain(vec2(vS * 95.0, vV * 130.0)) - 0.5) * 0.045 * fxWeight;
   col += grain;

   // Camera-facing normal for physical candlelight wrap across the curl crest
   vec3 N = normalize(vNormalW) * (gl_FrontFacing ? 1.0 : -1.0);
   vec3 L1 = normalize(uLightDir);
   vec3 L2 = normalize(uLightDirR);
   vec3 V = normalize(vec3(0.0, 0.0, 1.0));

   float ndl1 = clamp(dot(N, L1), 0.0, 1.0);
   float ndl2 = clamp(dot(N, L2), 0.0, 1.0);
   // Soft wrap diffuse keeps dark shadow sides rich warm sepia instead of dead black
   float diff1 = smoothstep(-0.25, 1.0, dot(N, L1)) * 0.52;
   float diff2 = smoothstep(-0.25, 1.0, dot(N, L2)) * 0.22;
   vec3 lighting = uAmbientColor + uCandleColor * (diff1 + diff2);
   col *= mix(vec3(1.0), lighting, (0.72 + 0.28 * uLiftAmount) * fxWeight);

   // Warm matte paper sheen sweeping across the arched crest
   vec3 H1 = normalize(L1 + V);
   float sheen = pow(clamp(dot(N, H1), 0.0, 1.0), 10.0) * 0.14 * uLiftAmount * fxWeight;
   col += uCandleColor * sheen;

   // Subtle spine gutter ambient occlusion near crease
   float spineAO = smoothstep(0.0, 0.17, vS);
   col *= mix(1.0 - 0.34 * fxWeight, 1.0, spineAO);

   // Soft curved cotton-rag edge rim (fore-edge + top/bottom deckle catchlight)
   float foreEdge = smoothstep(0.976, 0.998, vS);
   float tbEdge = smoothstep(0.985, 1.0, max(1.0 - vV, vV));
   vec3 warmPaperRim = vec3(0.96, 0.89, 0.74);
   col = mix(col, warmPaperRim, foreEdge * (0.28 + 0.34 * uLiftAmount) * fxWeight);
   col = mix(col, warmPaperRim * 0.92, tbEdge * 0.20 * uLiftAmount * fxWeight);

   // Slight deckled edge warmth
   float edgeShade = 1.0 - 0.07 * smoothstep(0.91, 1.0, vS) * (1.0 - foreEdge) * fxWeight;
   col *= edgeShade;

   gl_FragColor = vec4(clamp(col, 0.0, 1.0), clamp(uAlpha, 0.0, 1.0));
  }
 `;

 const PAGE_SHADOW_VERT = /* glsl */ `
  uniform float uSpineX;
  uniform float uSpineTopY;
  uniform float uSpineBotY;
  uniform float uTopY;
  uniform float uBotY;
  uniform float uTopHalfW;
  uniform float uBotHalfW;
  uniform float uSpineArch;
  uniform float uZ;

  varying float vSideX; // -1 left edge, 0 spine, +1 right edge
  varying float vV;     // 0 bottom, 1 top

  void main() {
   float sideX = uv.x * 2.0 - 1.0;
   float absS = abs(sideX);
   float v = uv.y;
   float halfW = mix(uBotHalfW, uTopHalfW, v);
   float spY = mix(uSpineBotY, uSpineTopY, v);
   float edgeY = mix(uBotY, uTopY, v);
   float archTop = sin(absS * 3.14159265) * uSpineArch * 3.2;
   float archBot = sin(absS * 3.14159265) * uSpineArch * 1.45;
   float x = uSpineX + sideX * halfW;
   float y = mix(spY, edgeY, absS) + mix(archBot, archTop, v);
   vSideX = sideX;
   vV = v;
   gl_Position = projectionMatrix * modelViewMatrix * vec4(x, y, uZ, 1.0);
  }
 `;

 const PAGE_SHADOW_FRAG = /* glsl */ `
  uniform sampler2D uUnderLeftTex;
  uniform sampler2D uUnderRightTex;
  uniform float uHasLeft;
  uniform float uHasRight;
  uniform float uBotHalfW;
  uniform float uTopHalfW;
  uniform float uAlpha;
  uniform float uLift;
  uniform float uEdgeNorm; // -1..+1 position of turning sheet's leading edge
  uniform float uDir;      // +1 forward, -1 back
  uniform float uGutterAO;
  uniform float uLanternGlow;

  varying float vSideX;
  varying float vV;

  void main() {
   float halfW = mix(uBotHalfW, uTopHalfW, vV);
   float sampleU = clamp(0.5 + 0.5 * vSideX * (halfW / max(uBotHalfW, 0.001)), 0.002, 0.998);
   vec2 tuv = vec2(sampleU, clamp(vV, 0.002, 0.998));

   vec4 outCol = vec4(0.0);
   if (vSideX < 0.0 && uHasLeft > 0.5) {
    outCol = vec4(texture2D(uUnderLeftTex, tuv).rgb, 1.0);
   } else if (vSideX >= 0.0 && uHasRight > 0.5) {
    outCol = vec4(texture2D(uUnderRightTex, tuv).rgb, 1.0);
   }

   // Moving cast shadow from the curling sheet across the underlying open spread
   float distFromEdge = (vSideX - uEdgeNorm) * uDir;
   float shadowWidth = mix(0.20, 0.52, uLift);
   float sAhead = smoothstep(-0.08, 0.14, distFromEdge) * (1.0 - smoothstep(0.14, shadowWidth, distFromEdge));
   float sBehind = smoothstep(-shadowWidth * 0.65, -0.05, distFromEdge) * (1.0 - smoothstep(-0.05, 0.06, distFromEdge));
   float castShadow = (sAhead * 0.44 + sBehind * 0.22) * uLift;

   // Permanent center spine gutter AO
   float spineBand = exp(-pow(vSideX / 0.095, 2.0));
   float gutter = spineBand * (uGutterAO + 0.26 * uLift);

   float shadowAlpha = clamp(max(castShadow, gutter * 0.85), 0.0, 0.64);
   vec3 darkInk = vec3(0.05, 0.03, 0.015);

   if (outCol.a > 0.5) {
    vec3 shaded = mix(outCol.rgb, darkInk, shadowAlpha);
    // Warm tavern-lantern spill when turning into the tavern interior
    if (uLanternGlow > 0.001) {
     float d = length(vec2((vSideX - 0.14) * 0.9, vV - 0.48));
     float g = exp(-d * d * 4.5) * uLanternGlow;
     shaded += vec3(0.95, 0.72, 0.34) * g;
    }
    gl_FragColor = vec4(clamp(shaded, 0.0, 1.0), clamp(uAlpha, 0.0, 1.0));
   } else {
    // Transparent half over live DOM spread: emit shadow & optional amber lantern spill cleanly
    vec3 col = darkInk;
    float a = shadowAlpha * uAlpha;
    if (uLanternGlow > 0.001) {
     float d = length(vec2((vSideX - 0.14) * 0.9, vV - 0.48));
     float g = exp(-d * d * 4.5) * uLanternGlow * 0.55;
     col = mix(col, vec3(0.98, 0.78, 0.38), clamp(g * 2.2, 0.0, 1.0));
     a = clamp(a + g * uAlpha, 0.0, 0.72);
    }
    gl_FragColor = vec4(col, a);
   }
  }
 `;

 const COVER_LEAF_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  void main() {
   vUv = uv;
   vNormalW = normalize(mat3(modelMatrix) * normal);
   gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
 `;

 const COVER_LEAF_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uAlpha;
  uniform float uOpenProgress;
  uniform float uShadeWeight; // 1.0 = full candle/diffuse shading, 0.0 = exact flat parity with DOM spread
  uniform float uShadowAmt;   // moving cast shadow on stationary right base page while cover lifts
  uniform vec3 uCandleColor;
  varying vec2 vUv;
  varying vec3 vNormalW;

  void main() {
   vec4 tex = texture2D(uMap, vUv);
   if (tex.a < 0.02) discard;
   vec3 N = normalize(vNormalW);
   vec3 L = normalize(vec3(-0.32, 0.45, 0.83));
   float diff = smoothstep(-0.25, 1.0, dot(N, L));
   vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
   float spec = pow(clamp(dot(N, H), 0.0, 1.0), 14.0) * 0.20 * sin(3.14159265 * clamp(uOpenProgress, 0.0, 1.0));
   float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
   float goldMask = smoothstep(0.32, 0.78, lum);
   vec3 lit = tex.rgb * mix(0.76, 1.05, diff) + uCandleColor * spec * (0.30 + 0.70 * goldMask);
   vec3 col = mix(tex.rgb, lit, clamp(uShadeWeight, 0.0, 1.0));
   // Soft cover-lift cast shadow spreading rightward from the spine (vUv.x = 0 at spine)
   if (uShadowAmt > 0.001) {
    float castBand = exp(-vUv.x * mix(4.2, 1.5, uShadowAmt)) * uShadowAmt;
    col = mix(col, vec3(0.05, 0.03, 0.015), clamp(castBand * 0.62, 0.0, 0.62));
   }
   gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a * uAlpha);
  }
 `;

 /* Phase 2: 3D Pop-up cardstock cutout with dual flickering candle illumination (sRGB parity). */
 const POPUP_CARD_VERT = /* glsl */ `
  attribute vec3 aLayer; // texture index (-2 candle / -1 shadow), opacity, hover or skew
  varying vec3 vLayer;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  void main() {
   vUv = uv;
   vLayer = aLayer;
   vec3 pos = position;
   if (aLayer.x >= 0.0) pos.y += 0.5;
   mat4 transform = modelMatrix * instanceMatrix;
   vec4 wp = transform * vec4(pos, 1.0);
   vWorldPos = wp.xyz;
   vNormalW = normalize(mat3(transform) * normal);
   gl_Position = projectionMatrix * viewMatrix * wp;
  }
 `;

 const POPUP_CARD_FRAG = /* glsl */ `
  uniform sampler2D uMaps[4];
  varying vec3 vLayer;
  uniform vec3 uAmbient;
  uniform vec3 uCandleLPos;
  uniform vec3 uCandleRPos;
  uniform vec3 uCandleColor;
  uniform float uCandleLInt;
  uniform float uCandleRInt;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;

  void main() {
   // One ordered premultiplied pass. A zero-alpha candle adds light without obscuring paper.
   if (vLayer.x < -1.5) {
    float r = length((vUv - 0.5) * 2.0);
    float glow = exp(-r*r*3.4) * (1.0 - smoothstep(0.15, 1.0, r));
    gl_FragColor = vec4(vec3(0.98,0.78,0.40) * glow * vLayer.y, 0.0);
    return;
   }
   if (vLayer.x < -0.5) {
    vec2 p = (vUv - vec2(0.5 + vLayer.z * 0.06, 0.5)) * vec2(2.05,2.15);
    float a = 1.0 - smoothstep(0.18, 1.0, length(p));
    gl_FragColor = vec4(0.04,0.025,0.015,1.0) * (a*a*vLayer.y);
    return;
   }
   float uHover = vLayer.z;
   vec4 tex = vLayer.x < 0.5 ? texture2D(uMaps[0], vUv)
    : vLayer.x < 1.5 ? texture2D(uMaps[1], vUv)
    : vLayer.x < 2.5 ? texture2D(uMaps[2], vUv) : texture2D(uMaps[3], vUv);
   if (tex.a < 0.025) discard;

   vec3 N = normalize(vNormalW) * (gl_FrontFacing ? 1.0 : -1.0);
   vec3 toL = uCandleLPos - vWorldPos;
   vec3 toR = uCandleRPos - vWorldPos;
   float dL = length(toL);
   float dR = length(toR);
   float attL = 1.0 / (1.0 + dL * dL * 0.011);
   float attR = 1.0 / (1.0 + dR * dR * 0.011);
   float ndlL = smoothstep(-0.35, 1.0, dot(N, normalize(toL)));
   float ndlR = smoothstep(-0.35, 1.0, dot(N, normalize(toR)));

   // Low-saturation cool-dark base with warm candle bounce (strictly restrained, never overexposed)
   vec3 light = uAmbient + uCandleColor * (ndlL * attL * uCandleLInt + ndlR * attR * uCandleRInt);
   vec3 col = tex.rgb * mix(vec3(0.92), light, 0.52);

   // Subtle cardstock warm rim on hover (e.g., 戈多雷酒馆 interactive standee)
   float edgeLum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
   col *= (1.0 + 0.08 * uHover);
   col += uCandleColor * (0.055 * uHover * smoothstep(0.35, 0.85, edgeLum));

   // Subtle fold-base grounding shadow where cutout meets the book page crease
   float creaseAO = smoothstep(0.0, 0.09, vUv.y);
   col *= mix(0.84, 1.0, creaseAO);
   gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0) * (tex.a * vLayer.y);
  }
 `;

 /* Phase 2: Low-saturation Perlin/gradient fBM cool mist drifting across forest floor & battle vista. */
 const COOL_MIST_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
   vUv = uv;
   gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
 `;

 const COOL_MIST_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uWindOffset;
  uniform vec3 uMistColor;
  uniform float uHeightFade;
  varying vec2 vUv;

  vec2 hash22(vec2 p) {
   p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
   return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
  }

  float pnoise(vec2 p) {
   vec2 i = floor(p);
   vec2 f = fract(p);
   vec2 u = f * f * (3.0 - 2.0 * f);
   return mix(
    mix(dot(hash22(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)),
        dot(hash22(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
    mix(dot(hash22(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
        dot(hash22(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
    u.y
   );
  }

  float fbm(vec2 p) {
   float v = 0.0;
   float a = 0.5;
   mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
   #ifdef STAGE_LOW
   const int OCTAVES = 2;
   #else
   const int OCTAVES = 3;
   #endif
   for (int i = 0; i < OCTAVES; i++) {
    v += a * pnoise(p);
    p = rot * p * 2.04 + vec2(1.7, 9.2);
    a *= 0.5;
   }
   return v * 0.5 + 0.5;
  }

  void main() {
   vec2 flow = vec2(vUv.x * 3.8 + uTime * 0.055 + uWindOffset * 0.16, vUv.y * 2.4 - uTime * 0.014);
   float n1 = fbm(flow);
   float n2 = fbm(flow * 1.45 - vec2(uTime * 0.032, 0.0));
   float mist = smoothstep(0.32, 0.84, mix(n1, n2, 0.45));

   // Soft horizon & book-edge envelope so mist never clips hard edges
   float maskY = smoothstep(0.0, 0.22, vUv.y) * smoothstep(uHeightFade, uHeightFade * 0.22, vUv.y);
   float maskX = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
   float alpha = mist * maskY * maskX * uOpacity;
   gl_FragColor = vec4(uMistColor, clamp(alpha, 0.0, 0.34));
  }
 `;

 /* Phase 2: Sparse GPU warm-gold dust motes drifting across the candlelit study & disturbed by page turns. */
 const WARM_DUST_VERT = /* glsl */ `
  attribute vec4 aSeed; // x: phase, y: speed, z: baseSize, w: driftAmp
  uniform float uTime;
  uniform float uWindX;
  uniform float uPixelRatio;
  uniform vec2 uHalfSpan;

  varying float vAlpha;
  varying float vWarmth;

  void main() {
   vec3 p = position;
   float ph = aSeed.x;
   float sp = aSeed.y;
   float amp = aSeed.w;

   float driftX = sin(uTime * sp * 0.45 + ph) * amp * 0.55 + uWindX * (0.45 + 0.55 * fract(ph * 1.7));
   float driftY = mod(p.y + uTime * sp * 0.22 + uHalfSpan.y, uHalfSpan.y * 2.0) - uHalfSpan.y;
   float swayX = mod(p.x + driftX + uHalfSpan.x, uHalfSpan.x * 2.0) - uHalfSpan.x;
   vec3 worldPos = vec3(swayX, driftY, p.z + sin(uTime * sp * 0.35 + ph * 2.1) * 0.35);

   float twinkle = 0.52 + 0.48 * sin(uTime * (0.9 + sp * 1.2) + ph * 6.2831);
   float edgeFade = smoothstep(uHalfSpan.y, uHalfSpan.y * 0.72, abs(driftY)) * smoothstep(uHalfSpan.x, uHalfSpan.x * 0.78, abs(swayX));
   vAlpha = twinkle * edgeFade;
   vWarmth = fract(ph * 3.7);

   vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
   gl_Position = projectionMatrix * mvPos;
   gl_PointSize = clamp(aSeed.z * uPixelRatio * (20.0 / max(4.0, -mvPos.z)), 1.5, 14.0);
  }
 `;

 const WARM_DUST_FRAG = /* glsl */ `
  uniform float uOpacity;
  varying float vAlpha;
  varying float vWarmth;
  void main() {
   vec2 d = gl_PointCoord - 0.5;
   float r = length(d) * 2.0;
   if (r > 1.0) discard;
   float core = smoothstep(1.0, 0.08, r);
   core = core * core;
   vec3 col = mix(vec3(0.95, 0.76, 0.42), vec3(1.0, 0.90, 0.66), vWarmth);
   gl_FragColor = vec4(col, core * vAlpha * uOpacity);
  }
 `;

 /* Phase 3: Cover red wax seal flowing candle-gold halo (3.6s breathe, 48s spin, centered hover boost). */
 const WAX_HALO_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uHover;
  uniform float uOpacity;
  uniform float uSpin;
  varying vec2 vUv;

  float hash21(vec2 p) {
   p = fract(p * vec2(123.34, 456.21));
   p += dot(p, p + 45.32);
   return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
   vec2 i = floor(p);
   vec2 f = fract(p);
   f = f * f * (3.0 - 2.0 * f);
   float a = hash21(i);
   float b = hash21(i + vec2(1.0, 0.0));
   float c = hash21(i + vec2(0.0, 1.0));
   float d = hash21(i + vec2(1.0, 1.0));
   return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
   vec2 p = (vUv - 0.5) * 2.0;
   float r = length(p);
   if (r > 1.0) discard;
   float ang = atan(p.y, p.x);

   // Slow astrolabe rotation + scalloped 8-lobe wax seal rim contour
   float rotA = ang + uSpin;
   float scallop = 0.43 + 0.024 * sin(ang * 8.0 + 0.4);
   float dRing = abs(r - scallop);

   // Flowing organic candlelight wisps around the wax perimeter
   float n1 = vnoise(vec2(rotA * 3.2 + uTime * (0.28 + 0.18 * uHover), r * 5.2 - uTime * 0.22));
   float n2 = vnoise(vec2(rotA * 6.0 - uTime * 0.36, r * 8.0 + uTime * 0.14));
   float flow = mix(n1, n2, 0.42);

   // Main warm candle ring hugging the crimson wax rim
   float mainBand = exp(-pow(dRing / (0.115 + 0.025 * flow), 2.0));
   float crispRim = exp(-pow(dRing / 0.036, 2.0)) * (0.65 + 0.35 * flow);

   // Delicate outer astrolabe halo ring & faint radial candle rays (restrained, zero neon)
   float outerRing = exp(-pow(abs(r - 0.67) / 0.022, 2.0)) * (0.24 + 0.22 * flow);
   float rays = pow(max(0.0, cos(rotA * 4.0) * 0.5 + 0.5), 5.0) * smoothstep(0.95, 0.38, r) * smoothstep(0.28, 0.52, r) * 0.22;

   // Keep inner wax center unobstructed so the embossed crescent-star stays crisp
   float centerClear = smoothstep(0.24, 0.40, r);
   float outerFade = smoothstep(0.98, 0.54, r);

   float intensity = (mainBand * (0.58 + 0.34 * flow) + crispRim * 0.62 + outerRing + rays) * centerClear * outerFade;
   intensity *= (1.0 + 0.24 * uHover);

   // Warm antique candle gold with subtle burgundy reflection right along the wax rim
   vec3 waxWarm = vec3(0.76, 0.34, 0.18);
   vec3 candleGold = vec3(0.96, 0.78, 0.40);
   vec3 creamCore = vec3(1.00, 0.92, 0.68);
   vec3 col = mix(waxWarm, candleGold, smoothstep(0.32, 0.52, r));
   col = mix(col, creamCore, clamp(crispRim * 0.72 + uHover * 0.16, 0.0, 1.0));

   gl_FragColor = vec4(col, clamp(intensity * uOpacity * 0.84, 0.0, 0.95));
  }
 `;

 /* Phase 3: Wax seal click unseal expanding shockwave ring (0.32s ease-out dissipation). */
 const WAX_BURST_FRAG = /* glsl */ `
  uniform float uProgress;
  uniform float uOpacity;
  varying vec2 vUv;

  float hash21(vec2 p) {
   p = fract(p * vec2(127.1, 311.7));
   p += dot(p, p + 34.5);
   return fract(p.x * p.y);
  }

  void main() {
   vec2 p = (vUv - 0.5) * 2.0;
   float r = length(p);
   if (r > 1.0) discard;
   float ang = atan(p.y, p.x);

   float e = 1.0 - pow(1.0 - clamp(uProgress, 0.0, 1.0), 3.0);
   float waveR = mix(0.24, 0.92, e);
   float echoR = mix(0.18, 0.74, e);
   float width = mix(0.085, 0.028, e);

   float jitter = 0.014 * sin(ang * 10.0 + uProgress * 6.0) + 0.008 * cos(ang * 17.0 - uProgress * 4.0);
   float ring1 = exp(-pow((r - waveR + jitter) / width, 2.0));
   float ring2 = exp(-pow((r - echoR - jitter * 0.6) / (width * 1.4), 2.0)) * 0.42;

   // Soft radial energy filaments breaking up as the seal releases
   float rays = pow(0.5 + 0.5 * sin(ang * 12.0 + r * 6.0), 3.0) * exp(-pow((r - waveR) / 0.18, 2.0)) * 0.32;
   float fade = (1.0 - e) * smoothstep(1.0, 0.80, r);

   vec3 col = mix(vec3(0.92, 0.64, 0.28), vec3(1.0, 0.91, 0.68), clamp(ring1, 0.0, 1.0));
   float alpha = (ring1 + ring2 + rays) * fade * uOpacity;
   gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
  }
 `;

 /* Phase 3: Loading progress bar flowing warm-gold spark bead with soft leftward comet flow. */
 const LOADING_SPARK_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;

  float hash21(vec2 p) {
   p = fract(p * vec2(123.34, 456.21));
   p += dot(p, p + 45.32);
   return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
   vec2 i = floor(p);
   vec2 f = fract(p);
   f = f * f * (3.0 - 2.0 * f);
   return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
   );
  }

  void main() {
   vec2 p = (vUv - 0.5) * 2.0;
   float r = length(p);
   if (r > 1.0) discard;

   // Breathing luminous warm-gold bead + subtle leftward flowing tail along the recessed groove
   float flow = vnoise(vec2(p.x * 4.5 - uTime * 2.8, p.y * 4.5 + uTime * 0.6));
   float core = exp(-r * r * 14.0);
   float midHalo = exp(-r * r * 4.2) * (0.68 + 0.32 * flow);

   // Delicate 4-point candle star glint (restrained horizontal & vertical flare)
   float starH = exp(-abs(p.y) * 14.0) * exp(-abs(p.x) * 2.8) * 0.52;
   float starV = exp(-abs(p.x) * 16.0) * exp(-abs(p.y) * 4.6) * 0.34;

   // Soft warm trailing wake strictly to the left of the bead (p.x < 0)
   float wakeMask = smoothstep(0.08, -0.18, p.x) * smoothstep(-0.98, -0.18, p.x);
   float wake = wakeMask * exp(-abs(p.y) * 9.5) * (0.36 + 0.28 * flow);

   float edgeMask = smoothstep(1.0, 0.58, r);
   float a = (core * 1.15 + midHalo * 0.62 + starH + starV + wake) * edgeMask * uOpacity;

   vec3 outerAmber = vec3(0.86, 0.54, 0.18);
   vec3 warmGold = vec3(0.98, 0.80, 0.42);
   vec3 ivoryCore = vec3(1.00, 0.96, 0.80);
   vec3 col = mix(outerAmber, warmGold, clamp(midHalo + wake, 0.0, 1.0));
   col = mix(col, ivoryCore, clamp(core + starH * 0.4, 0.0, 1.0));
   gl_FragColor = vec4(col, clamp(a, 0.0, 0.96));
  }
 `;

 /* Phase 3: Restrained deep-indigo macro vignette backdrop behind ultimate card burst (never dead black). */
 const ULT_VIGNETTE_FRAG = /* glsl */ `
  uniform float uOpacity;
  uniform float uFlash;
  varying vec2 vUv;

  void main() {
   vec2 p = (vUv - 0.5) * 2.0;
   float r = length(p * vec2(0.88, 1.05));
   // Deep nocturnal indigo-slate vignette with subtle luminous focus pocket behind the card
   float vig = smoothstep(0.18, 1.28, r);
   float alpha = mix(0.28, 0.78, vig) * uOpacity;
   vec3 baseCol = mix(vec3(0.085, 0.105, 0.165), vec3(0.038, 0.048, 0.082), vig);

   // Brief cold-champagne radial prism flash right at flip shatter apex
   float burstGlow = exp(-r * r * 3.8) * uFlash;
   vec3 col = baseCol + vec3(0.88, 0.84, 0.70) * burstGlow * 0.55;
   gl_FragColor = vec4(col, clamp(alpha + burstGlow * 0.22 * uOpacity, 0.0, 0.88));
  }
 `;

 /* Phase 3: 3D Ultimate Card — antique gilt front flipping to Cold-Gold Faceted Bevel + Voronoi Shattered Glass Prism back! */
 const ULT_CARD_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  void main() {
   vUv = uv;
   vec4 wp = modelMatrix * vec4(position, 1.0);
   vWorldPos = wp.xyz;
   vNormalW = normalize(mat3(modelMatrix) * normal);
   gl_Position = projectionMatrix * viewMatrix * wp;
  }
 `;

 const ULT_CARD_FRAG = /* glsl */ `
  uniform sampler2D uFrontTex;
  uniform sampler2D uBackTex;
  uniform float uTime;
  uniform float uShatterPulse;
  uniform float uSheen;
  uniform float uAlpha;
  uniform float uRotAngle;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;

  vec2 hash22(vec2 p) {
   p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
   return fract(sin(p) * 43758.5453);
  }

  // Exact 2D Voronoi returning: x = distance to nearest cell center, y = distance to facet crack edge (d2 - d1), zw = cell offset vector
  vec4 voronoiGlass(vec2 x) {
   vec2 n = floor(x);
   vec2 f = fract(x);
   vec2 mg = vec2(0.0);
   vec2 mr = vec2(0.0);
   float md = 8.0;
   for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
     vec2 g = vec2(float(i), float(j));
     vec2 o = hash22(n + g);
     vec2 r = g + (0.14 + 0.72 * o) - f;
     float d = dot(r, r);
     if (d < md) {
      md = d;
      mr = r;
      mg = g;
     }
    }
   }
   float edgeD = 8.0;
   for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
     vec2 g = mg + vec2(float(i), float(j));
     vec2 o = hash22(n + g);
     vec2 r = g + (0.14 + 0.72 * o) - f;
     if (dot(mr - r, mr - r) > 0.0001) {
      edgeD = min(edgeD, dot(0.5 * (mr + r), normalize(r - mr)));
     }
    }
   }
   return vec4(sqrt(md), edgeD, mr.x, mr.y);
  }

  // Exact C1-continuous cathedral-arch card SDF in aspect-corrected space (aspect = 0.60, zero interior bar/seam!).
  float cardArchSDF(vec2 uv) {
   vec2 q = vec2((uv.x - 0.5) * 0.60, uv.y - 0.5);
   float W = 0.286;
   float topY = 0.486;
   float botY = -0.486;
   float cy = topY - W; // Exact arch center (uv.y = 0.70): semicircle radius R = W joins side walls with C1 continuity!
   if (q.y >= cy) {
    return length(vec2(q.x, q.y - cy)) - W;
   }
   float rBot = 0.024;
   float dx = abs(q.x) - (W - rBot);
   float dy = (botY + rBot) - q.y; // Open top wall at q.y = cy -> zero horizontal seam!
   return length(max(vec2(dx, dy), 0.0)) + min(max(dx, dy), 0.0) - rBot;
  }

  void main() {
   bool isFront = gl_FrontFacing;
   vec2 uv = vec2(isFront ? vUv.x : 1.0 - vUv.x, vUv.y);
   float sdf = cardArchSDF(uv);
   float shapeMask = 1.0 - smoothstep(-0.0025, 0.0025, sdf);
   if (shapeMask < 0.01) discard;

   vec3 N = normalize(vNormalW) * (isFront ? 1.0 : -1.0);
   vec3 V = normalize(cameraPosition - vWorldPos);
   vec3 L1 = normalize(vec3(-0.38, 0.54, 0.75));
   vec3 L2 = normalize(vec3(0.55, -0.25, 0.79));
   vec3 H1 = normalize(L1 + V);
   vec3 H2 = normalize(L2 + V);

   // Uniform bevel distance inward from the entire arched contour (measured in true metric units)
   float dIn = -sdf;
   float outerBevel = 1.0 - smoothstep(0.024, 0.029, dIn);
   float darkRecess = exp(-pow((dIn - 0.030) / 0.0038, 2.0));
   float innerFillet = exp(-pow((dIn - 0.036) / 0.0028, 2.0));

   if (isFront) {
    // Front face: classic normal portrait framed in brushed antique bronze-gold
    vec2 artUv = clamp((uv - vec2(0.5, 0.49)) * vec2(0.95, 0.96) + vec2(0.5, 0.49), 0.008, 0.992);
    vec3 artCol = texture2D(uFrontTex, artUv).rgb;
    float edgeVignette = smoothstep(0.026, 0.085, dIn);
    artCol *= mix(0.76, 1.0, edgeVignette);

    float diff = smoothstep(-0.2, 1.0, dot(N, L1));
    float spec = pow(clamp(dot(N, H1), 0.0, 1.0), 16.0);
    float bevelSlope = clamp(dIn / 0.026, 0.0, 1.0);
    float ridge = 1.0 - abs(bevelSlope * 2.0 - 1.0);
    vec3 bronze = mix(vec3(0.32, 0.24, 0.14), vec3(0.78, 0.63, 0.36), diff) + vec3(0.96, 0.85, 0.56) * (ridge * 0.22 + spec * 0.25);
    vec3 col = mix(artCol, bronze, outerBevel);
    col = mix(col, vec3(0.09, 0.07, 0.05), darkRecess * 0.72);
    col = mix(col, vec3(0.92, 0.80, 0.52), innerFillet * 0.75);
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), shapeMask * uAlpha);
    return;
   }

   // BACK FACE: High-ceremony Ultimate Reveal — Cold-Gold Faceted Metallic Bevel + Restrained Voronoi Shattered Glass!
   vec4 vor = voronoiGlass(uv * vec2(4.8, 8.0) + vec2(1.4, 0.9));
   float crackHalo = 1.0 - smoothstep(0.010, 0.048, vor.y);
   float fineCrack = 1.0 - smoothstep(0.002, 0.017, vor.y);
   vec2 facetDir = normalize(vor.zw + vec2(0.0001));
   float facetHash = fract(sin(dot(floor(vor.zw * 14.0), vec2(41.2, 89.7))) * 43758.5);

   // Subtle crystal refraction & prism edge dispersion (keep hero portrait crisp, rich & never overexposed!)
   float faceCalm = smoothstep(0.16, 0.44, length((uv - vec2(0.5, 0.62)) * vec2(0.95, 0.85)));
   float refractAmt = mix(0.0028, 0.014, uShatterPulse) * (0.35 + 0.65 * faceCalm);
   vec2 baseUv = clamp((uv - vec2(0.5, 0.49)) * vec2(0.95, 0.96) + vec2(0.5, 0.49), 0.008, 0.992);
   vec2 refUv = clamp(baseUv + facetDir * refractAmt, 0.008, 0.992);

   // Refined stained-glass prism dispersion strictly along crystal fractures
   #ifdef STAGE_LOW
   vec3 artCol = texture2D(uBackTex, refUv).rgb;
   #else
   float disp = (0.0018 + 0.0046 * uShatterPulse) * (0.25 + 0.75 * crackHalo);
   vec2 dispVec = facetDir * disp;
   float rCh = texture2D(uBackTex, clamp(refUv + dispVec, 0.005, 0.995)).r;
   float gCh = texture2D(uBackTex, refUv).g;
   float bCh = texture2D(uBackTex, clamp(refUv - dispVec, 0.005, 0.995)).b;
   vec3 artCol = vec3(rCh, gCh, bCh);
   #endif
   // Slight depth vignette near the metal frame so stained-glass highlights stay rich & legible
   artCol *= mix(0.82, 0.98, smoothstep(0.025, 0.11, dIn));

   // Subtle per-facet stained-glass tilt catching cool metallic light (restrained so bright portraits never clip white!)
   vec3 facetN = normalize(N + vec3(facetDir.x * 0.24, facetDir.y * 0.24, 0.0));
   float facetSpec = pow(clamp(dot(facetN, H1), 0.0, 1.0), 22.0) * (0.08 + 0.18 * uShatterPulse) * (0.40 + 0.60 * faceCalm);
   float facetSpec2 = pow(clamp(dot(facetN, H2), 0.0, 1.0), 18.0) * 0.07;

   // Diagonal sweeping metallic prism sheen across cut glass facets
   float diag = (uv.x * 0.72 + uv.y * 0.68) - uSheen;
   float sheenBand = exp(-diag * diag * 38.0) * (0.35 + 0.65 * facetHash);

   // Crisp cold-gold + ice-silver Voronoi fracture lines (razor sharp, never foggy white)
   vec3 coldGold = vec3(0.86, 0.78, 0.56);
   vec3 icePrism = vec3(0.76, 0.86, 0.96);
   vec3 prismHighlight = mix(coldGold, icePrism, 0.42 + 0.28 * sin(vor.x * 9.0 + uRotAngle * 2.0));
   float crackWeight = 0.42 + 0.58 * faceCalm;
   artCol += prismHighlight * (facetSpec + facetSpec2 + sheenBand * 0.18);
   // Subtle dark-lead stained-glass shadow hugging one side of each crack makes bright highlights read razor-crisp!
   artCol *= (1.0 - crackHalo * 0.16 * crackWeight);
   artCol = mix(artCol, mix(coldGold, vec3(0.98, 0.97, 0.92), 0.55), fineCrack * (0.26 + 0.50 * uShatterPulse) * crackWeight);
   artCol += icePrism * crackHalo * (0.04 + 0.11 * uShatterPulse) * crackWeight;

   // Cold-Gold Faceted Metallic Bevel Frame (deep bronze-slate shadow + crisp chamfered champagne-gold facets!)
   vec2 aspectP = vec2((uv.x - 0.5) * 0.60, uv.y - 0.5);
   float bevelAngle = atan(aspectP.y, aspectP.x);
   float facetStep = floor((bevelAngle + 3.14159265) / (3.14159265 / 10.0));
   float bevelSlope = clamp(dIn / 0.026, 0.0, 1.0);
   float bevelRidge = 1.0 - abs(bevelSlope * 2.0 - 1.0);
   float chamferCut = step(0.50, bevelSlope);
   vec3 bevelN = normalize(N + vec3(cos(bevelAngle) * (chamferCut - 0.5) * 1.15, sin(bevelAngle) * (chamferCut - 0.5) * 1.15, 0.0));
   float bDiff = smoothstep(-0.25, 1.0, dot(bevelN, L1));
   float bSpec = pow(clamp(dot(bevelN, H1), 0.0, 1.0), 26.0);
   float facetVar = 0.72 + 0.34 * sin(facetStep * 2.3 + uRotAngle * 1.8);

   vec3 cgShadow = vec3(0.22, 0.19, 0.14);
   vec3 cgMid = vec3(0.68, 0.61, 0.43);
   vec3 cgBright = vec3(0.96, 0.93, 0.80);
   vec3 bevelCol = mix(cgShadow, cgMid, clamp(bDiff * facetVar, 0.0, 1.0));
   bevelCol = mix(bevelCol, cgBright, clamp(bSpec * 0.85 + pow(bevelRidge, 2.2) * 0.42 + sheenBand * 0.52, 0.0, 1.0));
   float fresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.4);
   bevelCol += icePrism * fresnel * 0.24;

   vec3 col = mix(artCol, bevelCol, outerBevel);
   // Crisp engraved dark ironwork recess separating metal bezel from stained glass
   col = mix(col, vec3(0.07, 0.09, 0.14), darkRecess * 0.82);
   col = mix(col, cgBright, innerFillet * (0.62 + 0.26 * uShatterPulse));

   gl_FragColor = vec4(clamp(col, 0.0, 1.0), shapeMask * uAlpha);
  }
 `;

 /* Phase 3: Physics-driven 3D tumbling stained-glass & cold-gold shards bursting from ultimate card. */
 const ULT_SHARD_VERT = /* glsl */ `
  attribute float aTint;
  varying float vTint;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  void main() {
   vUv = uv;
   vTint = aTint;
   mat4 transform = modelMatrix * instanceMatrix;
   vec4 wp = transform * vec4(position, 1.0);
   vWorldPos = wp.xyz;
   vNormalW = normalize(mat3(transform) * normal);
   gl_Position = projectionMatrix * viewMatrix * wp;
  }
 `;

 const ULT_SHARD_FRAG = /* glsl */ `
  uniform float uAlpha;
  varying float vTint;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;

  void main() {
   vec3 N = normalize(vNormalW) * (gl_FrontFacing ? 1.0 : -1.0);
   vec3 V = normalize(cameraPosition - vWorldPos);
   vec3 L1 = normalize(vec3(-0.35, 0.58, 0.74));
   vec3 L2 = normalize(vec3(0.62, -0.20, 0.76));
   vec3 H1 = normalize(L1 + V);
   vec3 H2 = normalize(L2 + V);

   float spec1 = pow(clamp(dot(N, H1), 0.0, 1.0), 14.0);
   float spec2 = pow(clamp(dot(N, H2), 0.0, 1.0), 10.0);
   float fres = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 1.8);

   // Distance from triangle/quad rim for crisp cold-gold chamfer outline
   float rim = 1.0 - smoothstep(0.0, 0.16, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));

   vec3 iceGlass = mix(vec3(0.72, 0.82, 0.94), vec3(0.92, 0.85, 0.66), vTint);
   vec3 coldGold = vec3(0.97, 0.92, 0.76);
   vec3 col = mix(iceGlass * 0.68, coldGold, clamp(rim * 0.85 + spec1 * 0.85, 0.0, 1.0));
   col += vec3(0.94, 0.97, 1.0) * (spec2 * 0.55 + fres * 0.42);

   float alpha = clamp((0.36 + 0.48 * rim + 0.42 * spec1 + 0.28 * fres) * uAlpha, 0.0, 0.94);
   gl_FragColor = vec4(clamp(col, 0.0, 1.0), alpha);
  }
 `;

 /* Phase 3: Painterly tapered battle projectile light trail (clock-synced to battle speed & pause). */
 const PROJECTILE_TRAIL_VERT = /* glsl */ `
  attribute vec3 aEnvelope;
  attribute vec3 aCore;
  attribute vec3 aTail;
  varying vec3 vEnvelope, vCore, vTail;
  varying vec2 vUv;
  void main() {
   vUv = uv;
   vEnvelope = aEnvelope;
   vCore = aCore;
   vTail = aTail;
   gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
 `;
 const PROJECTILE_TRAIL_FRAG = /* glsl */ `
  varying vec3 vEnvelope, vCore, vTail;
  varying vec2 vUv;
  void main() {
   // vUv.x runs 0 (origin) -> 1 (target); vUv.y runs 0 -> 1 across ribbon width
   float len = max(0.001, vEnvelope.x - vEnvelope.y);
   float s = (vUv.x - vEnvelope.y) / len;
   if (s < 0.0 || s > 1.04) discard;

   // Pointed spear-like luminous head tapering smoothly down to feathered tail
   float halfW = mix(0.06, 0.46, pow(clamp(s, 0.0, 1.0), 0.72)) * (1.0 - smoothstep(0.86, 1.04, s));
   float dy = abs(vUv.y - 0.5) / max(halfW, 0.001);
   if (dy > 1.0) discard;

   float crossFade = smoothstep(1.0, 0.12, dy);
   float core = smoothstep(0.55, 0.0, dy) * smoothstep(0.25, 0.95, s);
   float alongFade = smoothstep(0.0, 0.32, s) * (1.0 - smoothstep(0.92, 1.04, s));

   vec3 col = mix(vTail, vCore, clamp(core * 0.85 + s * 0.35, 0.0, 1.0));
   float alpha = crossFade * alongFade * vEnvelope.z * (0.62 + 0.38 * core);
   gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
  }
 `;

 global.StageShaders = Object.freeze({
  pageTurn: { vertex: PAGE_TURN_VERT, fragment: PAGE_TURN_FRAG },
  pageShadow: { vertex: PAGE_SHADOW_VERT, fragment: PAGE_SHADOW_FRAG },
  coverLeaf: { vertex: COVER_LEAF_VERT, fragment: COVER_LEAF_FRAG },
  popupCard: { vertex: POPUP_CARD_VERT, fragment: POPUP_CARD_FRAG },
  coolMist: { vertex: COOL_MIST_VERT, fragment: COOL_MIST_FRAG },
  warmDust: { vertex: WARM_DUST_VERT, fragment: WARM_DUST_FRAG },
  waxHalo: { vertex: COOL_MIST_VERT, fragment: WAX_HALO_FRAG },
  waxBurst: { vertex: COOL_MIST_VERT, fragment: WAX_BURST_FRAG },
  loadingSpark: { vertex: COOL_MIST_VERT, fragment: LOADING_SPARK_FRAG },
  ultVignette: { vertex: COOL_MIST_VERT, fragment: ULT_VIGNETTE_FRAG },
  ultCard: { vertex: ULT_CARD_VERT, fragment: ULT_CARD_FRAG },
  ultShard: { vertex: ULT_SHARD_VERT, fragment: ULT_SHARD_FRAG },
  projectileTrail: { vertex: PROJECTILE_TRAIL_VERT, fragment: PROJECTILE_TRAIL_FRAG }
 });
})(window);
