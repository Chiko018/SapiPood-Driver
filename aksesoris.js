// Aksesori motor: katalog dan harga, pemasangan ke motor, lampu malam, peta di HP, dan suara mesin rekaman.
// Modelnya dipasang oleh public/models/aksesori/aksesori.js, suaranya oleh public/models/suara/suara.js. Semuanya baru diunduh waktu dipakai.
// Simpanan: S.aks = { punya: [id yang sudah dibeli], pasang: { idMotor: { kategori: id } } }
const AKSESORI = [ // isi: [id, nama, harga, warna lampu kolong]
  { id: 'knalpot', nama: 'Knalpot', isi: [['knalpot-racing', 'Racing', 75000], ['knalpot-corong', 'Corong', 90000], ['knalpot-kembar', 'Kembar', 150000]] },
  { id: 'lampu', nama: 'Lampu', isi: [['lampu-tembak', 'Lampu tembak', 60000], ['biled', 'Biled', 120000]] },
  { id: 'kolong', nama: 'Lampu kolong', isi: [['kolong-biru', 'Biru', 50000, '#2f6bff'], ['kolong-merah', 'Merah', 50000, '#ff2a22'], ['kolong-hijau', 'Hijau', 50000, '#22ff55'], ['kolong-ungu', 'Ungu', 50000, '#a838ff'], ['kolong-pelangi', 'Pelangi', 100000, 'pelangi']] },
  { id: 'stang', nama: 'Holder HP', isi: [['holder-hp', 'Biasa', 25000], ['holder-hp-payung', 'Payung', 45000]] },
  { id: 'spion', nama: 'Spion', isi: [['spion-bulat', 'Bulat', 30000], ['spion-tajam', 'Tajam', 40000]] },
  { id: 'visor', nama: 'Visor', isi: [['visor', 'Visor', 35000]] },
  { id: 'handguard', nama: 'Pelindung tangan', isi: [['handguard', 'Pelindung tangan', 40000]] },
  { id: 'bendera', nama: 'Bendera', isi: [['bendera', 'Bendera', 15000]] },
  { id: 'helm', nama: 'Tanduk helm', isi: [['tanduk-helm', 'Tanduk helm', 30000]] },
  { id: 'atasbox', nama: 'Atas box', isi: [['baling-baling', 'Baling-baling', 20000], ['boneka-sapi', 'Boneka sapi', 50000], ['toa', 'Toa', 60000], ['neon-box', 'Neon box', 75000], ['telolet', 'Telolet', 80000], ['speaker', 'Speaker', 120000]] },
];
// urutan gambar kecil di public/aksesori.webp (5 kolom), dibuat oleh tools/gambar_aksesori.js
const GAMBAR_AKS = AKSESORI.filter(k => k.id !== 'kolong').flatMap(k => k.isi.map(q => q[0])), KLAKSON_AKS = { telolet: 'telolet', toa: 'toa' };
const barangAks = id => { for (const k of AKSESORI) for (const q of k.isi) if (q[0] === id) return { kat: k.id, id, nama: q[1], harga: q[2], warna: q[3] }; };

