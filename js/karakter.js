// Karakter: Blender'da ışıklandırılmış gövde ve 27 baş karesi derinlikleriyle birleştirilir;
// gözler, saç telleri, örgüler ve kurdele uçları gerçek zamanlı çizilir. Hepsi tek kamerayı ve derinliği paylaşır.
import * as THREE from 'three';
import { alan, Ipler } from './ruzgar.js';
const KAM = [0, 1.05, 1.5], V3 = THREE.Vector3, sin = Math.sin, cos = Math.cos;
const rast = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4711), ara = (a, b) => a + (b - a) * rast(), yum = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const SRGB = `vec3 srgb_(vec3 c){ return mix(12.92*c, 1.055*pow(max(c, 0.), vec3(1./2.4)) - .055, step(.0031308, c)); }`;
const TEPE = `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.); }`;
const ORTAK = `precision highp float; varying vec2 vP; uniform mat4 uVP; uniform int uGec; const vec3 C = vec3(0., 1.05, 1.5);
  vec3 isin(vec2 s, float d){ return C + (vec3(s, 0.) - C)*(1. - d/1.5); }
  vec2 izdusum(vec3 P){ return C.xy + (P.xy - C.xy)*1.5/(1.5 - P.z); }
  float derinlik(sampler2D t, vec2 u){ return texture2D(t, vec2((clamp(u.x, .004, .996) + 1.)/3., clamp(u.y, .004, .996))).r*.44 - .16; }
  float kimlik(sampler2D t, vec2 u){ return floor(texture2D(t, vec2((clamp(u.x, .004, .996) + 2.)/3., u.y)).r*7. + .5); }
  vec3 normal_(sampler2D t, vec2 u){ return texture2D(t, vec2(clamp(u.x, .004, .996)/3., u.y)).rgb; }
  float kod(float i){ return i < 1.5 ? .5 : i < 2.5 ? .6 : i < 3.5 ? .68 : i < 4.5 ? .74 : i < 5.5 ? .82 : i < 6.5 ? .92 : 1.; }
  float zz(float z){ vec4 q = uVP*vec4(0., 0., z, 1.); return clamp(q.z/q.w*.5 + .5, 0., 1.); }`;

