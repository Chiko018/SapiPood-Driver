// Suara mesin dan asap knalpot. RX King: 2-tak, lima gigi. Motor lain: matic, suaranya naik halus.
const GIGI = [0, 4.6, 9.2, 14.2, 19.6, 99];
function buatMesin(AC) {
  const tuju = (p, v, d = .05) => p.setTargetAtTime(v, AC.currentTime, d), gain = (v, ke) => { const g = AC.createGain(); g.gain.value = v; g.connect(ke); return g; };
  // matic: dua gelombang lewat saringan
  const mG = gain(0, AC.destination), mF = AC.createBiquadFilter(); mF.type = 'lowpass'; mF.frequency.value = 520; mF.connect(mG); const mO = ['sawtooth', 'square'].map(k => { const o = AC.createOscillator(); o.type = k; o.connect(mF); o.start(); return o; });
  // 2-tak: satu letupan tiap putaran mesin. Saat digas letupannya rapat dan rata, saat gas ditutup pincang ("reng teng teng")
  const SR = AC.sampleRate, N = 64, F0 = 64, loop = pincang => { const b = AC.createBuffer(1, SR * N / F0, SR), d = b.getChannelData(0), L = d.length; for (let i = 0; i < N; i++) { const k = pincang ? (Math.random() < .38 ? .1 + Math.random() * .2 : .7 + Math.random() * .3) : .85 + Math.random() * .15, a = Math.floor((i + (Math.random() - .5) * (pincang ? .10 : .02)) / N * L); for (let j = 0; j < SR * .016; j++) { const t = j / SR; d[(a + j + L) % L] += k * ((Math.random() * 2 - 1) * Math.exp(-t * 620) * .75 + Math.sin(t * 6.283 * 210) * Math.exp(-t * 210) * .9 + Math.sin(t * 6.283 * 760) * Math.exp(-t * 300) * .55); } } return b; };
  const kG = gain(0, AC.destination), lp = AC.createBiquadFilter(), hp = AC.createBiquadFilter(), ws = AC.createWaveShaper(), pk = [[640, 3, 11], [1480, 3.5, 9], [2900, 2.5, 5]].map(([f, q, g]) => { const b = AC.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.Q.value = q; b.gain.value = g; return b; });
  ws.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2.6)); lp.type = 'lowpass'; lp.frequency.value = 2600; hp.type = 'highpass'; hp.frequency.value = 95; [...pk, ws, hp, lp, kG].reduce((a, b) => (a.connect(b), b)); const isi = [0, 1].map(i => { const g = gain(0, pk[0]), s = AC.createBufferSource(); s.buffer = loop(i); s.loop = true; s.connect(g); s.start(); return { g, s }; });
  let rpm = 1300, gigi = 1, putus = 0;
  return { get rpm() { return rpm; }, get gigi() { return gigi; },
    step(dt, nyala, B, v, gas) {
      v = Math.abs(v); const dua = !!B.dua; tuju(mG.gain, nyala && !dua ? .028 + (gas ? .02 : 0) : 0, .08); tuju(kG.gain, nyala && dua ? (gas && putus <= 0 ? .085 : .042) : 0, .04);
      if (!dua) { const q = (B.suara || 85) * (.55 + v / B.max * 1.15); tuju(mO[0].frequency, q, .06); tuju(mO[1].frequency, q * .5, .06); return; }
      // pindah gigi: naik di ujung putaran, turun kalau sudah terlalu pelan
      putus -= dt; if (v > GIGI[gigi] && gigi < 5) { gigi++; putus = .13; } else if (gigi > 1 && v < GIGI[gigi - 1] * .72) gigi--;
      const atas = gigi === 5 ? B.max : GIGI[gigi], mau = v < .6 ? (gas ? 4200 : 1350) : Math.max(gas ? 3600 : 1700, (gas ? 8800 : 7300) * v / atas); rpm += (mau - rpm) * Math.min(1, dt * (gas ? 9 : 6)); const r = rpm / 60 / F0; isi.forEach(q => tuju(q.s.playbackRate, r, .03)); tuju(isi[0].g.gain, gas && putus <= 0 ? .9 : .12, .05); tuju(isi[1].g.gain, gas && putus <= 0 ? .1 : .8, .05); tuju(lp.frequency, (gas ? 2900 : 1500) + rpm * .22, .05);
    } };
}
// asap tipis: satu gambar untuk semua kepulan
function buatAsap(scene) {
  const N = 48, P = new Float32Array(N * 3), D = new Float32Array(N * 2), K = Array.from({ length: N }, () => ({ t: 9, l: 1 })), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aD', new T.BufferAttribute(D, 2));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { sk: { value: 500 }, c: { value: new T.Color('#dfe3ea') } }, vertexShader: 'attribute vec2 aD;varying float vA;uniform float sk;void main(){vA=aD.y;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(aD.x*sk/max(.3,-q.z),420.);}',
    fragmentShader: 'varying float vA;uniform vec3 c;void main(){vec2 u=gl_PointCoord-.5;float r=length(u)*2.,a=smoothstep(1.,.0,r+.16*sin(atan(u.y,u.x)*3.+vA*40.));if(vA<=.001||a<=.0)discard;gl_FragColor=vec4(c,a*vA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const o = new T.Points(g, m); o.frustumCulled = false; o.visible = false; scene.add(o); let n = 0, sisa = 0;
  return { o, step(dt, p, arah, laju, tebal, terang, cam, tinggi) { // p = ujung knalpot, arah = arah hadap motor, tebal 0..1
      sisa += laju * dt; while (sisa >= 1) { sisa--; const k = K[n = (n + 1) % N], r = () => Math.random() - .5; Object.assign(k, { t: 0, l: .7 + Math.random() * .6, x: p.x, y: p.y, z: p.z, u: -arah.x * 1.5 + r() * .3, v: .28 + Math.random() * .25, w: -arah.z * 1.5 + r() * .3, a: tebal * (.7 + Math.random() * .5), s: .10 + Math.random() * .06 }); }
      let ada = 0; K.forEach((k, i) => { if (k.t >= k.l) { D[i * 2 + 1] = 0; return; } ada = 1; k.t += dt; const q = Math.exp(-dt * 2.2); k.u *= q; k.w *= q; k.x += k.u * dt; k.y += k.v * dt; k.z += k.w * dt; const f = Math.min(1, k.t / k.l); P.set([k.x, k.y, k.z], i * 3); D[i * 2] = k.s + f * .55; D[i * 2 + 1] = k.a * Math.min(1, f * 9) * (1 - f) ** 1.4; });
      o.visible = !!ada; if (!ada) return; m.uniforms.c.value.setScalar(terang); m.uniforms.sk.value = tinggi / (2 * Math.tan(cam.fov * Math.PI / 360)); g.attributes.position.needsUpdate = g.attributes.aD.needsUpdate = true; } };
}
