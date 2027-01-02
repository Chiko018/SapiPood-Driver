// Menu utama: latar kota yang hidup, pilihan area, misi hari ini, promo, dan pengaturan.
// Semua isinya data sungguhan di HP pemain. Tidak ada server, jadi tidak ada jumlah pemain online, chat, atau peringkat.
const MENU = {
  fps: 30, kendaraan: 12, orang: 5, nongkrong: 3, putaran: 40,       // putaran = detik sampai kamera kembali ke titik awal
  pusat: [4, 4], sasar: [382, 1, 374], kam: { x: [390, 3.2], y: [18.5, 1.8], z: [423, 6], toleh: 4 },
  bagian: [['motor', .42], ['angkot', .25], ['taksi', .17], ['truk', .08], ['mobil', .08]],
};
// area awal shift: [nama, blok i, blok j, sisi, rating yang dibutuhkan]. Kotanya tetap bebas dijelajahi, ini cuma tempat mulainya
const AREA = {
  Perumahan: [['Griya Asri', 6, 6, 2, 0], ['Kampung Gang', 1, 4, 0, 4.7], ['Griya Lama', 0, 1, 0, 4.8]],
  Pasar: [['Pasar Lama', 4, 2, 2, 0], ['Pasar Induk', 1, 5, 0, 4.7]],
  Kota: [['Kos Bu Haji', 3, 5, -1, 0], ['Alun-alun', 3, 3, 0, 0], ['Kampus', 7, 3, 2, 4.7], ['Perkantoran', 5, 0, 3, 4.8]],
};
// misi harian. h = catatan yang dihitung, n = target, u = hadiah
const MISI = [['order', 3, 'Antar 3 order apa saja', 8000], ['makanan', 3, 'Antar 3 makanan', 9000], ['paket', 2, 'Antar 2 paket', 10000], ['b5', 2, 'Dapat bintang 5 dua kali', 9000], ['ongkir', 50000, 'Kumpulkan ongkir Rp50.000', 10000], ['nongkrong', 1, 'Nongkrong sekali', 5000]];
const IKON_M = { orang: '<circle cx="12" cy="8" r="4.2"/><path d="M3.500 21c.6-5 4-7.500 8.500-7.500s7.900 2.500 8.500 7.500z"/>', bintang: '<path d="M12 2.600l2.900 6 6.500.9-4.700 4.600 1.100 6.500L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.9z"/>', gembok: '<path d="M6 10V8a6 6 0 0 1 12 0v2h1.500v11h-15V10zm2.800 0h6.400V8a3.200 3.200 0 0 0-6.400 0z"/>', matahari: '<circle cx="12" cy="12" r="4.600"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2.100 2.100M17.300 17.300l2.100 2.100M4.600 19.400l2.100-2.100M17.300 6.700l2.100-2.100" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>', bulan: '<path d="M20.500 14.800A9 9 0 0 1 9.200 3.500a9 9 0 1 0 11.300 11.300z"/>', makan: '<path d="M2.500 11h19c0 4.500-2.600 7.300-5.500 8.500V21H8v-1.500C5.100 18.300 2.500 15.500 2.500 11zM8 3c-1.600 2 1.600 3.400 0 6M12 3c-1.600 2 1.600 3.400 0 6M16 3c-1.600 2 1.600 3.400 0 6" stroke="currentColor" stroke-width="1.400" fill-rule="evenodd"/>', paket: '<path d="M12 2l9 4.500v11L12 22l-9-4.500v-11zm0 2.400L6.700 7 12 9.700 17.300 7zM5 8.700v7.600l6 3V11.700zm14 0l-6 3v7.600l6-3z" fill-rule="evenodd"/>' };
const ikonM = (k, c = '') => `<svg viewBox="0 0 24 24" class="${c}" aria-hidden="true" fill="currentColor">${IKON_M[k]}</svg>`;

