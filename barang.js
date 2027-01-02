// Barang bawaan, serah terima, dan orang di dalam resto dan pabrik. Hanya dipakai kota Bandung.
// Barangnya dari public/models/orang/bawaan.js: makanan ditenteng (kresek, kantong kertas, es teh), paket digendong (kardus, paket plastik, karung).
const BARANG_K = {
  dekat: 45, buang: 62,               // meter: orang di dalam ruangan mulai dipasang dan dibuang
  isi: HEMAT ? [2, 2] : [2, 4],       // banyaknya pengunjung tiap ruangan
  maks: HEMAT ? 4 : 7,                // pengunjung di semua ruangan di sekitar pemain
};
function buatBarang({ scene, KT, hyp }) {
  let B = null; const TUNGGU_K = [], RU = new Map(), JARI = /^Bip01_R_Finger(0|01|02|12|22|32|42)$/;
  // pembungkus supaya orang di game ini bisa dipakai bawaan.js, yang memakai kelas Aktor
  const ak = U => U.ak || (!U.badan ? null : (() => { const M = TOKOH[U.nama], tulang = {}; for (const n in U.tulang) tulang[n.replace(/[\s._]/g, '')] = U.tulang[n];
    U.jari = Object.keys(U.tulang).filter(n => JARI.test(n)).map(n => U.tulang[n]);
    const a = U.ak = { U, badan: U.badan, tulang, k: { diam: M.lv[0].klip.diam }, get nama() { const n = U.nama0 || ''; return /_box$/.test(n) ? 'bawa_box' : n; }, putar(n, { lebur = .25 } = {}) { U.main(n, { fade: lebur }); }, sekali(n, { lebur = .2 } = {}) { U.main(n, { fade: lebur, ulang: 1 }); return new Promise(ok => TUNGGU_K.push({ U, n, ok })); } };
    U.bungkus = () => B.bawa(a); return a; })());
  const bawa = U => B && U.ak ? B.bawa(U.ak) : null, gendong = U => { const j = bawa(U); return !!j && !B.ditenteng(j); };
  const pegang = (U, j) => { if (!B || !j || !ak(U)) return false; B.pegang(U.ak, j); U.tata(); return true; }, lepas = U => { if (bawa(U)) { B.lepas(U.ak); U.tata(); } };
  return {
    async muat() { const d = MODEL_DIR + DIR_O, { Bawaan } = await import(new URL(d + 'bawaan.js', document.baseURI).href), q = new Bawaan(THREE, scene, { loadAsync: async u => bacaGlb(await ambilBerkas(u)) }, d); await q.muat(); B = q; },
    // klip masuk dan keluar box ada di file terpisah, dimuat paling akhir
    async muatAksi() { const g = await bacaGlb(await ambilBerkas(MODEL_DIR + DIR_O + ORANG_J.driver.fileAksi)), lv = TOKOH.driver.lv[0]; for (const k of g.animations) if (/^(masuk_box|ambil_box|bayar)$/.test(k.name)) lv.klip[k.name] = ringkas(k, lv.a); },
    get siap() { return !!B; }, acak: pk => B?.acak(pk ? 'paket' : 'makanan'), bawa, gendong, pegang, lepas, hapus: U => { if (B && U.ak) { B.hapus(U.ak); U.ak = null; } },
    klip: (U, n) => B && U.ak ? B.klip(U.ak, n) : n, serah: (U, V) => B.serah(ak(U), ak(V)),
    // serah terima yang belum selesai dibatalkan, tangan semua orang di L dikosongkan
    batal(L) { if (!B) return; B.p.length = TUNGGU_K.length = 0; for (const d of B.o.values()) d.tr = 0; L.forEach(lepas); },
    // barang yang ditaruh di depan pintu. null = pakai kardus
    model: j => { const m = B?.model[j]; if (!m || j === 'kardus') return null; const g = m.clone(), q = new THREE.Group(), b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()); g.position.set(-c.x, -b.min.y, -c.z); q.add(g); return q; },
    step(dt) { if (!B) return; for (let i = TUNGGU_K.length; i--;) { const q = TUNGGU_K[i]; if (q.U.habis || q.U.now !== q.n) { TUNGGU_K.splice(i, 1); q.ok(); } } B.perbarui(dt); },
    // ---------- pengunjung resto dan pekerja pabrik: duduk dan antre di titik dari bangunan.json
    RU, ruangan(x, z) {
      for (const [k, q] of RU) if (hyp(q.b.x - x, q.b.z - z) > BARANG_K.buang) { q.orang.forEach(o => lepasOrang(o.g)); RU.delete(k); }
      for (const b of KT.ruangDekat(x, z, BARANG_K.dekat)) { const k = Math.round(b.x * 8) + ',' + Math.round(b.z * 8); let q = RU.get(k); if (!q) { const t = KT.Bg.data[b.jenis].titik, h = Math.abs(Math.sin(b.x * 3.7 + b.z * 9.1) * 7919) % 1, n = BARANG_K.isi[0] + Math.floor(h * (BARANG_K.isi[1] - BARANG_K.isi[0] + 1)), D = t.duduk.map(p => [p, 'duduk']), A = t.antre.map(p => [p, 'antre']), K = (t.pekerja || []).map(p => [p, 'kerja']), g = h * 97 | 0; D.push(...D.splice(0, g % D.length)); K.push(...K.splice(0, g % (K.length || 1)));
          RU.set(k, q = { b, orang: [], mau: K.length ? [K[0], A[0], K[1], D[0]].slice(0, n) : [D[0], A[0], D[1], n > 3 ? A[1] : D[2]].slice(0, n), no: g }); }
        if (!q.mau.length || [...RU.values()].reduce((a, r) => a + r.orang.length, 0) >= BARANG_K.maks) continue;
        const [[u, v, p, y], j] = q.mau.shift(), i = q.no + q.orang.length * 3, jk = i % 2 ? 'f' : 'm', kl = j === 'duduk' ? ['duduk_lihat', 'duduk_ngobrol', 'duduk_dengar', 'duduk'][i % 4] : j === 'kerja' ? ['diam', 'ngobrol', 'pinggang'][i % 3] : ['hpdiri', 'diam', 'arloji'][i % 3], g = warga(j === 'kerja' ? 'm' : jk, i, kl), [gx, gz] = KT.lokal(b, u, v);
        g.position.set(gx, .17 + y, gz); g.rotation.y = b.putar + p + Math.PI / 2; scene.add(g); q.orang.push({ g, j, x: gx, z: gz }); return; } }, // satu orang tiap kali supaya tidak tersendat
    // pemain tidak menembus orang yang duduk atau antre
    desak(f) { for (const q of RU.values()) for (const o of q.orang) { const dx = f.x - o.x, dz = f.z - o.z, d = hyp(dx, dz); if (d < .46 && d > .001) { f.x = o.x + dx / d * .46; f.z = o.z + dz / d * .46; } } },
    kosongkan() { for (const q of RU.values()) q.orang.forEach(o => lepasOrang(o.g)); RU.clear(); },
  };
}
