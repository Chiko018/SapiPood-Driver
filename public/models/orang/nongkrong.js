// Nongkrong: sekelompok driver ngobrol bergantian, menyeruput kopi, menengok yang bicara, lalu ketawa bareng.
//   const n = new Nongkrong(THREE, scene, [{aktor, duduk:true}, {aktor, duduk:false, kopi:false}, ...]);  n.perbarui(dt) tiap frame (sudah termasuk aktor.perbarui)
//   n.tambah({aktor, duduk:true});  n.buang(aktor);   // pemain bergabung atau pergi
const P = a => a[Math.random() * a.length | 0];
export class Nongkrong {
  constructor(THREE, scene, orang = []) { this.T = THREE; this.s = scene; this.o = []; this.t = 0; this.b = null; this.g = null; orang.forEach(x => this.tambah(x)); this._giliran(); }
  tambah(x) { const o = { duduk: false, kopi: true, j: Math.random() * .6, ...x }; this.o.push(o); this._main(o, this._dengar(o), Math.random()); this._uap(o); }
  buang(a) { const o = this.o.find(x => x.aktor === a); if (!o) return; a.tengok = null; o.uap?.forEach(u => u.removeFromParent()); this.o.splice(this.o.indexOf(o), 1); if (this.b === o) this.t = 0; }
  _main(o, n, awal = 0) { const a = o.aktor, k = (o.duduk ? 'duduk_' : '') + n, m = a.ada(k) ? k : o.duduk ? 'duduk' : 'diam'; a.putar(m, { lebur: o.mulai ? .35 : 0, awal, cepat: .92 + Math.random() * .16 }); o.mulai = true; }
  _dengar(o) { return P(o.kopi ? ['ngopi', 'ngopi', 'ngopi', 'dengar', 'dengar', 'main_hp'] : ['dengar', 'dengar', 'dengar', 'main_hp']); }
  _giliran() { const c = this.o.filter(o => o !== this.b); if (this.o.length < 2) { this.b = null; this.t = 6; this.o.forEach(o => this._main(o, P(['ngopi', 'main_hp']))); return; }
    if (this.b && Math.random() < .28) { this.tawa = this.o.map(o => ({ o, t: Math.random() * .5 })); this.b = null; this.t = 3.6; return; }
    this.b = P(c); this._main(this.b, this.b.kopi ? P(['ngopi_ngobrol', 'ngopi_ngobrol2']) : P(['ngobrol', 'ngobrol2'])); for (const o of this.o) if (o !== this.b) o.ganti = { t: .2 + Math.random() * 1.2, n: this._dengar(o) }; this.t = 6 + Math.random() * 5; }
  _uap(o) { if (!o.kopi || !o.aktor.tulang.Gelas) return; const T = this.T; if (!this.tx) { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); this.tx = new T.CanvasTexture(k); }
    o.uap = [0, .33, .66].map(f => { const s = new T.Sprite(new T.SpriteMaterial({ map: this.tx, transparent: true, depthWrite: false, opacity: 0 })); s.userData.f = f; s.visible = false; this.s.add(s); return s; }); }
  perbarui(dt) {
    this.t -= dt; if (this.t <= 0) this._giliran(); const T = this.T, v = this._v ??= new T.Vector3(), c = this._c ??= new T.Vector3();
    if (this.tawa) for (const x of [...this.tawa]) { x.t -= dt; if (x.t <= 0) { this._main(x.o, P(['ketawa', 'ngakak'])); this.tawa.splice(this.tawa.indexOf(x), 1); } } 
    for (const o of this.o) { if (o.ganti && (o.ganti.t -= dt) <= 0) { const n = o.ganti.n; o.ganti = null; if (o !== this.b) this._main(o, n); }
      const a = o.aktor, hp = /main_hp/.test(a.nama); let tj = null; if (this.b && o !== this.b && !hp) tj = this.b; else if (o === this.b) { o.lt = (o.lt || 0) - dt; if (o.lt <= 0 || !this.o.includes(o.lw)) { o.lt = 1.5 + Math.random() * 2.5; o.lw = P(this.o.filter(x => x !== o)); } tj = o.lw; }
      const h = tj?.aktor.tulang.Bip01Head; if (h) { (o.v ??= new T.Vector3()).setFromMatrixPosition(h.matrixWorld); a.tengok = o.v; } else a.tengok = null; a.perbarui(dt);
      if (o.uap) { const g = a.tulang.Gelas; g.getWorldScale(c); const on = /ngopi/.test(a.nama) && c.x > .005; g.getWorldPosition(v); for (const s of o.uap) { s.visible = on; if (!on) continue; const f = s.userData.f = (s.userData.f + dt * .45) % 1; s.position.set(v.x + Math.sin(f * 6 + s.id) * .008, v.y + .05 + f * .13, v.z); s.scale.setScalar(.03 + f * .06); s.material.opacity = Math.sin(f * Math.PI) * .28; } } }
  }
}