function buatAksesoris({ S, layar }) {
  // rapikan simpanan: hanya barang yang dikenal, dan yang terpasang harus yang dimiliki
  const A0 = S.aks && typeof S.aks === 'object' ? S.aks : {}, PUNYA = AKSESORI.flatMap(k => k.isi.map(q => q[0])).filter(id => Array.isArray(A0.punya) && A0.punya.includes(id)), PASANG = {};
  for (const m of MOTOR) { PASANG[m.id] = {}; const q = A0.pasang?.[m.id] || {}; for (const k of AKSESORI) if (PUNYA.includes(q[k.id]) && barangAks(q[k.id]).kat === k.id) PASANG[m.id][k.id] = q[k.id]; } S.aks = { punya: PUNYA, pasang: PASANG };
  let aks = null, janji = null; const di = id => S.aks.pasang[id] || {}, KHUSUS = /^(lampu_biled|ring_biled|lampu_tembak|led_speaker|layar_hp)$/;
  const muat = () => janji ||= import(new URL(MODEL_DIR + 'aksesori/aksesori.js', document.baseURI).href).then(async ({ Aksesori }) => { const a = new Aksesori(THREE, { loadAsync: async u => { const g = await bacaGlb(await ambilBerkas(u)); satukan(g.scene); return g; } }, MODEL_DIR + 'aksesori/'); await a.data(); return aks = a; }).catch(e => { janji = null; throw e; });
  // bagian polos (tanpa gambar) dalam satu benda digambar sekali saja: warna, kasar, dan logamnya dipindah ke palet kecil. Bentuk dan rupanya tetap
  function satukan(akar) {
    const G = []; akar.traverse(o => { const L = o.children.filter(n => n.isMesh && !n.material.map && !n.material.transparent && !n.material.emissive.getHex() && !n.material.clearcoat && !KHUSUS.test(n.material.name) && !n.children.length); for (const sisi of [0, 2]) { const q = L.filter(n => n.material.side === sisi); if (q.length > 1) G.push([o, q, sisi]); } });
    for (const [o, L, sisi] of G) {
      const N = L.length, c = new Uint8Array(N * 4), r = new Uint8Array(N * 4), p = [], n = [], uv = [], ix = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
      L.forEach((m, i) => { const q = m.material, h = q.color.getHex(THREE.SRGBColorSpace), g = m.geometry, a = g.attributes, b0 = p.length / 3; c.set([h >> 16, h >> 8 & 255, h & 255, 255], i * 4); r.set([255, Math.round(q.roughness * 255), Math.round(q.metalness * 255), 255], i * 4); m.updateMatrix(); nm.getNormalMatrix(m.matrix);
        for (let k = 0; k < a.position.count; k++) { v.fromBufferAttribute(a.position, k).applyMatrix4(m.matrix); p.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, k).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); uv.push((i + .5) / N, .5); } if (g.index) for (let k = 0; k < g.index.count; k++) ix.push(b0 + g.index.getX(k)); else for (let k = 0; k < a.position.count; k++) ix.push(b0 + k); m.removeFromParent(); g.dispose(); });
      const pal = (d, cs) => { const t = new THREE.DataTexture(d, N, 1); t.colorSpace = cs; t.needsUpdate = true; return t; }, rm = pal(r, THREE.NoColorSpace), g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(ix);
      const M = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: 'gabungan', map: pal(c, THREE.SRGBColorSpace), roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, side: sisi })); o.add(M);
    }
  }
  // box di belakang motor, ukurannya sama dengan tas() di models.js
  const kotak = new THREE.BoxGeometry(.51, .485, .45).translate(0, .2425, 0); function boxSemu(akar, glb) { const m = { isMesh: true, geometry: kotak, matrixWorld: new THREE.Matrix4() }; return { updateWorldMatrix() { m.matrixWorld.copy(akar.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(...MODEL_C[glb].titikBox)); }, traverse(f) { f(m); } }; }
  // samakan isi motor (hasil modelBaru) dengan set { kategori: id }. Boleh dipanggil berulang, yang sudah sama dilewati
  async function tempel(g, set, driver, peta) { // peta = layar HP-nya menampilkan peta (di jalan)
   
    const m = g?.levels?.[0]?.object; if (!m) return; const glb = g.userData.kunci, mau = m.userData.mau ||= {}, kerja = []; if (g.levels[1]) g.levels[1].distance = Object.keys(set).length ? 45 : g.userData.glb.jarakLOD?.[1] ?? 20;
    for (const { id: kat } of AKSESORI) { if (kat === 'helm') continue; const id = set[kat] || null; if ((mau[kat] || null) === id) continue; mau[kat] = id; kerja.push((async () => {
      if (!id) return kat === 'kolong' ? aks?.kolong(m, null) : aks?.lepas(m, kat); const a = await muat(); if (mau[kat] !== id) return; if (kat === 'kolong') return void a.kolong(m, barangAks(id).warna); await a.model(id); if (mau[kat] !== id) return;
      const L = await a.pasang(m, glb, id, { box: boxSemu(a._akar(m), glb) }); if (!L) return; if (mau[kat] !== id) return mau[kat] ? 0 : a.lepas(m, kat);
      const byg = /^(knalpot|atasbox|bendera)$/.test(kat); for (const o of L) o.traverse(n => { if (n.isMesh) { n.castShadow &&= byg; n.receiveShadow = true; } });
      if (kat === 'stang') { const q = a.layarHP(m); if (q && peta) { q.map = q.emissiveMap = layar; q.emissive.set('#fff'); q.emissiveIntensity = .55; q.color.set('#fff'); q.needsUpdate = true; } }
    })().catch(e => { if (mau[kat] === id) mau[kat] = null; console.error('[aksesori] ' + id + ': ' + e.message); })); }
    if (driver) { const id = set.helm || null, U = driver.userData; if ((U.mauHelm || null) !== id) { U.mauHelm = id; kerja.push((async () => { if (!id) return aks?.lepasHelm(driver); const a = await muat(); await a.model(id); if (U.mauHelm === id && !await a.pasangHelm(driver, id)) U.mauHelm = null; if ((U.mauHelm || null) !== id) a.lepasHelm(driver); })().catch(e => { U.mauHelm = null; console.error('[aksesori] ' + id + ': ' + e.message); })); } }
    await Promise.all(kerja);
  }
  // tiap bingkai: yang bergerak, lampu malam, dan cahaya di tanah yang tetap rata waktu motornya miring
  const QM = new THREE.Quaternion(), ZS = new THREE.Vector3(0, 0, 1), RATA = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), PS = { CahayaKolong: [0, .02, 0], Sorot: [0, .02, -5.5] };
  function step(g, dt, v, malam, miring = 0) {
    const m = g?.levels?.[0]?.object, mau = m?.userData.mau; if (!aks || !mau) return; aks.perbarui(m, dt, Math.abs(v)); const on = malam > .3; if (mau.lampu && !!m.userData.nyala !== on) aks.nyala(m, on);
    if (mau.kolong || mau.lampu) { QM.setFromAxisAngle(ZS, miring); for (const n in PS) { const o = aks._akar(m).children.find(q => q.name === n); if (!o) continue; if (n === 'CahayaKolong') { o.material.opacity = .9 * malam; o.visible = malam > .04; } o.position.set(...PS[n]).applyQuaternion(QM); o.quaternion.copy(QM).multiply(RATA); } }
  }
  return { tempel, step, muat, di, punya: id => S.aks.punya.includes(id), knalpot: id => (di(id).knalpot || 'knalpot-standar').slice(8), klakson: id => KLAKSON_AKS[di(id).atasbox] || 'klakson-standar', get aks() { return aks; },
    beli(id, motor) { const b = barangAks(id); if (S.aks.punya.includes(id) || S.uang < b.harga) return false; S.uang -= b.harga; S.aks.punya.push(id); S.aks.pasang[motor][b.kat] = id; return true; },
    pasang(id, motor) { if (S.aks.punya.includes(id)) S.aks.pasang[motor][barangAks(id).kat] = id; }, lepas(kat, motor) { delete S.aks.pasang[motor][kat]; } };
}

