// Aktor: pemutar animasi orang untuk SapiPood. Bekerja dengan waktu game (dt), jadi ikut berhenti saat dijeda.
//   const a = new Aktor(THREE, badan, [...klipDriver, ...klipNongkrong, ...klipAksi]);
//   a.putar('diam');  await a.sekali('usap_keringat');  a.perbarui(dt);
export class Aktor {
  constructor(THREE, badan, klip) { this.T = THREE; this.badan = badan; this.m = new THREE.AnimationMixer(badan); this.k = {}; for (const c of klip) this.k[c.name] ??= c; this.now = null; this.nama = ''; this.tugas = []; this.tulang = {};
    badan.traverse(o => { o.frustumCulled = false; if (o.isBone) this.tulang[o.name.replace(/[\s._]/g, '')] = o; }); this.tengok = null; this._y = 0;
    this.m.addEventListener('finished', e => { if (this._s && e.action === this._s.a) { const s = this._s; this._s = null; s.ok(); } }); }
  ada(n) { return !!this.k[n]; }
  _mulai(n, lebur, ulang, cepat, awal) { const c = this.k[n]; if (!c) throw new Error('Klip tidak ada: ' + n); const T = this.T, a = this.m.clipAction(c), lama = this.now;
    if (this._s) { const s = this._s; this._s = null; s.ok(); }
    a.reset(); a.setLoop(ulang ? T.LoopRepeat : T.LoopOnce, ulang ? Infinity : 1); a.clampWhenFinished = !ulang; a.timeScale = cepat; a.time = (awal || 0) * c.duration; a.enabled = true; a.setEffectiveWeight(1); a.play();
    if (lama && lama !== a) { if (lebur > 0) { a.fadeIn(lebur); lama.fadeOut(lebur); } else lama.stop(); } this.now = a; this.nama = n; return a; }
  putar(n, { lebur = .25, cepat = 1, awal = 0 } = {}) { if (this.nama === n && this.now?.loop === this.T.LoopRepeat) return this.now; return this._mulai(n, lebur, true, cepat, awal); }
  sekali(n, { lebur = .2, cepat = 1 } = {}) { const a = this._mulai(n, lebur, false, cepat); return new Promise(ok => { this._s = { a, ok }; }); }
  get maju() { return this.now ? this.now.time / this.now.getClip().duration : 0; } // 0..1
  tunggu(dt) { return new Promise(ok => this.tugas.push({ t: dt, ok })); }
  geser(obj, { p, ry }, lama) { const a = obj.position.clone(), r0 = obj.rotation.y; let d = ry === undefined ? 0 : ((ry - r0 + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return new Promise(ok => this.tugas.push({ t: lama, n: lama, f: u => { u = u * u * (3 - 2 * u); if (p) obj.position.lerpVectors(a, p, u); if (ry !== undefined) obj.rotation.y = r0 + d * u; }, ok })); }
  perbarui(dt) {
    this.m.update(dt); for (const g of [...this.tugas]) { g.t -= dt; g.f?.(Math.min(1, 1 - Math.max(0, g.t) / g.n)); if (g.t <= 0) { this.tugas.splice(this.tugas.indexOf(g), 1); g.ok(); } }
    // menengok ke lawan bicara: kepala dan leher berputar halus, maksimal 55 derajat
    const T = this.T, H = this.tulang.Bip01Head, N = this.tulang.Bip01Neck; if (!H) return; let y = 0;
    if (this.tengok) { const v = this._v ??= new T.Vector3(); this.badan.updateWorldMatrix(true, false); this.badan.worldToLocal(v.copy(this.tengok)); y = Math.atan2(-v.x, -v.z); y = Math.max(-.95, Math.min(.95, y)); }
    this._y += (y - this._y) * Math.min(1, dt * 4); if (Math.abs(this._y) > .01) { const q = this._q ??= new T.Quaternion(), p = this._p ??= new T.Quaternion(), up = this._u ??= new T.Vector3(0, 1, 0);
      for (const [b, w] of [[N, .4], [H, .6]]) { if (!b) continue; b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(p); q.setFromAxisAngle(up, this._y * w); b.quaternion.premultiply(p).premultiply(q).premultiply(p.invert()); b.updateMatrixWorld(true); } }
  }
}
