// Kendaraan lalu lintas SapiPood versi ringan. Ratusan gambar per frame jadi belasan, tanpa mengubah cara kerja lalu lintasnya.
//   import {Ramai} from './models/ramai/ramai.js';
//   const R = new Ramai(THREE, loader, 'models/ramai/', {ringan: false, depanX: true});  await R.muat();  scene.add(R.grup);
//   const g = R.baru('avanza', {warna: '#1D3A66'});                       // pengganti modelBaru() untuk kendaraan LAIN, bukan motor pemain
//   const g = R.baru('rxking', {orang: 'ojol', jaket: '#12803c', helm: '#12803c'});   // orang: ojol | pria1 | pria2 | wanita2
//     hasilnya Object3D kosong yang tinggal digerakkan seperti biasa: g.position, g.rotation.y (g.rotation.x untuk miring). Tidak perlu scene.add
//     g.userData = {w, l, h, roda, setir, rem, sein}. gelinding(g.userData, s) tetap jalan. Lampu: g.userData.remOn = true, g.userData.seinOn = true
//   R.hapus(g);
//   R.perbarui(camera);      // tiap frame, setelah semua kendaraan digerakkan dan setelah kamera diletakkan
//   R.malam(0..1);           // lampu depan dan belakang
// Pemasangan di game ini (sudah dicoba):
//   1. buat(type, k) cukup mengembalikan R.baru(k, {...}), hapus(g) cukup R.hapus(g). Tidak ada lagi modelBaru, tokohBaru, human, dan ao untuk kendaraan lain.
//   2. arus.js: jangan scene.add(o.g) kalau o.g.userData.ramai.
//   3. lampuRem(u, on) dan lampuSein(u, on): tambahkan u.remOn = on dan u.seinOn = on.
//   4. R.perbarui(cam) setelah cam.updateMatrixWorld(), R.malam(mal) di suasana.
// depanX: true kalau di game depan kendaraan = sumbu +x (pemuat.js), false kalau -z
const UK = { avanza: [.83, 2.1, 1.7], innova: [.9, 2.3, 1.75], taksi: [.83, 2.1, 1.8], 'angkot-biru': [.83, 2.05, 1.9], 'angkot-hijau': [.83, 2.05, 1.9], 'angkot-merah': [.83, 2.05, 1.9], truk: [1.05, 3, 2.6] };
const MOTOR = ['motor', 'rxking', 'soulgt', 'nmax', 'cub'], TINGKAT = ['dekat', 'jauh', 'titik'];
export class Ramai {
  constructor(THREE, loader, dasar = 'models/ramai/', { ringan = false, depanX = true, maks = 64, jarak = null } = {}) { this.T = THREE; this.l = loader; this.d = dasar; this.maks = maks; this.grup = new THREE.Group(); this.grup.name = 'Ramai'; this.isi = []; this.im = {}; this.jarak = jarak || (ringan ? [9, 32, 150] : [18, 50, 220]); this.bayang = !ringan; this.uM = { value: 0 }; this.P = new THREE.Matrix4(); if (depanX) this.P.makeRotationY(-Math.PI / 2); this.r = ringan; }
  async muat() {
    const T = this.T, [g, t] = await Promise.all([this.l.loadAsync(this.d + 'ramai.glb'), new T.TextureLoader().loadAsync(this.d + 'ramai.webp')]); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 2;
    const m = this.bahan = new T.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .5, metalness: 0 }); m.name = 'ramai'; m.onBeforeCompile = s => { s.uniforms.uMalam = this.uM;
      s.vertexShader = 'attribute vec4 _jenis;attribute vec3 _roda;attribute vec3 iCat,iBaju,iHelm,iSt;varying vec4 vJ;varying vec3 vCat,vBaju,vHelm,vSt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvJ=vec4(floor(_jenis.x*12.75+.5),_jenis.yz,0.);vCat=iCat;vBaju=iBaju;vHelm=iHelm;vSt=iSt;\nif(_roda.z>.5){float a=iSt.z,c=cos(a),d=sin(a);vec2 q=transformed.yz-_roda.xy;transformed.yz=_roda.xy+vec2(q.x*c-q.y*d,q.x*d+q.y*c);}');
      s.fragmentShader = 'uniform float uMalam;varying vec4 vJ;varying vec3 vCat,vBaju,vHelm,vSt;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat jn=floor(vJ.x+.5);if(jn==1.)diffuseColor.rgb*=vCat;else if(jn==2.||jn==3.){vec3 w=jn==2.?vBaju:vHelm;if(w.r>=0.){float mx=max(diffuseColor.r,.001),o=smoothstep(.80,.92,(mx-diffuseColor.b)/mx)*step(diffuseColor.g*1.9,diffuseColor.r);diffuseColor.rgb=mix(diffuseColor.rgb,w*clamp(dot(diffuseColor.rgb,vec3(.5,.45,.05))/.42,0.,1.6),o);}}')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vJ.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vJ.z;')
        .replace('#include <emissivemap_fragment>', 'if(jn==4.)totalEmissiveRadiance+=(diffuseColor.rgb*.5+vec3(.5,.015,.01))*(uMalam*.35+vSt.x*1.7);else if(jn==5.)totalEmissiveRadiance+=vec3(1.,.42,.02)*vSt.y*2.2;else if(jn==6.)totalEmissiveRadiance+=vec3(1.,.93,.78)*uMalam*2.4;'); };
    g.scene.updateMatrixWorld(true); this.geo = {}; g.scene.traverse(o => { if (!o.isMesh) return; const ge = o.geometry, A = {}; for (const n of ['position', 'normal', 'uv']) { const a = ge.attributes[n], f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) f[i * a.itemSize + k] = k === 0 ? a.getX(i) : k === 1 ? a.getY(i) : a.getZ(i); A[n] = new T.BufferAttribute(f, a.itemSize); } const q = new T.BufferGeometry(); q.setAttribute('position', A.position); q.setAttribute('normal', A.normal); q.setAttribute('uv', A.uv); q.setAttribute('color', ge.attributes.color); q.setAttribute('_jenis', ge.attributes._jenis); q.setAttribute('_roda', ge.attributes._roda || new T.BufferAttribute(new Float32Array(A.position.count * 3), 3)); q.setIndex(ge.index); q.applyMatrix4(o.matrixWorld); q.computeBoundingSphere(); this.geo[(o.name || o.parent.name)] = q; });
    // three.js mengganti nama node ("avanza|dekat" bisa jadi "avanzadekat"), jadi dicocokkan tanpa tanda baca
    const K = {}; for (const n in this.geo) K[n.replace(/[^a-z0-9]/gi, '')] = this.geo[n]; this.cari = n => K[n.replace(/[^a-z0-9]/gi, '')];
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.8)'); gr.addColorStop(.6, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); this.ao = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), this.maks); this.ao.frustumCulled = false; this.ao.count = 0; this.ao.name = 'BayangKaki'; this.grup.add(this.ao);
    this._f = new T.Frustum(); this._m = new T.Matrix4(); this._s = new T.Sphere(new T.Vector3(), 3); this._v = new T.Vector3(); return this;
  }
  baru(jenis, { warna = '#dcdcda', orang = null, jaket = null, helm = null } = {}) {
    const T = this.T, g = new T.Object3D(), mt = MOTOR.includes(jenis), [w, l, h] = mt ? [.42, .98, 1.6] : UK[jenis] || [.9, 2.2, 1.7], k = c => c ? new T.Color(c).toArray() : [-1, 0, 0]; g.rotation.order = 'YXZ';
    g.userData = { ramai: true, w, l, h, r: mt ? .29 : .31, roda: [{ rotation: { x: 0 } }], setir: [], cat: [], rem: [], sein: [], remOn: false, seinOn: false }; g.userData.R = { jenis, orang: mt ? orang : null, c: k(warna), j: k(jaket), e: k(helm), mt, l, w }; this.isi.push(g); return g;
  }
  hapus(g) { const i = this.isi.indexOf(g); if (i >= 0) this.isi.splice(i, 1); }
  _im(n) { if (this.im[n] !== undefined) return this.im[n]; const T = this.T, a = this.cari(n); if (!a) return this.im[n] = null; const q = new T.BufferGeometry(); for (const k in a.attributes) q.setAttribute(k, a.attributes[k]); q.setIndex(a.index); q.boundingSphere = a.boundingSphere; const I = {}; for (const k of ['iCat', 'iBaju', 'iHelm', 'iSt']) { I[k] = new T.InstancedBufferAttribute(new Float32Array(this.maks * 3), 3); I[k].setUsage(T.DynamicDrawUsage); q.setAttribute(k, I[k]); } const im = new T.InstancedMesh(q, this.bahan, this.maks); im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.count = 0; im.frustumCulled = false; im.name = 'Ramai-' + n; im.castShadow = this.bayang && n.endsWith('dekat'); im.receiveShadow = true; im.userData.I = I; this.grup.add(im); return this.im[n] = im; }
  malam(f) { this.uM.value = f; }
  perbarui(cam) {
    for (const n in this.im) if (this.im[n]) this.im[n].count = 0; let na = 0; const c = cam.position, [d0, d1, d2] = this.jarak; this._f.setFromProjectionMatrix(this._m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const g of this.isi) { if (g.visible === false) continue; const u = g.userData, R = u.R; g.parent ? g.updateWorldMatrix(true, false) : (g.updateMatrix(), g.matrixWorld.copy(g.matrix)); const p = this._v.setFromMatrixPosition(g.matrixWorld), d = Math.hypot(p.x - c.x, p.z - c.z); if (d > d2) continue; this._s.center.set(p.x, p.y + 1, p.z); this._s.radius = R.l + 1; if (d > d0 + 6 && !this._f.intersectsSphere(this._s)) continue;
      const M = this._m2 ??= new this.T.Matrix4(); M.multiplyMatrices(g.matrixWorld, this.P); const lv = TINGKAT[d < d0 ? 0 : d < d1 ? 1 : 2], st = [u.remOn ? 1 : 0, u.seinOn ? 1 : 0, u.roda[0].rotation.x];
      for (const n of R.orang ? [R.jenis + '|' + lv, R.jenis + '+' + R.orang + '|' + lv] : [R.jenis + '|' + lv]) { const im = this._im(n); if (!im || im.count >= this.maks) continue; const i = im.count++; im.setMatrixAt(i, M); const I = im.userData.I; I.iCat.array.set(R.c, i * 3); I.iBaju.array.set(R.j, i * 3); I.iHelm.array.set(R.e, i * 3); I.iSt.array.set(st, i * 3); }
      if (d < d1 * 1.4 && na < this.maks) { (this._m4 ??= new this.T.Matrix4()).makeScale(R.w * 2.7, 1, R.l * 2.5); M.multiply(this._m4); M.elements[13] = p.y + .02; this.ao.setMatrixAt(na++, M); } }
    for (const n in this.im) { const im = this.im[n]; if (!im) continue; im.visible = im.count > 0; if (!im.count) continue; im.instanceMatrix.needsUpdate = true; for (const k in im.userData.I) im.userData.I[k].needsUpdate = true; } this.ao.count = na; this.ao.instanceMatrix.needsUpdate = true;
  }
}
