// Pom bensin SapiGas lengkap dengan petugas, selang, dan urutan isi bensin.
//   import {SPBU} from './models/spbu/spbu.js';
//   const s = new SPBU(THREE, gltfLoader, SkeletonUtils.clone, 'models/');  await s.muat();  scene.add(s.grup);  // s.grup.position / rotation.y bebas
//   const t = s.tempat(0, 'cub');                    // {posisi:Vector3, putarY}: tempat motor berhenti di pompa 0 atau 1
//   await s.isi(0, { motor, nama:'cub', driver: aktorDriver, liter: 2.4, harga: 10000, angka(l, rp, u){}, ucap(teks, siapa){} });
//   s.perbarui(dt);                                   // tiap frame, termasuk driver selama isi bensin berlangsung
//   s.cepat = 4;                                      // pemain mengetuk layar = percepat. Kembali 1 otomatis setelah selesai
import { Aktor } from '../orang/aktor.js';
const LUBANG = { cub: [.03, .745, .10], soulgt: [.03, .752, .04], motor: [.03, .667, .06], rxking: [0, .932, -.17], nmax: [.03, .645, 0] }; // pada motor
const TURUN = { motor: [-.56, .08], rxking: [-.56, .15], soulgt: [-.56, .14], nmax: [-.56, .06], cub: [-.56, -.02] };
const PX = -.76, PZ = -.05, EKOR = [[-11.964, .4, -3.621], [-19.14, 0, -5.79]], PUTAR = -Math.PI / 2;
export class SPBU {
  constructor(THREE, loader, salin, dasar = 'models/') { this.T = THREE; this.l = loader; this.salin = salin; this.d = dasar; this.grup = new THREE.Group(); this.pompa = []; this.cepat = 1; this.x = [0, 3.2]; }
  async muat({ jumlah = 2, kanopi = true, totem = true } = {}) {
    const T = this.T, L = n => this.l.loadAsync(this.d + n); const [po, tu, pe, ka, to] = await Promise.all([L('spbu/pompa.glb'), L('spbu/tutup-bensin.glb'), L('orang/petugas.glb'), kanopi ? L('spbu/spbu.glb') : 0, totem ? L('spbu/totem-harga.glb') : 0]);
    const bayang = o => { o.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } }); return o; };
    if (ka) this.grup.add(bayang(ka.scene)); if (to) { to.scene.position.set(-4.6, 0, -4.6); this.grup.add(bayang(to.scene)); } this.tutup = bayang(tu.scene);
    for (let i = 0; i < jumlah; i++) {
      const g = new T.Group(); g.position.x = this.x[i]; this.grup.add(g); const p = bayang(po.scene.clone(true)); g.add(p); const o = this.salin(pe.scene); o.traverse(n => { if (n.isMesh) n.castShadow = true; if (/^Paket/.test(n.name)) n.visible = false; }); const w = new T.Group(); w.position.set(PX, 0, PZ); w.add(o); g.add(w);
      const a = new Aktor(T, o, pe.animations); a.putar('tunggu', { lebur: 0, awal: i * .37 }); a.m.update(0);
      const k = document.createElement('canvas'); k.width = 256; k.height = 164; const tx = new T.CanvasTexture(k); tx.flipY = false; tx.colorSpace = T.SRGBColorSpace; p.getObjectByName('Layar').traverse(n => { if (n.isMesh) { n.material = n.material.clone(); n.material.map = tx; n.material.emissiveMap = tx; } });
      const q = { g, p, a, w, k, tx, diam: p.getObjectByName('NozelDiam'), selang: this._selang(), sibuk: false, pegang: false }; g.add(q.selang.mesh); this._layar(q, 0, 0, 10000); this.pompa.push(q); this._gantung(q); }
    return this;
  }
  _selang() { const T = this.T, N = 22, K = 7, g = new T.BufferGeometry(), I = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array((N + 1) * K * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array((N + 1) * K * 3), 3));
    for (let j = 0; j < N; j++) for (let i = 0; i < K; i++) { const a = j * K + i, b = j * K + (i + 1) % K; I.push(a, b, b + K, a, b + K, a + K); } g.setIndex(I); const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0x0d0d0e, roughness: .7, side: T.DoubleSide })); mesh.frustumCulled = false; mesh.castShadow = true; return { mesh, N, K }; }
  // selang dari (pangkal) pompa menjuntai ke ekor nozel
  _tarik(q, akhir, arah) { const T = this.T, { mesh, N, K } = q.selang, P = mesh.geometry.attributes.position, M = mesh.geometry.attributes.normal, a = new T.Vector3(-.375, 1.55, -.03), b = akhir, jr = a.distanceTo(b), ju = Math.max(.12, Math.min(a.y, b.y) - Math.max(.55, 1.15 - jr * .35));
    const c1 = new T.Vector3(a.x - .05, Math.max(.06, a.y - 1.0 - ju * .5), a.z + .02), c2 = b.clone().addScaledVector(arah, .30); c2.y = Math.max(.05, c2.y - .42); const kv = new T.CubicBezierCurve3(a, c1, c2, b), p = new T.Vector3(), t = new T.Vector3(), n = new T.Vector3(1, 0, 0), e = new T.Vector3(), r = .0125;
    for (let j = 0; j <= N; j++) { kv.getPoint(j / N, p); p.y = Math.max(.015, p.y); kv.getTangent(j / N, t); n.addScaledVector(t, -n.dot(t)).normalize(); if (n.lengthSq() < .5) n.set(0, 0, 1); e.crossVectors(t, n);
      for (let i = 0; i < K; i++) { const s = i / K * 6.2832, cx = Math.cos(s), sx = Math.sin(s), x = n.x * cx + e.x * sx, y = n.y * cx + e.y * sx, z = n.z * cx + e.z * sx; P.setXYZ(j * K + i, p.x + x * r, p.y + y * r, p.z + z * r); M.setXYZ(j * K + i, x, y, z); } } P.needsUpdate = M.needsUpdate = true; }
  _gantung(q) { this._tarik(q, new this.T.Vector3(-.392, 1.185, -.133), new this.T.Vector3(-.3, .9, 0)); }
  _layar(q, rp, l, harga) { const x = q.k.getContext('2d'); x.fillStyle = '#b9cf8e'; x.fillRect(0, 0, 256, 164); x.fillStyle = '#14200e'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.font = 'bold 36px monospace'; x.fillText('Rp' + Math.round(rp).toLocaleString('id-ID'), 244, 34); x.fillText(l.toFixed(2).replace('.', ',') + ' L', 244, 84); x.font = 'bold 25px monospace'; x.fillText(harga.toLocaleString('id-ID') + '/L', 244, 134); q.tx.needsUpdate = true; }
  _parkir(nama) { const [fx, , fz] = LUBANG[nama]; return new this.T.Vector3(PX + .05 + fz, 0, PZ - .60 - fx); }
  tempat(i, nama) { const q = this.pompa[i], T = this.T; this.grup.updateWorldMatrix(true, true); const p = q.g.localToWorld(this._parkir(nama)), d = new T.Vector3(0, 0, -1).applyAxisAngle(new T.Vector3(0, 1, 0), PUTAR).transformDirection(q.g.matrixWorld); return { posisi: p, putarY: Math.atan2(-d.x, -d.z) }; }
  async isi(i, { motor, nama, driver, liter = 2, harga = 10000, angka, ucap, lama = null }) {
    const T = this.T, q = this.pompa[i], A = q.a, D = driver, db = D.badan; if (q.sibuk) return false; q.sibuk = true; q.driver = D; const bicara = (t, s) => ucap?.(t, s); const semula = db.parent;
    // 1. motor merapat ke titik pas, petugas menyapa, driver turun
    const t = this.tempat(i, nama), induk = motor.parent, pl = induk ? induk.worldToLocal(t.posisi.clone()) : t.posisi; const ryI = induk ? new T.Euler().setFromQuaternion(induk.getWorldQuaternion(new T.Quaternion()), 'YXZ').y : 0;
    await A.geser(motor, { p: pl, ry: t.putarY - ryI }, .5); bicara('Dimulai dari nol ya, Kak!', 'petugas'); const sapa = A.sekali('sapa', { cepat: 1.25 });
    await D.sekali('turun_' + nama); motor.updateWorldMatrix(true, true); const w = new T.Group(); motor.add(w); const [tx, tz] = TURUN[nama]; w.position.set(tx, 0, tz); w.add(db); D.putar('diam', { lebur: 0 });
    const kap = this.tutup.clone(true); kap.position.fromArray(LUBANG[nama]); motor.add(kap); await Promise.race([sapa, A.tunggu(1.1)]);
    // 2. ambil nozel, isi
    await this._pegang(q, A, 'ambil_nozel', .38, true); A.putar('isi_' + nama, { lebur: .35 }); await A.tunggu(.45);
    const gaya = ['usap_keringat', 'kibas_debu', 'main_hp', 'garuk_kepala'].filter(n => D.ada(n)); const g = gaya[Math.random() * gaya.length | 0]; if (g === 'main_hp') D.putar(g); else if (g) D.sekali(g).then(() => q.sibuk && D.nama === g && D.putar('diam'));
    const dur = lama ?? Math.min(9, 3.5 + liter * 1.1); await new Promise(ok => { q.hitung = { t: 0, dur, liter, harga, angka, ok, c: 0 }; });
    // 3. taruh nozel, bayar
    bicara('Rp' + Math.round(liter * harga).toLocaleString('id-ID') + ', uang pas aja, Kak.', 'petugas'); await this._pegang(q, A, 'taruh_nozel', .62, false); A.putar('tunggu'); kap.removeFromParent();
    const fz = LUBANG[nama][2], fx = LUBANG[nama][0]; D.putar('jalan', { lebur: .15 }); await D.geser(w, { p: new T.Vector3(fx + .60 - .95, 0, fz - .05), ry: -Math.PI / 2 }, .55); const b = D.sekali('bayar', { lebur: .15 }), c = A.sekali('terima_uang', { lebur: .15 }); await Promise.all([b, c]); bicara('Makasih! Hati-hati di jalan.', 'petugas');
    A.sekali(A.ada('melambai') ? 'melambai' : 'angguk').then(() => A.putar('tunggu')); D.putar('jalan', { lebur: .15 }); await D.geser(w, { p: new T.Vector3(tx, 0, tz), ry: 0 }, .55);
    // 4. naik lagi
    D.putar('diam', { lebur: .12 }); await D.tunggu(.12); (semula || motor).add(db); w.removeFromParent(); D._mulai('naiki_' + nama, 0, false, 1); await new Promise(ok => { D._s = { a: D.now, ok }; }); D.putar('naik_' + nama, { lebur: 0 }); q.sibuk = false; q.driver = null; this.cepat = 1; return true;
  }
  async _pegang(q, A, klip, saat, ambil) { q.ganti = { klip, saat, ambil }; await A.sekali(klip, { lebur: .3 }); if (q.ganti) { q.pegang = ambil; q.diam.visible = !ambil; q.ganti = null; } }
  perbarui(dt) {
    for (const q of this.pompa) { const k = q.sibuk ? dt * this.cepat : dt; q.a.perbarui(k); q.driver?.perbarui(k);
      if (q.ganti && q.a.nama === q.ganti.klip && q.a.maju >= q.ganti.saat) { q.pegang = q.ganti.ambil; q.diam.visible = !q.pegang; q.ganti = null; }
      const h = q.hitung; if (h) { h.t += k; h.c -= k; const u = Math.min(1, h.t / h.dur), l = h.liter * u; if (h.c <= 0 || u >= 1) { h.c = .1; this._layar(q, l * h.harga, l, h.harga); h.angka?.(l, Math.round(l * h.harga), u); } if (u >= 1) { q.hitung = null; h.ok(); } }
      if (q.pegang) { const b = q.a.tulang.Nozel, T = this.T; q.g.updateWorldMatrix(true, false); b.updateWorldMatrix(true, false); const e = new T.Vector3(...EKOR[0]), f = new T.Vector3(...EKOR[1]); b.localToWorld(e); b.localToWorld(f); q.g.worldToLocal(e); q.g.worldToLocal(f); this._tarik(q, e, f.sub(e).normalize()); q.lepas = true; } else if (q.lepas) { q.lepas = false; this._gantung(q); } }
  }
}
