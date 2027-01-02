// Tabrakan: kotak miring (tembok) dan lingkaran (tiang, pohon), dicari lewat kisi 16 m. Dipakai halaman ?uji=jalan dan ?uji=kota.
// Benda ditambah dan dibuang per kelompok, jadi petak kota yang jauh tidak tersisa di memori.
function buatTabrakan() {
  const GC = 16, { floor, hypot: hyp, min, max, abs, cos, sin } = Math, grid = new Map(), kk = (a, b) => a * 4096 + b, KOSONG = []; let cap = 0;
  const sel = (o, r, f) => { for (let a = floor((o.x - r) / GC); a <= floor((o.x + r) / GC); a++) for (let b = floor((o.z - r) / GC); b <= floor((o.z + r) / GC); b++) f(kk(a, b)); }, jari = o => o.r || hyp(o.w, o.d);
  const tambah = o => { sel(o, jari(o), k => { (grid.get(k) || grid.set(k, []).get(k)).push(o); }); return o; };
  const buang = o => sel(o, jari(o), k => { const L = grid.get(k), i = L ? L.indexOf(o) : -1; if (i >= 0) { L.splice(i, 1); if (!L.length) grid.delete(k); } });
  // kotak dalam kerangka bangunan: (x, z) titik muka, putar, lalu x0..x1 dan z0..z1
  const kotak = (x, z, putar, x0, z0, x1, z1, e) => { const c = cos(putar), s = sin(putar), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; return { x: x + mx * c + mz * s, z: z - mx * s + mz * c, c, s, w: (x1 - x0) / 2, d: (z1 - z0) / 2, ...e }; };
  const sekitar = (x, z) => grid.get(kk(floor(x / GC), floor(z / GC))) || KOSONG;
  // dorong lingkaran keluar dari benda. saring(o) = false: benda itu diabaikan
  function resolve(p, r, saring) { let hit = null; cap++; for (let a = floor((p.x - r) / GC), a1 = floor((p.x + r) / GC); a <= a1; a++) for (let b = floor((p.z - r) / GC), b1 = floor((p.z + r) / GC); b <= b1; b++) for (const o of grid.get(kk(a, b)) || KOSONG) {
      if (o.cap === cap) continue; o.cap = cap; if (saring && !saring(o)) continue; const dx = p.x - o.x, dz = p.z - o.z; let nx, nz, d;
      if (o.r) { d = hyp(dx, dz); if (d >= r + o.r || !d) continue; nx = dx / d; nz = dz / d; d = r + o.r - d; }
      else { const u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c, cu = max(-o.w, min(o.w, u)), cv = max(-o.d, min(o.d, v)); let e = u - cu, f = v - cv; d = hyp(e, f); if (d >= r) continue; if (d < 1e-5) { const q = [u + o.w, o.w - u, v + o.d, o.d - v], m = q.indexOf(min(...q)); e = m === 0 ? -1 : m === 1 ? 1 : 0; f = m === 2 ? -1 : m === 3 ? 1 : 0; d = -q[m]; } else { e /= d; f /= d; } nx = e * o.c + f * o.s; nz = -e * o.s + f * o.c; d = r - d; }
      p.x += nx * d; p.z += nz * d; hit = { nx, nz, tag: o.tag }; } return hit; }
  const padat = (x, z, m = 0) => { for (const o of sekitar(x, z)) { if (o.r || o.motor) continue; const dx = x - o.x, dz = z - o.z; if (abs(dx * o.c - dz * o.s) < o.w + m && abs(dx * o.s + dz * o.c) < o.d + m) return true; } return false; };
  // kamera: seberapa jauh boleh mundur dari (x, z) ke arah (ax, az) sebelum lensanya kena tembok. Dihitung tepat dengan kotak yang dilebarkan m, bukan dicicip per langkah
  function sinar(x, z, ax, az, jauh, saring, m = .28) {
    let t = jauh; cap++; for (let q = 0; q < jauh + m + 2; q += 2) { const px = x + ax * min(q, jauh), pz = z + az * min(q, jauh); for (let a = -1; a <= 1; a += 2) for (let b = -1; b <= 1; b += 2) for (const o of sekitar(px + a * m, pz + b * m)) {
      if (o.cap === cap) continue; o.cap = cap; if (o.r || (saring && !saring(o))) continue; const dx = x - o.x, dz = z - o.z, px = dx * o.c - dz * o.s, pz = dx * o.s + dz * o.c, ux = ax * o.c - az * o.s, uz = ax * o.s + az * o.c, l = min(m, max(0, hyp(max(0, abs(px) - o.w), max(0, abs(pz) - o.d)) - .01)); // yang berdiri mepet tembok tidak langsung dianggap kena
      let t0 = 0, t1 = 1e9; for (const [p, d, h] of [[px, ux, o.w + l], [pz, uz, o.d + l]]) { if (abs(d) < 1e-9) { if (abs(p) > h) t0 = 1e9; continue; } const u = (-h - p) / d, v = (h - p) / d; t0 = max(t0, min(u, v)); t1 = min(t1, max(u, v)); } if (t0 <= t1 && t0 < t) t = t0; } } return t; }
  return { tambah, buang, kotak, resolve, padat, sinar, sekitar, get n() { return grid.size; } };
}
// Jarak kamera di belakang pemain. kini = batas keras, lensa tidak pernah lewat dari sini. nanti = jarak yang dituju pelan-pelan,
// dihitung juga dari arah kiri dan kanannya, jadi kamera sudah mulai maju sebelum temboknya benar-benar di belakang
function jarakKam(sinar, x, z, a, d, saring) { const f = (a, m) => sinar(x, z, Math.cos(a), -Math.sin(a), d, saring, m), kini = Math.max(.05, f(a)); let n = kini; for (const g of [-.5, -.25, .25, .5]) n = Math.min(n, Math.max(1.5, f(a + g))); return { kini, nanti: n }; }
