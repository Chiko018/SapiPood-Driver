// Bahan permukaan HD: tekstur foto (tekstur.js), pola dunia, dan shader bersama.
const SENTUH = matchMedia('(pointer:coarse)').matches, HEMAT = (() => { try { return JSON.parse(localStorage.getItem('sapipood1') || '{}').gfx === 'hemat'; } catch (e) { return false; } })();
const TX = window.TX, ANISO = HEMAT ? 2 : SENTUH ? 6 : 12;
const U = { t: { value: 0 }, basah: { value: 0 } }; // waktu dan basah karena hujan, dipakai semua shader
function foto(k, srgb = true) { const t = new THREE.Texture(TX[k]); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO; t.needsUpdate = true; return t; }
// lima lapis 512 px: 0 tembok, 1 genteng, 2 rumput, 3 beton, 4 kulit kayu
function lapisan(k) {
  const n = 5, s = 512, c = document.createElement('canvas'); c.width = s; c.height = s * n; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(TX[k], 0, 0);
  const t = new THREE.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, s, s * n).data.buffer), s, s, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = ANISO; t.needsUpdate = true; return t;
}
const LAPIS = { value: lapisan('lapis') }, LAPISN = { value: lapisan('lapisN') };
const V_DUNIA = `#include <begin_vertex>
  vec4 wq=vec4(transformed,1.);vec3 wn=objectNormal;
  #ifdef USE_INSTANCING
  wq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;
  #endif
  vW=(modelMatrix*wq).xyz;vWN=mat3(modelMatrix)*wn;`;
const F_MAKRO = `float makro(vec2 p){return texture(uLapis,vec3(p*.043,0.)).g*.6+texture(uLapis,vec3(p.yx*.0131,3.)).g*.4;}
  vec2 jalur(){return abs(mod(vW.xz+48.,96.)-48.);}`;
// tempelkan kode ke material standar; kode melihat vW (posisi dunia) dan vWN (normal dunia)
function tambal(m, { vert = '', vertBody = '', frag = '', warna = '', kasar = '', normal = '' }) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uLapis: LAPIS, uLapisN: LAPISN, uT: U.t, uBasah: U.basah });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vWN;uniform float uT;' + vert).replace('#include <begin_vertex>', V_DUNIA + vertBody);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;varying vec3 vW,vWN;uniform sampler2DArray uLapis,uLapisN;uniform float uT,uBasah;' + F_MAKRO + frag)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + warna).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + kasar).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal); };
  m.customProgramCacheKey = () => warna + kasar + normal + vertBody; return m;
}
const ARAH = `vec3 wN=normalize(vWN);vec3 wt=abs(wN.y)>.96?vec3(1.,0.,0.):normalize(vec3(wN.z,0.,-wN.x)),wb=normalize(cross(wN,wt));`;
// bangunan, tanah blok, tiang, batang pohon: warna per titik dikalikan foto lapisan
const dunia = tambal(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), {
  vert: 'attribute float aK;flat varying float vK;', vertBody: 'vK=aK;', frag: 'flat varying float vK;',
  warna: ARAH + `float kk=floor(vK+.5);vec2 wuv=vec2(dot(vW,wt),dot(vW,wb));wuv*=kk==0.?.36:kk==1.?.42:kk==2.?.3:kk==3.?.34:1.1;wuv.y=-wuv.y;
    vec3 tk=pow(texture(uLapis,vec3(wuv,kk)).rgb,vec3(2.2))/.4;float mk=makro(vec2(dot(vW,wt),dot(vW,wb)));
    diffuseColor.rgb*=mix(vec3(1.),tk,kk==0.?.85:1.);
    if(kk!=4.)diffuseColor.rgb*=.62+mk*.62;
    if(kk==0.&&abs(wN.y)<.3){float kt=smoothstep(1.5,.1,vW.y)*(.35+.9*mk);diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.48,.42),clamp(kt,0.,.85));}
    if(kk==2.)diffuseColor.rgb*=.8+.5*texture(uLapis,vec3(vW.xz*.07,2.)).g;`,
  kasar: 'roughnessFactor=mix(roughnessFactor,.55,uBasah*step(.5,wN.y));',
  normal: HEMAT ? '' : `vec3 nT=texture(uLapisN,vec3(wuv,kk)).xyz*2.-1.;nT.xy*=kk==0.?.55:1.;normal=normalize((viewMatrix*vec4(normalize(wt*nT.x+wb*nT.y+wN*nT.z),0.)).xyz);` });
// gambar bantu untuk kanvas: kalikan foto ke atas warna
function kali(g, im, sx, sy, sw, sh, x, y, w, h, a = 1) { g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = a; g.drawImage(im, sx, sy, sw, sh, x, y, w, h); g.restore(); }
// polanya abu muda supaya hasil kali tidak jadi gelap
const TERANG = {}; function terang(k, sy = 0, s = 512) { return TERANG[k + sy] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); g.drawImage(TX[k], 0, sy, s, s, 0, 0, s, s); g.globalCompositeOperation = 'color-dodge'; g.fillStyle = '#5a5a5a'; g.fillRect(0, 0, s, s); return c; })(); }
// daun bergoyang, normalnya mengarah keluar tajuk supaya teduhnya lembut
const daunM = tambal(new THREE.MeshStandardMaterial({ map: foto('daun'), alphaTest: .42, side: 2, roughness: .62, vertexColors: true, envMapIntensity: .55 }), {
  vertBody: 'float gy=sin(uT*1.5+vW.x*.7+vW.z*.5)*.035+sin(uT*3.7+vW.x*2.+vW.y*3.)*.014;transformed.x+=gy;transformed.z+=gy*.6;',
  warna: 'vec2 dq=fwidth(vMapUv)*vec2(1024.,512.);diffuseColor.a*=1.+clamp(log2(max(dq.x,dq.y)),0.,4.)*.28;diffuseColor.rgb*=vec3(.93,1.12,.72)*1.25;' });
{ const f = daunM.onBeforeCompile; daunM.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; }
