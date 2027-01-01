// Suara motor SapiPood (Web Audio, tanpa pustaka).
//   import {SuaraMotor} from './models/suara/suara.js';
//   const sm = new SuaraMotor('models/suara/');            // panggil sm.mulai() dari ketukan pertama pemain (wajib di HP)
//   await sm.mulai();  await sm.pilih('cub', 'standar');     // knalpot: 'standar' | 'corong' | 'racing' | 'kembar'
//   sm.nyalakan();  sm.matikan();
//   sm.perbarui(dt, kecepatan, gas, {rem:false});           // tiap frame: m/s, gas 0..1 (nilai tombol gas)
//   sm.klakson('standar'|'telolet'|'sapi'|'bebek'|'toa');  sm.volume = 0.8;
const MOTOR = { // maks = kecepatan tertinggi (m/s), gigi = batas kecepatan tiap gigi (kosong = matic)
  cub: { tak: '4tak-', nada: 1.0, maks: 22, gigi: [.26, .50, .76, 1], atas: 6800, keras: .85 },
  soulgt: { tak: '4tak-', nada: .95, maks: 26, atas: 7000, keras: .9 },
  motor: { tak: '4tak-', nada: .9, maks: 28, atas: 7200, keras: .95 },
  rxking: { tak: '2tak-', nada: 1.0, maks: 34, gigi: [.20, .36, .54, .75, 1], atas: 8800, keras: 1.05 },
  nmax: { tak: '4tak-', nada: .82, maks: 30, atas: 7000, keras: .95 } };