export async function karakterKur(r, { hafif, ilerleme }) {
  const KOK = new URL('../kare/', import.meta.url).href, V = await (await fetch(KOK + 'veri.json')).json(), sahne = new THREE.Scene();
  const kam = new THREE.PerspectiveCamera(); kam.position.set(...KAM); kam.updateMatrixWorld(); kam.matrixAutoUpdate = false; kam.near = .4; kam.far = 3;
  const olcek = hafif ? .62 : 1;
  const yukle = async (ad, { yakin, kucult } = {}) => {
    const b = await (await fetch(KOK + ad)).blob(); let bm = await createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    if (kucult && olcek < 1) { const k = await createImageBitmap(bm, { resizeWidth: Math.round(bm.width * olcek), resizeHeight: Math.round(bm.height * olcek), resizeQuality: 'high', premultiplyAlpha: 'none' }); bm.close(); bm = k; }
    const t = new THREE.Texture(bm); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = yakin ? THREE.NearestFilter : THREE.LinearFilter; t.needsUpdate = true; r.initTexture(t); bm.close?.(); return t; };
  let say = 0; const adimla = p => p.then(t => { ilerleme(++say / 10); return t; });
  const ORT = 13, B = Array(27).fill(null), al = async n => { const a = String(n).padStart(2, '0'), [c, d] = await Promise.all([yukle(`b${a}.webp`, { kucult: true }), yukle(`d${a}.webp`)]); B[n] = { c, d }; };
  const [gc, gd, kapali, goz, iris, kure] = await Promise.all([adimla(yukle('govde.webp', { kucult: true })), adimla(yukle('govde-d.webp')), adimla(yukle('kapali.webp')), adimla(yukle('goz.webp')), adimla(yukle('iris.webp')), adimla(yukle('kure.webp')), adimla(al(ORT))]);
  const uVP = { value: new THREE.Matrix4 }, uGec = { value: 0 }, ort = { uVP, uGec };
  const PV = [V.pv[0], V.pv[2], -V.pv[1]], pv = new V3(...PV), nk = ([x, y, z]) => [x, z, -y];

  // ---- işlenmiş katmanlar ----
  const levha = ([x0, x1, z0, z1], m, sira, pay = .03) => { const g = new THREE.PlaneGeometry(x1 - x0 + pay * 2, z1 - z0 + pay * 2); g.translate((x0 + x1) / 2, (z0 + z1) / 2, 0); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = sira; sahne.add(o); return o; };
  const sy = ([x0, x1, z0, z1]) => new THREE.Vector4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0));
  const kar = { transparent: true, depthTest: true, depthWrite: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const gov = new THREE.ShaderMaterial({ ...kar, vertexShader: TEPE, uniforms: { ...ort, tR: { value: gc }, tD: { value: gd }, uS: { value: sy(V.sinir.govde) }, uM: { value: new THREE.Matrix3 }, uE: { value: new THREE.Vector2 }, uT: { value: 0 }, uN: { value: 0 } },
    fragmentShader: ORTAK + `uniform sampler2D tR, tD; uniform vec4 uS; uniform mat3 uM; uniform vec2 uE; uniform float uT, uN;
    void main(){ vec2 s = vP; float z = 0.; float nf = uN*.0016*smoothstep(.45, .62, s.y)*(1. - smoothstep(.66, .76, s.y)); vec2 h = vP - vec2(0., nf);
      // dantel esintiyle dalgalanır
      vec2 m = h - vec2(.005, .705); float r = length(m*vec2(.72, 1.)), w = smoothstep(.050, .125, r)*smoothstep(.17, .13, r)*step(m.y, .055);
      float kn = kimlik(tD, (h - uS.xy)*uS.zw); if(kn == 4. || texture2D(tR, (h - uS.xy)*uS.zw).a < .5){ float a = atan(m.x, -m.y); h += w*(uE*.0045*(.6 + .6*sin(a*7. + uT*5.)) + vec2(sin(a*11. - uT*6.), cos(a*9. + uT*5.2))*.0011*length(uE)); }
      s = h; for(int i = 0; i < 3; i++){ vec3 P = isin(s, derinlik(tD, (s - uS.xy)*uS.zw)); vec3 q = uM*P; z = q.z; s += h - izdusum(q); }
      vec2 u = (s - uS.xy)*uS.zw; if(u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) discard; vec4 c = texture2D(tR, u); if(c.a < .01) discard; gl_FragDepth = zz(z);
      if(uGec == 1){ if(c.a < .3) discard; gl_FragColor = vec4(normal_(tD, u), kod(kimlik(tD, u))); return; }
      gl_FragColor = vec4(c.rgb*c.a, c.a); }` });
  levha(V.sinir.govde, gov, 10);
  const EY = ['goz_L', 'goz_R'].map(k => ({ c: new V3(...nk(V.goz[k])), r: V.goz[k][3] })), dizi = (n, f) => Array.from({ length: n }, f);
  const basM = new THREE.ShaderMaterial({ ...kar, vertexShader: TEPE, uniforms: { ...ort, ...Object.fromEntries([0, 1, 2, 3].flatMap(i => [['tC' + i, { value: null }], ['tD' + i, { value: null }]])), tK: { value: kapali }, tG: { value: goz }, tI: { value: iris }, uS: { value: sy(V.sinir.bas) }, uPV: { value: pv }, uM: { value: dizi(4, () => new THREE.Matrix3) }, uW: { value: [1, 0, 0, 0] }, uYr: { value: dizi(4, () => new THREE.Vector4) }, uYa: { value: dizi(4, () => new THREE.Vector4) }, uKap: { value: 0 }, uGz: { value: [new V3, new V3] }, uGr: { value: [EY[0].r, EY[1].r] }, uBk: { value: [new V3(0, 0, 1), new V3(0, 0, 1)] }, uBeb: { value: 1 }, uMak: { value: 0 } },
    fragmentShader: ORTAK + `uniform sampler2D tC0, tC1, tC2, tC3, tD0, tD1, tD2, tD3, tK, tG, tI; uniform vec4 uS, uYr[4], uYa[4]; uniform vec3 uPV, uGz[2], uBk[2]; uniform mat3 uM[4]; uniform float uW[4], uKap, uGr[2], uBeb;
    vec4 top_ = vec4(0.); vec3 nT = vec3(0.); float zT = 0., wT = 0., kT = 0.; vec2 gM = vec2(0.);
    void kare(sampler2D c, sampler2D d, mat3 M, float w, vec4 yr, vec4 ya){ if(w < .004) return; vec2 s = vP; float z = 0.;
      for(int i = 0; i < 5; i++){ vec3 P = isin(s, derinlik(d, (s - uS.xy)*uS.zw)); vec3 q = uPV + M*(P - uPV); z = q.z; s += vP - izdusum(q); }
      vec2 u = (s - uS.xy)*uS.zw; if(u.x < .002 || u.x > .998 || u.y < .002 || u.y > .998){ wT += w; return; }
      vec4 k = texture2D(c, u); vec2 y = (u - yr.xy)/yr.zw; vec2 g = vec2(0.);
      if(all(greaterThan(y, vec2(0.))) && all(lessThan(y, vec2(1.)))){ vec2 v = ya.xy + y*ya.zw; g = texture2D(tG, v).rg; vec2 e = smoothstep(vec2(0.), vec2(.06, .14), y)*smoothstep(vec2(0.), vec2(.06, .14), 1. - y); float o = e.x*e.y*uKap; k.rgb = mix(k.rgb, texture2D(tK, v).rgb, o); g *= 1. - o; }
      k.rgb *= k.a; top_ += k*w; gM += g*w; wT += w; zT += z*w; if(w > kT){ kT = w; nT = vec3(kimlik(d, u), 0., 0.); if(uGec == 1) nT.yz = vec2(0.); } if(uGec == 1) nrm = w >= kT ? normal_(d, u) : nrm; }
    void main(){ KARELER if(top_.a < .01) discard; vec4 c = top_/wT; gl_FragDepth = zz(zT/wT); vec3 rgb = c.rgb/max(c.a, 1e-3);
      for(int i = 0; i < 2; i++){ float m = i == 0 ? gM.x : gM.y; if(m < .01) continue; vec3 o = C - uGz[i], y = normalize(vec3(vP, 0.) - C); float b = dot(o, y), q = dot(o, o) - uGr[i]*uGr[i]*1.03, D = b*b - q; vec3 n = normalize(o + y*(-b - sqrt(max(D, 0.))));
        vec3 g = uBk[i], X = normalize(cross(vec3(0., 1., 0.), g)), Y = cross(g, X); float th = acos(clamp(dot(n, g), -1., 1.)); vec2 dr = vec2(dot(n, X), dot(n, Y)); dr /= max(length(dr), 1e-4);
        float bb = th < .20*uBeb ? th/uBeb : .20 + (th - .20*uBeb)*(.36/(.56 - .20*uBeb)); vec3 ir = texture2D(tI, .5 + dr*min(bb, .69)/1.4).rgb; float a = 1. - smoothstep(.54, .60, th);
        float is = clamp(dot(rgb, vec3(.333))*1.28, 0., 1.35); vec3 ic = ir*(is*.95 + .12) + ir*ir*.35*smoothstep(.2, .5, th)*is; 
        vec3 h1 = normalize(vec3(-.17, .27, .95)), h2 = normalize(vec3(.20, -.10, .97)); float p1 = 1. - smoothstep(.075, .115, length((n - h1).xy*vec2(1., .8))), p2 = 1. - smoothstep(.02, .06, length((n - h2).xy));
        rgb = mix(rgb, ic, a*m); rgb += (p1*.92 + p2*.4)*m*smoothstep(.12, .5, is); }
      if(uGec == 1){ if(c.a < .5) discard; gl_FragColor = vec4(nrm, kod(nT.x)); return; }
      gl_FragColor = vec4(rgb*c.a, c.a); }`.replace('KARELER', [0, 1, 2, 3].map(i => `kare(tC${i}, tD${i}, uM[${i}], uW[${i}], uYr[${i}], uYa[${i}]);`).join(' ')).replace('vec4 top_', 'vec3 nrm = vec3(.5, .5, 1.); vec4 top_') });
  levha(V.sinir.bas, basM, 11, .05);

  // ---- ışık küresiyle boyanan gerçek zamanlı parçalar ----
  const KURE = `uniform sampler2D tKure; vec3 lin2(vec3 k){ return k*k*2.5; }
    vec3 boya(vec3 n, vec3 al, float o){ vec2 u = n.xy*.47 + .5; u.x = clamp(u.x, .01, .99); vec3 b = lin2(texture2D(tKure, vec2((u.x + o)/4., u.y)).rgb), s = lin2(texture2D(tKure, vec2((u.x + o + 1.)/4., u.y)).rgb); return s + al*max(b - s, 0.)/.8; }`;
  const tK = { value: kure };
  // örgü: loblu küreler ve boğum halkaları
  const OR = ['-1', '1'].map(k => V.orgu[k]), nB = OR[0].M.length, din = new Float32Array(2 * (nB + 1) * 3);
  OR.forEach((o, i) => [o.top, ...o.M].forEach((p, j) => din.set(nk(p), (i * (nB + 1) + j) * 3)));
  const J = f => Float32Array.from({ length: nB + 1 }, (_, j) => f(j));
  const orgu = new Ipler(2, nB + 1, din, { sert: J(j => j < 2 ? 160 : 95 / (1 + j * .28)), hafif: J(j => .35 + .28 * j), sonum: 2.6, bagli: J(j => Math.exp(-Math.max(0, j - 1) * .55)), derin: .003, uzama: 4, ilk: 3 });
  const kureG = (() => { const A = hafif ? 24 : 40, N = hafif ? 48 : 80, P = [], I = []; for (let i = 0; i < A; i++) for (let j = 0; j < N; j++) P.push(i / (A - 1), j / N, 0); for (let i = 0; i < A - 1; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N; I.push(a, a + N, b, b, a + N, b + N); } const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; })();
  const nT_ = nB * 3, orn = (g, n, ads) => { ads.forEach(([ad, b]) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * b), b); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(ad, a); }); g.instanceCount = n; return g; };
  orn(kureG, 2 * nB, [['iP', 4], ['iA', 4], ['iU', 3], ['iR0', 3], ['iR1', 3]]);
  const opak = { transparent: false, depthTest: true, depthWrite: true, side: THREE.DoubleSide };
  const kureM = new THREE.ShaderMaterial({ ...opak, uniforms: { ...ort, tKure: tK }, vertexShader: `attribute vec4 iP, iA; attribute vec3 iU, iR0, iR1; varying vec3 vN, vC; varying float vS;
    vec3 yer(float a, float b, vec3 e, vec3 x, vec3 y){ float t = a*3.14159265, f = b*6.2831853, l = pow(abs(sin(f*4. + iA.w)), .45), s = sin(t), rr = iP.w*(1. - .075*(1. - l)*(1. - .55*s*s*s)), q = pow(max(s, 0.), .86)*rr; return -e*cos(t)*iP.w*.985 + x*q*cos(f) + y*q*sin(f); }
    void main(){ vec3 e = iA.xyz, x = iU, y = cross(e, x); float a = position.x, b = position.y; vec3 P = yer(a, b, e, x, y); float A = clamp(a, .012, .988); vec3 da = yer(A + .008, b, e, x, y) - yer(A - .008, b, e, x, y), db = yer(A, b + .004, e, x, y) - yer(A, b - .004, e, x, y); vec3 n = normalize(cross(db, da)); vN = dot(n, P) < 0. ? -n : n;
      float g = smoothstep(.18, .88, (1. - cos(a*3.14159265))*.5); vC = mix(iR0, iR1, g); vS = mix(.55, 1., smoothstep(0., .5, sin(a*3.14159265))); gl_Position = projectionMatrix*viewMatrix*vec4(iP.xyz + P, 1.); }`,
    fragmentShader: `precision highp float; varying vec3 vN, vC; varying float vS; uniform int uGec; ${SRGB}${KURE} void main(){ vec3 n = normalize(vN); if(uGec == 1){ gl_FragColor = vec4(n*.5 + .5, .92); return; } gl_FragColor = vec4(srgb_(boya(n, vC, 0.)*vS + vC*.05), 1.); }` });
  const halkaG = orn(new THREE.InstancedBufferGeometry().copy(new THREE.TorusGeometry(1, .22, 12, 48)), 2 * nT_, [['iP', 4], ['iA', 4], ['iU', 3], ['iR0', 3]]);
  const halkaM = new THREE.ShaderMaterial({ ...opak, uniforms: { ...ort, tKure: tK }, vertexShader: `attribute vec4 iP, iA; attribute vec3 iU, iR0; varying vec3 vN, vC; void main(){ vec3 e = iA.xyz, x = iU, y = cross(e, x); vec3 p = position; vN = x*normal.x + y*normal.y + e*normal.z; vC = iR0; gl_Position = projectionMatrix*viewMatrix*vec4(iP.xyz + (x*p.x + y*p.y + e*p.z)*iP.w, 1.); }`, fragmentShader: kureM.fragmentShader.replace('varying float vS;', 'const float vS = .92;') });
  for (const [g, m] of [[kureG, kureM], [halkaG, halkaM]]) { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 2; sahne.add(o); }
  OR.forEach((o, i) => o.M.forEach((_, j) => { const k = i * nB + j; kureG.attributes.iR0.setXYZ(k, ...o.renk[j][0]); kureG.attributes.iR1.setXYZ(k, ...o.renk[j][1]); for (let h = 0; h < 3; h++) halkaG.attributes.iR0.setXYZ(k * 3 + h, ...o.renk[j][0].map(v => v * .85)); }));
  const _a = new V3, _b = new V3, _e = new V3, _x = new V3, _c = new V3;
  function orguYaz() { const p = orgu.p, L = kureG.attributes, H = halkaG.attributes;
    for (let i = 0; i < 2; i++) for (let j = 1; j <= nB; j++) { const q = (i * (nB + 1) + j) * 3, k = i * nB + j - 1, R = OR[i].r; _a.fromArray(p, q); _b.fromArray(p, q - 3); _e.subVectors(_a, _b).normalize(); const eB = _e.clone(); if (j < nB) { _c.fromArray(p, q + 3).sub(_b); eB.copy(_c).normalize(); }
      _x.crossVectors(eB, _c.set(0, 0, -1)).normalize(); L.iP.setXYZW(k, _a.x, _a.y, _a.z, R[j - 1]); L.iA.setXYZW(k, eB.x, eB.y, eB.z, j - 1); L.iU.setXYZ(k, _x.x, _x.y, _x.z);
      _x.crossVectors(_e, _c.set(0, 0, -1)).normalize(); const u = _a.distanceTo(_b), m = j === 1 ? u - R[0] * 1.02 : (R[j - 2] * .93 + u - R[j - 1] * .93) / 2;
      for (let h = -1; h < 2; h++) { const n = k * 3 + h + 1, s = m + h * .0046; H.iP.setXYZW(n, _b.x + _e.x * s, _b.y + _e.y * s, _b.z + _e.z * s, R[j - 1] * (h ? .44 : .48)); H.iA.setXYZW(n, _e.x, _e.y, _e.z, 0); H.iU.setXYZ(n, _x.x, _x.y, _x.z); } }
    for (const a of [L.iP, L.iA, L.iU, H.iP, H.iA, H.iU]) a.needsUpdate = true; }

  // kurdele uçları
  const nK = 12, FY = nk(V.fiyonk), fb = V.fiyonk[3], kd = new Float32Array(2 * nK * 3), KL = 2.15 * fb;
  for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; for (let j = 0; j < nK; j++) { const k = j / (nK - 1); kd.set([FY[0] + s * fb * (.05 + .74 * k ** .95), FY[1] - KL * k, FY[2] + .07 * fb + .62 * fb * k ** .7 + .05 * fb * sin(k * 6 + s)], (i * nK + j) * 3); } }
  const JK = f => Float32Array.from({ length: nK }, (_, j) => f(j / (nK - 1)));
  const kurdele = new Ipler(2, nK, kd, { sert: JK(t => 190 - 165 * t ** .7), hafif: JK(t => .4 + 3.4 * t), sonum: 3, bagli: JK(() => 0), derin: .002 });
  const EN = 7, kG = new THREE.BufferGeometry(), kP = new Float32Array(2 * nK * EN * 3), kI = []; for (let i = 0; i < 2; i++) for (let j = 0; j < nK - 1; j++) for (let e = 0; e < EN - 1; e++) { const a = (i * nK + j) * EN + e; kI.push(a, a + EN, a + 1, a + 1, a + EN, a + EN + 1); }
  kG.setAttribute('position', new THREE.BufferAttribute(kP, 3).setUsage(THREE.DynamicDrawUsage)); kG.setIndex(kI);
  const kurM = new THREE.ShaderMaterial({ ...opak, uniforms: { ...ort, tKure: tK }, vertexShader: `attribute vec3 normal_; varying vec3 vN; void main(){ vN = normal; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.); }`.replace('attribute vec3 normal_; ', ''), fragmentShader: `precision highp float; varying vec3 vN; uniform int uGec; ${SRGB}${KURE} void main(){ vec3 n = normalize(vN); if(n.z < 0.) n = -n; if(uGec == 1){ gl_FragColor = vec4(n*.5 + .5, .6); return; } gl_FragColor = vec4(srgb_(boya(n, vec3(.80, .56, .57), 2.)), 1.); }` });
  { const o = new THREE.Mesh(kG, kurM); o.frustumCulled = false; o.renderOrder = 3; sahne.add(o); }
  function kurdeleYaz() { const p = kurdele.p;
    for (let i = 0; i < 2; i++) for (let j = 0; j < nK; j++) { const q = (i * nK + j) * 3, k = j / (nK - 1), s = i ? 1 : -1; _a.fromArray(p, Math.min(j + 1, nK - 1) * 3 + i * nK * 3).sub(_b.fromArray(p, Math.max(j - 1, 0) * 3 + i * nK * 3)).normalize(); const tw = (p[q] - kurdele.hd[q]) * 26 * k + .35 * s * k; _x.set(cos(tw), 0, sin(tw)); _x.addScaledVector(_a, -_x.dot(_a)).normalize(); _c.crossVectors(_x, _a); const w = fb * (.13 + .13 * k);
      for (let e = 0; e < EN; e++) { const v = e / (EN - 1) * 2 - 1, kv = (.06 * (1 - v * v) + .035 * cos(v * 5 + k * 7 + s)) * fb * (1.2 - k), uc = j === nK - 1 ? .26 * fb * Math.abs(v) : 0, o = ((i * nK + j) * EN + e) * 3; for (let c = 0; c < 3; c++) kP[o + c] = p[q + c] + _x.getComponent(c) * v * w - _c.getComponent(c) * kv + _a.getComponent(c) * (uc - (j === nK - 1 ? .20 * fb : 0)); } }
    kG.attributes.position.needsUpdate = true; kG.computeVertexNormals(); }

  // ---- saç ----
  const nS = 15, KS = [];
  const ekle = (kok, yol, o) => { const p = []; for (let j = 0; j < nS; j++) p.push(yol(j / (nS - 1), kok)); KS.push({ p, ...o }); };
  // arka saç: ensenin üstünden omuzların arkasına
  for (let i = 0; i < 118; i++) { const a = (i / 117 * 2 - 1) * 1.72 + ara(-.03, .03), kat = rast(), x = .076 * sin(a), z = -.030 - .062 * Math.max(0, cos(a)) - .012 * kat, y = .868 - .050 * kat - .03 * Math.abs(sin(a)), L = ara(.27, .40) * (1 - .12 * Math.abs(sin(a))), fz = ara(0, 6.28), da = ara(.55, 1.15);
    ekle([x, y, z], t => [x * (1 + da * 1.05 * t ** .8) + .010 * sin(t * 8 + fz) * t, y - L * t + .012 * sin(t * 3.14), z - .05 * sin(Math.min(1, t * 1.6) * 1.57) + .012 * sin(t * 7 + fz) * t], { ton: rast(), kal: 1, yay: .020, golge: 1 }); }
  // yüzün iki yanındaki ince perçemler
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const g = i / 6, x = s * (.0715 + .004 * g), y = .905 - .028 * g, z = .046 - .024 * g, L = ara(.16, .23), fz = ara(-.3, .3);
    ekle([x, y, z], t => [x + s * (.020 * sin(t * 2.4 + fz) + .012 * t * t), y - L * t, z + .030 * sin(t * 1.9) + .010 * t], { ton: ara(.4, 1), kal: .72, yay: .0042, golge: 0 }); }
  // tepede kaçan teller
  for (let i = 0; i < 16; i++) { const a = ara(0, 6.28), e = ara(.25, 1.2), n = [cos(a) * cos(e), sin(e), sin(a) * cos(e)], k = [.005 + n[0] * .074, .862 + n[1] * .078, -.030 + n[2] * .085], L = ara(.014, .036), s = Math.sign(n[0]) || 1;
    ekle(k, t => [k[0] + L * t * (n[0] * .7 + s * .4), k[1] + L * (n[1] * .55 * t - .62 * t * t), k[2] + L * t * (n[2] * .5 - .35)], { ton: ara(.5, .9), kal: .5, yay: .012, golge: 0, tepe: 1 }); }
  const nG = KS.length, sd = new Float32Array(nG * nS * 3); KS.forEach((k, i) => k.p.forEach((p, j) => sd.set(p, (i * nS + j) * 3)));
  const JS = f => Float32Array.from({ length: nS }, (_, j) => f(j / (nS - 1)));
  const sac = new Ipler(nG, nS, sd, { sert: JS(t => 260 * (1 - t) ** 3 + 13), hafif: JS(t => .3 + 4.2 * t ** 1.2), sonum: 4.2, bagli: JS(t => 1 - .75 * yum(t, .15, .8)), derin: .02, uzama: 3, on: .016, ks: KS.map(k => k.golge ? 1.1 : k.tepe ? 1.4 : 2.6), dik: .06 });
  const sT = new THREE.DataTexture(new Float32Array(nS * nG * 4), nS, nG, THREE.RGBAFormat, THREE.FloatType); sT.minFilter = sT.magFilter = THREE.NearestFilter;
  const SEG = hafif ? 22 : 34, tG = new THREE.InstancedBufferGeometry(); { const P = [], I = []; for (let i = 0; i <= SEG; i++) P.push(i / SEG, -1, 0, i / SEG, 1, 0); for (let i = 0; i < SEG; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); tG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tG.setIndex(I);
    const A = [], Bb = []; KS.forEach((k, g) => { const n = k.golge ? (hafif ? 26 : 58) : k.kal > .6 ? (hafif ? 16 : 30) : 3; for (let q = 0; q < n; q++) { const kaba = k.golge && q < n * .22; const a = ara(0, 6.28), y = Math.sqrt(rast()) * k.yay; A.push(g, cos(a) * y, sin(a) * y, rast()); Bb.push(kaba ? ara(.0016, .0026) : ara(.00038, .00072) * k.kal * (hafif ? 1.7 : 1), k.ton * .6 + rast() * .4, kaba ? ara(.62, .8) : ara(.72, 1), k.golge ? (kaba ? .52 : 1) : k.tepe ? 3 : 2); } });
    tG.setAttribute('iG', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); tG.setAttribute('iH', new THREE.InstancedBufferAttribute(new Float32Array(Bb), 4)); tG.instanceCount = A.length / 4; }
  const sacM = new THREE.ShaderMaterial({ ...opak, alphaToCoverage: true, uniforms: { ...ort, tS: { value: sT }, uBoyut: { value: new THREE.Vector2(nS, nG) }, uPx: { value: .0004 }, uT: { value: 0 } }, vertexShader: `precision highp float; attribute vec4 iG, iH; uniform sampler2D tS; uniform vec2 uBoyut; uniform float uPx, uT; varying vec3 vT, vPs; varying vec4 vH; varying float vA, vY;
    vec3 al(float j){ return texelFetch(tS, ivec2(int(clamp(j, 0., uBoyut.x - 1.)), int(iG.x)), 0).xyz; }
    vec3 egri(float t){ float x = t*(uBoyut.x - 1.), i = floor(x), f = x - i; vec3 a = al(i - 1.), b = al(i), c = al(i + 1.), d = al(i + 2.); return .5*((2.*b) + (c - a)*f + (2.*a - 5.*b + 4.*c - d)*f*f + (3.*b - a - 3.*c + d)*f*f*f); }
    void main(){ float u = position.x, t = min(u*iH.z, .999); vec3 p = egri(t), q = egri(min(t + .02, 1.)); vec3 T = normalize(q - p + 1e-6); float ac = iH.w > 1.5 ? smoothstep(0., .5, t) : .25 + .75*smoothstep(0., .45, t); 
      vec3 of = vec3(iG.y, 0., iG.z)*ac*(1. - .45*smoothstep(.55, 1., t)); float dl = sin(t*9. + iG.w*40.)*.0022*t; p += of + vec3(dl, 0., dl*.6);
      vec3 bak = normalize(vec3(0., 1.05, 1.5) - p), yn = normalize(cross(T, bak)); float g = iH.x*(1. - .82*u*u)*(iH.w > 1.5 ? smoothstep(0., .06, u)*.6 + .4 : 1.); float gg = max(g, uPx*.55); vA = clamp(g/gg, .15, 1.); p += yn*position.y*gg;
      vT = T; vPs = p; vH = vec4(iH.y, t, iH.w, iG.w); vY = position.y; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }`,
    fragmentShader: `precision highp float; varying vec3 vT, vPs; varying vec4 vH; varying float vA, vY; uniform int uGec; ${SRGB}
    float kk(vec3 T, vec3 H, float us){ float d = dot(T, H); return pow(max(1. - d*d, 0.), us*.5); }
    void main(){ vec3 T = normalize(vT), E = normalize(vec3(0., 1.05, 1.5) - vPs); if(uGec == 1){ gl_FragColor = vec4(normalize(cross(T, normalize(cross(E, T))))*vec3(1.)*.5 + .5, .82); return; }
      float ton = vH.x, t = vH.y; vec3 kok = mix(vec3(.36, .135, .026), vec3(.74, .42, .115), ton); vec3 pem = vec3(.80, .014, .24), mor = vec3(.24, .05, .62); vec3 al = mix(kok, pem, smoothstep(.42 + .16*vH.w, .70 + .16*vH.w, t)); al = mix(al, mor, smoothstep(.72, .98, t + .10*(vH.w - .5))); if(vH.z > 2.5) al = kok*.8;
      vec3 L1 = normalize(vec3(-.35, .62, .75)), L2 = normalize(vec3(-.85, .15, -.45)), L3 = normalize(vec3(.85, .15, -.45)); float s1 = sqrt(max(1. - pow(dot(T, L1), 2.), 0.)), s2 = sqrt(max(1. - pow(dot(T, L2), 2.), 0.)), s3 = sqrt(max(1. - pow(dot(T, L3), 2.), 0.));
      float ark = vH.z < 1.5 ? mix(.30, 1., smoothstep(.035, .125, abs(vPs.x - .005)))*mix(.62, 1., smoothstep(.0, .3, t)) : 1.; if(vH.z < .9) ark *= .55;
      vec3 c = al*(.16 + .95*s1*s1); c += al*vec3(.62, .60, .60)*s2*.30*smoothstep(.03, -.14, vPs.x) + al*vec3(.95, .22, .60)*s3*.65*smoothstep(-.02, .14, vPs.x);
      vec3 N1 = normalize(T + vec3(0., .0, .0)); c += vec3(1., .93, .84)*.26*kk(N1, normalize(L1 + E), 90.) + al*.55*kk(normalize(T + .12*E), normalize(L1 + E), 22.);
      c += vec3(.35, .75, .72)*.10*kk(T, normalize(L2 + E), 40.)*smoothstep(.02, -.12, vPs.x) + vec3(1., .25, .65)*.22*kk(T, normalize(L3 + E), 40.)*smoothstep(-.02, .12, vPs.x);
      float al_ = sqrt(vA); gl_FragColor = vec4(srgb_(c*ark)*al_, al_); }` });
  { const o = new THREE.Mesh(tG, sacM); o.frustumCulled = false; o.renderOrder = 1; sahne.add(o); }
  function sacYaz() { const d = sT.image.data, p = sac.p; for (let i = 0, n = nG * nS; i < n; i++) { d[i * 4] = p[i * 3]; d[i * 4 + 1] = p[i * 3 + 1]; d[i * 4 + 2] = p[i * 3 + 2]; } sT.needsUpdate = true; }

  // ---- duruş ----
  const K = { yaw: 0, egim: 0, vy: 0, ve: 0, gx: 0, gy: 0, kap: 0, kirp: 1.6, R: new THREE.Matrix3, RG: new THREE.Matrix3, beb: 1, zaman: 0 }, m4 = new THREE.Matrix4, eul = new THREE.Euler, M_ = (y, e) => new THREE.Matrix3().setFromMatrix4(m4.makeRotationFromEuler(eul.set(e * Math.PI / 180, y * Math.PI / 180, 0, 'YXZ')));
  // Blender'da önce eğim sonra yön uygulanır (XYZ); three'de karşılığı YXZ
  const RK = V.egim.flatMap(e => V.yaw.map(y => M_(y, e))); const gzO = EY.map(e => e.c.clone().sub(pv));
  const dolu = (iy, ie) => B[ie * 9 + iy];
  function durus(dt, hedef) { // hedef: {x,y} düzlemde bakılan nokta, bas: başın payı
    K.zaman += dt; const ux = hedef.x - .005, uy = hedef.y - .855; const hy = Math.max(-38, Math.min(38, Math.atan2(ux, .30) * 57.3 * .62)) * hedef.bas, he = Math.max(-15, Math.min(15, -Math.atan2(uy, .42) * 57.3 * .42)) * hedef.bas;
    K.vy += ((hy - K.yaw) * 42 - K.vy * 11) * dt; K.yaw += K.vy * dt; K.ve += ((he - K.egim) * 42 - K.ve * 11) * dt; K.egim += K.ve * dt; const nx = K.yaw + .8 * sin(K.zaman * .6), ne = K.egim + .5 * sin(K.zaman * .83 + 1);
    K.R.copy(M_(nx, ne)); K.RG.copy(M_(nx * .055, 0)); gov.uniforms.uM.value.copy(K.RG); gov.uniforms.uE.value.set(alan.ex, alan.ey); gov.uniforms.uT.value = K.zaman; gov.uniforms.uN.value = sin(K.zaman * 1.4);
    // kareler: en yakın dört, keskinleştirilmiş ağırlık
    const u = basM.uniforms, fy = Math.max(0, Math.min(8, (nx + 36) / 9)), fe = Math.max(0, Math.min(2, (ne + 12) / 12)), iy = Math.min(7, Math.floor(fy)), ie = Math.min(1, Math.floor(fe)), wy = yum(fy - iy, .28, .72), we = yum(fe - ie, .3, .7), L = [[iy, ie, (1 - wy) * (1 - we)], [iy + 1, ie, wy * (1 - we)], [iy, ie + 1, (1 - wy) * we], [iy + 1, ie + 1, wy * we]]; let tp = 0;
    L.forEach((l, i) => { const k = dolu(l[0], l[1]); if (!k) l[2] = 0; tp += l[2]; }); if (tp < .01) { let en = ORT, ed = 1e9; for (let n = 0; n < 27; n++) if (B[n]) { const d = Math.hypot(V.yaw[n % 9] - nx, V.egim[Math.floor(n / 9)] - ne); if (d < ed) { ed = d; en = n; } } L[0] = [en % 9, Math.floor(en / 9), 1]; tp = 1; L[1][2] = L[2][2] = L[3][2] = 0; }
    L.forEach(([a, b, w], i) => { const n = b * 9 + a, k = B[n] || B[ORT]; u['tC' + i].value = k.c; u['tD' + i].value = k.d; u.uW.value[i] = w / tp; u.uM.value[i].copy(RK[n]).transpose().premultiply(K.R); u.uYr.value[i].fromArray(V.goz2[n]); u.uYa.value[i].fromArray(V.goz2[n], 4); });
    // gözler baştan önce varır
    const q = 1 - Math.exp(-dt * 16); K.gx += (hedef.x - K.gx) * q; K.gy += (hedef.y - K.gy) * q; const on = _x.set(0, 0, 1).applyMatrix3(K.R).clone();
    EY.forEach((_, i) => { const c = u.uGz.value[i].copy(gzO[i]).applyMatrix3(K.R).add(pv), g = u.uBk.value[i].set(K.gx * 1.45, .86 + (K.gy - .86) * 1.45, .78).sub(c).normalize(); const ac = Math.acos(Math.min(1, g.dot(on))), mx = .46; if (ac > mx) g.lerp(on, 1 - mx / ac).normalize(); });
    K.kirp -= dt; if (K.kirp < -.18) K.kirp = 2 + rast() * 3.6; const kr = K.kirp < 0 ? Math.min(1, Math.sin(-K.kirp / .18 * Math.PI) * 1.5) : 0, uf = Math.min(1, Math.max(0, alan.uf.g - 5) / 4); u.uKap.value = Math.max(kr, uf); u.uBeb.value = 1.28 + .16 * sin(K.zaman * .9) + Math.min(.5, Math.hypot(alan.vx, alan.vy) * .12);
    const e = K.R.elements, S = [e[0], e[3], e[6], e[1], e[4], e[7], e[2], e[5], e[8]]; for (const k of [orgu, kurdele, sac]) k.hedef(S, PV); }
  let kalan = 0; const ADIM = 1 / 90;
  function guncelle(dt, hedef) { alan.guncelle(dt, .005, .84); durus(dt, hedef); kalan = Math.min(kalan + dt, .05); while (kalan >= ADIM) { sac.adim(ADIM); orgu.adim(ADIM); kurdele.adim(ADIM); kalan -= ADIM; } sacM.uniforms.uT.value = K.zaman; sacYaz(); orguYaz(); kurdeleYaz(); }
  // görünen pencere: düzlemde merkez ve yükseklik (metre)
  function gor(cx, cy, h, en, px) { const n = kam.near / 1.5, w = h * en; kam.projectionMatrix.makePerspective((cx - w / 2) * n, (cx + w / 2) * n, (cy + h / 2 - KAM[1]) * n, (cy - h / 2 - KAM[1]) * n, kam.near, kam.far); kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert(); uVP.value.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse); sacM.uniforms.uPx.value = h / px; }
  const kalanlar = (async () => { const s = [...Array(27).keys()].filter(n => n !== ORT).sort((a, b) => { const d = n => Math.abs(n % 9 - 4) + Math.abs(Math.floor(n / 9) - 1) * 1.6; return d(a) - d(b); }); for (let i = 0; i < s.length; i += 3) await Promise.all(s.slice(i, i + 3).map(n => al(n).catch(() => {}))); })();
  const bilgi = v => { uGec.value = v ? 1 : 0; for (const m of [gov, basM]) m.blending = v ? THREE.NoBlending : THREE.CustomBlending; };
  return { bilgi, sahne, kam, guncelle, gor, uGec, K, PV: pv, kalanlar, sac, orgu, kurdele, basaGore: v => v.sub(pv).applyMatrix3(K.R).add(pv) };
}
