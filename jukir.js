// Tukang parkir: kadang muncul waktu pemain keluar dari resto membawa makanan. Hanya di kota Bandung.
// Model, gerakan, dan urutan berantemnya dari public/models/orang/parkir.js. Di sini: kapan muncul, di mana berdirinya, tombol, kamera, dan makanan yang dipegang.
// Semuanya baru diunduh kalau dia memang mau muncul (sekitar 3 MB), dicicil supaya gambar tidak tersendat.
const JUKIR_K = { peluang: .3, biaya: 5000, lari: [6.5, 5.5, 4.5], buang: 32, kecuali: /^gang$/ };
const KLIP_JUKIR = /^(diam|jalan|lari|bayar|terima_uang|kuda|tampol_kanan|tampol_kiri|kena_kanan|kena_kiri|kalah|kalah_duduk|bangun|menang|ngos_ngosan|tunggu|ngakak|marah|nyetop|nagih|atur|minta_maaf)$/;
function buatJukir({ scene, cam, KT, RD, BR, S, R3, CARS, PED, hyp, norm, clamp, tanah, kini, ambilSuara, unduhSuara, OB, durasi, akhir, uang, toast, hud, save, nanti }) {
  const DO = MODEL_DIR + DIR_O, el = id => document.getElementById(id), TEK = {}, LAYARJ = el('jukir'); let bahan = null, siapB = null, J = null, sisa = null;
  const napas = () => new Promise(r => requestAnimationFrame(() => r()));
  // ---------- mengunduh, sekali saja
  async function muat() {
    const M = import(new URL(DO + 'parkir.js', document.baseURI).href), A = import(new URL(DO + 'aktor.js', document.baseURI).href), fp = ambilBerkas(DO + 'parkir.glb'), fb = ambilBerkas(DO + ORANG_J.driver.fileBerantem), lv = TOKOH.driver.lv[0];
    const g = await bacaGlb(hanyaKlip(await fp, KLIP_JUKIR)); await napas(); for (const k of g.animations) { ringkas(k, g.scene); await napas(); }
    const b = await bacaGlb(hanyaKlip(await fb, KLIP_JUKIR)); await napas(); const klip = []; for (const k of b.animations) { klip.push(ringkas(k, lv.a)); await napas(); }
    while (!lv.klip.bayar) await new Promise(r => setTimeout(r, 300));
    const X = new Set(); g.scene.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; for (const k in o.material) if (o.material[k]?.isTexture) X.add(o.material[k]); }); for (const x of X) { R3.initTexture(x); await napas(); }
    const c = document.createElement('canvas'); c.width = c.height = 4; const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false })), K = new THREE.Group(); K.add(g.scene, sp); // gambar "PLAK!" disiapkan sekalian, supaya pukulan pertama tidak tersendat
    await Promise.race([R3.compileAsync(K, cam, scene).catch(() => { }), new Promise(r => setTimeout(r, 4000))]); K.remove(g.scene);
    for (const n of ['peluit', 'plak1', 'plak2', 'buk', 'koin', 'pusing']) ambilSuara(n);
    const { TukangParkir } = await M, { Aktor } = await A; return siapB = { g, klip, TukangParkir, Aktor };
  }
  // klip yang tidak dipakai dibuang sebelum dibaca, supaya bacanya sebentar
  function hanyaKlip(buf, re) {
    const n = new DataView(buf).getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))); j.animations = j.animations.filter(a => re.test(a.name)); let s = new TextEncoder().encode(JSON.stringify(j)); const p = Math.ceil(s.length / 4) * 4, sisaB = new Uint8Array(buf, 20 + n), o = new Uint8Array(20 + p + sisaB.length), v = new DataView(o.buffer);
    o.fill(32, 20, 20 + p); o.set(new Uint8Array(buf, 0, 20)); o.set(s, 20); o.set(sisaB, 20 + p); v.setUint32(8, o.length, true); v.setUint32(12, p, true); return o.buffer;
  }
  // semua kalimat yang mungkin dipakai diunduh sejak awal, supaya tidak telat
  const suaraDulu = () => Object.keys(window.KATA || {}).filter(k => /^([cd]_parkir[a-z]*|d_(menang|kalah))\d+$/.test(k)).forEach(unduhSuara);
  const siapkan = () => { suaraDulu(); return bahan ||= muat().catch(e => { bahan = null; console.warn('[jukir] ' + e.message); }); };
  // ---------- kapan dan di mana
  const jl = (x, z) => KT.J.cari(x, z, 10)?.r.jenis || '', bolehDi = (G, o) => S.uang >= JUKIR_K.biaya && !o.pk && !JUKIR_K.kecuali.test(jl(G.x, G.z)) && !JUKIR_K.kecuali.test(jl(o.r.x, o.r.z));
  // dipanggil waktu mulai mengambil makanan: diundi sekali per order
  function undi(o) { const G = kini(); if (o.jukir !== undefined) return; o.jukir = bolehDi(G, o) && Math.random() < (window.__jukir ?? JUKIR_K.peluang); if (o.jukir) siapkan(); }
  const garisM = (G, x, z, c, s, r) => { let m = 9; for (let q = .3; q <= r; q += .3) m = Math.min(m, hyp(x + c * q - G.x, z - s * q - G.z)); return m; };
  // arah datangnya: jalurnya bebas dari tembok dan motor, di belakang pemain cukup lega untuk jatuh, dan ada sisi lega untuk kamera
  function tempat(G) {
    const f = G.foot; let b = null; for (const r of JUKIR_K.lari) { for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), x = f.x + c * r, z = f.z - s * r; if (KT.ruang(x, z) >= 0 || KT.sinarK(f.x, f.z, a, r + .7) < r + .5 || garisM(G, f.x, f.z, c, s, r) < 1.15 || CARS.some(q => hyp(q.x - x, q.z - z) < 2.6)) continue;
      const bl = KT.sinarK(f.x, f.z, a + Math.PI, 2.3), cx = f.x + c * .6, cz = f.z - s * .6, kr = KT.sinarK(cx, cz, a + Math.PI / 2, 4.6), kn = KT.sinarK(cx, cz, a - Math.PI / 2, 4.6), w = Math.min(bl, 2.2) * 1.5 + Math.max(kr, kn) * 1.2 + Math.min(1.4, garisM(G, f.x, f.z, -c, -s, 2)) - (KT.J.aspal(x, z) ? 1.2 : 0) - (KT.J.aspal(f.x - c * 1.5, f.z + s * 1.5) ? .4 : 0); if (Math.max(kr, kn) > 2.3 && bl > 1.2 && (!b || w > b.w)) b = { x, z, w, a }; } if (b) return b; } return null;
  }
  function cek(dt) {
    const G = kini(), f = G.foot; if (!f || J || (G.jkC = (G.jkC || 0) - dt) > 0) return; G.jkC = .15; const o = G.aktif.find(q => q.jukir === true && q.st === 'antar' && q.di === 'tangan'); if (!o || !siapB || G.foto || G.box || G.hp || G.duel || G.tantang || G.kej.length || G.telp || G.chat || G.zl || G.dead) return;
    const D = hyp(f.x - G.x, f.z - G.z); const R = hyp(f.x - o.r.px, f.z - o.r.pz); if (KT.ruang(f.x, f.z) >= 0 || R < 2.2 || R > 25 || D > 9 || !bolehDi(G, o)) return; if (OB().sibuk && D > 3) return; const p = tempat(G); if (p) mulai(G, o, p);
  }
  // ---------- adegan
  const suaraJ = n => { const b = ambilSuara(n); if (b) b(n === 'buk' ? .55 : n === 'peluit' ? .5 : .7); };
  async function mulai(G, o, di) {
    o.jukir = 1; const B = siapB, f = G.foot, p = new B.TukangParkir(THREE, { loadAsync: async () => B.g }, klonTulang, MODEL_DIR), akar = new THREE.Group(), q = J = { G, o, p, akar, st: 'cegat', s: { g: p.grup, tg: 2, o: null } }; G.parkir = q; p.g = TEK; f.v = f.vn = 0; G.aksi = null;
    const hidup = () => J === q; await p.muat(); if (!hidup()) return; p.biaya = JUKIR_K.biaya; p._ucap = j => hidup() && ucapan(j); p.on = { suara: suaraJ, kemajuan: (d, s) => hidup() && daya(d, s), goyang: () => navigator.vibrate?.(25), uang: n => hidup() && bayaran(n) };
    akar.position.set(f.x, f.y, f.z); akar.rotation.y = f.h - Math.PI / 2; scene.add(akar, p.grup); p.grup.position.set(di.x, tanah(di.x, di.z), di.z); p.grup.rotation.y = p._arah(p.grup.position, akar.position); OB().batal(); document.body.classList.add('parkir'); G.cyT = 0; q.tatap = [.55, -.55, .8, -.8, 1.1, -1.1, .3, -.3].map(k => ({ h: di.a + k, w: KT.sinarK(f.x, f.z, di.a + k + Math.PI, 3.9) - Math.max(0, 1.2 - garisM(G, f.x, f.z, -Math.cos(di.a + k), -Math.sin(di.a + k), 3.6)) - Math.abs(Math.abs(k) - .55) - tutup(f.x + Math.cos(di.a) * 1.5, f.z - Math.sin(di.a) * 1.5, f.x - Math.cos(di.a + k) * 3.6, f.z + Math.sin(di.a + k) * 3.6) * 2 - tutup(f.x, f.z, f.x - Math.cos(di.a + k) * 3.6, f.z + Math.sin(di.a + k) * 3.6) * 2 })).sort((a, b) => b.w - a.w)[0].h;
    suaraDulu(); await p.cegat(akar, p.grup.position.clone()); if (!hidup()) return; q.st = 'pilih'; tampil();
  }
  // habis berantem: gilirannya ditunggu parkir.js, jadi tidak ada yang saling potong
  const UCAP_J = { sindir: 'parkirSindir', kalah: 'parkirKalah', aduh: 'parkirAduh', menang: 'parkirMenang' };
  function ucapan(j) { const q = J, s = q.s; if (j === 'cegat') OB().main('parkir', s, 'c'); else if (UCAP_J[j]) return new Promise(ok => { OB().main(UCAP_J[j], s, 'c', { selesai: ok }); nanti(12, ok); }); else if (j === 'makasih') Promise.resolve().then(() => J === q && selesai('bayar')); }
  function bayaran(n) { uang(n); toast(n > 0 ? 'Dikasih Rp' + n.toLocaleString('id-ID') : 'Parkir Rp' + (-n).toLocaleString('id-ID'), n > 0 ? 'Tukang parkirnya minta damai' : J.st === 'gelut' ? 'Kalah sama koran' : 'Dibantu atur motornya', 2.4, n > 0 ? 'ok' : 'bad'); hud(1); }
  // makanan ditaruh dulu di tanah di sampingnya, diambil lagi setelah selesai. Ordernya sendiri tidak disentuh
  function taruhTas() { const { G, o, akar, p } = J, a = Math.atan2(-(p.grup.position.z - akar.position.z), p.grup.position.x - akar.position.x), m = BR.model(o.brg); BR.lepas(RD); if (!m) return; const k = [1, -1].map(s => a + s * 1.9).sort((x, y) => KT.sinarK(akar.position.x, akar.position.z, y, 1.2) - KT.sinarK(akar.position.x, akar.position.z, x, 1.2))[0]; const x = akar.position.x + Math.cos(k) * .75, z = akar.position.z - Math.sin(k) * .75; m.position.set(x, tanah(x, z) + .01, z); scene.add(m); J.tas = m; }
  // badan driver dipinjamkan ke pemutar klip parkir.js selama adegan
  function pinjamRD() { const A = new siapB.Aktor(THREE, RD.badan, [...Object.values(TOKOH.driver.lv[0].klip), ...siapB.klip]); RD.alat = 1; RD.tata(); RD.badan.traverse(n => { if (n.isMesh) n.frustumCulled = false; }); A.putar('diam', { lebur: 0 }); return J.A = A; }
  function kembalikanRD(q) { if (q.A) { q.A.m.stopAllAction(); q.A.m.uncacheRoot(RD.badan); q.A = null; } RD.alat = 0; RD.tata(); RD.main('diam', { fade: 0, ulang: 1 }); if (q.tas) { scene.remove(q.tas); q.tas = null; } }
  function pilih(bayar) {
    const q = J; if (!q || q.st !== 'pilih') return; q.st = bayar ? 'bayar' : 'nolak'; tampil(); q.sisi = undefined;
    if (bayar) { taruhTas(); OB().main('parkirKasih', q.s, 'c'); q.p.bayar(q.akar, pinjamRD()).catch(e => gagal(q, e)); return; }
    OB().main('parkirNolak', q.s, 'c'); nanti(durasi(akhir.dparkirnolak) + .1, () => { if (J !== q) return; taruhTas(); q.st = 'gelut'; tampil(); q.p.berantem(q.akar, pinjamRD()).then(h => J === q && selesai(h)).catch(e => gagal(q, e)); });
  }
  const gagal = (q, e) => { console.warn('[jukir] ' + e.message); if (J === q) selesai('batal'); }; // jangan sampai pemain terkunci di adegan
  function selesai(hasil) {
    const q = J, { G, o, p } = q; J = null; G.parkir = null; p.drv = null; p.a.tugas.length = 0; p._ucap = () => { }; p.on = {}; samakan(q); kembalikanRD(q); scene.remove(q.akar); if (G.aktif.includes(o)) BR.pegang(RD, o.brg); document.body.classList.remove('parkir'); tampil(); hud(1); save(); buangSisa(); sisa = { p, t: 0, G, atur: hasil !== 'menang' }; if (sisa.atur) bantu(sisa);
  }
  // dibayar: dia ke samping depan motor (kelihatan, tidak menghalangi), menghadap motornya, lalu melambai-lambai mengatur
  async function bantu(s) { const { p, G } = s, g = p.grup, c = [[2.7, 1.9], [2.7, -1.9], [1.2, 2.1], [1.2, -2.1], [-1.9, 1.5], [-1.9, -1.5]].map(([a, b], i) => [G.x + a * Math.cos(G.h) + b * Math.sin(G.h), G.z - a * Math.sin(G.h) + b * Math.cos(G.h), i]).filter(([x, z]) => KT.ruang(x, z) < 0 && KT.sinarK(G.x, G.z, Math.atan2(-(z - G.z), x - G.x), 3.6) > hyp(x - G.x, z - G.z) + .3).sort((a, b) => KT.J.aspal(a[0], a[1]) - KT.J.aspal(b[0], b[1]) || a[2] - b[2])[0]; if (!c) return; const v = new THREE.Vector3(c[0], g.position.y, c[1]); s.jalan = 1; await p._jalan(p.a, g, v, 'jalan', 1.4, p._arah(v, { x: G.x, z: G.z })); s.jalan = 0; }
  function buangSisa() { if (!sisa) return; buangP(sisa.p); sisa = null; }
  function buangP(p) { p.a?.m.stopAllAction(); for (const x of p.fx) { x.s.removeFromParent(); x.s.material.dispose(); } p.fx.length = 0; scene.remove(p.grup); p.grup.traverse(n => n.isSkinnedMesh && n.skeleton.dispose()); }
  // ---------- tiap bingkai
  function samakan(q) { const f = q.G.foot, a = q.akar; if (!f) return; f.x = a.position.x; f.z = a.position.z; f.h = norm(a.rotation.y + Math.PI / 2); }
  const pijak = (g, dt) => { g.position.y += (tanah(g.position.x, g.position.z) - g.position.y) * Math.min(1, dt * 12); };
  function step(dt) { // pengganti kakiStep selama adegan
    const q = J, f = q.G.foot, a = q.akar, g = q.p.grup; if (!q.p.a) return RD.step(dt); q.p.perbarui(dt, q.A || null); if (J !== q) return; pijak(g, dt); pijak(a, dt);
    if (!q.A) { a.rotation.y += norm(Math.atan2(-(g.position.z - a.position.z), g.position.x - a.position.x) - Math.PI / 2 - a.rotation.y) * Math.min(1, dt * 7); RD.lihat = null; RD.main(BR.klip(RD, 'diam')); RD.step(dt); } samakan(q); f.v = f.vn = 0; f.y = a.position.y; if (!q.A) q.G.ch = norm(q.G.ch + norm(q.tatap - q.G.ch) * Math.min(1, dt * 5)); // kamera di atas bahu, tukang parkirnya kelihatan datang
  }
  function stepSisa(dt) { const s = sisa; if (!s) return; const G = s.G, g = s.p.grup, c = G.foot || G, D = hyp(g.position.x - c.x, g.position.z - c.z); s.t += dt; if (D > JUKIR_K.buang || (s.t > 60 && D > 12)) return buangSisa(); if (!s.jalan) { const k = s.atur && s.t < 45 && hyp(g.position.x - G.x, g.position.z - G.z) < 7 ? 'atur' : 'tunggu'; if (s.p.a.nama !== k && !s.p.a._s) s.p.a.putar(k, { lebur: .35 }); } s.p.perbarui(dt, null); pijak(g, dt); }
  // kamera dari samping. Arahnya dipilih sekali: cukup lega, dan tidak terhalang motor atau mobil
  const arahK = new THREE.Vector3(), MIRING = [0, .35, -.35, .7, -.7], halang = (c, a, l, m, r) => { let b = 0; for (let q = .5; q <= l + .6; q += .3) b = Math.max(b, r - hyp(c.x + Math.cos(a) * q - m.x, c.z - Math.sin(a) * q - m.z)); return b; };
  // garis pandang dari kamera (x, z) ke satu titik: 0 = bersih, 1 = ada pohon, tiang, atau tembok
  function tutup(px, pz, x, z) { const l = hyp(px - x, pz - z); return l > .3 && KT.sinarK(px, pz, Math.atan2(-(z - pz), x - px), l) < l - .2 ? 1 : 0; }
  function pilihSisi(q, jauh) {
    const { garis: d, tengah: c } = q.p, G = q.G, MT = [-.7, 0, .7].map(k => ({ x: G.x + Math.cos(G.h) * k, z: G.z - Math.sin(G.h) * k })), dekat = CARS.filter(m => hyp(m.x - c.x, m.z - c.z) < 8); let b = null;
    for (const s of [1, -1]) for (const y of MIRING) { const a = Math.atan2(-d.x * s, -d.z * s) + y, l = Math.min(KT.sinarK(c.x, c.z, a, jauh + .4) - .3, jauh), kx = c.x + Math.cos(a) * l, kz = c.z - Math.sin(a) * l, w = l - Math.abs(y) * .9 - [-1.5, -.6, .6, 1.5].reduce((n, k) => n + tutup(c.x + d.x * k, c.z + d.z * k, kx, kz) * (Math.abs(k) < 1 ? 1.6 : .5), 0) - Math.max(...MT.map(m => halang(c, a, l, m, 1.25))) * 3 - dekat.reduce((n, m) => Math.max(n, halang(c, a, l, m, 1.9)), 0) * 1.5 + (s > 0 ? .25 : 0); if (!b || w > b.w) b = { w, s, y, l }; }
    q.sisi = b.s; q.yaw = b.y; q.lega = Math.max(1.6, b.l); el('jkT').classList.toggle('balik', b.s < 0);
  }
  function kamera(rasio) {
    const q = J; if (!q || !q.A || !q.p.garis) return null; const p = q.p, jauh = rasio < 1 ? 4.6 : 3.9; if (q.sisi === undefined) pilihSisi(q, jauh);
    p.sisi = q.sisi; const k = p.kamera(Math.min(q.lega, jauh)); arahK.subVectors(k.posisi, k.lihat); const l = hyp(arahK.x, arahK.z), a = Math.atan2(-arahK.z, arahK.x) + q.yaw, e = Math.min(l, KT.sinarK(k.lihat.x, k.lihat.z, a, l + .3) - .25 > q.lega ? l : q.lega); k.posisi.set(k.lihat.x + Math.cos(a) * e, k.posisi.y, k.lihat.z - Math.sin(a) * e);
    const [u, v] = [p.a, q.A].map(o => new THREE.Vector3().setFromMatrixPosition(o.tulang.Bip01Pelvis.matrixWorld)), lebar = Math.max(rasio < 1 ? 1.95 : 2.4, hyp(u.x - v.x, u.z - v.z) + 1.5); // yang jatuh terduduk tetap masuk gambar
    const f = 2 * Math.atan(Math.max(lebar / 2 / rasio, 1.18) / e) * 57.3; return { posisi: k.posisi, lihat: k.lihat, fov: clamp(f, 32, 74) };
  }
  // orang di antara kamera dan adegannya. Pejalan kaki yang sudah disembunyikan baru muncul lagi setelah adegannya selesai dan tidak lagi menutupi pemain
  const umpet = new Set(), antara = (x, z, px, pz) => { const c = cam.position, dx = px - c.x, dz = pz - c.z, l = hyp(dx, dz) || 1, m = ((x - c.x) * dx + (z - c.z) * dz) / l; return m > 0 && m < l - .2 && Math.abs((x - c.x) * dz - (z - c.z) * dx) / l < .8; }, mepet = (x, z) => hyp(x - cam.position.x, z - cam.position.z) < 1.3;
  function menutup(x, z) { const q = J; if (!q || !q.p.a) return false; const a = q.akar.position, g = q.p.grup.position; return mepet(x, z) || [0, .5, 1].some(k => antara(x, z, a.x + (g.x - a.x) * k, a.z + (g.z - a.z) * k)); }
  function saring() {
    if (J) { for (const o of PED) if (menutup(o.x, o.z)) { o.g.visible = false; umpet.add(o.g); } return; } if (!umpet.size) return;
    const G = kini(), c = G && (G.foot || G); for (const g of umpet) { const { x, z } = g.position; if (!g.parent || !c || !(G.ct > 0 || mepet(x, z) || antara(x, z, c.x, c.z))) { g.visible = true; umpet.delete(g); } }
  }
  // ---------- tombol dan batang tenaga
  function tampil() { const s = J?.st; LAYARJ.hidden = !(s === 'pilih'); el('jkP').hidden = s !== 'pilih'; el('jkT').hidden = true; }
  function daya(d, s) { LAYARJ.hidden = el('jkT').hidden = !J.p.f; el('jkD').style.width = d * 100 + '%'; el('jkS').textContent = Math.ceil(s); if (d >= .985 || d <= .015 || s <= 0) LAYARJ.hidden = true; }
  const ketuk = () => { if (J?.p.f && !J.G.pause) { J.p.ketuk(); navigator.vibrate?.(8); return true; } return false; };
  el('jkB').onclick = () => pilih(1); el('jkN').onclick = () => pilih(0); addEventListener('pointerdown', e => { if (J && !e.target.closest('button')) ketuk(); });
  function tombol(k) { if (k === 'e' || k === 'enter' || k === ' ') return ketuk(); if (J.st === 'pilih' && (k === '1' || k === '2')) { pilih(k === '1'); return true; } return false; }
  // permainan berhenti di tengah adegan (pulang ke menu)
  function bersih() { if (J) { const q = J; J = null; q.G.parkir = null; if (q.p.a) buangP(q.p); scene.remove(q.akar); kembalikanRD(q); document.body.classList.remove('parkir'); tampil(); } buangSisa(); }
  return { undi, cek, step, stepSisa, kamera, tombol, pilih, ketuk, bersih, siapkan, menutup, saring, get kini() { return J; }, get sisa() { return sisa; }, get siap() { return !!siapB; } };
}
