// Pemuat model kendaraan: membaca public/models/vehicles.json lalu file .glb di folder yang sama.
// Bentuk model tidak diubah sama sekali. Yang diatur hanya warna material 'cat', putaran roda, belokan setir, dan tingkat detail.
// Sumbu file: depan = -z, kanan = +x. Sumbu di dalam game: depan = +x, kanan = +z. Satuan meter.
let MODEL_C = {}, MODEL_SIAP = false; const MODEL = {}, MODEL_DIR = 'public/models/', DUDUK0 = [-.22, .80, 0], TAS0 = [-.66, 1.055, 0];
const MOTOR_GLB = ['motor', 'rxking', 'soulgt', 'nmax', 'cub'], JAUH_LOD = HEMAT ? .4 : SENTUH ? .65 : 1;
const catat = (...a) => console.info('[kendaraan]', ...a), keGame = v => [-v[2], v[1], v[0]];
let pemuatG; async function bacaGlb(buf) {
  if (!pemuatG) pemuatG = (async () => { const dk = await MeshoptDecoder.ready.then(() => MeshoptDecoder, () => { catat('WebAssembly dilarang, pakai dekoder cadangan'); return MeshoptCadangan; }), g = new GLTFLoader(); g.setMeshoptDecoder(dk); g.register(p => { p.textureLoader = new THREE.TextureLoader(p.options.manager); return { name: 'gambar' }; }); return g; })();
  return (await pemuatG).parseAsync(buf, MODEL_DIR);
}
// berkas biner: diambil langsung, atau dari bungkus <nama>.js buatan tools/bungkus.py kalau hosting tidak mau mengirim .glb dan .hdr
const BERKAS = window.BERKAS = {}; async function ambilBerkas(f) {
  const siap = await window.LAYAR?.ambil(f); if (siap) return siap; // sudah diunduh layar loading
  const r = await fetch(f).catch(() => null); if (r?.ok) { const b = await r.arrayBuffer(); if (b.byteLength > 1000 && new Uint8Array(b)[0] !== 60) return b; }
  await new Promise((ok, no) => { const s = document.createElement('script'); s.src = f + '.js'; s.onload = ok; s.onerror = () => no(new Error(f + ' tidak ditemukan')); document.head.append(s); }); const t = BERKAS[f]; delete BERKAS[f]; return Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer;
}
const ambilJson = async f => { const b = await window.LAYAR?.ambil(f); if (b) return JSON.parse(new TextDecoder().decode(b)); const r = await fetch(f, { cache: 'no-cache' }); if (!r.ok) throw new Error(f + ' tidak ditemukan'); return r.json(); };
const urlGambar = async f => { const b = await window.LAYAR?.ambil(f); return b ? URL.createObjectURL(new Blob([b], { type: 'image/webp' })) : f; };
async function muatFile(f) {
  const a = new T.Group(); a.add((await bacaGlb(await ambilBerkas(MODEL_DIR + f))).scene); a.rotation.y = -Math.PI / 2;
  a.traverse(o => { if (!o.isMesh) return; const kaca = o.material.transparent; o.castShadow = !kaca; o.receiveShadow = true; }); return a;
}
// 'tekstur': pilihan warna berupa gambar, menggantikan material.map pada material yang disebut 'materialTekstur'
async function gambarWarna(a, c) {
  if (!c.tekstur) return null; let asli; a.traverse(o => { if (o.isMesh && o.material.name === c.materialTekstur) asli = o.material.map; }); const R = {};
  await Promise.all(c.tekstur.map(async f => new T.TextureLoader().loadAsync(await urlGambar(MODEL_DIR + f)).then(t => { if (/^blob/.test(t.image.src)) URL.revokeObjectURL(t.image.src); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (asli) { t.channel = asli.channel; t.repeat.copy(asli.repeat); t.offset.copy(asli.offset); t.rotation = asli.rotation; } R[f] = t; }, () => console.error('[kendaraan] ' + f + ' tidak ditemukan')))); return R;
}
async function muatModel(kunci, c) {
  const F = [].concat(c.file), lv = await Promise.all(F.map(f => muatFile(f).catch(e => { console.error('[kendaraan] ' + e.message); return null; }))), ada = lv.map((a, i) => a && { a, d: (c.jarakLOD || [0])[i] || 0 }).filter(Boolean); if (!ada.length) throw new Error('tidak ada file yang bisa dibaca'); ada[0].d = 0;
  ada[0].a.updateMatrixWorld(true); const k = new T.Box3().setFromObject(ada[0].a), s = k.getSize(V3()); return { kunci, c, lv: ada, gambar: await gambarWarna(ada[0].a, c), ud: { w: s.z / 2, l: Math.max(-k.min.x, k.max.x), h: s.y } };
}
// daftar = kunci yang dimuat (kosong: semua). kabar(kunci) dipanggil setiap satu kendaraan siap, kabar(null) setelah semuanya selesai
async function muatKendaraan(daftar, kabar) {
  try {
    const K = await ambilJson(MODEL_DIR + 'vehicles.json'); MODEL_C = K;
    await Promise.all((daftar || Object.keys(K)).filter(k => K[k]?.file).map(async k => { try { MODEL[k] = await muatModel(k, K[k]); kabar(k); } catch (e) { console.error('[kendaraan] ' + k + ' gagal: ' + e.message); } })); catat('terpasang: ' + Object.keys(MODEL).join(', '));
  } catch (e) { console.error('[kendaraan] ' + e.message); }
  MODEL_SIAP = true; kabar(null);
}
// cat: material disalin per warna, dipakai bersama oleh semua kendaraan yang warnanya sama
const CAT_C = {}; function warnai(g, c) { for (const m of g.userData.cat) { const a = m.userData.asli ||= m.material; m.material = c ? CAT_C[a.uuid + c] ||= (() => { const q = a.clone(), t = g.userData.gambar?.[c]; if (t) q.map = t; else q.color.set(c); return q; })() : a; } }
const warnaModel = k => MODEL_C[k]?.warna || (MODEL[k]?.gambar ? Object.keys(MODEL[k].gambar) : []), pilihBobot = L => { const b = k => MODEL_C[k].bobot || 1; let r = Math.random() * L.reduce((s, k) => s + b(k), 0); return L.find(k => (r -= b(k)) < 0) || L[0]; };
const modelAda = f => Object.keys(MODEL).filter(f);
// Salinan siap pakai. o.warna = warna cat, o.penuh = jarak detail tidak dikurangi (motor pemain)
function modelBaru(kunci, o = {}) {
  const m = MODEL[kunci]; if (!m) return null; const g = new T.LOD(), roda = [], setir = [], cat = [], rem = [], sein = [], c = m.c;
  for (const { a, d } of m.lv) { const q = a.clone(); q.traverse(n => { if ((c.roda || []).includes(n.name)) roda.push(n); if ((c.setir || []).includes(n.name)) setir.push(n); if (n.isMesh && n.material.name === (c.tekstur ? c.materialTekstur : 'cat')) cat.push(n); if (n.isMesh && n.material.name === 'sein') sein.push(n); if (n.isMesh && n.material.name === 'lampu_belakang') rem.push(n); }); g.addLevel(q, d * (o.penuh ? 1 : JAUH_LOD), .08); }
  const u = g.userData = { ...m.ud, glb: c, kunci, roda, setir, cat, rem, sein, gambar: m.gambar, r: c.jariRoda || .3, maks: (c.maksBelokDerajat || 30) * Math.PI / 180 };
  // poros setang motor, dipakai supaya tangan dan HP ikut berbelok
  if (setir.length && (c.tangan || setir[0].name === 'Setang')) { const n = setir[0], p = n.position, x = V3(0, 1, 0).applyQuaternion(n.quaternion); u.poros = { p: V3(...keGame([p.x, p.y, p.z])), s: V3(...keGame([x.x, x.y, x.z])).normalize() }; u.stang = new T.Group(); u.stang.position.copy(u.poros.p); g.add(u.stang); }
  if (warnaModel(kunci).length) warnai(g, o.warna || pick1(warnaModel(kunci))); return g;
}
const pick1 = a => a[Math.floor(Math.random() * a.length)];
// putar roda sejauh s meter, dan belokkan setir sebesar a radian (positif = kiri)
function gelinding(u, s) { if (u.roda) for (const n of u.roda) n.rotation.x = (n.rotation.x - s / u.r) % 6.28318; }
function belokkan(u, a) { if (!u.setir) return; a = Math.max(-u.maks, Math.min(u.maks, a)); u.belok = a; for (const n of u.setir) n.rotation.y = a; if (u.stang) u.stang.quaternion.setFromAxisAngle(u.poros.s, a); }
// letak pengendara: o = geseran badan, tg = genggaman kiri dan kanan, kk = pijakan kiri dan kanan
function dudukan(u) { const c = u?.glb; if (!c?.titikDuduk) return { o: [0, 0, 0] }; const o = keGame(c.titikDuduk).map((v, i) => v - DUDUK0[i]), t = L => L && { L: V3(...keGame(L[0])), R: V3(...keGame(L[1])) }; return { o, u, tg: t(c.tangan), kk: t(c.kaki) }; }
// box pengiriman: titik tengah alasnya tepat di titikBox. Tinggi alas dari pusat box 0,23 m
const ALAS_TAS = .23, tasDi = u => { const c = u?.glb; if (!c?.titikBox) return TAS0; const [x, y, z] = keGame(c.titikBox); return [x, y + ALAS_TAS, z]; };
// holder HP, ditaruh di dekat genggaman kiri dan ikut berbelok bersama setang
function holderHp(u) { const H = new T.Group(), l = M(new T.PlaneGeometry(.076, .156), new T.MeshStandardMaterial({ map: HP_T, emissive: '#fff', emissiveMap: HP_T, emissiveIntensity: .45 })), c = u.glb, t = c.tangan?.[0] || [-.28, .9, -.3], p = V3(...(c.hp ? keGame(c.hp) : [-t[2] + .05, t[1] + .13, -.10])); l.position.z = .0058; H.add(box(.084, .166, .010, mat('#15151a', .3)), l, box(.088, .05, .010, BLACK, 0, 0, -.012)); for (const s of [-1, 1]) H.add(box(.012, .06, .026, BLACK, s * .049, 0, .002)); H.position.copy(p).sub(u.poros.p); u.stang.add(H); const q = new T.Object3D(); q.position.copy(p); q.lookAt(-.30, 1.66, 0); H.quaternion.copy(q.quaternion); H.name = 'hpHolder'; return H; }
const cetakanGlb = () => Object.values(MODEL).flatMap(m => m.lv.map(q => q.a));
// lampu rem dan sein kendaraan lain: material menyala dipakai bersama
const NYALA_M = {}, nyalakan = (L, on, k) => { for (const n of L) { const a = n.userData.asli ||= n.material; n.material = on ? NYALA_M[a.uuid] ||= (() => { const q = a.clone(); if (!q.emissiveMap && !q.emissive.getHex()) q.emissive.set(k); q.emissiveIntensity = 7; return q; })() : a; } };
const lampuRem = (u, on) => { u.remOn = on; nyalakan(u.rem || [], on, '#ff1a10'); }, lampuSein = (u, on) => { u.seinOn = on; nyalakan(u.sein || [], on, '#ff8a00'); };
// lampu lebih terang di malam hari, lampu belakang motor pemain menyala saat mengerem
let lampuL = -1; function lampuKendaraan(malam, u, rem) {
  if (Math.abs(malam - lampuL) > .03) { lampuL = malam; for (const a of cetakanGlb()) a.traverse(o => { if (o.isMesh && /^lampu/.test(o.material.name)) o.material.emissiveIntensity = 1 + malam * (o.material.name === 'lampu_belakang' ? 9 : 2); }); }
  for (const n of u.rem || []) { const a = n.userData.asli ||= n.material, m = n.userData.nyala ||= a.clone(); m.emissiveIntensity = 22; n.material = rem ? m : a; }
}
// ---------- kendaraan LAIN versi ringan (public/models/ramai/ramai.js): semuanya digambar belasan InstancedMesh, tidak perlu memuat .glb masing-masing
// buat(jenis, kunci) menghasilkan Object3D kosong yang digerakkan lalu lintas. Motor pemain tetap memakai modelBaru()
const WARNA_T = { merah: '#b3161b', hitam: '#1b1b1e', biru: '#1c4f9c', putih: '#eceae4', hijau: '#3f7d5a', krem: '#e3d3ac', kuning: '#e0a91c' };
async function muatRamai(opsi) {
  const d = MODEL_DIR + 'ramai/', { Ramai } = await import(new URL(d + 'ramai.js', document.baseURI).href), R = new Ramai(THREE, { loadAsync: async u => bacaGlb(await ambilBerkas(u)) }, d, { depanX: true, ...opsi }), UK = {}; await R.muat();
  const warna = k => { const c = MODEL_C[k] || {}, L = c.warna || (c.tekstur || []).map(f => WARNA_T[f.match(/-([a-z]+)\.webp$/)?.[1]]).filter(Boolean); return L.length ? pick1(L) : undefined; };
  const buat = (type, k) => { const o = { warna: warna(k) }; if (type === 'emak') Object.assign(o, { orang: 'wanita2', jaket: pick1(['#a13a86', '#b9503f', '#2f8f86']), helm: pick1(['#f3a9c4', '#e9e9e6', '#c9463d']) }); if (type === 'pemotor') { const q = Math.random(); Object.assign(o, q < .45 ? { orang: 'ojol', ...pick1([{ jaket: '#12803c', helm: '#12803c' }, { jaket: '#1d5fa8', helm: '#e9e9e6' }, { jaket: '#26272b', helm: '#1d1e22' }]) } : { orang: q < .72 ? 'pria1' : q < .95 ? 'pria2' : 'wanita2' }); } return R.baru(k, o); };
  return { R, buat, hapus: g => R.hapus(g), ukuran: k => UK[k] ||= (g => (R.hapus(g), g.userData))(R.baru(k)), daftar: () => Object.keys(MODEL_C).filter(k => MODEL_C[k].bobot > 0) };
}
