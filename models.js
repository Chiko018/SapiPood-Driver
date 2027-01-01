// Helm, jaket, tas, rintangan, dan bangunan yang dibuat lewat kode. Kendaraan TIDAK dibuat di sini, lihat pemuat.js.
// Kerangka lokal kendaraan: +x = depan, +z = kanan, y = atas, satuan meter.
const T = THREE;
const V3 = (x, y, z) => new T.Vector3(x, y, z);
const matCache = {};
function mat(c, rough = .6, metal = 0, extra = {}) {
  const k = c + rough + metal + JSON.stringify(extra);
  return matCache[k] ||= new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, ...extra });
}
const RUBBER = mat('#17171a', .9), BLACK = mat('#1d1e22', .55), STEEL = mat('#80848c', .4, .8);
const GLASS = mat('#141c26', .06, .3, { envMapIntensity: 1.8 });

// Permukaan halus dari deretan penampang: [posisi, tengahA, setengahA, setengahB]
function loft(st, axis = 'x', p = 2.6, seg = 20) {
  const pos = [], idx = [];
  st.forEach(s => {
    for (let i = 0; i < seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), d = Math.sin(a);
      const u = Math.sign(d) * Math.abs(d) ** (2 / p) * s[2] + s[1], w = Math.sign(c) * Math.abs(c) ** (2 / p) * s[3];
      axis === 'x' ? pos.push(s[0], u, w) : pos.push(u, s[0], w);
    }
  });
  const n = st.length, flip = axis !== 'x';
  const q = (a, b, c) => flip ? idx.push(a, b, c) : idx.push(a, c, b);
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg, c = a + seg, d = b + seg; q(a, b, c); q(b, d, c); }
  [0, n - 1].forEach(j => { const s = st[j], m = pos.length / 3; axis === 'x' ? pos.push(s[0], s[1], 0) : pos.push(s[1], s[0], 0);
    for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; j ? q(a, b, m) : q(b, a, m); } });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
function tube(a, b, r, m, r2 = r) {
  const d = V3(...b).sub(V3(...a)), h = new T.Mesh(new T.CylinderGeometry(r2, r, d.length(), 12), m);
  h.position.copy(V3(...a)).addScaledVector(d, .5); h.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return h;
}
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const b = new T.Mesh(new T.SphereGeometry(r, 20, 14), m); b.position.set(x, y, z); b.scale.set(sx, sy, sz); return b; };
const M = (g, m) => new T.Mesh(g, m);

// Gabungkan semua mesh per material supaya ringan di HP
function merge(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), out = new T.Group();
  root.traverse(o => { if (!o.isMesh) return; let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(inv.clone().multiply(o.matrixWorld)); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(g); });
  by.forEach((gs, m) => { const g = new T.BufferGeometry();
    for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      const a = new Float32Array(gs.reduce((s, q) => s + q.attributes.position.count * n, 0)); let o = 0;
      gs.forEach(q => { if (q.attributes[k]) a.set(q.attributes[k].array, o); o += q.attributes.position.count * n; });
      g.setAttribute(k, new T.BufferAttribute(a, n)); }
    const me = new T.Mesh(g, m); me.castShadow = true; out.add(me); });
  return out;
}

// ---------- kanvas dan tekstur
function canv(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function tex(w, h, fn, rep) { const t = new T.CanvasTexture(canv(w, h, fn)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; } return t; }
const FONT = '"Baloo 2","Trebuchet MS",sans-serif';
function fitText(g, s, x, y, w, size, weight = 800) { do { g.font = `${weight} ${size}px ${FONT}`; size -= 2; } while (g.measureText(s).width > w && size > 10); g.fillText(s, x, y); }
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }


