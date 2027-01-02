// Garasi: motor dibeli bertahap. Ruangannya adegan 3D sendiri yang terang, jadi tidak ikut jam dan cuaca kota.
// Nama, harga, dan sifat motor ada di MOTOR (models.js). Motor yang dimiliki disimpan di S.garasi, yang sedang dipakai di S.motor.
// Jangan pakai S.punya: itu kunci simpanan versi pertama, dan isinya ditukar jadi uang di game.js.
const GARASI_K = {
  nilai: [['Ngebut', m => (m.max - 16) / 11.5], ['Tarikan', m => (m.tarik - .55) / .85], ['Lincah', m => (m.linc - 2) / 7.6], ['Irit', m => m.irit / 10.5]], // 0 sampai 1, batangnya di panel kanan
  panjang: 2.15, tinggi: 1.75, sudut: -.62, dongak: .16, tengah: .62, // ruang yang harus muat di layar (m), arah pandang awal, dan tinggi titik yang dilihat
  // arah pandang tiap jenis aksesori, supaya barangnya langsung kelihatan: [sudut, dongak, tengah, panjang, tinggi]
  pandang: { knalpot: [.6, .12, .55, 2, 1.5], lampu: [-.5, .3, .5, 2.9, 1.7], kolong: [-.5, .34, .45, 2.5, 1.6], stang: [1.05, .5, .85, 1.5, 1.2], spion: [-.95, .2, .8, 1.7, 1.25], visor: [-.95, .2, .8, 1.7, 1.25], handguard: [-.95, .2, .8, 1.7, 1.25], bendera: [.5, .16, .85, 2.3, 2], helm: [-.85, .1, 1.02, 2.1, 2.15], atasbox: [.55, .16, .9, 2.3, 2.1] },
};
function buatGarasi({ $, S, AK, R3, rp, save, sheet, tutup, beep, ambilSuara, mesin, jadi, warnaM, iW, namaW, kodeW, ukuran }) {
  const punya = m => S.garasi.includes(m.id), dipakai = () => MOTOR.find(m => m.id === S.motor) || MOTOR[0], cat = {}, TENANG = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let L = MOTOR[0], tab = 'motor', A = null, buka = false; // L = motor yang sedang dilihat, A = ruangannya
  let kat = AKSESORI[0].id, pilih = null; const KT_ = () => AKSESORI.find(k => k.id === kat); // kat = jenis aksesori yang dibuka, pilih = barang yang sedang dicoba
  const warnaKe = m => punya(m) ? iW(m) : Math.min(cat[m.id] || 0, warnaM(m).length - 1);

  // ---------- ruangan
  function bangun() {
    const s = new THREE.Scene(), kam = new THREE.PerspectiveCamera(28, 1, .1, 40), R = new THREE.Group(), std = (o, r = .8) => new THREE.MeshStandardMaterial({ roughness: r, ...(typeof o === 'string' ? { color: o } : o) }); s.background = new THREE.Color('#e9e5dc'); s.add(R);
    const dinding = tex(2048, 800, (g, w, h) => {
      g.fillStyle = '#f4f0e7'; g.fillRect(0, 0, w, h); g.strokeStyle = '#dcd6c8'; g.lineWidth = 3; for (let x = 0; x <= w; x += 256) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      g.fillStyle = '#f26a1b'; g.fillRect(0, 548, w, 34); g.fillStyle = '#fff6e6'; g.fillRect(0, 582, w, 8); g.fillStyle = '#cfcabd'; g.fillRect(0, 590, w, h - 590); g.fillStyle = '#b9b3a5'; g.fillRect(0, h - 26, w, 26);
      // pintu gulung di kiri
      g.fillStyle = '#8f9499'; g.fillRect(96, 150, 560, h - 150); for (let y = 158; y < h; y += 24) { g.fillStyle = '#d5d9dc'; g.fillRect(108, y, 536, 15); g.fillStyle = '#a9afb4'; g.fillRect(108, y + 15, 536, 9); } g.fillStyle = '#6d7277'; g.fillRect(84, 128, 584, 30);
      // papan perkakas di kanan
      g.fillStyle = '#c9a877'; g.fillRect(1420, 140, 500, 330); g.fillStyle = '#a98857'; for (let y = 158; y < 460; y += 22) for (let x = 1436; x < 1910; x += 22) g.fillRect(x, y, 4, 4);
      g.strokeStyle = g.fillStyle = '#4b4f55'; g.lineCap = 'round'; [150, 130, 112, 96, 82].forEach((l, i) => { const x = 1466 + i * 44; g.lineWidth = 13 - i; g.beginPath(); g.moveTo(x, 190); g.lineTo(x, 190 + l); g.stroke(); for (const y of [186, 194 + l]) { g.lineWidth = 7; g.beginPath(); g.arc(x, y, 11 - i, .9, 5.4); g.stroke(); } });
      [['#d3232b', 1710], ['#ffd34d', 1750], ['#1f9a52', 1790]].forEach(([c, x]) => { g.fillStyle = c; g.beginPath(); g.roundRect(x - 9, 182, 18, 62, 7); g.fill(); g.fillStyle = '#9aa0a6'; g.fillRect(x - 3, 244, 6, 74); }); g.fillStyle = '#7a4a22'; g.fillRect(1846, 196, 14, 150); g.fillStyle = '#4b4f55'; g.beginPath(); g.roundRect(1822, 176, 64, 34, 7); g.fill();
      g.strokeStyle = '#26282c'; g.lineWidth = 8; g.beginPath(); g.arc(1540, 410, 34, 0, 7); g.stroke(); g.beginPath(); g.arc(1640, 410, 34, 0, 7); g.stroke();
    });
    const lantai = tex(512, 512, (g, w) => { g.fillStyle = '#c9c8c3'; g.fillRect(0, 0, w, w); const r = rng(5); for (let i = 0; i < 1500; i++) { g.fillStyle = r() > .5 ? '#ffffff22' : '#00000012'; g.fillRect(r() * w, r() * w, 2, 2); } g.strokeStyle = '#a9a7a0'; g.lineWidth = 3; g.strokeRect(0, 0, w, w); }, 1); lantai.repeat.set(9, 9);
    const T_ = (w, h, m, x, y, z, rx = 0, ry = 0) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.set(rx, ry, 0); q.receiveShadow = true; R.add(q); return q; };
    const polos = tex(64, 400, (g, w, h) => { g.fillStyle = '#efeade'; g.fillRect(0, 0, w, h); g.fillStyle = '#f26a1b'; g.fillRect(0, 274, w, 17); g.fillStyle = '#cfcabd'; g.fillRect(0, 295, w, h - 295); g.fillStyle = '#b9b3a5'; g.fillRect(0, h - 13, w, 13); });
    T_(18, 18, std({ map: lantai }, .3), 0, 0, 4, -Math.PI / 2); T_(9.6, 3.75, std({ map: dinding }, .9), 0, 1.875, -2.7); for (const k of [-1, 1]) T_(14, 3.75, std({ map: polos }, .9), k * 4.8, 1.875, 4.3, 0, -k * Math.PI / 2); T_(9.6, 14, std('#f7f5ef', .95), 0, 3.75, 4.3, Math.PI / 2);
    const neon = new THREE.MeshBasicMaterial({ color: '#ffffff' }); for (const x of [-2.3, 0, 2.3]) R.add(box(.16, .05, 3.2, neon, x, 3.7, -.6));
    // lemari perkakas, meja kerja, dan peti
    const merah = std('#c8262c', .45), besi = std({ color: '#8d9398', metalness: .7 }, .4), kayu = std('#b98a55', .75), gelap = std('#2b2d31', .7), B_ = (...a) => { const b = box(...a); b.castShadow = b.receiveShadow = true; R.add(b); return b; };
    B_(.95, .92, .5, merah, -3.9, .56, -2.35); for (let i = 0; i < 4; i++) { B_(.87, .17, .02, std('#d8343a', .4), -3.9, .22 + i * .215, -2.09); B_(.36, .025, .03, besi, -3.9, .27 + i * .215, -2.07); } for (const x of [-4.28, -3.52]) B_(.08, .1, .4, gelap, x, .05, -2.35);
    B_(2.1, .07, .62, kayu, 3.25, .86, -2.32); for (const x of [2.32, 4.18]) for (const z of [-2.56, -2.08]) B_(.07, .83, .07, besi, x, .42, z); B_(1.9, .04, .5, kayu, 3.25, .24, -2.32);
    const kar = std({ map: KARDUS_T }, .9); B_(.46, .34, .4, kar, 2.7, .43, -2.32); B_(.4, .28, .36, kar, 3.3, .40, -2.32); B_(.3, .22, .2, std('#1450a0', .5), 3.75, 1.0, -2.35); for (const [x, c] of [[2.6, '#f26a1b'], [2.78, '#1f9a52'], [2.95, '#ffd34d']]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .19, 14), std(c, .4)); k.position.set(x, .99, -2.35); k.castShadow = true; R.add(k); }
    // alas putar
    const putar = new THREE.Group(), alas = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.26, .09, 64), [std('#f26a1b', .45), std('#5b5d63', .55), gelap]); alas.position.y = .045; alas.castShadow = alas.receiveShadow = true; s.add(putar); putar.add(alas);
    const garis = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.15, 64), new THREE.MeshBasicMaterial({ color: '#ffd34d' })); garis.rotation.x = -Math.PI / 2; garis.position.y = .0915; putar.add(garis);
    const bay = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.1), new THREE.MeshBasicMaterial({ map: tex(64, 64, g => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.6)'); q.addColorStop(.6, 'rgba(0,0,0,.28)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false })); bay.rotation.x = -Math.PI / 2; bay.position.y = .093; putar.add(bay);
    // cahaya, dan pantulan dari panel lampu besar di langit-langit supaya catnya mengilap
    const lam = new THREE.DirectionalLight('#fffaf0', 1.7); lam.position.set(2.2, 5, 3.4); lam.castShadow = true; lam.shadow.mapSize.set(1024, 1024); Object.assign(lam.shadow.camera, { left: -4.6, right: 4.6, top: 3.6, bottom: -3, near: .5, far: 12 }); lam.shadow.bias = -.0005; lam.shadow.normalBias = .02; s.add(new THREE.HemisphereLight('#ffffff', '#b9ab95', .55), lam);
    const e = new THREE.Scene(), pl = (c, k, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }; e.background = new THREE.Color('#77746e'); pl('#fff', 7, 2, 9, -3.2, 5, 0); pl('#fff', 7, 2, 9, 3.2, 5, 0); pl('#fff', 3, 9, 3, 0, 2.6, 7); pl('#55524d', 1, 20, 20, 0, -3, 0); pl('#e9e0d0', 1.3, 12, 5, 0, 1, -7);
    const pg = new THREE.PMREMGenerator(R3), rt = pg.fromScene(e, .03); pg.dispose(); e.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); s.environment = rt.texture; R.updateMatrixWorld(true); R.traverse(o => o.matrixAutoUpdate = false);
    return { s, kam, putar, rt, motor: {}, kini: null, naik: 0, redup: 0, box: null, orang: null };
  }
  // dibuang waktu mulai narik, supaya memorinya dipakai kota
  function lepas() { if (!A) return; A.box?.removeFromParent(); A.orang?.removeFromParent(); for (const k in A.motor) A.motor[k].removeFromParent(); A.s.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { if (m.map && m.map !== KARDUS_T) m.map.dispose(); m.dispose(); } o.shadow?.dispose(); }); A.rt.dispose(); A = null; }
  function pasangMotor() {
    if (!A) return; const w = warnaM(L)[warnaKe(L)]; let g = A.motor[L.id]; if (!g && MODEL[L.glb]) { g = A.motor[L.id] = modelBaru(L.glb, { penuh: 1, warna: w }); g.position.y = .09; belokkan(g.userData, .22); }
    if (g !== A.kini || !g) { A.kini?.removeFromParent(); A.kini = g || null; if (g) { A.putar.add(g); A.naik = TENANG ? 0 : 1; } } if (g) warnai(g, w); $('gMuat').hidden = !!g; hias();
  }
  // aksesori yang terlihat: yang terpasang di motor ini, ditambah barang yang sedang dicoba. Box hanya tampil di kategori atas box dan bendera (dan tab Motor) supaya tidak menutupi yang lain. Box dan drivernya ikut tampil kalau diperlukan
  function hias() {
    const g = A?.kini; if (!g) return; const ak = tab === 'aksesori', set = { ...(punya(L) ? AK.di(L.id) : {}) }; if (ak && pilih) set[kat] = pilih; if (ak && !/^(atasbox|bendera)$/.test(kat)) { delete set.atasbox; delete set.bendera; } const perluBox = set.atasbox || set.bendera || (ak && /^(atasbox|bendera)$/.test(kat)), perluOrang = ak && kat === 'helm';
    if (perluBox) { A.box ||= tas(); A.box.position.set(...tasDi(g.userData)); g.add(A.box); } else A.box?.removeFromParent();
    if (perluOrang) { A.orang ||= tokohBaru('driver', { penuh: 1 }, 'naik'); g.add(A.orang); A.orang.userData.motor = L.glb; A.orang.userData.main('naik', { ulang: 1, fade: 0 }); A.orang.userData.step(.01); } else A.orang?.removeFromParent();
    const tunggu = AK.tempel(g, set, perluOrang ? A.orang : null); if (ak && pilih) { const p = pilih, h = setTimeout(() => { if (pilih === p) $('gMuat').hidden = false; }, 250); tunggu.then(() => { clearTimeout(h); if (A?.kini) $('gMuat').hidden = true; }); }
  }

  // ---------- putar pakai jari
  // pd = arah pandang yang dituju, PD = yang sedang dipakai
  let yaw = GARASI_K.sudut, dongak = GARASI_K.dongak, laju = 0, sentuh = null, pernah = TENANG, sel = null, pd = null; const PD = { y: GARASI_K.tengah, l: GARASI_K.panjang, h: GARASI_K.tinggi }; const Z = $('gPutar');
  Z.addEventListener('pointerdown', e => { if (sentuh) return; sentuh = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; pernah = true; laju = 0; if (pd) pd.bebas = true; try { Z.setPointerCapture(e.pointerId); } catch (q) { } });
  Z.addEventListener('pointermove', e => { if (!sentuh || e.pointerId !== sentuh.id) return; const n = performance.now(), d = (e.clientX - sentuh.x) * .0105, s = Math.max(8, n - sentuh.t) / 1000; yaw += d; laju += (Math.max(-9, Math.min(9, d / s)) - laju) * .5; dongak = Math.max(.02, Math.min(.62, dongak + (e.clientY - sentuh.y) * .004)); Object.assign(sentuh, { x: e.clientX, y: e.clientY, t: n }); });
  for (const k of ['pointerup', 'pointercancel']) Z.addEventListener(k, e => { if (sentuh?.id !== e.pointerId) return; if (performance.now() - sentuh.t > 90) laju = 0; sentuh = null; });
  addEventListener('keydown', e => { if (!buka || !$('sheet').hidden) return; if (e.key === 'Escape') jadi.tutup(); else if (/^Arrow(Left|Right)$/.test(e.key) && document.activeElement?.closest('#bM,#bW,#gKat,#gBr') == null) { pernah = true; if (pd) pd.bebas = true; yaw += e.key === 'ArrowLeft' ? -.25 : .25; } });
  const ukur = () => { const r = Z.getBoundingClientRect(); sel = r.width > 20 && r.height > 20 ? r : null; }; new ResizeObserver(ukur).observe(Z); addEventListener('resize', ukur);

  // ---------- mesin dinyalakan sebentar setelah beli
  let hidup = null; function nyalakan(m, kn = AK.knalpot(m.id)) { hidup = { m, kn, t: 0, v: 0 }; }
  function mesinStep(dt) { const q = hidup; if (!q) return; q.t += dt; const gas = (q.t > 2.3 && q.t < 2.7) || (q.t > 3 && q.t < 3.4) || (q.t > 3.8 && q.t < 4.9), on = q.t > .3 && q.t < 6.2; mesin()?.step(dt, on, q.m, 0, gas, q.kn, S.mute, 1.7); if (A?.kini) A.kini.position.y = .09 + (on && q.t > 1.1 ? Math.sin(q.t * 95) * (gas ? .0022 : .0011) : 0); if (q.t > 6.8) hidup = null; }

  function frame(dt) {
    if (!A) return; const [W, H] = ukuran(), k = A.kam, r = sel || { left: 0, top: 0, width: W, height: H }; if (pd) { const f = TENANG ? 1 : 1 - Math.exp(-dt * 7); for (const n of ['y', 'l', 'h']) PD[n] += (pd[n] - PD[n]) * f; if (!pd.bebas) { yaw += (pd.yaw - yaw) * f; dongak += (pd.dongak - dongak) * f; } } if (!sentuh) { if (!pernah) yaw += dt * .28; else if (Math.abs(laju) > .01) { yaw += laju * dt; laju *= Math.exp(-dt * 3.2); } }
    A.naik = Math.max(0, A.naik - dt * 3.4); mesinStep(dt); A.putar.rotation.y = yaw; if (A.kini && !hidup) A.kini.position.y = .09 + A.naik * A.naik * .22;
    // jarak kamera: motornya sebesar mungkin, tapi tetap utuh di ruang antara dua panel
    const tn = Math.tan(k.fov * Math.PI / 360) * 2, D = Math.max(PD.l * H / (r.width * tn), PD.h * H / (r.height * tn)) + .35, y = PD.y; k.aspect = W / H; k.position.set(0, y + Math.sin(dongak) * D, Math.cos(dongak) * D); k.lookAt(0, y, 0); k.setViewOffset(W, H, W / 2 - r.left - r.width / 2, H / 2 - r.top - r.height / 2, W, H); k.updateProjectionMatrix();
    // lampu dan lampu kolong: ruangannya digelapkan supaya nyalanya kelihatan
    const gl = tab === 'aksesori' && /^(lampu|kolong)$/.test(kat) ? 1 : 0; A.redup += (gl - A.redup) * (TENANG ? 1 : Math.min(1, dt * 5)); AK.step(A.kini, dt, hidup ? 0 : .6, gl); if (A.orang?.parent) A.orang.userData.step(dt); R3.toneMappingExposure = .97 - .8 * A.redup; R3.shadowMap.needsUpdate = true; R3.render(A.s, k);
  }

  // ---------- panel
  const gembok = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M6 10V8a6 6 0 0 1 12 0v2h1.500v11h-15V10zm2.800 0h6.400V8a3.200 3.200 0 0 0-6.400 0z"/></svg>';
  function gambar() {
    const P0 = dipakai(), mt = tab === 'motor', w = warnaM(L), n = warnaKe(L), beda = L !== P0; $('gU').textContent = rp(S.uang);
    $('gTab').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab)); $('bM').hidden = $('gIsi').hidden = !mt; $('gKat').hidden = $('gToko').hidden = mt; $('gCoba').hidden = true; if (!mt) return gambarAks();
    $('bM').innerHTML = MOTOR.map(m => `<button data-m="${m.id}" aria-pressed="${m === L}" class="${punya(m) ? '' : 'kunci'}"><b>${m.name}</b><span>${m === P0 ? 'Dipakai' : punya(m) ? 'Punya kamu' : gembok + rp(m.harga)}</span></button>`).join('');
    $('gN').textContent = L.name; $('gD').textContent = L.desc; const p = v => Math.round(Math.max(.06, Math.min(1, v)) * 100);
    $('gS').innerHTML = GARASI_K.nilai.map(([l, f]) => { const a = p(f(L)), b = p(f(P0)), d = a - b; return `<div><span>${l}</span><em><i style="width:${Math.min(a, b)}%"></i>${beda && d ? `<i class="${d > 0 ? 'naik' : 'turun'}" style="left:${Math.min(a, b)}%;width:${Math.abs(d)}%"></i>` : ''}</em><b class="${d > 0 ? 'naik' : d < 0 ? 'turun' : ''}">${!beda ? a : d > 0 ? '+' + d : d || 'sama'}</b></div>`; }).join(''); $('gBd').textContent = beda ? 'Dibanding ' + P0.name + ' kamu' : 'Motor yang kamu pakai sekarang';
    $('bW').innerHTML = w.map((c, i) => `<button data-w="${i}" style="--w:${kodeW(c)}" aria-pressed="${i === n}" aria-label="${namaW(c)}"></button>`).join(''); $('bWn').textContent = namaW(w[n]) + (w.length < 2 ? ', satu-satunya warna' : '');
    const o = $('bOk'), kurang = L.harga - S.uang; o.className = ''; if (!beda) { o.textContent = 'Dipakai'; o.disabled = true; o.className = 'sudah'; } else if (punya(L)) { o.textContent = 'Pakai'; o.disabled = false; o.className = 'pri'; } else if (kurang > 0) { o.textContent = 'Kurang ' + rp(kurang); o.disabled = true; o.className = 'kurang'; } else { o.textContent = 'Beli ' + rp(L.harga); o.disabled = false; o.className = 'pri'; }
    pasangMotor();
  }
  // ---------- tab Aksesori
  function pandang() { const q = tab === 'aksesori' ? GARASI_K.pandang[kat] : [GARASI_K.sudut, GARASI_K.dongak, GARASI_K.tengah, GARASI_K.panjang, GARASI_K.tinggi], P2 = Math.PI * 2; laju = 0; pernah = true; yaw -= Math.round((yaw - q[0]) / P2) * P2; pd = { yaw: q[0], dongak: q[1], y: q[2], l: q[3], h: q[4], bebas: false }; }
  const suaraBarang = () => kat === 'knalpot' ? 'mesin' : pilih && KLAKSON_AKS[pilih] || null;
  function gambarAks() {
    const P = AK.di(L.id), k = KT_(), b = pilih && barangAks(pilih), o = $('bOk'); $('gKat').innerHTML = AKSESORI.map(q => `<button data-k="${q.id}" aria-pressed="${q.id === kat}"><b>${q.nama}</b>${P[q.id] ? `<span>${q.isi.length > 1 ? barangAks(P[q.id]).nama + ' terpasang' : 'Terpasang'}</span>` : ''}</button>`).join('');
    $('gTn').textContent = k.nama; $('gTd').textContent = 'Dipasang di ' + L.name + ' kamu';
    $('gBr').innerHTML = k.isi.map(([id, n, h, w]) => { const i = GAMBAR_AKS.indexOf(id), g = w ? `class="sinar" style="--w:${w === 'pelangi' ? 'conic-gradient(#ff2a22,#ffd21f,#22ff55,#2f6bff,#a838ff,#ff2a22)' : w}"` : `style="background-position:${i % 5 * 25}% ${Math.floor(i / 5) * 33.333}%"`; return `<button data-b="${id}" aria-pressed="${id === pilih}"><i ${g}></i><b>${n}</b><span class="${P[kat] === id ? 'ada' : ''}">${P[kat] === id ? 'Terpasang' : AK.punya(id) ? 'Punya kamu' : rp(h)}</span></button>`; }).join('');
    const sr = suaraBarang(); $('gCoba').hidden = !sr; $('gCoba').disabled = S.mute; $('gCoba').textContent = S.mute ? 'Suara mati' : 'Coba suara'; if (sr === 'mesin') mesin()?.pilih?.(L.glb, pilih ? pilih.slice(8) : AK.knalpot(L.id)); else if (sr) ambilSuara(sr);
    o.className = ''; o.disabled = false; const kurang = b && b.harga - S.uang; if (!b) { o.textContent = 'Pilih dulu'; o.disabled = true; } else if (P[kat] === b.id) { o.textContent = 'Lepas'; o.className = 'lepas'; } else if (AK.punya(b.id)) { o.textContent = 'Pasang'; o.className = 'pri'; } else if (kurang > 0) { o.textContent = 'Kurang ' + rp(kurang); o.disabled = true; o.className = 'kurang'; } else { o.textContent = 'Beli ' + rp(b.harga); o.className = 'pri'; }
    pasangMotor();
  }
  function bukaKat(k) { kat = k; pilih = AK.di(L.id)[k] || null; hidup = null; pandang(); }
  const fokus = (k, s) => $(k).querySelector(s)?.focus({ preventScroll: true });
  function okAks() {
    const b = pilih && barangAks(pilih); if (!b) return; if (AK.di(L.id)[kat] === b.id) { AK.lepas(kat, L.id); pilih = null; save(); beep([[520, .07], [390, .12]], 'triangle'); return jadi.ganti(); }
    if (AK.punya(b.id)) { AK.pasang(b.id, L.id); save(); beep([[784, .08], [1047, .16]], 'triangle'); return jadi.ganti(); } if (S.uang < b.harga) return; const nm = KT_().isi.length > 1 && !/^Lampu/.test(b.nama) ? KT_().nama + ' ' + b.nama.toLowerCase() : b.nama;
    sheet(`Beli ${kat === 'atasbox' ? b.nama : nm}?`, `<dl><div><dt>Harga</dt><dd>${rp(b.harga)}</dd></div><div><dt>Uang kamu</dt><dd>${rp(S.uang)}</dd></div><div class="tot"><dt>Sisa uang</dt><dd>${rp(S.uang - b.harga)}</dd></div></dl><p>Langsung dipasang di ${L.name}. Cukup beli sekali, bisa dipasang di semua motormu.</p>`, [['Beli', () => { if (!AK.beli(b.id, L.id)) return; save(); tutup[1](); const s = ambilSuara('koin'); s ? s(.8) : beep([[988, .07], [1319, .22]], 'square', .06); jadi.ganti(); $('bOk').focus({ preventScroll: true }); }, 1], ['Batal', tutup[1]]]);
  }
  $('gKat').onclick = e => { const b = e.target.closest('button'); if (!b) return; bukaKat(b.dataset.k); gambar(); fokus('gKat', '[aria-pressed=true]'); gulir(); };
  $('gBr').onclick = e => { const b = e.target.closest('button'); if (!b) return; pilih = b.dataset.b; hidup = null; gambar(); fokus('gBr', '[aria-pressed=true]'); $('gBr').querySelector('[aria-pressed=true]').scrollIntoView({ block: 'nearest' }); };
  $('gCoba').onclick = () => { const s = suaraBarang(); if (s === 'mesin') nyalakan(L, pilih ? pilih.slice(8) : AK.knalpot(L.id)); else if (s) ambilSuara(s)?.(.5); };
  const gulir = () => { const k = $('gKiri'), b = $(tab === 'motor' ? 'bM' : 'gKat').querySelector('[aria-pressed=true]').getBoundingClientRect(), r = k.getBoundingClientRect(); k.scrollLeft += Math.min(0, b.left - r.left - 12) + Math.max(0, b.right - r.right + 12); k.scrollTop += Math.min(0, b.top - r.top) + Math.max(0, b.bottom - r.bottom); }; // pilihannya selalu kelihatan utuh
  function beli(m) { // dicek lagi di sini, jadi dua ketukan cepat tidak membayar dua kali
    if (punya(m) || S.uang < m.harga) return; S.warna[m.id] = warnaKe(m); S.uang -= m.harga; S.garasi = MOTOR.map(q => q.id).filter(q => q === m.id || S.garasi.includes(q)); save(); tutup[1](); const b = ambilSuara('koin'); b ? b(.8) : beep([[988, .07], [1319, .22]], 'square', .06); nyalakan(m); if (!TENANG && A) A.naik = 1; jadi.ganti(); $('bOk').focus({ preventScroll: true });
  }
  $('bOk').onclick = () => { if (tab === 'aksesori') return okAks(); if (!punya(L)) { const m = L; if (S.uang < m.harga) return; return sheet(`Beli ${m.name}?`, `<dl><div><dt>Harga</dt><dd>${rp(m.harga)}</dd></div><div><dt>Uang kamu</dt><dd>${rp(S.uang)}</dd></div><div class="tot"><dt>Sisa uang</dt><dd>${rp(S.uang - m.harga)}</dd></div></dl>`, [['Beli', () => beli(m), 1], ['Batal', tutup[1]]]); } if (L.id === S.motor) return; S.motor = L.id; save(); beep([[784, .08], [1047, .16]], 'triangle'); jadi.ganti(); };
  $('bM').onclick = e => { const b = e.target.closest('button'); if (!b) return; L = MOTOR.find(m => m.id === b.dataset.m); hidup = null; mesin()?.step(.02, false, L, 0, false); gambar(); $('bM').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); gulir(); };
  $('bW').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (punya(L)) { S.warna[L.id] = +b.dataset.w; save(); jadi.ganti(); } else { cat[L.id] = +b.dataset.w; gambar(); } $('bW').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); };
  // aksesori dipasang ke motor yang sedang dilihat. Kalau belum punya motornya, ke motor yang dipakai
  $('gTab').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.t === tab) return; tab = b.dataset.t; if (tab === 'aksesori' && !punya(L)) L = dipakai(); pilih = null; hidup = null; if (tab === 'aksesori') bukaKat(kat); else pandang(); gambar(); gulir(); }; $('gX').onclick = () => jadi.tutup();
  return { gambar, frame, lepas, punya, nyalakan, get lihat() { return L; }, get ruang() { return A; }, get yaw() { return yaw; }, get hidup() { return !!hidup; },
    buka() { buka = true; L = dipakai(); tab = 'motor'; pilih = null; yaw = GARASI_K.sudut; dongak = GARASI_K.dongak; Object.assign(PD, { y: GARASI_K.tengah, l: GARASI_K.panjang, h: GARASI_K.tinggi }); pd = null; laju = 0; pernah = TENANG; sentuh = null; A ||= bangun(); lampuKendaraan(0, {}); ambilSuara('koin'); ukur(); }, gulir, tutup() { buka = false; hidup = null; pilih = null; } };
}
