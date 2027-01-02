// Lalu lintas di jalan spline: lajur kiri, pindah lajur di jalan 4 lajur, lampu merah per cabang, dan mengalah di bundaran.
// Lajur dan lintasannya dari buatJaringan() (roads.json). Cara kerjanya meneruskan lalin.js: tiap langkah dicek dengan kotak badan, kalau bakal kena, langkahnya batal.
// Letak menyamping (ox) dihitung dari tengah lajur, positif = ke kiri (trotoar).
function buatArus(J, D) {
  const { rand, pick, clamp, hyp, norm, scene, motorK, mobilK, angkotK, buat, hapus, ukuran, daftar, beep, hump, tabrak, setLampu, diLayar } = D, CARS = [], LJ = .35, LAJUR = D.pilihLajur ? [] : J.LINTAS.filter(g => g.ruas); let G, nCar, waktu = 0, nomor = 0, BOBOT = []; const jauhB = D.buangJauh || 1e9;
  // ---------- letak di lintasan. o.rt = [lintasan sekarang, lintasan simpang, lajur sesudahnya]
  function pose(o, s, tj, P = {}) {
    let n = 0, g = o.rt[0], u = o.u + s; while (u > g.len && o.rt[n + 1]) { u -= g.len; g = o.rt[++n]; } u = clamp(u, 0, g.len) / g.ds; const i = Math.min(g.n - 2, Math.floor(u)), f = u - i; let dx = g.dx[i] + (g.dx[i + 1] - g.dx[i]) * f, dz = g.dz[i] + (g.dz[i + 1] - g.dz[i]) * f; const l = hyp(dx, dz); dx /= l; dz /= l;
    const ox = o.ox + clamp(tj - o.ox, -LJ * s, LJ * s), x = g.x[i] + (g.x[i + 1] - g.x[i]) * f, z = g.z[i] + (g.z[i + 1] - g.z[i]) * f, m = s > 0 && Math.abs(tj - o.ox) > LJ * s ? Math.sign(tj - o.ox) * LJ * .8 : o.sl || 0, q = Math.hypot(1, m);
    P.x = x + ox * dz; P.z = z - ox * dx; P.fx = (dx + m * dz) / q; P.fz = (dz - m * dx) / q; return P;
  }
  const laju = (g, u) => g.v[Math.min(g.n - 1, Math.round(u / g.ds))];
  function kena(A, al, aw, B, bl, bw, m = 0) {
    const dx = B.x - A.x, dz = B.z - A.z; aw += m; if (dx * dx + dz * dz > (al + aw + bl + bw) ** 2) return false; const c = Math.abs(A.fx * B.fx + A.fz * B.fz), s = Math.abs(A.fx * B.fz - A.fz * B.fx);
    return Math.abs(dx * A.fx + dz * A.fz) < al + bl * c + bw * s && Math.abs(dx * A.fz - dz * A.fx) < aw + bl * s + bw * c && Math.abs(dx * B.fx + dz * B.fz) < bl + al * c + aw * s && Math.abs(dx * B.fz - dz * B.fx) < bw + al * s + aw * c;
  }
  // pemain ikut dihitung. Kalau sedang memutari bundaran, jalur yang akan dilewatinya ikut dipesan supaya yang masuk mengalah
  const PM = { l: 1.02, w: .42, pemain: 1 }; let HALANG = [];
  function halang() {
    Object.assign(PM, { x: G.x, z: G.z, fx: Math.cos(G.h), fz: -Math.sin(G.h), v: G.v, pesan: null }); PM.diamT = Math.abs(G.v) < .5 ? PM.diamT || 0 : 0; const s = J.simpangDi(G.x, G.z).find(s => s.luar && hyp(G.x - s.x, G.z - s.z) < s.luar);
    if (s && G.v > 1) { const R = hyp(G.x - s.x, G.z - s.z), a = Math.atan2(G.z - s.z, G.x - s.x), K = []; for (let d = 0; d < 22; d += .8) { const t = a + d / R; K.push({ x: s.x + Math.cos(t) * R, z: s.z + Math.sin(t) * R, fx: -Math.sin(t), fz: Math.cos(t) }); } PM.pesan = { s, J: K, maju: 0 }; } HALANG = [PM, ...CARS]; if (D.halang) HALANG.push(...D.halang());
  }
  const QP = {}, dekat = (o, r) => HALANG.filter(c => c !== o && Math.abs(c.x - o.x) < r && Math.abs(c.z - o.z) < r);
  function lihat(o, tj, H, L = dekat(o, H + 7)) {
    if (!L.length) return { s: H }; for (const c of L) c.mg = kena(o, o.l, o.w, c, c.l, c.w, .12) ? (((c.x - o.x) * o.fx + (c.z - o.z) * o.fz) > 0 ? .01 : -1) : .12;
    for (let s = .35; s < H; s += s < 4 ? .35 : .7) { pose(o, s, tj, QP); for (const c of L) if (c.mg >= 0 && kena(QP, o.l, o.w, c, c.l, c.w, c.mg)) return { s: s - .35, c }; } return { s: H };
  }
  // ---------- lampu merah: tiap cabang dapat giliran sendiri, jadi tidak ada arus yang berpotongan
  const HIJAU = 9, KUNING = 2, JEDA = 1.5, GILIR = HIJAU + KUNING + JEDA; function warna(c) { const n = c.s.cabang.length, s = (waktu + n * GILIR - c.i * GILIR) % (n * GILIR); return s < HIJAU ? 'h' : s < HIJAU + KUNING ? 'k' : 'm'; }
  const LAMPU = J.SIMPANG.filter(s => s.lampu), lampuStep = () => (D.lampu ? D.lampu() : LAMPU).forEach(s => s.cabang.forEach(c => setLampu(c, warna(c))));
  // ---------- masuk simpang: pesan jalur dulu. Di bundaran, yang sudah di dalam didahulukan
  const TP = .8, panjang = o => o.rt[0].len - o.u + o.rt[1].len + o.l + .7;
  function jalur(o) { const K = [], n = panjang(o); for (let s = 0; s < n + TP; s += TP) K.push(pose(o, Math.min(s, n), o.ox)); return K; }
  function bentrok(o, K, c) { const C = c.pesan.J, a = Math.max(0, Math.floor(c.pesan.maju / TP) - 1), put = c.pesan.s.luar, vo = clamp(o.sp * .7, 4, 6), vc = Math.max(2.6, c.v), m = kena(o, o.l, o.w, c, c.l, c.w, .2) ? .02 : .18, W = 1.5 + (o.l + c.l) / 5; for (let i = 0; i < K.length; i += 2) for (let k = a; k < C.length; k += 2) if (kena(K[i], o.l, o.w, C[k], c.l, c.w, m)) { if (!put) return true; const to = i * TP / vo + (o.v < 2 ? .9 : 0), tc = (k * TP - c.pesan.maju) / vc; if (Math.abs(to - tc) < W) return true; } return false; }
  function bolehMasuk(o) {
    const g = o.rt[0], s = g.ke.s; if (s.lampu && warna(g.ke) !== 'h') return 0; const K = jalur(o), L = dekat(o, 62);
    for (const c of L) { if (c.pesan?.s === s && !(c.lamaDiam > 7)) { if (c.rt && c.pesan.dari === g) continue; if (bentrok(o, K, c)) return 0; }
      else if (Math.abs(c.v) < 1.2 && !(c.rt?.[0] === g)) for (let i = 0; i < Math.min(K.length, s.luar ? 22 : 999); i++) if (kena(K[i], o.l, o.w, c, c.l, c.w, .1)) return 0; }
    for (const c of L) if (Math.abs(c.v) < 1.2) for (let i = K.length - 6; i < K.length; i++) if (kena(K[i], o.l + .6, o.w, c, c.l, c.w)) return 0; // ujungnya macet
    o.pesan = { s, dari: g, J: K, maju: 0, tot: panjang(o) }; return 1;
  }
  // gerbang komplek ada pos satpam di tengahnya: tidak boleh menyalip dari 30 m sebelumnya sampai lewat
  const diGerbang = (o, g) => { const r = g.ruas, b = r?.gerbang; if (!b) return false; const d = (g.arah ? r.L - b.s : b.s) - g.dari.potong - o.u; return d < 30 && d > -9; };
  const kosongSamping = (o, tj) => lihat(o, tj, 11).s > 9 && !HALANG.some(c => { if (c === o) return false; const dx = c.x - o.x, dz = c.z - o.z, f = dx * o.fx + dz * o.fz, s = dx * o.fz - dz * o.fx; return Math.sign(s) === Math.sign(tj - o.ox) && Math.abs(s) < o.w + c.w + Math.abs(tj - o.ox) && f < 2 && f > -(o.l + c.l + 1 + Math.max(0, c.v - o.v) * 2); });
  // ---------- pilih arah berikutnya dan pindah lajur
  const arah = o => { const g = o.rt[0], N = g.next.length ? g.next : g.saudara[0]?.next || []; if (!N.length) { o.rt = [g]; o.buntu = 1; return; } const T = D.pilihLajur ? N.filter(c => c.next[0]?.next.length) : N, c = pick(T.length ? T : N); o.rt = [g, c, c.next[0]]; };
  // lajur sebelah: letak kendaraan diproyeksikan, jadi tidak ada lompatan
  function diLajur(o, g) { let u = clamp(o.u / o.rt[0].len * g.len, 0, g.len), b = 1e9, ub = u; for (let d = -6; d <= 6; d += .5) { const i = clamp(Math.round((u + d) / g.ds), 0, g.n - 1), e = hyp(g.x[i] - o.x, g.z[i] - o.z); if (e < b) { b = e; ub = i * g.ds; } } const i = Math.round(ub / g.ds), dx = o.x - g.x[i], dz = o.z - g.z[i]; ub = clamp(ub + dx * g.dx[i] + dz * g.dz[i], 0, g.len - .01); return { ...o, rt: [g, g.next[0], g.next[0]?.next[0]].filter(Boolean), u: ub, ox: dx * g.dz[i] - dz * g.dx[i], mg: 0 }; }
  function pindah(o) { if (o.rt[0].len - o.u < 55 || o.u < 6 || Math.abs(o.ox - o.ox0) > .4) return false; for (const g of o.rt[0].saudara) { const q = diLajur(o, g); if (!g.next.length) continue; if (lihat(q, o.ox0, 17, dekat(o, 24)).s > 15.5 && kosongSamping(q, o.ox0)) { o.rt = q.rt; o.u = q.u; o.ox = q.ox; o.tuju = o.ox0; arah(o); return true; } } return false; }
  // ---------- kemunculan
  function atur() { BOBOT = daftar().filter(k => k === 'truk' || motorK(k) || mobilK(k) || angkotK(k)); }
  const bobotL = LAJUR.map(g => g.len * (g.ruas.lajur > 2 ? 2 : 1)), totalL = bobotL.reduce((a, b) => a + b, 0);
  function muncul(awal) { for (let q = 0; q < 12; q++) { let r = Math.random() * totalL; const pl = D.pilihLajur?.(awal); if (D.pilihLajur && !pl) continue; const g = pl ? pl.g : LAJUR.find((_, i) => (r -= bobotL[i]) < 0) || LAJUR[0], k = pilihBobot(BOBOT); if (!k) return; const mt = motorK(k), type = mt ? (k !== 'rxking' && k !== 'cub' && Math.random() < .25 ? 'emak' : 'pemotor') : angkotK(k) ? 'angkot' : k === 'truk' ? 'truk' : 'mobil'; if (type === 'angkot' && !g.tepi) continue; const { l, w, h } = ukuran(k), ox = mt ? (Math.random() < .5 ? rand(.75, 1.15) : rand(-.9, .1)) : rand(-.25, .1);
      const o = { type, kunci: k, mt, no: ++nomor, v: 0, sp: rand(...{ pemotor: [9, 12.5], emak: [6.5, 8.5], mobil: [8, 11], angkot: [6.5, 8.5], truk: [5.5, 7] }[type]), rt: [g], u: pl ? pl.u : rand(6, g.len - 14), ox, ox0: ox, tuju: ox, l: mt ? 1.06 : l, w: mt ? .42 : w, tg: h, stuck: 0, tunggu: 0, stop: rand(2, 9), sl: 0, lamaDiam: 0 }; arah(o); pose(o, 0, ox, o); const d = hyp(o.x - G.x, o.z - G.z); if (d < (awal ? 14 : 70) || (!awal && diLayar(o.x, o.z) && d < 190)) continue; if (dekat(o, 15).some(c => kena(o, o.l + 5, o.w, c, c.l, c.w, .3))) continue;
      o.h = Math.atan2(-o.fz, o.fx); o.g = buat(type, k); if (!o.g) return; o.kd = o.g.userData.kd || o.g.userData; o.v = o.sp * .7; o.g.position.set(o.x, 0, o.z); o.g.rotation.y = o.h; if (!o.g.userData.ramai) scene.add(o.g); CARS.push(o); HALANG.push(o); return o; } }
  // saling tunggu: yang lebih dulu di simpang didahulukan, yang lain mundur sedikit. Giliran bertukar kalau yang mundur ternyata tidak bisa
  const duluan = (a, b) => { const n = o => o.rt[0].simpang ? 100 + (o.pesan?.maju || 0) : o.pesan ? 50 : 0, d = n(a) - n(b) || a.no - b.no; return d > 0 === (Math.floor(Math.max(a.stuck, b.stuck) / 7) % 2 === 0); };
  function mundur(o, dt, L, h0) { const ds = .9 * dt; if (o.u < ds + .1) { if (!o.lalu) return false; o.rt.unshift(o.lalu); o.u += o.lalu.len; o.lalu = null; } o.u -= ds; pose(o, 0, o.ox, QP); const x = QP.x - QP.fx * .4, z = QP.z - QP.fz * .4, mentok = L.some(c => c !== o.oleh && kena({ ...QP, x, z }, o.l, o.w, c, c.l, c.w, .1)) || L.some(c => kena(QP, o.l, o.w, c, c.l, c.w) && !kena(o, o.l, o.w, c, c.l, c.w)); if (mentok) { o.u += ds; return false; } if (o.pesan) o.pesan.maju -= ds; pose(o, 0, o.ox, o); o.h = Math.atan2(-o.fz, o.fx); o.v = o.sl = o.ganjal = 0; gaya(o, -ds, h0, dt, 0); return true; }
  // lintasan di bundaran digeser: harus tetap di aspal, dan pesanan jalurnya ikut diperbarui
  const muat = (o, tj, h) => { for (let s = 0; s < h; s += 1) { pose(o, s, tj, QP); for (const k of [-o.w - .2, o.w + .2]) if (!J.aspal(QP.x + QP.fz * k, QP.z - QP.fx * k)) return false; } return true; };
  function pesanUlang(o) { const K = [], n = o.rt[0].len - o.u + o.l + .7; for (let s = 0; s < n + TP; s += TP) K.push(pose(o, Math.min(s, n), o.tuju)); o.pesan = { ...o.pesan, J: K, maju: 0, tot: n }; }
  const mogok = c => c.pemain ? PM.diamT > 1.5 : c.tepi || c.diam > 0;
  function step(dt) {
    ({ G, nCar } = D.kini()); waktu += dt; lampuStep(); if (Math.abs(G.v) < .5) PM.diamT = (PM.diamT || 0) + dt; halang(); if (BOBOT.length && CARS.length < nCar) { if (waktu < 1) for (let i = 0; i < 90 && CARS.length < nCar; i++) muncul(1); else muncul(); }
    for (let i = CARS.length; i--;) {
      const o = CARS[i], d0 = hyp(o.x - G.x, o.z - G.z); if ((o.lamaDiam > 50 && d0 > 45 && !(d0 < 190 && diLayar(o.x, o.z))) || d0 > jauhB || (o.buntu && d0 > 60 && !diLayar(o.x, o.z))) { hapus(o.g); CARS.splice(i, 1); continue; }
      const g = o.rt[0], lurus = !g.simpang, sisa = lurus ? g.len - o.u : 0, ds = sisa - o.l - .25, am = o.mt ? 3.2 : o.type === 'truk' ? 1.5 : 2.4; let tv = Math.min(o.sp, laju(g, o.u)), tahan = 0;
      if (lurus && o.rt[1]) tv = Math.min(tv, Math.sqrt(laju(o.rt[1], 0) ** 2 + 4.4 * sisa)); if (o.diam > 0) { o.diam -= dt; tv = 0; tahan = 1; }
      // angkot menepi ke bahu jalan mencari penumpang
      if (o.type === 'angkot') { const tp = g.kiri - o.w - .2; if (!o.tepi && (o.stop -= dt) < 0 && lurus && g.tepi && o.u > 10 && sisa > 40 && kosongSamping(o, tp)) { o.tepi = 1; o.tepiT = rand(3, 6.5); o.tuju = tp; }
        if (o.tepi) { if (Math.abs(o.ox - o.tuju) > .12 && sisa > 20 && !(o.ganjal > 1.5) && o.lamaDiam < 1.5) tv = Math.min(tv, 4); else { tv = 0; tahan = 1; if (o.v < .1 && (o.tepiT -= dt) <= 0) { const q = lihat(o, o.ox0, 10).s > 9, lewat = HALANG.some(c => { if (c === o || c.v < 1 || c.fx * o.fx + c.fz * o.fz < .5) return false; const f = (c.x - o.x) * o.fx + (c.z - o.z) * o.fz; return f < 0 && f > -(6 + c.v * 1.8) && Math.abs((c.x - o.x) * o.fz - (c.z - o.z) * o.fx) < 3.2; }); if ((q && !lewat) || o.tepiT < -9) { o.tepi = 0; o.tuju = o.ox0; o.stop = rand(8, 18); } } } } }
      const H = Math.min(36, o.v * o.v / 6 + o.v * .9 + 6), L = dekat(o, H + 7), q = lihat(o, o.tuju, H, L);
      if (q.c || !(o.ganjal > 0)) o.oleh = q.c; if (o.v < .3 && o.stuck > 2 && o.oleh) { const c = o.oleh, diam = mogok(c) && lurus && q.s < (o.mt ? 2 : 5), saling = !c.pemain && c.v < .2 && c.oleh === o && duluan(c, o), didesak = c.mundur > 0 && q.s < 2; if ((diam || saling || didesak || o.mundur > 0) && !(o.capek > 0)) { o.mundur = o.mundur > 0 ? o.mundur - dt : didesak ? c.mundur : 2.6; if (o.mundur <= 0) o.capek = 3; if (mundur(o, dt, L, o.h)) { o.stuck += dt; continue; } } } else o.mundur = 0; o.capek = Math.max(0, (o.capek || 0) - dt); if (q.c) { const c = q.c, vl = c.v * (c.fx * o.fx + c.fz * o.fz), g0 = mogok(c) && lurus ? (o.mt ? 2.6 : 5.8) : o.mt ? .8 : 1.3; tv = Math.min(tv, Math.sqrt(Math.max(0, vl * Math.abs(vl) + 6 * (q.s - g0)))); if (q.s < g0 + .1 && vl < .3) tv = 0; if (o.tepi && mogok(c) && q.s < 10 && o.tepiT > 0 && Math.abs(o.ox - o.tuju) > .3) { o.tepi = 0; o.tuju = o.ox0; o.stop = rand(5, 13); } }
      // menyalip: pindah lajur kalau ada, kalau tidak geser sedikit di dalam lajur
      if (diGerbang(o, g)) o.tuju = o.ox0; else if (!o.tepi && (lurus || (g.simpang.luar && o.pesan && g.len - o.u > 20)) && (o.cari = (o.cari || rand(0, .4)) - dt) <= 0) { o.cari = .4; const c = q.c, lambat = c && (mogok(c) || (c.v < o.sp - 1.6 && q.s < 22)); if (!lurus) { const T_ = [o.ox0, 1.9, -1.7, 3, -2.9], h = q.s + (c ? c.l * 2 : 0) + 4, k = c && mogok(c) ? T_.find(k => k !== o.tuju && lihat(o, k, h, dekat(o, h + 7)).s > h - .8 && muat(o, k, h)) : o.tuju !== o.ox0 && lihat(o, o.ox0, 12, dekat(o, 19)).s > 11 ? o.ox0 : undefined; if (k !== undefined && (k === o.ox0 || kosongSamping(o, k))) { o.tuju = k; pesanUlang(o); } } else if (lambat && !(g.saudara.length && ((o.type !== 'truk' && o.type !== 'angkot') || mogok(c)) && pindah(o)) && sisa > (o.mt ? o.l + 3 : 24) && (mogok(c) || (o.mt && c.v < 2.5))) { const T_ = o.mt ? [o.ox0, 1.25, -.4, ...(mogok(c) ? [-1.5] : [])] : [o.ox0, o.ox0 - .5, o.ox0 - 1, ...(o.stuck > 1.5 ? [-2.3] : [])], h = q.s + c.l * 2 + 3, k = T_.find(k => k !== o.tuju && lihat(o, k, h, dekat(o, h + 7)).s > h - .8); if (k !== undefined && kosongSamping(o, k)) o.tuju = k; } else if (o.tuju !== o.ox0 && !(o.mt && sisa < 16) && lihat(o, o.ox0, 14, dekat(o, 21)).s > 13) o.tuju = o.ox0; }
      if (o.rt[0] !== g) continue; if (o.tuju < -1.2 && o.ox < -1) tv = Math.min(tv, 4.5);
      // garis berhenti
      const lampu = lurus && g.ke.s.lampu; if (o.pesan && lampu && (ds > o.v * o.v / 6 + .3 || (o.v < .6 && ds > -1)) && warna(g.ke) !== 'h') o.pesan = null; let merah = 0;
      if (lurus && !o.pesan && ds < o.v * o.v / 5 + 5) { if (!(q.c && q.s < ds - .4)) { if ((o.coba = (o.coba || 0) - dt) <= 0) { o.coba = .15; if (ds > -1.8 && o.rt[1]) bolehMasuk(o); } if (ds < 2) o.tunggu += dt; } if (!o.pesan) { tv = Math.min(tv, ds < .2 ? 0 : Math.sqrt(4.6 * ds)); merah = lampu && warna(g.ke) !== 'h'; } }
      if (o.pesan && o.v < .2 && o.pesan.maju < 3) { o.batal = (o.batal || 0) + dt; if (o.batal > 2.5 && ds > -1.5 && lurus) { o.pesan = null; o.batal = 0; o.coba = 2; } } else o.batal = 0;
      o.v += clamp(tv - o.v, -9 * dt, am * dt); if (o.v < .02 && tv < .02) o.v = 0; let s = o.v * dt;
      const sl0 = o.sl, aj = Math.abs(o.tuju - o.ox) > .03 && o.v > .2 ? clamp((o.tuju - o.ox) * 1.2, -LJ, LJ) * Math.min(1, 7 / Math.max(3, o.v)) : 0; o.sl += clamp(aj - o.sl, -1.1 * dt, 1.1 * dt); let ox1 = o.ox + o.sl * s, ganjal;
      const N = { rt: o.rt, u: o.u, ox: ox1, sl: o.sl }, nabrak = (m = .02) => { pose(N, s, N.ox, QP); return ganjal = L.find(c => kena(QP, o.l, o.w, c, c.l, c.w, m) && (!kena(o, o.l, o.w, c, c.l, c.w, .02) || (kena(QP, o.l, o.w, c, c.l, c.w) && !kena(o, o.l, o.w, c, c.l, c.w)))); };
      if (s > 0 && nabrak()) { o.oleh = ganjal; N.sl = Math.abs(sl0) < dt ? 0 : sl0 - Math.sign(sl0) * dt; N.ox = ox1 = o.ox; if (nabrak()) { s = 0; N.sl = sl0 ? N.sl : 0; if (nabrak()) N.sl = sl0; o.v = 0; if (o.ganjal > 2) { N.sl = 0; for (const e of [-.01, .01]) { N.ox = o.ox + e; if (!nabrak(.005)) { ox1 = N.ox; break; } } if (ox1 === o.ox) N.sl = sl0; } } o.sl = N.sl; o.ganjal = (o.ganjal || 0) + dt; } else if (s > 0) o.ganjal = Math.max(0, (o.ganjal || 0) - dt); else if (tv > 0) o.sl = sl0;
      o.stuck = o.v < .3 && !tahan && !merah ? o.stuck + dt : Math.max(0, o.stuck - dt * 3); o.lamaDiam = o.v < .3 && !merah ? o.lamaDiam + dt : 0; if (q.c?.pemain && o.v < .4 && q.s < 5 && !merah) { o.hkT = (o.hkT || 0) + dt; if (o.hkT > 3.5) { o.hkT = -7; beep(o.mt ? [[500, .16]] : [[392, .22], [0, .05], [392, .3]], 'square', .05); } }
      const h0 = o.h; if (s > 0 || o.sl !== sl0 || ox1 !== o.ox) { o.ox = ox1; o.u += s; if (o.pesan && (o.pesan.maju += s) >= o.pesan.tot) o.pesan = null; while (o.u >= o.rt[0].len) { o.u -= o.rt[0].len; o.lalu = o.rt.shift(); if (o.rt.length === 1) { arah(o); o.tunggu = 0; } } pose(o, 0, o.ox, o); o.h = Math.atan2(-o.fz, o.fx); }
      gaya(o, s, h0, dt, tv); bentur(o);
    }
  }
  // roda, setir, badan miring, lampu rem dan sein
  function gaya(o, s, h0, dt, tv) {
    const g = o.g, kd = o.kd, dh = norm(o.h - h0); g.position.set(o.x, hump(o.x, o.z), o.z); g.rotation.y = o.h; gelinding(kd, s); if (s > .002) { o.blk = (o.blk || 0) + (Math.atan(dh / s * (o.mt ? 1.3 : o.l * 1.3)) - (o.blk || 0)) * Math.min(1, dt * 8); belokkan(kd, o.blk); } if (o.mt) g.rotation.x += (clamp(-dh / Math.max(dt, .001) * o.v * .07, -.35, .35) - g.rotation.x) * Math.min(1, dt * 7);
    const rem = tv < o.v - .25 || o.v < .2; if (rem !== o.rem) { o.rem = rem; lampuRem(kd, rem); } const sein = o.type === 'angkot' && o.tepi && waktu % .8 < .45; if (sein !== !!o.sein) { o.sein = sein; lampuSein(kd, sein); } g.userData.orang?.userData.main(o.v < .4 ? 'berhenti' : 'naik', { fade: .35 });
  }
  function bentur(o) { const e = clamp((G.x - o.x) * o.fx + (G.z - o.z) * o.fz, -(o.l - o.w), o.l - o.w), px = o.x + o.fx * e, pz = o.z + o.fz * e, nx = G.x - px, nz = G.z - pz, d = hyp(nx, nz), r = o.w + .36; if (d < r && d > 0) { G.x += nx / d * (r - d); G.z += nz / d * (r - d); tabrak(o, hyp(G.v * Math.cos(G.h) - o.v * o.fx, -G.v * Math.sin(G.h) - o.v * o.fz)); } }
  return { CARS, step, atur, kena, warna, ulang() { waktu = 0; HALANG = []; }, get waktu() { return waktu; } };
}
