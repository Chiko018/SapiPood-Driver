// Jalan kecil SapiPood: gang, jalan komplek, jalan sawah. Mengikuti belokan, tekstur tidak melar.
//   import {Jalur} from './models/bangunan/jalur.js';
//   const J = new Jalur(THREE, 'models/bangunan/');  await J.muat();
//   scene.add(J.buat({titik: [[0,0],[0,20],[8,30]], lebar: 2.6, jenis: 'paving'}));   // jenis: paving | cor | tanah
//   scene.add(J.lahan({x, z, w, d}));                                                // hamparan rumput di belakang rumah dan sekitar sawah
//   daftar.push(...J.deret({titik, lebar: 2.6, sisi: 1, jenis: ['rumah-gang-1', ...], data: b.data, sela: .1, mundur: .35}));  // sisi 1 kanan, -1 kiri. Muka otomatis menghadap jalan, lewati = [[mulai, akhir], ...] dalam meter untuk simpang
//   J.di(titik, meter)   // {x, z, putar, panjang}: posisi dan arah motor di jalur itu (putar untuk model yang menghadap -z)
export class Jalur {
  constructor(THREE, dasar = 'models/bangunan/') { this.T = THREE; this.d = dasar; this.m = {}; }
  async muat() { const T = this.T, l = new T.TextureLoader(); for (const n of ['paving', 'cor', 'tanah', 'rumput-tanah']) { const x = await l.loadAsync(this.d + 'tekstur/' + n + '.webp'); x.wrapS = x.wrapT = T.RepeatWrapping; x.colorSpace = T.SRGBColorSpace; x.anisotropy = 4; this.m[n] = new T.MeshStandardMaterial({ map: x, roughness: .95, metalness: 0 }); } return this; }
  _halus(t) { // sudut ditumpulkan supaya motor bisa belok
    const P = [t[0]]; for (let i = 1; i < t.length - 1; i++) { const [a, b, c] = [t[i - 1], t[i], t[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(3.2, la * .45, lc * .45), p = [b[0] + (a[0] - b[0]) / la * r, b[1] + (a[1] - b[1]) / la * r], q = [b[0] + (c[0] - b[0]) / lc * r, b[1] + (c[1] - b[1]) / lc * r]; for (let k = 0; k <= 8; k++) { const u = k / 8, v = 1 - u; P.push([v * v * p[0] + 2 * u * v * b[0] + u * u * q[0], v * v * p[1] + 2 * u * v * b[1] + u * u * q[1]]); } } P.push(t[t.length - 1]); return P; }
  di(titik, s) { const P = this._halus(titik); let L = 0; const S = P.slice(1).map((q, i) => { const l = Math.hypot(q[0] - P[i][0], q[1] - P[i][1]); L += l; return l; }); let u = Math.max(0, Math.min(L - 1e-6, s)), i = 0; while (i < S.length - 1 && u > S[i]) u -= S[i++]; const a = P[i], b = P[i + 1], f = S[i] ? u / S[i] : 0, dx = b[0] - a[0], dz = b[1] - a[1]; return { x: a[0] + dx * f, z: a[1] + dz * f, putar: Math.atan2(-dx, -dz), panjang: L }; }
  buat({ titik, lebar = 2.6, jenis = 'paving', y = .02 }) {
    const T = this.T, P = this._halus(titik), pos = [], uv = [], ix = [], w = lebar / 2, n = Math.max(1, Math.round(lebar / 2)); let s = 0;
    P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (i) s += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); const u = jenis === 'tanah' ? 1 : lebar / 2; pos.push(p[0] - nx * w, y, p[1] - nz * w, p[0] + nx * w, y, p[1] + nz * w); uv.push(0, s / 2, u, s / 2); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix); const m = new T.Mesh(g, this.m[jenis]); m.receiveShadow = true; m.name = 'Jalur-' + jenis; return m;
  }
  lahan({ x = 0, z = 0, w = 60, d = 60, jenis = 'rumput-tanah', y = -.02 }) { const T = this.T, g = new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 4, u.getY(i) * d / 4); const m = new T.Mesh(g, this.m[jenis]); m.position.set(x, y, z); m.receiveShadow = true; return m; }
  deret({ titik, lebar = 2.6, sisi = 1, jenis, data, sela = .1, mundur = .35, mulai = 0, sampai = Infinity, lewati = [], acak = true }) {
    const out = [], L = Math.min(sampai, this.di(titik, 0).panjang); let s = mulai, i = 0, gagal = 0;
    while (gagal < jenis.length) { const n = jenis[i++ % jenis.length], w = data[n].w, sk = lewati.find(([a, b]) => s < b && s + w > a); if (sk) { s = sk[1]; continue; } if (s + w > L) { gagal++; continue; } gagal = 0;
      const a = this.di(titik, s + w * .08), b = this.di(titik, s + w * .92), m = this.di(titik, s + w / 2), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), nx = -dz / l * sisi, nz = dx / l * sisi, lk = Math.max(0, ((a.x + b.x) / 2 - m.x) * -nx + ((a.z + b.z) / 2 - m.z) * -nz);
      out.push({ jenis: n, x: m.x + nx * (lebar / 2 + mundur + lk), z: m.z + nz * (lebar / 2 + mundur + lk), putar: Math.atan2(nx, nz), acak }); s += w + sela; }
    return out;
  }
}
