// Aksesori motor SapiPood. Modul three.js siap pakai.
//   import * as THREE from 'three'; import {Aksesori} from './models/aksesori/aksesori.js';
//   const aks = new Aksesori(THREE, gltfLoader, 'models/aksesori/');   // gltfLoader sudah memakai MeshoptDecoder
//   await aks.pasang(motor, 'cub', 'knalpot-racing', {box});           // motor = gltf.scene, box = Object3D box pengiriman
//   aks.lepas(motor, 'knalpot');  aks.kolong(motor, '#2f6bff' | 'pelangi' | null);
//   aks.warnaLampu(motor, '#fff1c0', '#ff2020');  aks.nyala(motor, true);
//   await aks.pasangHelm(driver, 'tanduk-helm');  aks.perbarui(motor, dt, kecepatan);  // tiap frame
export class Aksesori {
  constructor(THREE, loader, dasar = 'models/aksesori/') { this.T = THREE; this.l = loader; this.d = dasar; this.c = {}; this.w = 0; }
  async data() { return this._j ??= await (this._p ??= fetch(this.d + 'aksesori.json').then(r => r.json())); }
  async model(id) { return (await (this.c[id] ??= this.l.loadAsync(this.d + id + '.glb'))).scene; }
  kategori(id) { for (const k in this._j.kategori) if (this._j.kategori[k].isi.includes(id)) return k; }
  _isi(motor) { return motor.userData.aksesori ??= {}; }
  _salin(asal) { // bahan diklon supaya warna tiap motor tidak saling memengaruhi
    const o = asal.clone(true), peta = new Map();
    o.traverse(n => { if (!n.isMesh) return; if (!peta.has(n.material)) peta.set(n.material, n.material.clone()); n.material = peta.get(n.material); n.castShadow = !n.material.transparent; });
    return o;
  }
  _akar(motor) { const b = motor.getObjectByName('Bodi'); return b ? b.parent : motor; }
  _stok(motor, kat, tampak) { const n = this._j.kategori[kat]?.sembunyi; if (!n) return;
    const cek = o => { if (o.userData.aksesori) return; if (o.name === n) { o.visible = tampak; return; } o.children.forEach(cek); }; motor.children.forEach(cek); }