export class SuaraMotor {
  constructor(dasar = 'models/suara/', konteks = null) { this.d = dasar; this.c = konteks; this.b = {}; this.hidup = false; this.rpm = 0; this.g = 0; this.t = 0; this._v = .8; this.m = null; this.urut = 0; }
  get volume() { return this._v; }
  set volume(v) { this._v = v; if (this.out) this.out.gain.setTargetAtTime(v, this.c.currentTime, .03); }
  async mulai() {
    this.c ??= new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    if (!this.out) { const k = this.c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 4; k.attack.value = .004; k.release.value = .12; this.out = this.c.createGain(); this.out.gain.value = this._v; const w = this.c.createWaveShaper(), q = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i / 512 - 1) * 1.0, a = Math.abs(x); q[i] = a < .7 ? x : Math.sign(x) * (.7 + .26 * Math.tanh((a - .7) / .26)); } w.curve = q; this.out.connect(k).connect(w).connect(this.c.destination);
      this.lp = this.c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 2500; this.lp.Q.value = .4; this.gm = this.c.createGain(); this.gm.gain.value = 0; this.lp.connect(this.gm).connect(this.out); }
    if (this.c.state === 'suspended' && !('startRendering' in this.c)) await this.c.resume();
    this.j ??= await fetch(this.d + 'suara.json').then(r => r.json()); return this;
  }
  _muat(n) { return this.b[n] ??= fetch(this.d + n + '.mp3').then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => this.c.decodeAudioData(a, ok, no))); }
  async pilih(nama, knalpot = 'standar') {
    const M = MOTOR[nama] || MOTOR.cub, id = M.tak + knalpot, u = ++this.urut; const [buf] = await Promise.all([this._muat(id), ...(knalpot === 'standar' ? [] : ['letupan1', 'letupan2', 'letupan3'].map(x => this._muat(x))), this._muat('starter')]);
    if (u !== this.urut) return; this._henti(); this.m = M; this.kn = knalpot; this.L = this.j.mesin[id].map(s => { const n = this.c.createBufferSource(), g = this.c.createGain(); n.buffer = buf; n.loop = true; n.loopStart = s.mulai; n.loopEnd = s.mulai + s.panjang; g.gain.value = 0; n.connect(g).connect(this.lp); n.start(0, s.mulai); return { ...s, n, g }; });
    this.gg = 0; this.rpm = this.hidup ? this.L[0].rpm : 0;
  }
  _henti() { for (const s of this.L || []) { try { s.n.stop(); } catch (e) {} s.g.disconnect(); } this.L = null; }
  async nyalakan() { if (this.hidup) return; await this._main('starter', .5); this.hidup = 'tunggu'; this.t0 = this.t + .7; }
  matikan() { this.hidup = false; }
  async _main(n, v = 1, nada = 1) { const b = await this._muat(n), s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = b; s.playbackRate.value = nada; g.gain.value = v; s.connect(g).connect(this.out); s.start(); return s; }
  efek(n, v = .9) { if (this.out) return this._main(n, v, .96 + Math.random() * .08); } // peluit, plak1, plak2, buk, koin, pusing
  async klakson(j = 'standar') { const t = this.c.currentTime; if (t < (this.tk || 0)) return; const n = j === 'standar' ? 'klakson-standar' : j; const b = await this._muat(n); this.tk = t + b.duration * .8; return this._main(n, .8); }
  perbarui(dt, v = 0, gas = 0, { rem = false } = {}) {
    if (!this.L) return; this.t += dt; const M = this.m, c = this.c, now = c.currentTime, idle = this.L[0].rpm;
    if (this.hidup === 'tunggu' && this.t >= this.t0) { this.hidup = true; this.rpm = idle * 1.9; }
    const on = this.hidup === true, r = Math.min(1.05, Math.abs(v) / M.maks); let tuju;
    this.g += (gas - this.g) * Math.min(1, dt * 14);
    if (M.gigi) { // gigi: putaran naik lalu jatuh tiap oper
      while (this.gg < M.gigi.length - 1 && r > M.gigi[this.gg] * .97) { this.gg++; this.op = this.t + .16; } while (this.gg > 0 && r < M.gigi[this.gg - 1] * .72) this.gg--;
      const at = M.gigi[this.gg], q = r / at; tuju = Math.max(idle + (M.atas * .42 - idle) * this.g * Math.min(1, 1 - q), idle + (M.atas - idle) * q * (.9 + .1 * this.g));
      if (this.t < (this.op || 0)) { tuju *= .8; } if (r < .02) tuju = idle + (M.atas * .85 - idle) * this.g; }
    else tuju = idle + (M.atas - idle) * Math.min(1, (.30 + .25 * Math.min(1, r * 3)) * this.g + .62 * r + (r < .02 ? .3 * this.g : 0)); // matic
    const laju = tuju > this.rpm ? 7.5 : 4.2; if (on) this.rpm += (tuju - this.rpm) * Math.min(1, dt * laju); else this.rpm *= Math.max(0, 1 - dt * 3);
    if (on && this.kn !== 'standar') { // gas ditutup mendadak: tek-tek-dor
      this.gp = Math.max(gas, (this.gp || 0) - dt * 2.2); if (gas < .1 && this.gp > .55 && this.rpm > idle * 1.9 && this.t > (this.tl || 0)) { this.tl = this.t + 1.1; this.gp = 0; this._main('letupan' + (1 + (Math.random() * 3 | 0)), this.kn === 'corong' ? .6 : .85, .9 + Math.random() * .25); } }
    const kx = this.rpm * (1 + .004 * Math.sin(this.t * 31)); let i = 0; while (i < this.L.length - 2 && kx > this.L[i + 1].rpm) i++;
    const a = this.L[i], b = this.L[i + 1], f = Math.min(1, Math.max(0, Math.log(Math.max(kx, 1) / a.rpm) / Math.log(b.rpm / a.rpm)));
    this.L.forEach((s, k) => { const w = k === i ? Math.cos(f * Math.PI / 2) : k === i + 1 ? Math.sin(f * Math.PI / 2) : 0; s.g.gain.setTargetAtTime(w, now, .025); s.n.playbackRate.setTargetAtTime(Math.min(2.5, Math.max(.3, kx / s.rpm * M.nada)), now, .02); });
    const beban = this.g, pr = Math.min(1, this.rpm / M.atas); this.gm.gain.setTargetAtTime((on || this.rpm > 250 ? 1 : 0) * M.keras * (.50 + .45 * beban + .20 * pr), now, .03);
    this.lp.frequency.setTargetAtTime(900 + 5200 * beban + 2600 * pr, now, .04);
  }
}