// Logo sapi di tas
function cowLogo(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.translate(-500, -440); g.lineJoin = g.lineCap = 'round';
  const K = '#4a2117', p = (d, f, st, lw) => { const q = new Path2D(d); if (f) { g.fillStyle = f; g.fill(q); } if (st) { g.strokeStyle = st; g.lineWidth = lw; g.stroke(q); } };
  g.save(); g.translate(352, 235); g.rotate(-.42); p('M-15 130V20Q-50 8-50-32V-112Q-50-125-38-125T-26-112V-45H-12V-112Q-12-125 0-125T12-112V-45H26V-112Q26-125 38-125T50-112V-32Q50 8 15 20V130Z', K); g.restore();
  g.save(); g.translate(648, 235); g.rotate(.42); g.fillStyle = K; g.beginPath(); g.ellipse(0, -58, 50, 68, 0, 0, 7); g.fill(); g.fillRect(-15, -10, 30, 140); g.restore();
  p('M305 350C240 290 165 300 140 335C160 405 230 430 310 415Z', '#ff8f1f', K, 20); p('M695 350C760 290 835 300 860 335C840 405 770 430 690 415Z', '#ff8f1f', K, 20);
  p('M330 275H670Q692 275 695 297L722 590Q726 640 676 640H324Q274 640 278 590L305 297Q308 275 330 275Z', '#ff8f1f', K, 20);
  p('M332 285H480C500 340 480 450 400 470C350 480 320 470 300 458L315 299Q317 285 332 285Z', '#fff');
  p('M468 628V668Q468 704 504 704T540 668V628Z', '#f0475f', K, 16);
  g.fillStyle = '#ff9fb0'; g.strokeStyle = K; g.lineWidth = 20; g.beginPath(); g.roundRect(312, 478, 376, 164, 80); g.fill(); g.stroke();
  g.fillStyle = K; for (const [a, b, r] of [[402, 405, 34], [598, 405, 34], [422, 535, 20], [578, 535, 20]]) { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; for (const a of [392, 588]) { g.beginPath(); g.arc(a, 393, 11, 0, 7); g.fill(); }
  p('M420 590Q500 630 580 590', null, K, 15); g.restore();
}

// ---------- manusia
// Jaket: warna, garis reflektor, dan logo dihitung dari koordinat badan berdiri (aRest),
// jadi tetap menempel di pose apa pun.
const LOGO_T = tex(512, 512, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = '#fff6e6'; g.beginPath(); g.roundRect(18, 18, 476, 476, 90); g.fill(); cowLogo(g, 256, 215, .5); g.fillStyle = '#4a2117'; g.textAlign = 'center'; fitText(g, 'SapiPood', 256, 446, 420, 108); });
const DADA_T = tex(512, 160, (g, w, h) => { g.clearRect(0, 0, w, h); cowLogo(g, 80, 84, .19); g.fillStyle = '#fff6e6'; g.textAlign = 'center'; fitText(g, 'SapiPood', 325, 108, 340, 92); });
function cloth(c, o = {}) {
  const m = new T.MeshStandardMaterial({ color: c, roughness: .8, side: T.DoubleSide });
  m.userData = { band: { value: o.band ? 1 : 0 }, yoke: { value: new T.Color(o.yoke || c) } };
  if (o.band) m.onBeforeCompile = s => { Object.assign(s.uniforms, { uBand: m.userData.band, uYoke: m.userData.yoke, uLogo: { value: LOGO_T }, uDada: { value: DADA_T } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRest;varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=aRest;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;uniform float uBand;uniform vec3 uYoke;uniform sampler2D uLogo,uDada;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 base=diffuseColor.rgb;float az=abs(vL.z);float yk=smoothstep(1.318,1.322,vL.y)*step(az,.34);
      base=mix(base,uYoke,max(yk,smoothstep(.43,.433,az)));
      float bd=step(abs(vL.y-1.305),.012)*step(az,.30)+step(abs(az-.415),.011);base=mix(base,vec3(.84,.87,.83),min(bd,1.));
      base=mix(base,uYoke,smoothstep(.012,.0,abs(vL.z))*step(0.,vL.x)*.85);
      if(vL.x<-.01&&az<.16){vec2 u=vec2(-vL.z/.25+.5,(vL.y-1.005)/.27);u.x=1.-u.x;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 q=texture2D(uLogo,u);base=mix(base,q.rgb,q.a);}}
      if(vL.x>.01){vec2 u=vec2((-.016-vL.z)/.162,(vL.y-1.200)/.055);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 q=texture2D(uDada,u);base=mix(base,q.rgb,q.a);}}
      diffuseColor.rgb=mix(diffuseColor.rgb,base,uBand);`); };
  return m;
}
const SKIN = mat('#b67a52', .62), SKIN2 = mat('#c68d66', .6), EYE = mat('#f2efe8', .2), HAIR = mat('#14100e', .7), SHOE = mat('#1c1c20', .7);
const IRIS = mat('#1b0f0a', .15);
const VISOR = new T.MeshStandardMaterial({ color: '#223', roughness: .05, metalness: .4, transparent: true, opacity: .38, side: 2, depthWrite: false, envMapIntensity: 2 });
const HELM_T = tex(256, 256, g => { g.clearRect(0, 0, 256, 256); g.fillStyle = '#fff6e6'; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill(); cowLogo(g, 128, 132, .265); });
const HELM_M = new T.MeshStandardMaterial({ map: HELM_T, transparent: true, roughness: .25, polygonOffset: true, polygonOffsetFactor: -2 });
function helmet(c, c2 = '#1d1e22', logo) {
  const g = new T.Group(), R = .128, m = mat(c, .2, .1, { side: 2, envMapIntensity: 1.3 }), k = mat(c2, .45, 0, { side: 2 }), pad = mat('#26272c', .95, 0, { side: 2 }), W = 1.0, A = Math.PI, sp = (r, a, da, t, dt, q, u = 32, v = 12) => M(new T.SphereGeometry(r, u, v, a, da, t, dt), q);
  g.add(sp(R, 0, 6.2832, 0, 1.16, m, 44, 16), sp(R, A + W, 6.2832 - 2 * W, 1.16, 1.12, m), sp(R * .90, 0, 6.2832, 0, 1.2, pad), sp(R * .90, A + W * .93, 6.2832 - 1.86 * W, 1.16, 1.16, pad));
  // tepi bukaan wajah dan bawah helm
  const at = (r, a, t) => V3(-Math.cos(a) * Math.sin(t) * r, Math.cos(t) * r, Math.sin(a) * Math.sin(t) * r), pipa = (pts, r) => M(new T.TubeGeometry(new T.CatmullRomCurve3(pts), pts.length * 3, r, 8), k), line = (f, n) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  g.add(pipa([...line(u => at(R * .96, A - W, 2.28 - u * 1.12), 8), ...line(u => at(R * .96, A - W + u * 2 * W, 1.16), 12).slice(1), ...line(u => at(R * .96, A + W, 1.16 + u * 1.12), 8).slice(1)], .0075), pipa(line(u => at(R * .96, A + W + u * (6.2832 - 2 * W), 2.28), 24), .010));
  // tali dagu
  g.add(pipa([at(R * .9, A - W, 2.0), V3(R * .42, -R * .98, -R * .42), V3(R * .45, -R * 1.06, 0), V3(R * .42, -R * .98, R * .42), at(R * .9, A + W, 2.0)], .005));
  g.add(sp(R * 1.045, A - 1.25, 2.5, 1.04, .62, VISOR, 28, 10)); [-1, 1].forEach(s => g.add(ball(.019, k, .03, .012, s * R * 1.0, 1, 1, .5)));
  if (logo) { const d = (a, t, w) => { const q = new T.SphereGeometry(R * 1.006, 14, 14, a - w, 2 * w, t - w, 2 * w); g.add(M(q, HELM_M)); }; d(A, .74, .33); d(A + 1.95, 1.30, .36); d(A - 1.95, 1.30, .36); d(0, 1.15, .36); }
  g.scale.set(1.2, 1.1, 1); return g;
}

// Driver: satu badan, pose dihaluskan (naik motor, kaki turun, pegang HP, berdiri, jalan)
const HP_T = tex(128, 256, (g, w, h) => { g.fillStyle = '#fff6e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#f26a1b'; g.fillRect(0, 0, w, 46); cowLogo(g, 64, 100, .11); for (let i = 0; i < 3; i++) { g.fillStyle = '#ead9bd'; g.fillRect(10, 140 + i * 36, 108, 28); g.fillStyle = '#1f9a52'; g.fillRect(84, 146 + i * 36, 28, 16); } });
const KARDUS_T = tex(256, 192, (g, w, h) => { g.fillStyle = '#c0935c'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8d6ae'; g.fillRect(w / 2 - 18, 0, 36, h); g.fillStyle = '#fff'; g.fillRect(12, 96, 92, 76); g.fillStyle = '#222'; for (let i = 0; i < 16; i++) g.fillRect(20 + i * 5, 104, i % 3 + 1, 26); for (let i = 0; i < 3; i++) g.fillRect(20, 138 + i * 10, 70 - i * 14, 4); cowLogo(g, 206, 52, .09); });
function kardus() { const g = new T.Group(), b = box(.30, .22, .22, new T.MeshStandardMaterial({ map: KARDUS_T, roughness: .9 }), 0, -.24); g.add(b, tube([-.09, -.13, 0], [-.05, .01, 0], .004, BLACK), tube([.09, -.13, 0], [.05, .01, 0], .004, BLACK), tube([-.05, .01, 0], [.05, .01, 0], .005, BLACK)); return g; }
// ---------- motor: bentuknya dari public/models, di sini hanya sifatnya
// glb = kunci di vehicles.json. max = kecepatan puncak, tarik = akselerasi, irit dan linc = nilai garasi
const MOTOR = [
  { id: 'vario', glb: 'motor', name: 'Vario', desc: 'Serba pas. Cukup kencang, cukup irit, enak dibawa seharian.', max: 22.5, tarik: 1, irit: 6.4, linc: 7.2, badan: .95, suara: 86 },
  { id: 'soulgt', glb: 'soulgt', name: 'Soul GT', desc: 'Paling lincah. Gampang nyelip dan irit, tapi kalah di jalan lurus.', max: 20.5, tarik: 1.08, irit: 8.6, linc: 9.6, badan: 1.05, suara: 98 },
  { id: 'nmax', glb: 'nmax', name: 'NMAX', desc: 'Badan besar dan stabil. Kencang dan kuat, tapi kurang lincah di gang.', max: 25, tarik: 1.16, irit: 5, linc: 5.4, badan: .72, suara: 74 },
  { id: 'rxking', glb: 'rxking', name: 'RX King', desc: '2-tak paling kencang. Ngebul, berisik, dan bensinnya cepat habis.', max: 27.5, tarik: 1.4, irit: 2.9, linc: 6, badan: .9, dua: 1 },
  { id: 'cub', glb: 'cub', name: 'Super Cub', desc: 'Paling irit sekota dan badannya bandel. Santai aja, nggak buat ngebut.', max: 18, tarik: .78, irit: 10.5, linc: 8.2, badan: .7, suara: 92 }
];
// Tas antar
const TAS_MATS = (() => {
  const face = tex(512, 512, (g, w) => { g.fillStyle = '#f26a1b'; g.fillRect(0, 0, w, w); g.fillStyle = '#fff6e6'; g.beginPath(); g.roundRect(40, 56, 432, 400, 46); g.fill(); cowLogo(g, 256, 215, .44); g.fillStyle = '#4a2117'; g.textAlign = 'center'; fitText(g, 'SapiPood', 256, 428, 380, 96);
    g.strokeStyle = '#b94a0c'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, w - 16); g.fillStyle = '#d8dcd6'; g.fillRect(0, 480, w, 20); });
  const o = new T.MeshStandardMaterial({ color: '#f26a1b', roughness: .75 }), f = new T.MeshStandardMaterial({ map: face, roughness: .7 });
  return { o, f, dark: mat('#23242a', .9) };
})();
function tas() {
  const g = new T.Group(), s = .46; const b = new T.Mesh(new T.BoxGeometry(.42, s, s + .02), [TAS_MATS.o, TAS_MATS.f, TAS_MATS.o, TAS_MATS.o, TAS_MATS.f, TAS_MATS.f]); b.castShadow = true; g.add(b);
  const lid = box(.45, .05, s + .05, TAS_MATS.o, 0, s / 2); lid.castShadow = true; g.add(lid);
  const cover = box(.455, s + .08, s + .06, TAS_MATS.dark, 0, .01); cover.castShadow = true; cover.visible = false; g.add(cover); g.userData.cover = cover;
  g.position.set(-.66, 1.055, 0); return g;
}

// ---------- rintangan
function ayam() {
  const g = new T.Group(), c = mat('#8a4518', .8), k = mat('#1d2c22', .6), r = mat('#d01818', .6), y = mat('#e8a51c', .6);
  g.add(M(loft([[-.17, .33, .03, .02], [-.1, .28, .09, .07], [.03, .25, .11, .09], [.13, .30, .07, .05], [.17, .42, .04, .035], [.2, .46, .02, .02]]), c), ball(.045, c, .18, .46, 0), ball(.03, r, .18, .52, 0, 1.3, 1, .3), ball(.02, r, .22, .42, 0, .7, 1.4, .5), tube([.21, .46, 0], [.27, .45, 0], .014, y, .001));
  for (let i = 0; i < 4; i++) g.add(tube([-.15, .33, 0], [-.3 - i * .02, .52 - i * .07, (i % 2 - .5) * .06], .02, k, .008)); [-1, 1].forEach(s => g.add(tube([.02, .18, s * .04], [.03, 0, s * .05], .009, y)));
  g.scale.setScalar(1.35); const w = new T.Group(); w.add(g); const o = merge(w); o.userData = { w: .25, l: .3, h: .6 }; return o;
}
function kerucut() { const g = new T.Group(), o = mat('#ff5a14', .6); g.add(tube([0, 0, 0], [0, .72, 0], .2, o, .03), tube([0, .3, 0], [0, .46, 0], .142, mat('#fff', .5), .105), box(.48, .05, .48, o, 0, .03)); const m = merge(g); m.userData = { w: .45, l: .4, h: .7 }; return m; }

// ---------- kota
const TOKO = ['WARTEG BAROKAH', 'MADURA 24 JAM', 'PULSA & TOKEN', 'LAUNDRY KILAT', 'BENGKEL MAJU', 'FOTOKOPI JAYA', 'APOTEK SEHAT', 'TOKO BERAS', 'PANGKAS RAPI', 'MIE AYAM 99', 'GROSIR PLASTIK', 'KOPI TIAM'];
const facadeMats = [];
// alat gambar muka bangunan. mode: 0 warna, 1 lampu malam, 2 kekasaran (kaca licin)
const KASAR = ['#000', '#00e000', '#001c00'];
function dinding(g, m, c, x, y, w, h) { if (m) { g.fillStyle = m === 1 ? '#000' : KASAR[1]; g.fillRect(x, y, w, h); return; } g.fillStyle = c; g.fillRect(x, y, w, h); kali(g, terang('lapis'), 0, 0, 512, 512, x, y, w, h, .9); const q = g.createLinearGradient(0, y + h, 0, y + h - 130); q.addColorStop(0, 'rgba(58,48,36,.5)'); q.addColorStop(1, 'rgba(58,48,36,0)'); g.fillStyle = q; g.fillRect(x, y, w, h); }
function luntur(g, R, x, y, w, h, n) { for (let k = 0; k < n; k++) { const a = x + R() * w, b = 2 + R() * 7, d = h * (.3 + R() * .7), q = g.createLinearGradient(0, y, 0, y + d); q.addColorStop(0, `rgba(46,38,28,${.10 + R() * .22})`); q.addColorStop(1, 'rgba(46,38,28,0)'); g.fillStyle = q; g.fillRect(a, y, b, d); } }
function kacaG(g, m, R, x, y, w, h, lit, tint = '#8fa6b4', isi = 1) {
  if (m === 2) { g.fillStyle = KASAR[2]; g.fillRect(x, y, w, h); return; } if (m === 1) { if (lit) { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#ffdda0'); q.addColorStop(1, '#a8743a'); g.fillStyle = q; g.fillRect(x, y, w, h); } return; }
  g.fillStyle = '#10161b'; g.fillRect(x, y, w, h); if (isi && R() > .35) { const k = R() > .5, c = k ? ['#b9ab93', '#8d9aa0', '#a98d7c'][Math.floor(R() * 3)] : '#3a4046'; g.globalAlpha = .55; g.fillStyle = c; const a = w * (.2 + R() * .3); g.fillRect(x, y, a, h); if (k) g.fillRect(x + w - a, y, a, h); g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,.18)'; for (let q = 0; q < a; q += 5) { g.fillRect(x + q, y, 2, h); if (k) g.fillRect(x + w - q, y, 2, h); } }
  g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = .5; g.drawImage(TX.langit, 100 + R() * 1400, 210, 260, 240, x, y, w, h); g.restore(); g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = tint; g.fillRect(x, y, w, h); g.restore(); const q = g.createLinearGradient(0, y, 0, y + h * .25); q.addColorStop(0, 'rgba(0,0,0,.55)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x, y, w, h * .25); }
function jendela(g, m, R, x, y, w, h, kusen, lit, n = 2) {
  if (!m) { g.fillStyle = 'rgba(20,14,8,.35)'; g.fillRect(x - 5, y - 4, w + 14, h + 15); g.fillStyle = kusen; g.fillRect(x - 6, y - 6, w + 12, h + 12); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x - 6, y - 6, w + 12, 2); } else if (m === 2) { g.fillStyle = '#009000'; g.fillRect(x - 6, y - 6, w + 12, h + 12); }
  const b = (w - (n - 1) * 5) / n; for (let k = 0; k < n; k++) kacaG(g, m, R, x + k * (b + 5), y, b, h, lit); if (m) return; g.fillStyle = 'rgba(0,0,0,.22)'; for (let k = 1; k < n; k++) g.fillRect(x + k * (b + 5) - 1, y, 2, h); g.fillStyle = '#b9b2a4'; g.fillRect(x - 10, y + h + 6, w + 20, 6); g.fillStyle = 'rgba(20,14,8,.4)'; g.fillRect(x - 10, y + h + 12, w + 20, 4); luntur(g, R, x - 8, y + h + 14, w + 16, 46, 5); }
function rollingD(g, m, R, x, y, w, h, c) { if (m) { g.fillStyle = m === 1 ? '#000' : '#008800'; g.fillRect(x, y, w, h); return; } g.fillStyle = c; g.fillRect(x, y, w, h); kali(g, TX.rolling, 0, 0, 512, 512, x, y, w, h); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x - 3, y, 4, h); g.fillRect(x + w - 1, y, 4, h); const q = g.createLinearGradient(0, y, 0, y + 30); q.addColorStop(0, 'rgba(0,0,0,.6)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x, y, w, 30); g.fillStyle = 'rgba(70,52,34,.35)'; g.fillRect(x, y + h - 10, w, 10); luntur(g, R, x, y, w, h, 12); }
const BARANG = ['#8e3326', '#b3873a', '#36597c', '#c9c0ae', '#4c6b41', '#6d2f3c', '#a5602f', '#bdb089', '#2f3b52', '#d8d4cb'];
function isiToko(g, m, R, x, y, w, h) {
  if (m === 2) { g.fillStyle = '#00b800'; g.fillRect(x, y, w, h); return; } if (m === 1) { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#fff0cc'); q.addColorStop(.5, '#c9985a'); q.addColorStop(1, '#4a3218'); g.fillStyle = q; g.fillRect(x, y, w, h); return; }
  const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#54493a'); q.addColorStop(1, '#1d1712'); g.fillStyle = q; g.fillRect(x, y, w, h); const rk = 5, rh = (h * .74) / rk;
  for (let r = 0; r < rk; r++) { const by = y + 12 + (r + 1) * rh; for (let a = x + 6; a < x + w - 8;) { const b = 4 + R() * 7, t = rh * (.45 + R() * .4), same = 1 + Math.floor(R() * 4), c = BARANG[Math.floor(R() * BARANG.length)]; for (let k = 0; k < same && a < x + w - 8; k++) { g.fillStyle = c; g.fillRect(a, by - t, b, t); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(a + 1, by - t, 1.2, t); g.fillStyle = 'rgba(255,250,235,.4)'; g.fillRect(a, by - t * .62, b, t * .2); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(a + b - 1, by - t, 1, t); a += b + .8; } a += R() * 3; } g.fillStyle = '#7d6a4f'; g.fillRect(x + 3, by, w - 6, 2.5); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x + 3, by + 2.5, w - 6, 4); }
  g.fillStyle = '#fffbe8'; g.fillRect(x + w * .2, y + 4, w * .6, 3); const s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, 'rgba(0,0,0,.35)'); s.addColorStop(.2, 'rgba(0,0,0,.05)'); s.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = s; g.fillRect(x, y, w, h);
  const cy = y + h * .74; g.fillStyle = '#a9a294'; g.fillRect(x + 8, cy, w * .62, h * .26); g.fillStyle = 'rgba(190,215,225,.5)'; g.fillRect(x + 12, cy + 5, w * .62 - 8, h * .14); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 8, cy + h * .2, w * .62, h * .06); g.fillStyle = '#e9e5da'; g.fillRect(x + 6, cy - 3, w * .62 + 4, 4); }
function facadeDraw(i) {
  const lt = 2 + (i % 3 === 0 ? 1 : 0), cols = ['#d9c7a3', '#b4c4c0', '#e0d9ca', '#c4906e', '#a7b49f', '#cfab9c', '#c4bfb5', '#d5be78'], sg = ['#a8141e', '#124f97', '#0f6f40', '#c99a12', '#bd4c1c', '#59287a'];
  const draw = m => (g, w, h) => { const R = rng(i * 977 + 13), gh = 205, fh = (h - gh) / (lt - 1); dinding(g, m, cols[i % cols.length], 0, 0, w, h); if (!m) luntur(g, R, 0, 0, w, 190, 26);
    for (let f = 0; f < lt - 1; f++) { const y = f * fh; if (!m) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y + fh - 7, w, 7); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(0, y + fh - 10, w, 3); }
      const n = i % 4 === 1 ? 2 : 3, ww = n === 2 ? 180 : 116; for (let c = 0; c < n; c++) jendela(g, m, R, (c + .5) * w / n - ww / 2, y + fh * .2, ww, fh * .52, ['#e8e2d4', '#5b4634', '#3a3f44', '#d8d8d4'][i % 4], R() > .45, n); }
    const gy = h - gh; if (m === 2) { g.fillStyle = '#007800'; g.fillRect(0, gy, w, 66); } else { g.fillStyle = m ? '#33261a' : sg[i % 6]; g.fillRect(0, gy, w, 66); if (!m) { const q = g.createLinearGradient(0, gy, 0, gy + 66); q.addColorStop(0, 'rgba(255,255,255,.25)'); q.addColorStop(.12, 'rgba(255,255,255,.04)'); q.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = q; g.fillRect(0, gy, w, 66); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.strokeRect(2, gy + 2, w - 4, 62); } g.textAlign = 'center'; g.textBaseline = 'middle'; if (!m) { g.fillStyle = 'rgba(0,0,0,.45)'; fitText(g, TOKO[i % TOKO.length], w / 2 + 2, gy + 38, w - 60, 46, 700); } g.fillStyle = m ? '#fff2cf' : '#f6f2e6'; fitText(g, TOKO[i % TOKO.length], w / 2, gy + 36, w - 60, 46, 700); g.textBaseline = 'alphabetic'; if (!m) luntur(g, R, 0, gy, w, 66, 10); }
    for (let c = 0; c < 2; c++) { const x = 20 + c * 244; if ((i + c) % 3) isiToko(g, m, R, x, gy + 74, 228, 131); else rollingD(g, m, R, x, gy + 74, 228, 131, ['#a9b0b5', '#7f98a8', '#b3a684', '#8a9a86'][(i + c) % 4]); } if (!m) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, gy + 66, w, 9); } };
  return { draw, side: cols[i % cols.length], h: lt * 3.5, awn: ['#7d2026', '#274d78', '#2c5d42', '#8d742c', '#7d452a', '#4a3a5c'][(i + 2) % 6] };
}
// pohon: batang berkulit foto dan gerombol daun asli. Hasilnya dua geometri untuk InstancedMesh
function pohonGeo(Geo, tf, s, n) {
  const g = new Geo(), R = rng(Math.floor(s * 999) + 7), I = tf(0, 0, 0), ty = (a, b, r, r2, c, k) => { const m = tube(a, b, r, BLACK, r2); m.updateMatrix(); g.kd = k; g.add(I, m.geometry.clone().applyMatrix4(m.matrix), c); };
  ty([0, 0, 0], [.03, .95, 0], .172, .145, '#dcd9d0', 0); ty([.03, .95, 0], [.1, 2.9, 0], .145, .10, '#7b6a58', 4); const C = [];
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + R(), r = .75 + R() * .7, y = 3.5 + R() * 1.3; ty([.07, 2.1 + k * .13, 0], [Math.cos(a) * r, y, Math.sin(a) * r], .065, .02, '#6f5f4e', 4); C.push([Math.cos(a) * r, y + .25, Math.sin(a) * r, .95 + R() * .35]); } C.push([0, 4.9, 0, 1.15], [.1, 4.0, .1, 1.1]);
  const p = [], nn = [], uv = [], co = []; for (let k = 0; k < n; k++) { const c = C[k % C.length], u = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - u * u), d = [q * Math.cos(a), u, q * Math.sin(a)], rr = c[3] * (.55 + .45 * Math.cbrt(R())), o = V3(c[0] + d[0] * rr, c[1] + d[1] * rr * .72, c[2] + d[2] * rr), N = V3(...d).add(V3((R() - .5) * 1.1, .35 + (R() - .5) * .9, (R() - .5) * 1.1)).normalize(), X = V3(R() - .5, R() - .5, R() - .5).cross(N).normalize(), Y = N.clone().cross(X), h = .48 + R() * .26, w = R() > .5 ? .5 : 0, L = V3(o.x, (o.y - 3.7) * 1.1 + .35, o.z).normalize(), T0 = (.5 + .5 * clampS((o.y - 3) / 2.4)) * (.62 + .38 * clampS(Math.hypot(o.x, o.z, (o.y - 4) * 1.2) / 1.9)) * (.85 + R() * .25);
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const v = o.clone().addScaledVector(X, x * h).addScaledVector(Y, y * h); p.push(v.x, v.y, v.z); nn.push(L.x, L.y, L.z); uv.push(w + (x + 1) / 4, (y + 1) / 2); co.push(T0, T0, T0); } }
  const d = new T.BufferGeometry(); for (const [k, a, z] of [['position', p, 3], ['normal', nn, 3], ['uv', uv, 2], ['color', co, 3]]) d.setAttribute(k, new T.Float32BufferAttribute(a, z)); return [g.mesh(dunia).geometry, d];
}
const clampS = v => v < 0 ? 0 : v > 1 ? 1 : v;
const BOHLAM = new T.MeshStandardMaterial({ color: '#fff', emissive: '#ffd58a', emissiveIntensity: .1 });
function tiang() { const g = new T.Group(), c = mat('#8f8c86', .9); g.add(tube([0, 0, 0], [0, 7.6, 0], .13, c, .09), box(.1, .1, 1.5, c, 0, 7.1), box(.1, .1, 1.1, c, 0, 6.5), tube([0, 6.1, 0], [2.0, 6.7, 0], .035, c), box(.6, .08, .2, BOHLAM, 2.1, 6.66), box(.35, .6, .35, mat('#70767c', .6), -.25, 5.4)); return merge(g); }
const WARUNG_SIGN = {};
function warung(name, menu, jenis) {
  const k = name; if (WARUNG_SIGN[k]) return WARUNG_SIGN[k];
  const g = new T.Group(), kf = jenis === 'kafe', c = mat(kf ? '#3b2a22' : '#2b6fc0', .9, 0, { side: 2 }), p = mat('#9aa0a6', .5, .6);
  [[-1.1, -2], [-1.1, 2], [1.1, -2], [1.1, 2]].forEach(([x, z]) => g.add(tube([x, 0, z], [x, x > 0 ? 2.3 : 2.7, z], .03, p)));
  const r = box(2.7, .04, 4.5, c, 0, 2.55); r.rotation.z = -.17; g.add(r); g.add(box(.7, .9, 2.6, mat('#a7adb2', .35, .7), .5, .45, .4), box(.72, .5, 1.5, GLASS, .5, 1.2, .8), box(1, .05, 2, mat('#7a4a2a', .7), -.5, .75, -.9), box(.3, .45, 1.8, mat('#c3121f', .5), -.95, .22, -.9));
  const t = new T.MeshStandardMaterial({ roughness: .9, side: 2, emissive: '#fff', emissiveIntensity: .0, map: tex(1024, 320, (q, w, h) => { q.fillStyle = kf ? '#2c211c' : '#fbf8ee'; q.fillRect(0, 0, w, h); q.fillStyle = kf ? '#d9b27a' : '#0c8a4a'; q.fillRect(0, 0, w, 16); q.fillRect(0, h - 16, w, 16); q.textAlign = 'center'; q.lineJoin = 'round'; q.strokeStyle = kf ? '#2c211c' : '#ffe600'; q.lineWidth = 16; q.fillStyle = kf ? '#f6ead6' : '#e0146a'; let z = 150; q.font = `800 ${z}px ${FONT}`; while (q.measureText(name).width > w - 70) q.font = `800 ${z -= 4}px ${FONT}`; q.strokeText(name, w / 2, 165); q.fillText(name, w / 2, 165); q.fillStyle = kf ? '#d9b27a' : '#0b4fb5'; fitText(q, menu, w / 2, 268, w - 80, 86); }) });
  t.emissiveMap = t.map; facadeMats.push(t); const s = M(new T.PlaneGeometry(4.5, 1.4), t); s.rotation.y = Math.PI / 2; s.position.set(1.28, 1.95, 0);
  const s2 = M(new T.PlaneGeometry(2.6, .85), t); s2.position.set(0, 2.15, 2.28);
  // gerobak: modelnya dari public/models, di sini hanya spanduk namanya
  if (jenis === 'gerobak') { const q = new T.Group(); s.scale.set(.62, .62, 1); s.position.set(-.95, 2.45, 0); q.add(tube([-1, 0, -1.35], [-1, 2.9, -1.35], .025, p), tube([-1, 0, 1.35], [-1, 2.9, 1.35], .025, p)); const o = merge(q), b = s.clone(); b.rotation.y = -Math.PI / 2; b.position.x = -1.05; o.add(s, b); return WARUNG_SIGN[k] = o; }
  const o = merge(g); o.add(s, s2); return WARUNG_SIGN[k] = o;
}