  async pasang(motor, nama, id, { box = null } = {}) {
    const T = this.T, j = await this.data(), kat = this.kategori(id);
    if (!kat) throw new Error('Aksesori tidak dikenal: ' + id);
    const isi = this._isi(motor), tiket = (motor.userData.tiket ??= {}); const t = tiket[kat] = (tiket[kat] || 0) + 1;
    const asal = await this.model(id); if (tiket[kat] !== t) return null; // keburu ganti pilihan
    this.lepas(motor, kat); const akar = this._akar(motor), daftar = [];
    const tambah = (induk, m) => { const o = new T.Group(); o.name = 'aksesori:' + id; o.userData.aksesori = kat; o.add(this._salin(asal)); m.decompose(o.position, o.quaternion, o.scale); induk.add(o); daftar.push(o); };
    if (j.posisi[id]) for (const p of j.posisi[id][nama]) tambah(p.induk === 'Setang' ? motor.getObjectByName('Setang') : akar, new T.Matrix4().fromArray(p.matriks));
    else { // di atas box atau bendera: ikuti ukuran box yang sebenarnya
      const b = new T.Box3(), tb = j.titikBox[nama]; motor.updateWorldMatrix(true, true);
      if (box) { const inv = akar.matrixWorld.clone().invert(), q = new T.Box3(), m = new T.Matrix4(); box.updateWorldMatrix(true, true);
        box.traverse(n => { if (!n.isMesh) return; n.geometry.computeBoundingBox(); b.union(q.copy(n.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, n.matrixWorld))); }); }
      else b.set(new T.Vector3(tb[0] - .21, tb[1], tb[2] - .2), new T.Vector3(tb[0] + .21, tb[1] + .4, tb[2] + .2));
      const c = b.getCenter(new T.Vector3()), a = j.atasBox[id] || {}, s = a.skala || 1;
      const p = id === 'bendera' ? new T.Vector3(b.min.x - .008, b.max.y - .16, b.max.z - .03) : new T.Vector3(c.x, b.max.y, c.z + (a.z || 0));
      tambah(akar, new T.Matrix4().compose(p, new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a.putar ? Math.PI : 0), new T.Vector3(s, s, s)));
    }
    isi[kat] = { id, daftar }; this._stok(motor, kat, false); this._lampu(motor); return daftar;
  }
  lepas(motor, kat) {
    const isi = this._isi(motor); if (!isi[kat]) return;
    for (const o of isi[kat].daftar) { o.removeFromParent(); o.traverse(n => n.isMesh && n.material.dispose()); }
    delete isi[kat]; this._stok(motor, kat, true); this._lampu(motor);
  }
  async pasangHelm(driver, id = 'tanduk-helm') {
    const j = await this.data(), asal = await this.model(id); this.lepasHelm(driver); let tl = null; const bersih = s => s.replace(/[\s._]/g, '');
    driver.traverse(o => { if (!tl && o.isBone && bersih(o.name) === bersih(j.helm.tulang)) tl = o; }); if (!tl) return null;
    const o = new this.T.Group(); o.name = 'aksesori:helm'; o.add(this._salin(asal)); new this.T.Matrix4().fromArray(j.helm.matriks).decompose(o.position, o.quaternion, o.scale); o.traverse(n => n.frustumCulled = false); tl.add(o); return driver.userData.helm = o;
  }
  lepasHelm(driver) { driver.userData.helm?.removeFromParent(); delete driver.userData.helm; }

  // ---------- cahaya: semua gambar transparan, bukan lampu asli, jadi ringan ----------
  _gambar(jenis) {
    if (this['_g' + jenis]) return this['_g' + jenis]; const k = document.createElement('canvas'); k.width = 128; k.height = 256; const x = k.getContext('2d'), I = x.createImageData(128, 256);
    for (let v = 0; v < 256; v++) for (let u = 0; u < 128; u++) { const a = (u / 127) * 2 - 1, b = v / 255; let q;
      if (jenis === 'kolong') { const c = b * 2 - 1, r = Math.pow(Math.pow(Math.abs(a), 2.4) + Math.pow(Math.abs(c), 3), 1 / 2.4); q = Math.pow(Math.max(0, 1 - r), 1.4); }
      else { const d = 1 - b, lb = .22 + .72 * d, s = Math.max(0, 1 - Math.pow(Math.abs(a) / lb, 3)); q = s * Math.min(1, d * 7) * Math.min(1, (1 - d) * 14) * (1 - .55 * d); } // biled: tepi atas tegas
      const i = (v * 128 + u) * 4, w = Math.round(255 * q); I.data[i] = I.data[i + 1] = I.data[i + 2] = w; I.data[i + 3] = 255; }
    x.putImageData(I, 0, 0); const t = new this.T.CanvasTexture(k); t.colorSpace = this.T.SRGBColorSpace; return this['_g' + jenis] = t;
  }
  _bidang(motor, nama, jenis, l, p, z, kuat) {
    const T = this.T, akar = this._akar(motor); let m = akar.getObjectByName(nama); if (m) return m;
    m = new T.Mesh(new T.PlaneGeometry(l, p), new T.MeshBasicMaterial({ map: this._gambar(jenis), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: kuat, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    m.name = nama; m.rotation.x = -Math.PI / 2; m.position.set(0, .02, z); m.renderOrder = 2; akar.add(m); return m;
  }
  kolong(motor, warna) { // '#rrggbb', 'pelangi', atau null untuk mematikan
    const s = this._akar(motor).getObjectByName('CahayaKolong'); if (!warna) { s?.removeFromParent(); motor.userData.kolong = null; return; }
    const m = this._bidang(motor, 'CahayaKolong', 'kolong', 1.25, 2.3, 0, .9); motor.userData.kolong = warna; if (warna !== 'pelangi') m.material.color.set(warna);
  }
  nyala(motor, hidup) { motor.userData.nyala = hidup; this._lampu(motor); }
  warnaLampu(motor, lampu = '#eaf3ff', ring = null) { motor.userData.warnaLampu = [lampu, ring]; this._lampu(motor); }
  _lampu(motor) {
    const T = this.T, on = !!motor.userData.nyala, [w, r] = motor.userData.warnaLampu || [], L = this._isi(motor).lampu;
    if (L) for (const o of L.daftar) o.traverse(n => { if (!n.isMesh) return; const k = n.material.name; if (k === 'lampu_biled' || k === 'lampu_tembak') { if (w) n.material.emissive.set(w); n.material.emissiveIntensity = on ? 3 : .12; } if (k === 'ring_biled') { if (r || w) n.material.emissive.set(r || w); n.material.emissiveIntensity = on ? 1.4 : .5; } });
    const ada = this._akar(motor).getObjectByName('Sorot'); if (!on || !L) { ada?.removeFromParent(); return; }
    const s = ada || this._bidang(motor, 'Sorot', 'sorot', 4.2, 9, -5.5, .55); s.material.color = new T.Color(w || (L.id === 'biled' ? '#eaf3ff' : '#ffd98a'));
  }
  perbarui(motor, dt, kecepatan = 0) { // kecepatan dalam m/s
    const isi = this._isi(motor), t = motor.userData.jam = (motor.userData.jam || 0) + dt;
    if (isi.atasbox?.id === 'baling-baling') isi.atasbox.daftar[0].getObjectByName('Putar').rotation.y += dt * (1.5 + kecepatan * 2.2);
    if (isi.atasbox?.id === 'speaker') isi.atasbox.daftar[0].traverse(n => { if (n.isMesh && n.material.name === 'led_speaker') n.material.emissive.setHSL((t * .35) % 1, 1, .5); });
    if (isi.bendera) { const k = isi.bendera.daftar[0].getObjectByName('Kain'); k.rotation.y = Math.sin(t * (5 + kecepatan)) * (.1 + Math.min(.12, kecepatan * .01)); }
    if (motor.userData.kolong === 'pelangi') this._akar(motor).getObjectByName('CahayaKolong')?.material.color.setHSL((t * .2) % 1, 1, .5);
  }
  layarHP(motor) { // material layar: ganti .map dan .emissiveMap dengan CanvasTexture minimap (flipY=false)
    let m = null; this._isi(motor).stang?.daftar[0].traverse(n => { if (n.isMesh && n.material.name === 'layar_hp') m = n.material; }); return m;
  }
}
