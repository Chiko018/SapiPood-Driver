// Pengumpul geometri dan alat letak, dipakai kota lama (city.js), jalan, dan kota Bandung (kota.js).
const GEO = (() => {
  // ---------- pengumpul geometri
  const col = new T.Color();
  class Geo {
    constructor(uv) { this.p = []; this.n = []; this.c = []; this.k = []; this.kd = 0; this.u = uv ? [] : null; } // kd: lapisan foto
    quad(a, b, c, d, color, uv) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (const q of [a, b, c, a, c, d]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); }
      if (this.u) { const [u0, v0, u1, v1] = uv; this.u.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); } else { col.set(color); for (let i = 0; i < 6; i++) { this.c.push(col.r, col.g, col.b); this.k.push(this.kd); } }
    }
    add(t, geo, color, s = 1) { const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal; col.set(color); for (let i = 0; i < P.count; i++) { const q = t.p(P.getX(i) * s, P.getY(i) * s, P.getZ(i) * s), n = t.d(N.getX(i), N.getZ(i)); this.p.push(...q); this.n.push(n[0], N.getY(i), n[1]); this.c.push(col.r, col.g, col.b); this.k.push(this.kd); } }
    box(t, x, y, z, w, h, d, c, c2) { const a = x - w / 2, b = x + w / 2, e = y, f = y + h, g = z - d / 2, k = z + d / 2, q = (...v) => t.p(...v);
      this.quad(q(b, e, k), q(b, e, g), q(b, f, g), q(b, f, k), c); this.quad(q(a, e, g), q(a, e, k), q(a, f, k), q(a, f, g), c); this.quad(q(a, e, k), q(b, e, k), q(b, f, k), q(a, f, k), c); this.quad(q(b, e, g), q(a, e, g), q(a, f, g), q(b, f, g), c); this.quad(q(a, f, k), q(b, f, k), q(b, f, g), q(a, f, g), c2 || c); }
    mesh(m) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); this.u ? g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)) : (g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)), g.setAttribute('aK', new T.Float32BufferAttribute(this.k, 1))); const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; }
  }
  const tf = (cx, cz, a) => { const c = Math.cos(a), s = Math.sin(a); return { a, p: (x, y, z) => [cx + c * x + s * z, y, cz - s * x + c * z], d: (x, z) => [c * x + s * z, -s * x + c * z] }; };
  const vcol = new T.MeshStandardMaterial({ vertexColors: true, roughness: .88 });
  return { Geo, tf, vcol };
})();
