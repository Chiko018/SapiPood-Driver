// Pom bensin SapiGas di jalan utama. Hanya di kota Bandung. Kios bensin eceran tetap ada di tempat lain.
// Model, petugas, selang, dan urutan isi bensinnya dari public/models/spbu/spbu.js. Di sini: kapan diunduh, tombol, harga, kamera, dan motor pemain.
// Cukup satu pom yang dimuat (sekitar 1,8 MB) lalu dipindah ke titik terdekat, baru diunduh kalau pemain mendekat.
const POM_K = { muat: 110, buang: 190, orang: 48, klip: 90, tombol: 3.9, harga: 10000, tarif: 160, minimal: 500, cepat: 4, klipM: 1.25 };
const KLIP_PETUGAS = /^(tunggu|sapa|ambil_nozel|taruh_nozel|terima_uang|melambai|angguk|isi_\w+)$/;
function buatPom({ scene, cam, KT, RD, S, R3, hyp, norm, clamp, tanah, kini, motor, OB, aku, unduhSuara, uang, toast, hud, save, lepas }) {
  const el = id => document.getElementById(id), TITIK = KT.SPBU; let bahan = null, s = null, Aktor = null, kini0 = null, J = null, tCek = 0, tGagal = 0, D = 1e9, cp = 1;
  const napas = () => new Promise(r => requestAnimationFrame(() => r()));
  // semua bagian yang diam (kanopi, totem, badan pompa) disatukan per bahan, jadi digambar sekali-sekali saja. Nozel, layar pompa, selang, dan petugas tetap terpisah
  function ratakan(q) {
    const g = q.grup, D = new THREE.Group(), L = [], v = new THREE.Vector3(); g.updateMatrixWorld(true); const gerak = new Set(); for (const p of q.pompa) for (const o of [p.w, p.diam, p.selang.mesh, p.p.getObjectByName('Layar')]) o.traverse(n => gerak.add(n));
    g.traverse(n => n.isMesh && !gerak.has(n) && L.push(n)); for (const n of L) { n.updateWorldMatrix(true, false); const m = new THREE.Mesh(n.geometry.clone(), n.material); m.matrixWorld.copy(n.matrixWorld); n.matrixWorld.decompose(m.position, m.quaternion, m.scale); D.add(m); n.removeFromParent(); }
    satukan(D); const K = new Map(); for (const m of [...D.children]) (K.get(m.material.uuid) || K.set(m.material.uuid, []).get(m.material.uuid)).push(m);
    for (const M of K.values()) if (M.length > 1) { const A = { position: [], normal: [], uv: [] }, ix = []; for (const m of M) { m.updateMatrix(); const e = m.geometry, b = A.position.length / 3, a = e.attributes, n = a.position.count, nm = new THREE.Matrix3().getNormalMatrix(m.matrix); // dihitung dalam float, soalnya titik di berkasnya terkuantisasi
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m.matrix); A.position.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); A.normal.push(v.x, v.y, v.z); A.uv.push(a.uv ? a.uv.getX(i) : 0, a.uv ? a.uv.getY(i) : 0); } for (let i = 0, k = e.index ? e.index.count : n; i < k; i++) ix.push(b + (e.index ? e.index.getX(i) : i)); m.removeFromParent(); } const e = new THREE.BufferGeometry(); for (const k in A) e.setAttribute(k, new THREE.Float32BufferAttribute(A[k], k === 'uv' ? 2 : 3)); e.setIndex(ix); D.add(new THREE.Mesh(e, M[0].material)); }
    for (const m of D.children) { m.castShadow = m.material.name === 'gabungan'; m.receiveShadow = true; } for (const p of q.pompa) { for (const o of [p.diam, p.selang.mesh, p.p.getObjectByName('Layar')]) o.traverse(n => { n.castShadow = false; }); p.w.traverse(n => { if (!n.isMesh) return; n.castShadow = n.material.name === 'badan'; if (n.material.name === 'alat') p.alat = n; }); } g.add(D);
  }
  async function muat() {
    const d = MODEL_DIR, [m, a] = await Promise.all([import(new URL(d + 'spbu/spbu.js', document.baseURI).href), import(new URL(d + DIR_O + 'aktor.js', document.baseURI).href)]);
    // bagian polos satu benda digabung (satukan di aksesoris.js) dan klip yang tidak dipakai tidak dibaca. Bentuk dan warnanya tetap
    const loader = { async loadAsync(u) { const b = await ambilBerkas(u); if (/petugas/.test(u)) { const g = await bacaGlb(hanyaKlip(b, KLIP_PETUGAS)); for (const k of g.animations) { ringkas(k, g.scene); await napas(); } return g; } const g = await bacaGlb(b); satukan(g.scene); return g; } };
    const q = new m.SPBU(THREE, loader, klonTulang, d); await q.muat({ jumlah: HEMAT ? 1 : 2 }); await napas(); ratakan(q); await napas();
    const X = new Set(); q.grup.traverse(o => { if (!o.isMesh) return; for (const k in o.material) if (o.material[k]?.isTexture) X.add(o.material[k]); if (o.isSkinnedMesh) { o.frustumCulled = true; o.boundingSphere = BOLA_O; } }); for (const x of X) { R3.initTexture(x); await napas(); }
    await Promise.race([R3.compileAsync(q.grup, cam, scene).catch(() => { }), new Promise(r => setTimeout(r, 4000))]); Aktor = a.Aktor; s = q;
  }
  const siapkan = () => bahan ||= muat().catch(e => { bahan = null; tGagal = 20; console.warn('[pom] ' + e.message); });
  const taruh = p => { if (kini0 === p) return; kini0 = p; if (!p) return s.grup.removeFromParent(); s.grup.position.set(p.bx, tanah(p.bx, p.bz), p.bz); s.grup.rotation.y = p.putar; scene.add(s.grup); s.grup.updateMatrixWorld(true); };
  function cari(G) {
    let b = null; D = 1e9; for (const p of TITIK) { const e = hyp(p.bx - G.x, p.bz - G.z); if (e < D) { D = e; b = p; } } if (D < POM_K.muat && !(tGagal > 0)) siapkan(); if (!s) return;
    if (D < POM_K.buang) taruh(b); else taruh(null); for (const q of s.pompa) q.w.visible = D < POM_K.orang;
    if (D < POM_K.klip) { for (const n of [motor().glb, 'box', 'gerik']) muatAksi(n); for (const k in window.KATA || {}) if (/^(d_bensinc|c_bensin|c_bensinok|d_bokek)\d$/.test(k)) unduhSuara(k); }
  }
  // ---------- tombolnya: pompa terdekat yang bisa dipakai, dan isinya secukupnya uang
  const lokal = (x, z) => KT.lokal({ x: kini0.bx, z: kini0.bz, putar: kini0.putar }, x, z), hitung = () => { const penuh = Math.ceil((100 - S.bensin) * POM_K.tarif / 500) * 500, bayar = Math.min(S.uang, penuh); return { penuh, bayar, b1: bayar < penuh ? S.bensin + (100 - S.bensin) * bayar / penuh : 100 }; };
  function dekat(G) {
    if (!s || !kini0 || J || D > 16 || S.bensin > 97 || !adaKlip('turun_' + motor().glb) || !adaKlip('bayar')) return null; let b = null, e = POM_K.tombol; s.pompa.forEach((q, i) => { const t = s.tempat(i, motor().glb).posisi, d = hyp(t.x - G.x, t.z - G.z); if (!q.sibuk && d < e) { e = d; b = i; } }); if (b === null) return null;
    return { l: 'Isi bensin ' + rpS(Math.max(POM_K.minimal, hitung().bayar)), f: () => mulai(b) };
  }
  const rpS = n => 'Rp' + Math.round(n).toLocaleString('id-ID');
  function mulai(i) {
    const G = kini(), h = hitung(); if (!G || J || G.foot || G.parkir) return; if (h.bayar < POM_K.minimal) { toast('Uangnya kurang', 'Paling sedikit ' + rpS(POM_K.minimal), 1.8, 'bad'); return void aku('bokek', 0, 1); }
    const nama = motor().glb, t = s.tempat(i, nama), ah = norm(t.putarY + Math.PI / 2), M = new THREE.Group(), q = J = { G, i, nama, M, ...h, b0: S.bensin, u: 0, st: 'masuk', t: 0, induk: RD.badan.parent, s: { g: s.pompa[i].w, tg: 2.05, o: null } }; G.parkir = G.pom = q; lepas(); G.yr = G.st = 0; G.cyT = 0; cp = 1; OB().batal?.(); document.body.classList.add('parkir');
    // motornya digelindingkan sendiri ke samping pompa lewat lengkung, putar balik dulu kalau datang dari arah sebaliknya
    const d = hyp(t.posisi.x - G.x, t.posisi.z - G.z), beda = Math.abs(norm(ah - G.h)), k = d * .4 + beda * .5, jl = lokal(0, -1), n = [jl[0] - kini0.bx, jl[1] - kini0.bz].map(v => v * Math.max(0, beda - 1.6) * .9);
    q.K = [[G.x, G.z], [G.x + Math.cos(G.h) * k + n[0], G.z - Math.sin(G.h) * k + n[1]], [t.posisi.x - Math.cos(ah) * k + n[0] * .3, t.posisi.z + Math.sin(ah) * k + n[1] * .3], [t.posisi.x, t.posisi.z]]; let L = 0, a = q.K[0]; for (let j = 1; j <= 12; j++) { const b = titikK(q.K, j / 12); L += hyp(b[0] - a[0], b[1] - a[1]); a = b; } q.L = L; q.lama = clamp(L / 3, .3, 2.2); q.ah = ah; hud(1);
  }
  const titikK = (K, u) => { const v = 1 - u; return [0, 1].map(j => v * v * v * K[0][j] + 3 * v * v * u * K[1][j] + 3 * v * u * u * K[2][j] + u * u * u * K[3][j]); };
  function masuk(q, dt) {
    const G = q.G; q.t += dt; const u = Math.min(1, q.t / q.lama), e = u * u * (3 - 2 * u), p = titikK(q.K, e), dx = p[0] - G.x, dz = p[1] - G.z, l = hyp(dx, dz), tuju = u < .8 && l > .004 ? Math.atan2(-dz, dx) : q.ah; G.v = l / Math.max(dt, .001); G.x = p[0]; G.z = p[1]; G.h = norm(G.h + clamp(norm(tuju - G.h), -6.5 * dt, 6.5 * dt)); G.ch = norm(G.ch + norm(G.h - G.ch) * Math.min(1, dt * 2)); G.y += (tanah(G.x, G.z) - G.y) * Math.min(1, dt * 12); if (u < 1) return;
    // badan driver dipinjamkan ke urutan di spbu.js sampai dia naik motor lagi
    G.v = 0; q.st = 'isi'; q.M.position.set(G.x, G.y, G.z); q.M.rotation.y = G.h - Math.PI / 2; scene.add(q.M); const A = q.A = new Aktor(THREE, RD.badan, Object.values(TOKOH.driver.lv[0].klip)); RD.lihat = null; RD.alat = 1; RD.tata(); A.putar('naik_' + q.nama, { lebur: 0 }); A.perbarui(0); angka(0, 0); el('pom').hidden = false;
    s.isi(q.i, { motor: q.M, nama: q.nama, driver: A, liter: q.bayar / POM_K.harga, harga: POM_K.harga, angka: (l, r, u) => { if (J !== q) return; q.u = u; S.bensin = q.b0 + (q.b1 - q.b0) * u; angka(l, r); }, ucap: t => J === q && ucapan(q, t) }).then(() => J === q && selesai()).catch(e => { console.warn('[pom] ' + e.message); if (J === q) { lunasi(q); batal(); } });
  }
  const angka = (l, r) => { el('pomR').textContent = rpS(r); el('pomL').textContent = l.toFixed(2).replace('.', ',') + ' liter'; };
  // kalimatnya dari obrolan.js. Teks bawaan spbu.js hanya dipakai sebagai tanda gilirannya
  function ucapan(q, teks) { const n = q.n = (q.n || 0) + 1; if (n === 1) OB().main('bensin', q.s, 'c'); else if (n === 3) { lunasi(q); if (q.bayar < q.penuh) { toast('Bensin keisi ' + Math.round(S.bensin) + '%', 'Uangnya cuma cukup segitu', 2.4, 'bad'); aku('bokek', 0, 1); } else { toast('Tangki penuh', 'Bayar ' + rpS(q.bayar), 2, 'ok'); OB().main('bensinBeres', q.s, 'c'); } } }
  function lunasi(q) { if (q.lunas) return; q.lunas = 1; const n = Math.round(q.bayar * q.u); if (n) uang(-n); hud(1); save(); }
  function kembalikan(q) { if (q.A) { q.A.m.stopAllAction(); q.A.m.uncacheRoot(RD.badan); if (RD.badan.parent !== q.induk) q.induk.add(RD.badan); q.A = null; } scene.remove(q.M); RD.alat = 0; RD.tata(); RD.main('naik', { fade: 0, ulang: 1 }); RD.step(0); document.body.classList.remove('parkir'); el('pom').hidden = true; q.G.parkir = q.G.pom = null; cp = 1; }
  function selesai() { const q = J; lunasi(q); samakan(q); J = null; kembalikan(q); q.G.v = 0; q.G.diamT = 0; hud(1); save(); }
  // berhenti di tengah jalan (pulang ke menu, atau ada yang gagal): pompa dan petugasnya dikembalikan seperti semula
  function batal() { const q = J; if (!q) return; J = null; const p = s.pompa[q.i], a = p.a; a._s = null; a.tugas.length = 0; p.ganti = p.hitung = p.driver = null; p.sibuk = p.pegang = false; p.diam.visible = true; s._gantung(p); s._layar(p, 0, 0, POM_K.harga); s.cepat = 1; a.putar('tunggu', { lebur: 0 }); kembalikan(q); }
  const bersih = () => { if (J) { lunasi(J); batal(); } };
  const samakan = q => { const p = q.M.position; q.G.x = p.x; q.G.z = p.z; q.G.y = p.y; q.G.h = norm(q.M.rotation.y + Math.PI / 2); };
  // ---------- tiap bingkai
  const kep = new THREE.Vector3();
  function step(dt) {
    const G = kini(), q = J; if (tGagal > 0) tGagal -= dt; if (q?.st === 'masuk') masuk(q, dt * cp); if (!q && (tCek -= dt) <= 0) { tCek = .4; cari(G); } if (!s || !kini0 || (D > POM_K.orang && !q)) return;
    for (const p of s.pompa) { const c = G.foot || G; p.a.tengok = !p.sibuk && hyp(c.x - kini0.bx, c.z - kini0.bz) < 11 ? kep.set(c.x, 1.5, c.z) : null; if (p.alat) p.alat.visible = p.sibuk; }
    s.cepat = q?.st === 'isi' ? cp * (/^(turun|naiki)_/.test(q.A?.nama) ? POM_K.klipM : 1) : 1; s.perbarui(dt); if (J === q && q?.st === 'isi') samakan(q);
  }
  // kamera dari sisi jalan: layar pompa, petugas, dan drivernya kelihatan sekaligus
  function kamera(rasio) { if (!J || J.st !== 'isi') return null; const x = s.x[J.i], y = s.grup.position.y, a = rasio < 1 ? lokal(x + .5, -5.2) : lokal(x + .5, -4.2), b = lokal(x - .5, -.5); return { posisi: new THREE.Vector3(a[0], y + 1.75, a[1]), lihat: new THREE.Vector3(b[0], y + (rasio < 1 ? .8 : .95), b[1]), fov: rasio < 1 ? 50 : 40 }; }
  const ketuk = () => { if (!J || J.G.pause) return false; cp = POM_K.cepat; return true; }; addEventListener('pointerdown', e => { if (J && !e.target.closest('button')) ketuk(); });
  const tombol = k => (k === 'e' || k === 'enter' || k === ' ') && ketuk();
  return { step, dekat, kamera, mulai, ketuk, tombol, bersih, get kini() { return J; }, get siap() { return !!s; }, get s() { return s; }, get titik() { return kini0; } };
}
