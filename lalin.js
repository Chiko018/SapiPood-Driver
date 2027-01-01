// Lalu lintas: lajur kiri, lampu merah, angkot menepi, salip, dan antre. Semua kendaraan memakai model dari vehicles.json.
// Janji utamanya: dua kendaraan tidak pernah saling tembus. Tiap langkah dicek dengan kotak badan kendaraan, kalau bakal kena, langkahnya batal.
// Letak menyamping (ox) dihitung dari tengah lajur, positif = ke kiri (trotoar). Tengah lajur 2,5 m dari garis tengah jalan.
function buatLalin(D) {
const { rand, pick, clamp, hyp, norm, scene, cam, motorK, mobilK, angkotK, buat, hapus, beep, hump, tabrak } = D; let G, jauh, nCar, pusat, pilih;
const CARS = [], DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]], HENTI = 9; // HENTI = jarak garis berhenti dari tengah perempatan
let lalinT = 0, BOBOT = [];
function garis(a, b, d) { const A = [a * PT, b * PT], B = [(a + d[0]) * PT, (b + d[1]) * PT], lx = d[1] * 2.5, lz = -d[0] * 2.5; return { t: 'l', a: [A[0] + d[0] * HENTI + lx, A[1] + d[1] * HENTI + lz], b: [B[0] - d[0] * HENTI + lx, B[1] - d[1] * HENTI + lz], len: PT - HENTI * 2, n: [a + d[0], b + d[1]], d, id: a + ',' + b + '>' + (a + d[0]) + ',' + (b + d[1]) }; }
// sisi: 1 = belok kiri, -1 = belok kanan, 0 = lurus. Motor yang jalan di tepi kiri tidak memotong ke kanan kalau masih ada pilihan lain
function belok(s, tepi) {
  let o = DIRS.filter(d => (d[0] !== -s.d[0] || d[1] !== -s.d[1]) && s.n[0] + d[0] >= 0 && s.n[0] + d[0] <= NB && s.n[1] + d[1] >= 0 && s.n[1] + d[1] <= NB); const sisi = d => d[0] * s.d[1] - d[1] * s.d[0]; if (tepi) { const q = o.filter(d => sisi(d) >= 0); if (q.length) o = q; }
  const st = o.find(d => sisi(d) === 0), d = st && Math.random() < .5 ? st : pick(o), nx = garis(s.n[0], s.n[1], d), a = s.b, b = nx.a, sd = sisi(d), c = !sd ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : s.d[0] ? [b[0], a[1]] : [a[0], b[1]]; return { t: 'c', a, c, b, len: (hyp(c[0] - a[0], c[1] - a[1]) + hyp(b[0] - c[0], b[1] - c[1])) * (sd ? .85 : 1), next: nx, sisi: sd };
}
// letak dan arah pada jarak s di depan o, kalau o bergeser ke letak menyamping tj
const LJ = .35; function pose(o, s, tj, P = {}) {
  let g = o.seg, u = o.u + s; while (u > g.len && g.next) { u -= g.len; g = g.next; } u /= g.len; let ox = o.ox + clamp(tj - o.ox, -LJ * s, LJ * s), x, z, dx, dz;
  if (g.t === 'l') { if (u > 1) u = 1; x = g.a[0] + (g.b[0] - g.a[0]) * u; z = g.a[1] + (g.b[1] - g.a[1]) * u; dx = g.d[0]; dz = g.d[1]; }
  else { const k = 1 - u; x = k * k * g.a[0] + 2 * k * u * g.c[0] + u * u * g.b[0]; z = k * k * g.a[1] + 2 * k * u * g.c[1] + u * u * g.b[1]; dx = k * (g.c[0] - g.a[0]) + u * (g.b[0] - g.c[0]); dz = k * (g.c[1] - g.a[1]) + u * (g.b[1] - g.c[1]); if (g.sisi > 0 && ox > 0) ox *= 1 - .5 * Math.sin(Math.PI * u); const l = hyp(dx, dz); dx /= l; dz /= l; }
  P.x = x + ox * dz; P.z = z - ox * dx; const m = s > 0 && Math.abs(tj - o.ox) > LJ * s ? Math.sign(tj - o.ox) * LJ * .8 : o.sl || 0, q = Math.hypot(1, m); P.fx = (dx + m * dz) / q; P.fz = (dz - m * dx) / q; return P;
}
// dua kotak berputar bersentuhan? m = jarak tambahan di samping, n = di depan dan belakang
function kena(A, al, aw, B, bl, bw, m = 0) {
  const dx = B.x - A.x, dz = B.z - A.z; aw += m; if (dx * dx + dz * dz > (al + aw + bl + bw) ** 2) return false; const c = Math.abs(A.fx * B.fx + A.fz * B.fz), s = Math.abs(A.fx * B.fz - A.fz * B.fx);
  return Math.abs(dx * A.fx + dz * A.fz) < al + bl * c + bw * s && Math.abs(dx * A.fz - dz * A.fx) < aw + bl * s + bw * c && Math.abs(dx * B.fx + dz * B.fz) < bl + al * c + aw * s && Math.abs(dx * B.fz - dz * B.fx) < bw + al * s + aw * c;
}
// pemain, orang yang turun dari motor, dan motor opang ikut dihitung sebagai penghalang
const PM = { l: 1.02, w: .42, pemain: 1 }, PK = { l: .35, w: .35, fx: 1, fz: 0, v: 0, pemain: 1 }; let HALANG = [];
function halang() { Object.assign(PM, { x: G.x, z: G.z, fx: Math.cos(G.h), fz: -Math.sin(G.h), v: G.foot ? 0 : G.v }); PM.diamT = Math.abs(PM.v) < .5 ? (PM.diamT || 0) : 0; HALANG = [PM]; if (G.foot) { PK.x = G.foot.x; PK.z = G.foot.z; HALANG.push(PK); } for (const k of G.kej || []) if (k.x !== undefined) HALANG.push({ x: k.x, z: k.z, fx: Math.cos(k.h || 0), fz: -Math.sin(k.h || 0), l: 1, w: .42, v: k.v || 0 }); for (const c of CARS) HALANG.push(c); }
const QP = {}, dekat = (o, r) => HALANG.filter(c => c !== o && Math.abs(c.x - o.x) < r && Math.abs(c.z - o.z) < r);
// jarak bebas di depan o. Hasil: { s: jarak sampai bemper, c: siapa yang menghalangi }
function lihat(o, tj, H, L = dekat(o, H + 7)) {
  if (!L.length) return { s: H }; for (const c of L) c.mg = kena(o, o.l, o.w, c, c.l, c.w, .12) ? (((c.x - o.x) * o.fx + (c.z - o.z) * o.fz) > 0 ? .01 : -1) : .12;
  for (let s = .35; s < H; s += s < 4 ? .35 : .7) { pose(o, s, tj, QP); for (const c of L) if (c.mg >= 0 && kena(QP, o.l, o.w, c, c.l, c.w, c.mg)) return { s: s - .35, c }; } return { s: H };
}
// ---------- lampu merah: satu dari dua perempatan, selang-seling. Dua arah bergantian
const SIKLUS = 23, adaLampu = (a, b) => a > 0 && b > 0 && a < NB && b < NB && (a + b) % 2 === 0;
function warnaLampu(a, b, tegak) { const s = (lalinT + (a * 7 + b * 4) + (tegak ? 0 : SIKLUS / 2)) % SIKLUS; return s < 8 ? 'h' : s < 10 ? 'k' : 'm'; }
let BULAT, BULAT_I = [], lampuT = 0; function buatLampu() {
  const g = new City.geo(), I = City.tf(0, 0, 0), C = '#33373b', k = '#17181a', garisG = new City.geo(), d2 = new T.Object3D(); // depan lampu = -x (menghadap pengendara yang datang)
  const pipa = (a, b, r, c) => g.add(I, tube(a, b, r, mat(c)).geometry, c); // tube sudah terpasang di tempatnya
  const t1 = (x, y, z, w, h, d, c) => g.box(I, x, y, z, w, h, d, c); t1(0, 0, 0, .34, .25, .34, '#8d8b85'); for (let i = 0; i < 6; i++) t1(0, .25 + i * .3, 0, .15, .3, .15, i % 2 ? '#e8b91a' : '#1d1e20'); t1(0, 2.05, 0, .12, 3.5, .12, C); t1(0, 5.4, 1.75, .09, .09, 3.6, C); t1(0, 4.95, .4, .05, .5, .05, C);
  const kepala = [[-.1, 4.72, 3.1, 1], [-.14, 2.45, 0, .8]]; for (const [x, y, z, s] of kepala) { t1(x, y, z, .2 * s, 1.16 * s, .4 * s, k); t1(x + .1 * s, y - .06 * s, z, .03, 1.28 * s, .52 * s, '#23262a'); for (let i = 0; i < 3; i++) t1(x - .17 * s, y + (.32 + i * .36) * s, z, .16 * s, .025, .3 * s, k); }
  const S = []; for (let a = 1; a < NB; a++) for (let b = 1; b < NB; b++) if (adaLampu(a, b)) for (const d of DIRS) S.push({ a, b, d, x: a * PT - d[0] * 8.9 + d[1] * 5.55, z: b * PT - d[1] * 8.9 - d[0] * 5.55, r: Math.atan2(-d[1], d[0]) });
  const TG = new T.InstancedMesh(g.mesh(City.vcol).geometry, City.vcol, S.length); TG.castShadow = true; TG.frustumCulled = false; const bg = new T.CircleGeometry(.125, 14); bg.rotateY(-Math.PI / 2); BULAT = new T.InstancedMesh(bg, new T.MeshBasicMaterial({ toneMapped: false }), S.length * 6); BULAT.frustumCulled = false; BULAT_I = S; const m4 = new T.Matrix4(), M2 = new T.Matrix4(), q = new T.Color();
  S.forEach((s, i) => { d2.position.set(s.x, .17, s.z); d2.rotation.y = s.r; d2.updateMatrix(); TG.setMatrixAt(i, d2.matrix); kepala.forEach(([x, y, z, k], j) => { for (let w = 0; w < 3; w++) { M2.makeScale(k, k, k).setPosition(x - .105 * k, y + (.22 + w * .36) * k, z); m4.multiplyMatrices(d2.matrix, M2); BULAT.setMatrixAt(i * 6 + j * 3 + w, m4); BULAT.setColorAt(i * 6 + j * 3 + w, q.set('#111')); } }); // garis berhenti
    const X = s.a * PT - s.d[0] * 8.55, Z = s.b * PT - s.d[1] * 8.55, n = City.tf(X, Z, s.r); garisG.quad(n.p(-.17, .013, -.25), n.p(.17, .013, -.25), n.p(.17, .013, -4.8), n.p(-.17, .013, -4.8), '#dcdad0'); });
  const gr = garisG.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2 })); gr.castShadow = false; scene.add(TG, BULAT, gr);
}
const NYALA = { h: ['#0c2a1a', '#2dffa0'], k: ['#33260a', '#ffc21f'], m: ['#330d0b', '#ff2a1c'] }, qc = new T.Color(); function lampuStep() { BULAT_I.forEach((s, i) => { const w = warnaLampu(s.a, s.b, s.d[1] !== 0); if (s.w === w) return; s.w = w; for (let j = 0; j < 2; j++) ['h', 'k', 'm'].forEach((k, n) => BULAT.setColorAt(i * 6 + j * 3 + n, qc.set(NYALA[k][k === w ? 1 : 0]))); BULAT.instanceColor.needsUpdate = true; }); }
// ---------- masuk perempatan: pesan jalur dulu. Ditolak kalau jalurnya berpotongan dengan yang masih di dalam, atau ujungnya penuh
function jalur(o) { const J = [], n = o.seg.len - o.u + o.seg.next.len + o.l + .7; for (let s = 0; s < n + .8; s += .8) J.push(pose(o, Math.min(s, n), o.ox)); return J; }
const jeda = (o, c) => kena(o, o.l, o.w, c, c.l, c.w, .2) ? .02 : .18; // yang sudah berdampingan di garis berhenti tidak saling menolak
function potong(o, J, c, K, dari) { const m = jeda(o, c); for (const p of J) for (let i = dari; i < K.length; i++) if (kena(p, o.l, o.w, K[i], c.l, c.w, m)) return true; return false; }
function bolehMasuk(o) {
  const [a, b] = o.seg.n, id = a + ',' + b; if (adaLampu(a, b) && warnaLampu(a, b, o.seg.d[1] !== 0) !== 'h') return 0; const J = jalur(o), L = dekat(o, 45);
  for (const c of L) { if (c.pesan && !(c.lamaDiam > 6)) { if (c.pesan.id !== id || (c.pesan.dari === o.seg.id && Math.abs(c.pesan.ox - o.ox) < .5)) continue; if (potong(o, J, c, c.pesan.J, Math.max(0, Math.floor(c.pesan.s / .8) - 1))) return 0; }
    else if (Math.abs(c.v) < 1.2 && !(c.seg?.id === o.seg.id && Math.abs(c.ox - o.ox) < .5)) { const m = jeda(o, c); for (const p of J) if (kena(p, o.l, o.w, c, c.l, c.w, m)) return 0; }
    if (c.pesan && c.v < 1 && c.pesan.ke === o.seg.next.next.id && c.pesan.dari === o.seg.id) return 0; // ujungnya macet
    if (!c.pesan && !adaLampu(a, b) && c.seg?.t === 'l' && c.seg.n.join() === id && c.seg.id !== o.seg.id && c.tunggu - o.tunggu > 1.5 && c.tunggu < 9 && c.J && potong(o, J, c, c.J, 0)) return 0; } // yang datang duluan, jalan duluan
  const last = J.at(-1); for (const c of L) if (Math.abs(c.v) < 1.2) for (let i = J.length - 5; i < J.length; i++) if (kena(J[i], o.l + .5, o.w, c, c.l, c.w)) return 0;
  o.pesan = { id, dari: o.seg.id, ke: o.seg.next.next.id, ox: o.ox, J, s: 0, tot: o.seg.len - o.u + o.seg.next.len + o.l + .7 }; return 1;
}
// lajur di samping kosong, termasuk motor yang sedang menyusul dari belakang
const kosongSamping = (o, tj) => lihat(o, tj, 11).s > 9 && !HALANG.some(c => { if (c === o) return false; const dx = c.x - o.x, dz = c.z - o.z, f = dx * o.fx + dz * o.fz, s = dx * o.fz - dz * o.fx; return Math.sign(s) === Math.sign(tj - o.ox) && Math.abs(s) < o.w + c.w + Math.abs(tj - o.ox) && f < 2 && f > -(o.l + c.l + 1 + Math.max(0, c.v - o.v) * 2); });
// ---------- kemunculan: jenisnya menurut 'bobot', jauh dari pandangan pemain
function aturLalin() { BOBOT = modelAda(k => MODEL[k].c.bobot > 0 && (k === 'truk' || motorK(k) || mobilK(k) || angkotK(k))); }
// menu: batas gambar dihitung pas dari lensa kameranya, supaya kendaraan tidak lama berputar di luar gambar
const diGambar = (x, z) => { const e = cam.matrixWorld.elements, dx = x - cam.position.x, dz = z - cam.position.z, d = hyp(dx, dz) || 1, a = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect); return (-dx * e[8] - dz * e[10]) / d > Math.cos(a + .14) * hyp(e[8], e[10]); };
const diLayar = (x, z) => { const e = cam.matrixWorld.elements, dx = x - cam.position.x, dz = z - cam.position.z, d = hyp(dx, dz) || 1; return (-dx * e[8] - dz * e[10]) / d > .45; };
function spawnCar(awal) {
  const jau = Math.min(185, jauh + 15); for (let q = 0; q < 10; q++) {
    const d = pick(DIRS), m = pusat && pick(awal ? [0, 1, 1, 1] : [1, 1, 1, 2]), a = pusat ? pusat[0] - d[0] * m : clamp(Math.round(G.x / PT + rand(-1.9, 1.9)), 0, NB), b = pusat ? pusat[1] - d[1] * m : clamp(Math.round(G.z / PT + rand(-1.9, 1.9)), 0, NB); if (a + d[0] < 0 || a + d[0] > NB || b + d[1] < 0 || b + d[1] > NB) continue;
    const k = pilih ? pilih(BOBOT) : pilihBobot(BOBOT); if (!k) return; const mt = motorK(k), type = mt ? (k !== 'rxking' && k !== 'cub' && Math.random() < .25 ? 'emak' : 'pemotor') : angkotK(k) ? 'angkot' : k === 'truk' ? 'truk' : 'mobil', { l, w, h } = MODEL[k].ud, tepi = mt && Math.random() < .6, ox = mt ? (tepi ? rand(1.2, 1.45) : rand(-.7, .1)) : type === 'truk' ? -.5 : rand(-.42, -.28);
    const o = { type, kunci: k, mt, v: 0, sp: rand(...{ pemotor: [8, 11], emak: [6, 8], mobil: [7, 9.5], angkot: [6, 8], truk: [5, 6.5] }[type]), seg: garis(a, b, d), ox, ox0: ox, tuju: ox, l: mt ? 1.06 : l, w: mt ? .42 : w, tg: h, stuck: 0, tunggu: 0, stop: rand(2, 9), sl: 0 };
    o.seg.next = belok(o.seg, tepi); o.u = rand(o.l + 2, o.seg.len - o.l - 10); pose(o, 0, ox, o); const D = hyp(o.x - G.x, o.z - G.z); if (D > jau || D < (awal ? 16 : pusat ? diGambar(o.x, o.z) ? 125 : 24 : diLayar(o.x, o.z) ? Math.min(jau - 12, 128) : 48)) continue; if (dekat(o, 14).some(c => kena(o, o.l + 5, o.w, c, c.l, c.w, .3))) continue;
    o.h = Math.atan2(-o.fz, o.fx); o.g = buat(type, k); if (!o.g) return; o.jk = o.g.userData.jk || 'c'; o.kd = o.g.userData.kd || o.g.userData; o.v = o.sp * .8; o.g.position.set(o.x, 0, o.z); o.g.rotation.y = o.h; scene.add(o.g); CARS.push(o); HALANG.push(o); return o;
  }
}
const lalinKosong = () => CARS.splice(0).forEach(o => hapus(o.g));
// blokir yang wajar disalip: angkot menepi, motor pemain yang diparkir, atau kendaraan yang habis ditabrak
const mogok = c => c.pemain ? PM.diamT > 1.5 : c.tepi || c.diam > 0;
function carStep(dt) {
  ({ G, jauh, nCar, pusat, pilih } = D.kini());
  lalinT += dt; lampuStep(); if (Math.abs(G.v) < .5 || G.foot) PM.diamT = (PM.diamT || 0) + dt; halang(); if (MODEL_SIAP && BOBOT.length) { if (G.t < 1) for (let i = 0; i < 60 && CARS.length < nCar; i++) spawnCar(1); else if (CARS.length < nCar) spawnCar(); }
  for (let i = CARS.length; i--;) {
    const o = CARS[i], D = hyp(o.x - G.x, o.z - G.z); if (D > Math.min(210, jauh + 45) || (o.stuck > 12 && D > 40 && !diLayar(o.x, o.z)) || (o.stuck > 30 && D > 60) || (o.lamaDiam > 50 && D > 30 && !diLayar(o.x, o.z))) { hapus(o.g); CARS.splice(i, 1); continue; }
    if (pusat && D > 24 && (o.x - G.x) * o.fx + (o.z - G.z) * o.fz > 0 && (D > 135 || !diGambar(o.x, o.z))) { hapus(o.g); CARS.splice(i, 1); continue; } // sudah menjauh dan keluar dari gambar menu
    const S = o.seg, lurus = S.t === 'l', sisa = lurus ? S.len - o.u : 0, ds = sisa - o.l - .25, am = o.mt ? 3.2 : o.type === 'truk' ? 1.5 : 2.3; let tv = o.sp, tahan = 0; const mk = o.type === 'truk' ? 3.8 : o.mt ? 5.5 : 4.8;
    if (!lurus && S.sisi) tv = Math.min(tv, mk); if (lurus && S.next.sisi) tv = Math.min(tv, Math.sqrt(mk * mk + 2 * 2.2 * sisa));
    if (o.diam > 0) { o.diam -= dt; tv = 0; tahan = 1; }
    // angkot: sering menepi mencari penumpang
    if (o.type === 'angkot') {
      if (!o.tepi && (o.stop -= dt) < 0 && lurus && o.u > 8 && sisa > 30 && kosongSamping(o, 2.5 - o.w - .14)) { o.tepi = 1; o.tepiT = rand(3, 6.5); o.tuju = 2.5 - o.w - .14; }
      if (o.tepi) { if (Math.abs(o.ox - o.tuju) > .12 && sisa > 17 && !(o.ganjal > 1.5) && !(o.lamaDiam > 1.5)) tv = Math.min(tv, 4); else { tv = 0; tahan = 1; if (o.v < .1 && (o.tepiT -= dt) <= 0) {
        // jalan lagi kalau lajurnya kosong dan tidak ada yang mau lewat dari belakang
        const q = [o.ox0, o.ox0 - .5].find(q => lihat(o, q, 10).s > 9), lewat = HALANG.some(c => { if (c === o || c.v < 1 || c.fx * o.fx + c.fz * o.fz < .5) return false; const f = (c.x - o.x) * o.fx + (c.z - o.z) * o.fz; return f < 0 && f > -(6 + c.v * 1.8) && Math.abs((c.x - o.x) * o.fz - (c.z - o.z) * o.fx) < 3.4; });
        if ((q !== undefined && !lewat) || o.tepiT < -9) { o.tepi = 0; o.tuju = q ?? o.ox0; o.stop = rand(5, 13); } } } }
    }
    // di depan ada apa
    const H = Math.min(34, o.v * o.v / 6 + o.v * .9 + 6), L = dekat(o, H + 7), q = lihat(o, o.tuju, H, L); if (q.c) { const c = q.c, vl = c.v * (c.fx * o.fx + c.fz * o.fz), g0 = mogok(c) && lurus ? (o.mt ? 2.2 : 4) : o.mt ? .7 : 1.2; tv = Math.min(tv, Math.sqrt(Math.max(0, vl * Math.abs(vl) + 6 * (q.s - g0)))); if (q.s < g0 + .1 && vl < .3) tv = 0; }
    // angkot batal menepi kalau di depannya ada yang parkir. Yang terlanjur mepet mundur sedikit supaya muat membelok
    if (q.c && mogok(q.c) && lurus) { if (o.tepi && q.s < 10 && o.tepiT > 0 && Math.abs(o.ox - o.tuju) > .3) { o.tepi = 0; o.tuju = o.ox0; o.stop = rand(5, 13); }
      if (!o.mt && !o.tepi && o.stuck > 2 && q.s < 5.5 && o.v < .05 && o.u > o.l + 6) o.mundur = 1; }
    if (o.mundur) { const hb = -1.1 * dt; if (!q.c || q.s > 6.5 || o.u < o.l + 4 || L.some(c => c !== q.c && kena(pose(o, -.5, o.ox, QP), o.l, o.w, c, c.l, c.w, .15))) o.mundur = 0; else { o.u += hb; pose(o, 0, o.ox, o); o.h = Math.atan2(-o.fz, o.fx); o.v = 0; gayaLalin(o, hb, o.h, dt, 0, 0); continue; } }
    // salip: cari letak menyamping yang jalannya bebas
    if (!o.tepi && lurus && (o.cari = (o.cari || 0) - dt) <= 0) { o.cari = .3; const c = q.c, macet = c && (mogok(c) || (o.mt && Math.abs(c.v) < 2.5)); if (macet && sisa > (o.mt ? o.l + 3 : 20)) { const T_ = o.mt ? [o.ox0, ...(S.next.sisi < 0 ? [] : [1.35]), -.35, ...(mogok(c) ? [-1.5] : [])] : [o.ox0, o.ox0 - .4, o.ox0 - .8, ...(o.stuck > 1.5 ? [-2.35] : [])]; const h = q.s + c.l * 2 + 3; const k = T_.find(k => k !== o.tuju && lihat(o, k, h, dekat(o, h + 7)).s > h - .8); if (k !== undefined && kosongSamping(o, k)) o.tuju = k; } else if (o.tuju !== o.ox0 && !(o.mt && sisa < 16) && lihat(o, o.ox0, 14, dekat(o, 21)).s > 13) o.tuju = o.ox0; }
    if (o.tuju < -1.2 && o.ox < -1) tv = Math.min(tv, 4.5);
    // garis berhenti. Keburu kuning atau merah dan masih sempat ngerem: pesanannya dibatalkan
    if (o.pesan && lurus && adaLampu(...S.n) && ds > o.v * o.v / 6 + .3 && warnaLampu(...S.n, S.d[1] !== 0) !== 'h') o.pesan = null;
    let merah = 0; if (lurus && !o.pesan) { if (ds < o.v * o.v / 5 + 5) { if (!(q.c && q.s < ds - .4)) { if ((o.coba = (o.coba || 0) - dt) <= 0) { o.coba = .12; if (ds > -1.8 && !bolehMasuk(o) && o.tunggu > 0 && !o.J) o.J = jalur(o); } if (ds < 2) o.tunggu += dt; } if (!o.pesan) { tv = Math.min(tv, ds < .2 ? 0 : Math.sqrt(4.6 * ds)); merah = adaLampu(...S.n) && warnaLampu(...S.n, S.d[1] !== 0) !== 'h'; } } }
    if (o.pesan && o.v < .2 && o.pesan.s < 3) { o.batal = (o.batal || 0) + dt; if (o.batal > 2.5 && ds > -1.5) { o.pesan = null; o.batal = 0; o.coba = 3; } } else o.batal = 0;
    o.v += clamp(tv - o.v, -9 * dt, am * dt); if (o.v < .02 && tv < .02) o.v = 0; let s = o.v * dt;
    // langkah: batal kalau badannya bakal masuk ke badan kendaraan lain
    const sl0 = o.sl, arah = Math.abs(o.tuju - o.ox) > .03 && o.v > .2 ? clamp((o.tuju - o.ox) * 1.6, -LJ, LJ) : 0; o.sl += clamp(arah - o.sl, -1.4 * dt, 1.4 * dt); let ox1 = o.ox + o.sl * s;
    const N = { seg: S, u: o.u, ox: ox1, sl: o.sl }, nabrak = (m = .02) => { pose(N, s, N.ox, QP); return L.some(c => kena(QP, o.l, o.w, c, c.l, c.w, m) && !kena(o, o.l, o.w, c, c.l, c.w, .02)); };
    if (s > 0 && nabrak()) { // terganjal: luruskan badan dulu, kalau tetap kena baru berhenti
      N.sl = Math.abs(sl0) < dt ? 0 : sl0 - Math.sign(sl0) * dt; N.ox = ox1 = o.ox; if (nabrak()) { s = 0; N.sl = sl0 ? N.sl : 0; if (nabrak()) N.sl = sl0; o.v = 0;
        // berdempetan terlalu lama: geser sejengkal ke sisi yang longgar
        if (o.ganjal > 2) { N.sl = 0; for (const g of [-.01, .01]) { N.ox = o.ox + g; if (!nabrak(.005)) { ox1 = N.ox; break; } } if (ox1 === o.ox) N.sl = sl0; } } o.sl = N.sl; o.ganjal = (o.ganjal || 0) + dt; } else if (s > 0) o.ganjal = Math.max(0, (o.ganjal || 0) - dt); else if (tv > 0) o.sl = sl0;
    const nunggu = tahan || merah; o.stuck = o.v < .3 && !nunggu && !(q.c && !q.c.pemain && q.c.v < .3 && !(q.c.stuck > 6)) ? o.stuck + dt : Math.max(0, o.stuck - dt * 3); if (q.c?.pemain && o.v < .4 && q.s < 5 && !merah) { o.hkT = (o.hkT || 0) + dt; if (o.hkT > 3.5) { o.hkT = -7; beep(o.mt ? [[500, .16]] : [[392, .22], [0, .05], [392, .3]], 'square', .05); } }
    o.lamaDiam = o.v < .3 ? (o.lamaDiam || 0) + dt : 0;
    const h0 = o.h; if (s > 0 || o.sl !== sl0 || ox1 !== o.ox) { o.ox = ox1; o.u += s; if (o.pesan) { o.pesan.s += s; if (o.pesan.s >= o.pesan.tot) o.pesan = null; } while (o.u >= o.seg.len) { o.u -= o.seg.len; if (o.seg.t === 'l') o.seg = o.seg.next; else { o.seg = o.seg.next; o.seg.next = belok(o.seg, o.ox0 > .8); o.tunggu = 0; o.J = null; } } pose(o, 0, o.ox, o); o.h = Math.atan2(-o.fz, o.fx); }
    gayaLalin(o, s, h0, dt, tv, merah); benturPemain(o);
  }
}
// roda, setir, badan miring, lampu, dan gerak pengendaranya
function gayaLalin(o, s, h0, dt, tv, merah) {
  const g = o.g, kd = o.kd, dh = norm(o.h - h0); g.position.set(o.x, hump(o.x, o.z), o.z); g.rotation.y = o.h; gelinding(kd, s); if (s > .002) { o.blk = (o.blk || 0) + (Math.atan(dh / s * (o.mt ? 1.3 : o.l * 1.3)) - (o.blk || 0)) * Math.min(1, dt * 8); belokkan(kd, o.blk); } if (o.mt) g.rotation.x += (clamp(-dh / Math.max(dt, .001) * o.v * .07, -.35, .35) - g.rotation.x) * Math.min(1, dt * 7);
  const rem = tv < o.v - .25 || o.v < .2; if (rem !== o.rem) { o.rem = rem; lampuRem(kd, rem); } const sein = o.type === 'angkot' && o.tepi && lalinT % .8 < .45; if (sein !== !!o.sein) { o.sein = sein; lampuSein(kd, sein); }
  const r = g.userData.orang?.userData; if (r) { if (!(o.marahT > 0)) r.main(o.v < .4 ? 'berhenti' : 'naik', { fade: .35 }); else { o.marahT -= dt; r.lihat = norm(Math.atan2(-(G.z - o.z), G.x - o.x) - o.h); if (o.marahT <= 0) r.lihat = null; } }
}
// benturan dengan pemain: kapsul sepanjang badan kendaraan
function benturPemain(o) { const e = clamp((G.x - o.x) * o.fx + (G.z - o.z) * o.fz, -(o.l - o.w), o.l - o.w), px = o.x + o.fx * e, pz = o.z + o.fz * e, nx = G.x - px, nz = G.z - pz, d = hyp(nx, nz), r = o.w + .36; if (d < r && d > 0 && !G.foot) { G.x += nx / d * (r - d); G.z += nz / d * (r - d); tabrak(o, hyp(G.v * Math.cos(G.h) - o.v * o.fx, -G.v * Math.sin(G.h) - o.v * o.fz)); } }
// motor opang yang mengejar tidak boleh menembus kendaraan lain
function dorongKeluar(k) { for (const o of CARS) { const e = clamp((k.x - o.x) * o.fx + (k.z - o.z) * o.fz, -(o.l - o.w), o.l - o.w), nx = k.x - o.x - o.fx * e, nz = k.z - o.z - o.fz * e, d = hyp(nx, nz), r = o.w + .5; if (d < r && d > 0) { k.x += nx / d * (r - d); k.z += nz / d * (r - d); k.v *= .9; } } }
buatLampu(); return { CARS, carStep, aturLalin, lalinKosong, dorongKeluar, kena, adaLampu, warnaLampu, diLayar, get waktu() { return lalinT; } };
}