// suara mesin dari rekaman: knalpot standar, racing, corong, atau kembar. Suara buatan kode (mesin.js) hanya dipakai kalau rekamannya gagal diunduh
// KERAS dipilih supaya knalpot paling berisik pun masih 6 dB di bawah omongan orang
function buatMesinRekam(AC, KERAS = .25) {
  let sm = null, kunci = '', gagal = 0, lama = null, minta = 0, jenis = null; const siap = import(new URL(MODEL_DIR + 'suara/suara.js', document.baseURI).href).then(async ({ SuaraMotor }) => { const s = new SuaraMotor(MODEL_DIR + 'suara/', AC); s._v = KERAS; await s.mulai(); s.nyalakan = async () => { if (s.hidup) return; await s._main('starter', 2); s.hidup = 'tunggu'; s.t0 = s.t + .7; }; sm = s; if (jenis) pilih(...jenis); }).catch(e => { gagal = 1; console.error('[suara] ' + e.message); });
  function pilih(glb, kn) { jenis = [glb, kn]; if (!sm || kunci === glb + kn) return; const k = kunci = glb + kn; return sm.pilih(glb, kn).catch(e => { if (k === kunci) { gagal = 1; console.error('[suara] ' + e.message); } }); }
  return { siap, pilih, get sm() { return sm; }, get rpm() { return sm?.rpm || 0; }, get kunci() { return kunci; },
    step(dt, hidup, B, v, gas, kn = 'standar', bisu = false, kuat = 1) { // hidup = mesinnya menyala, bisu = suaranya ditahan (jeda atau dimatikan di setelan)
      if (gagal) return (lama ||= buatMesin(AC)).step(dt, hidup && !bisu, B, v, gas); pilih(B.glb, kn); if (!sm?.L) return; const vol = bisu ? 0 : KERAS * kuat; if (sm.volume !== vol) sm.volume = vol;
      if (hidup) { if (!sm.hidup && !minta) { minta = 1; sm.nyalakan().catch(() => { }).then(() => minta = 0); } } else if (sm.hidup) sm.matikan(); if (!bisu || !hidup) sm.perbarui(dt, v, gas ? 1 : 0); } };
}