function buatMenu(d) {
  const { $, S, save, rp, clamp, pick, hyp, norm, scene, CARS, carStep, NK, RESTO, sheet, tutup, rating, sibuk, beep, motorK, angkotK } = d, koma = v => v.toFixed(1).replace('.', ',');
  const jamHp = () => window.__jam ?? (new Date().getHours() + new Date().getMinutes() / 60), tanggal = () => new Date().toLocaleDateString('sv'), jamT = j => String(Math.floor(j)).padStart(2, '0') + '.' + String(Math.floor(j % 1 * 60)).padStart(2, '0');

  // ---------- latar: lalu lintas menuju satu perempatan, driver di pos ronda, dan dua pejalan kaki
  let dunia = null, jt = 0; const jalanK = [];
  const gol = k => motorK(k) ? 'motor' : angkotK(k) ? 'angkot' : k === 'taksi' || k === 'truk' ? k : 'mobil';
  function pilihK(B) { // jenis yang paling kurang dari bagiannya
    const ada = {}; for (const c of CARS) ada[gol(c.kunci)] = (ada[gol(c.kunci)] || 0) + 1; const L = MENU.bagian.map(([g, f]) => [g, f * (MENU.kendaraan - MENU.nongkrong) - (ada[g] || 0), B.filter(k => gol(k) === g)]).filter(q => q[2].length).sort((a, b) => b[1] - a[1]); return L.length ? pick(L[0][2]) : null;
  }
  const KT = City.kota ? City : null, SD = KT?.SUDUT; if (KT) { MENU.sasar = [SD.x, 1, SD.z]; MENU.kam = { x: [SD.kam[0], 3], y: [18.5, 1.8], z: [SD.kam[1], 3], toleh: 4 }; }
  function mulaiDunia() { bersihDunia(); dunia = { t: 0, x: KT ? SD.g[0] : 357, z: KT ? SD.g[1] : 356, h: 0, v: 0, foot: null, kej: [], hp: false }; }
  function bersihDunia() { jalanK.splice(0).forEach(o => lepasOrang(o.g)); dunia = null; }
  const keadaan = () => ({ G: dunia, jauh: 140, nCar: MENU.kendaraan - MENU.nongkrong, pusat: MENU.pusat, pilih: pilihK });
  const JALUR = [[376.4, 318], [376.4, 376.4], [318, 376.4]], JALUR2 = [[449, 376.4], [391.6, 376.4], [391.6, 318]];
  function pejalanKota(dt) {
    if (!jalanK.length && ORANG.m?.klip?.jalan && ORANG.f?.klip?.jalan) for (let i = 0; i < 3; i++) { const q = KT.jalurKaki(SD.x, SD.z, 6, 26); if (!q) continue; const o = { g: warga(i % 2 ? 'm' : 'f', i * 4 + 3, 'jalan'), K: q.K, s: q.s, sv: .2 + i * .3, dir: i % 2 ? 1 : -1 }; scene.add(o.g); jalanK.push(o); }
    for (const o of jalanK) { o.s += o.dir * 1.25 * dt; const p = KT.titikKaki(o); o.h = o.h === undefined ? p[2] : norm(o.h + clamp(norm(p[2] - o.h), -4 * dt, 4 * dt)); o.g.userData.gerak(1.25); o.g.position.set(p[0], .17, p[1]); o.g.rotation.y = o.h; }
  }
  function pejalan(dt) {
    if (KT) return pejalanKota(dt);
    if (!jalanK.length && ORANG.m?.klip?.jalan && ORANG.f?.klip?.jalan) for (const [i, J] of [JALUR, JALUR2].entries()) { const g = warga(i ? 'm' : 'f', i ? 7 : 3, 'jalan'), o = { g, J, x: J[1][0], z: J[1][1] + (i ? -24 : -30), ke: 1, arah: 1, h: i ? Math.PI / 2 : -Math.PI / 2 }; if (i) { o.ke = 1; o.arah = -1; } scene.add(g); jalanK.push(o); }
    for (const o of jalanK) { const q = o.J[o.ke], dx = q[0] - o.x, dz = q[1] - o.z, l = hyp(dx, dz); if (l < .3) { if (o.ke + o.arah < 0 || o.ke + o.arah >= o.J.length) o.arah *= -1; o.ke += o.arah; } const a = Math.atan2(-dz, dx), e = norm(a - o.h); o.h = norm(o.h + clamp(e, -2.4 * dt, 2.4 * dt)); const s = 1.25 * Math.max(.1, Math.cos(e)) * dt; o.x += Math.cos(o.h) * s; o.z -= Math.sin(o.h) * s; o.g.userData.gerak(1.25); o.g.position.set(o.x, .17, o.z); o.g.rotation.y = o.h; }
  }
  function step(dt) { dunia.t += dt; jt += dt; carStep(dt); NK.step(dt); pejalan(dt); }
  // lintasan tertutup: semua geraknya sinus dengan satu putaran yang sama, jadi sambungannya tidak terasa
  function kamera(out) { const w = jt / MENU.putaran * Math.PI * 2, K = MENU.kam, nar = d.ukuran()[0] < d.ukuran()[1], q = MENU.sasar; out.pos.set(K.x[0] + Math.sin(w) * K.x[1], K.y[0] + Math.sin(w + .9) * K.y[1], K.z[0] + Math.cos(w) * K.z[1]); out.look.set(q[0] - Math.sin(w + .5) * K.toleh, q[1], q[2]); out.fov = nar ? 56 : 40; out.geser = nar ? .17 : .06; return out; }

  // ---------- area. Ramai makanan atau paket dihitung dari sumber order yang sama dengan permainan
  const SP_ = City.spots.filter(s => s.opt.ketemu), bobot = (L, x, z, f) => L.reduce((a, r) => a + f(r) / (1 + (hyp(r.x - x, (r.z ?? r.z2) - z) / 140) ** 2), 0), DAFTAR_A = [];
  const tabA = KT ? [...new Set(KT.daftarArea().map(a => a.tab))] : Object.keys(AREA); if (KT) { DAFTAR_A.push(...KT.daftarArea()); const m = L => L.reduce((a, b) => a + b, 0) / L.length, A = DAFTAR_A.map(a => KT.hitung('resto', a.x, a.z)), B = DAFTAR_A.map(a => KT.hitung('kirim', a.x, a.z)), ma = m(A), mb = m(B); DAFTAR_A.forEach((a, i) => a.ramai = A[i] / ma >= B[i] / mb ? 'makan' : 'paket'); }
  else for (const k in AREA) AREA[k].forEach(([nama, i, j, s, min], n) => { let x, z, h; if (s < 0) { x = d.KOS.x; z = d.KOS.z; } else { const t = City.tf((i + .5) * PT, (j + .5) * PT, s * Math.PI / 2), q = t.p(45.6, 0, 8); x = q[0]; z = q[2]; h = t.a + Math.PI / 2; } DAFTAR_A.push({ id: nama, nama, tab: k, n, i, j, x, z, h, min, kos: s < 0 }); });
  if (!KT) { const m = L => L.reduce((a, b) => a + b, 0) / L.length, A = DAFTAR_A.map(a => bobot(RESTO, a.x, a.z, r => sibuk(City.where(r.hx, r.hz).k))), B = DAFTAR_A.map(a => bobot(SP_, a.x, a.z, () => 1)), ma = m(A), mb = m(B); DAFTAR_A.forEach((a, i) => a.ramai = A[i] / ma >= B[i] / mb ? 'makan' : 'paket'); }
  const terbuka = a => Math.max(rating(), S.rMax || 0) >= a.min - .001, cari = id => DAFTAR_A.find(a => a.id === id && terbuka(a)) || DAFTAR_A.find(a => a.kos); let lihat = cari(S.area);
  if (KT && S.area && !DAFTAR_A.some(a => a.id === S.area)) { S.area = lihat.id; save(); } // area dari kota lama: mulai lagi dari kos di Bandung
  function peta() {
    const c = $('mnPeta'), w = c.clientWidth, h = c.clientHeight, k = Math.min(3, devicePixelRatio || 1); if (!w) return; c.width = w * k; c.height = h * k; const g = c.getContext('2d'); if (KT) { const a = lihat, sc = Math.max(w / 1500, h / 950), q = [a.x - w / 2 / sc, a.z - h / 2 / sc, a.x + w / 2 / sc, a.z + h / 2 / sc]; g.scale(k, k); g.translate(w / 2, h * .62); g.save(); g.scale(sc, sc); g.translate(-a.x, -a.z); KT.petaMenu(g, a, terbuka(a), q); g.restore(); const u = Math.max(w / 330, h / 210); g.scale(u, u); pinA(g); return; } const sc = Math.max(w / 330, h / 210), a = lihat, X = clamp((a.i + .5) * PT, w / 2 / sc - 12, CITY - w / 2 / sc + 12), Z = clamp((a.j + .5) * PT, h / 2 / sc - 12, CITY - h / 2 / sc + 12), ok = terbuka(a);
    g.scale(k, k); g.translate(w / 2, h / 2); g.scale(sc, sc); g.translate(-X, -Z); g.lineCap = 'round'; g.strokeStyle = '#fff6e6'; g.globalAlpha = .34; g.lineWidth = 8; g.beginPath(); for (let i = 0; i <= NB; i++) { g.moveTo(i * PT, 0); g.lineTo(i * PT, CITY); g.moveTo(0, i * PT); g.lineTo(CITY, i * PT); } g.stroke();
    g.globalAlpha = 1; for (let j = 0; j < NB; j++) for (let i = 0; i < NB; i++) { const q = jenis(i, j); g.fillStyle = { T: '#7f9a4a', P: '#e08a3c' }[q] || '#fff6e6'; g.globalAlpha = q === 'T' ? .5 : q === 'P' ? .4 : .09; g.beginPath(); g.roundRect(i * PT + 11, j * PT + 11, PT - 22, PT - 22, 9); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = ok ? '#f26a1b' : '#8d7768'; g.strokeStyle = '#fff6e6'; g.lineWidth = 3.5; g.beginPath(); g.roundRect(a.i * PT + 9, a.j * PT + 9, PT - 18, PT - 18, 11); g.fill(); g.stroke();
    g.fillStyle = '#ffd34d'; for (const r of RESTO) { g.beginPath(); g.arc(r.x, r.z, 6.5, 0, 7); g.fill(); } g.translate(a.x, a.z); pinA(g);
  }
  function pinA(g) { g.fillStyle = '#fff6e6'; g.strokeStyle = '#3a1a12'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 2); g.bezierCurveTo(-6, -12, -17, -18, -17, -31); g.arc(0, -31, 17, Math.PI, 0); g.bezierCurveTo(17, -18, 6, -12, 0, 2); g.fill(); g.stroke(); g.fillStyle = '#f26a1b'; g.beginPath(); g.arc(0, -31, 7.5, 0, 7); g.fill(); }
  function gambarArea() {
    const a = lihat, ok = terbuka(a); $('mnTab').innerHTML = tabA.map(k => `<button role="tab" data-tab="${k}" aria-selected="${k === a.tab}">${k}</button>`).join(''); $('mnA').textContent = a.nama; $('mnAk').innerHTML = ok ? ikonM(a.ramai) + (a.ramai === 'makan' ? 'Ramai makanan' : 'Ramai paket') : ikonM('gembok') + 'Buka di rating ' + koma(a.min); $('mnArea').classList.toggle('kunci', !ok); peta(); tombolMulai();
  }
  function pilihA(a) { lihat = a; if (terbuka(a)) { S.area = a.id; save(); } gambarArea(); }
  $('mnTab').onclick = e => { const b = e.target.closest('button'); if (!b) return; const L = DAFTAR_A.filter(a => a.tab === b.dataset.tab); pilihA(L.find(a => a.id === S.area) || L[0]); $('mnTab').querySelector('[aria-selected=true]').focus({ preventScroll: true }); };
  const geserA = n => { const L = DAFTAR_A.filter(a => a.tab === lihat.tab); pilihA(L[(L.indexOf(lihat) + n + L.length) % L.length]); }; $('mnKi').onclick = () => geserA(-1); $('mnKa').onclick = () => geserA(1);

  // ---------- tombol kanan
  const cuaca = j => j < 4.8 || j >= 18.2 ? 'malam cerah' : j < 10 ? 'pagi cerah' : j < 15 ? 'siang cerah' : 'sore cerah', j0 = () => d.jamMulai();
  function tombolMulai() { const j = j0(), m = j < 4.8 || j >= 18.2, ok = terbuka(lihat); $('mnJ').innerHTML = ok ? ikonM(m ? 'bulan' : 'matahari') + 'Shift ' + jamT(j) + ', ' + cuaca(j) : ikonM('gembok') + 'Area ini belum terbuka'; $('gGo').classList.toggle('kunci', !ok); }
  function tolak() { const e = $('mnArea'); e.classList.remove('goyang'); void e.offsetWidth; e.classList.add('goyang'); }

  // ---------- misi dan promo, berganti tiap tanggal di HP
  const acakT = t => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return () => (h = (h * 1103515245 + 12345) >>> 0) / 4294967296; };
  function misi() { const t = tanggal(); if (S.misi?.tgl !== t) { S.misi = { tgl: t, dasar: { ...S.cat }, klaim: [], lihat: 0 }; save(); } const r = acakT(t), L = MISI.map((_, i) => i), P = []; while (P.length < 3) P.push(L.splice(Math.floor(r() * L.length), 1)[0]); return P.map(i => { const [h, n, teks, u] = MISI[i], v = Math.min(n, (S.cat[h] || 0) - (S.misi.dasar[h] || 0)); return { i, h, n, teks, u, v, beres: v >= n, ambil: S.misi.klaim.includes(i) }; }); }
  function bukaMisi() {
    const L = misi(); S.misi.lihat = 1; save(); titik(); sheet('Misi Hari Ini', `<ul class="toko misiL">${L.map(m => `<li><div><b>${m.teks}</b><em class="jalan"><i style="width:${m.v / m.n * 100}%"></i></em><span>${m.h === 'ongkir' ? rp(m.v) + ' dari ' + rp(m.n) : m.v + ' dari ' + m.n}</span></div><button data-m="${m.i}" class="${m.beres && !m.ambil ? 'pri' : ''}" ${m.beres && !m.ambil ? '' : 'disabled'}>${m.ambil ? 'Sudah' : m.beres ? 'Ambil ' + rp(m.u) : rp(m.u)}</button></li>`).join('')}</ul><p class="ket">Misi berganti setiap tengah malam.</p>`, [tutup]);
    $('sb').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const m = misi().find(q => q.i === +b.dataset.m); if (!m || !m.beres || m.ambil) return; S.misi.klaim.push(m.i); S.uang += m.u; save(); beep([[784, .08], [1047, .16]], 'triangle'); gambar(); bukaMisi(); });
  }
  const promo = () => { const t = tanggal(), r = acakT('promo' + t), L = d.UP.filter(u => !S.up[u.id]), u = L.length ? L[Math.floor(r() * L.length)] : null; if (S.promo?.tgl === t && !(S.promo.id && S.up[S.promo.id])) return S.promo; return S.promo = { tgl: t, id: S.promo?.tgl === t ? null : u?.id || null, pot: .25, lihat: S.promo?.tgl === t ? 1 : 0 }; };
  const harga = u => { const p = promo(); return p.id === u.id ? Math.round(u.p * (1 - p.pot) / 500) * 500 : u.p; };
  function bukaPromo() {
    const p = promo(), u = d.UP.find(q => q.id === p.id); p.lihat = 1; save(); titik(); if (!u) return sheet('Promo', '<p class="lead">Promo hari ini sudah kamu ambil. Besok ganti lagi.</p>', [tutup]);
    const h = harga(u); sheet('Promo', `<p class="lead">Diskon ${p.pot * 100}%, hari ini saja.</p><ul class="toko"><li><div><b>${u.n}</b><span>${u.d}</span><span><s>${rp(u.p)}</s> jadi ${rp(h)}. Uang kamu ${rp(S.uang)}</span></div><button id="prB" class="pri" ${S.uang < h ? 'disabled' : ''}>${rp(h)}</button></li></ul>`, [tutup]); $('prB').onclick = () => { if (S.uang < h) return; S.uang -= h; S.up[u.id] = 1; save(); beep([[784, .08], [1047, .16]], 'triangle'); gambar(); sheet('Promo', `<p class="lead">${u.n} sudah terpasang.</p>`, [tutup]); };
  }
  function titik() { const L = misi(); $('mnMisi').classList.toggle('baru', !S.misi.lihat || L.some(m => m.beres && !m.ambil)); const p = promo(); $('mnPromo').classList.toggle('baru', !!p.id && !p.lihat); }

  // ---------- nama pemain dan pengaturan
  // Profil: dua tab. Nama yang belum disimpan tidak hilang waktu pindah tab
  function bukaProfil(tab = 'profil', nama = S.nama) {
    const P = tab === 'profil', T = [['profil', 'Profil'], ['ulasan', 'Ulasan']];
    sheet('Profil', `<div class="tabP" role="tablist">${T.map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join('')}</div>` + (P ? `<label class="isi">Nama kamu<input id="nmI" maxlength="14" autocomplete="off" spellcheck="false" enterkeyhint="done"></label><dl><div><dt>Rating</dt><dd>${angkaR(rating())}</dd></div><div><dt>Order selesai</dt><dd>${S.tot}</dd></div><div><dt>Hari narik</dt><dd>${S.hari}</dd></div></dl><p class="ket">Nama cuma disimpan di HP ini.</p>` : ulasanHtml(S, rating, d.esc)), P ? [['Simpan', simpan, 1], ['Batal', tutup[1]]] : [tutup]);
    const i = $('nmI'); if (i) { i.value = nama; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') simpan(); }; }
    $('sb').querySelector('.tabP').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.tab === tab) return; bukaProfil(b.dataset.tab, i ? i.value : nama); $('sb').querySelector('[aria-selected=true]').focus({ preventScroll: true }); };
    function simpan() { S.nama = i.value.replace(/\s+/g, ' ').trim().slice(0, 14); save(); i.blur(); tutup[1](); gambar(); }
  }
  const bukaSetelan = () => d.setelan('Pengaturan', '', ['suara', 'gfx', 'pov', 'toko', 'kamus'], [tutup], '<p class="ket">Game parodi. Tidak berafiliasi dengan Shopee, aplikasi ojol, atau merek motor mana pun.</p>');
  $('mnNama').onclick = () => bukaProfil(); $('mnSet').onclick = bukaSetelan; $('mnMisi').onclick = bukaMisi; $('mnPromo').onclick = bukaPromo;
  function gambar() { const r = rating(); if (r > (S.rMax || 0)) S.rMax = r; $('mnN').textContent = S.nama || 'Driver Baru'; $('mnR').innerHTML = ikonM('bintang') + angkaR(r); $('mnUang').lastChild.textContent = rp(S.uang); $('mnM').textContent = d.namaMotor(); gambarArea(); titik(); }
  // bunyi dan jentikan kecil di semua tombol menu
  $('home').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b && b.id !== 'gGo') beep([[620, .035]], 'triangle', .07); });
  new ResizeObserver(() => peta()).observe($('mnPeta'));
  return { mulaiDunia, bersihDunia, step, kamera, keadaan, gambar, tolak, harga, jamHp, get dunia() { return dunia; }, get area() { return lihat; }, get boleh() { return terbuka(lihat); }, get orang() { return jalanK; }, misi, promo };
}
