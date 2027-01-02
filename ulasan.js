// Bintang dari pelanggan, omongan yang cocok dengan bintangnya, dan Ulasan Pelanggan. Dipakai sampai() di game.js dan Profil di menu.js.
// Angka potongan: [batas, potongan]. panas = sisa waktu 0-100, tum = tumpah atau penyok 0-100
const NILAI = { telat: [[10, 2], [30, 1]], tumpah: [[65, 2], [35, 1]], jaket: 1, simpan: 50 };
const potTelat = p => (NILAI.telat.find(q => p < q[0]) || [0, 0])[1], potTumpah = t => t > NILAI.tumpah[0][0] ? NILAI.tumpah[0][1] : t >= NILAI.tumpah[1][0] ? NILAI.tumpah[1][1] : 0;
// kondisi barang selama diantar, batasnya sama dengan potongan bintang: 0 aman, 1 agak, 2 parah
const kondisi = o => { const k = potTumpah(o.tum || 0); return { k, teks: (o.pk ? ['Aman', 'Agak penyok', 'Penyok'] : ['Aman', 'Agak tumpah', 'Tumpah'])[k] }; };
// o.ditelp = pelanggan sampai menelepon marah-marah: langsung bintang 1
function nilai(o, jaket) {
  const telat = o.ditelp ? 4 : potTelat(o.panas), tumpah = potTumpah(o.tum || 0), jk = jaket ? 0 : NILAI.jaket, sebab = [];
  if (telat) sebab.push(['Telat', telat]); if (tumpah) sebab.push([o.pk ? 'Penyok' : 'Tumpah', tumpah]); if (jk) sebab.push(['Tanpa jaket', jk]);
  const st = o.ditelp ? 1 : Math.max(1, 5 - telat - tumpah - jk);
  return { st, telat, tumpah, sebab, ditelp: !!o.ditelp, cumaJaket: !!jk && !telat && !tumpah, omong: st >= 4 ? 'nuhun' : tumpah >= telat ? 'ancur' : 'telat' };
}
// kalimat mana yang boleh dipakai untuk bintang segini. Yang bintang 4 juga tidak memuji hal yang justru bermasalah (telat tapi dibilang cepet)
const saringOmong = n => ({
  nuhun: s => n.st === 5 || (!/bintang lima/i.test(s) && !(n.telat && /cepet|anget/i.test(s)) && !(n.tumpah && /aman/i.test(s))),
  kesel: s => /bintang satu/i.test(s) === (n.st === 1),
});
const JAKET_TANYA = 'Jaketnya mana, Kang?';
const angkaR = v => v.toFixed(2).replace('.', ',');
const ketRating = (a, b) => { const x = angkaR(a), y = angkaR(b); return x === y ? 'Rating tetap ' + y : `Rating ${b > a ? 'naik' : 'turun'} dari ${x} ke ${y}`; };
const ketSebab = n => n.ditelp ? 'Telat sampai ditelepon' : n.sebab.map(q => q[0] + ', kurang ' + q[1]).join('. ');
// ulasan: n nama, b bintang, p 1 = paket, t kalimat yang diucapkan, s sebab. Yang terbaru di depan
function catatUlasan(S, u) { S.ulasan = [u, ...S.ulasan].slice(0, NILAI.simpan); return u; }
const bintangH = n => `<i class="bin" role="img" aria-label="Bintang ${String(n).replace('.', ',')} dari 5" style="--n:${n}"></i>`;
function ulasanHtml(S, rating, esc) {
  const L = S.ulasan, J = [5, 4, 3, 2, 1].map(b => [b, L.filter(u => u.b === b).length]), mk = Math.max(1, ...J.map(q => q[1]));
  return `<div class="ulR"><div><b>${angkaR(rating())}</b>${bintangH(+rating().toFixed(2))}<span>${L.length} ulasan</span></div><ul>${J.map(([b, n]) => `<li><span>${b}</span><em><i style="width:${n / mk * 100}%"></i></em><b>${n}</b></li>`).join('')}</ul></div><p class="ket">Rating dihitung dari ${OC_R().dariOrderTerakhir} order terakhir, akun baru mulai dari ${angkaR(OC_R().awal)}.</p>`
    + (L.length ? `<ul class="ulL">${L.map(u => `<li><p><b>${esc(u.n)}</b>${bintangH(u.b)}<span>${u.p ? 'Paket' : 'Makanan'}</span></p><q>${esc(u.t)}</q>${u.s.length ? `<p class="seb">${u.s.map(s => `<em>${esc(s)}</em>`).join('')}</p>` : ''}</li>`).join('')}</ul>` : `<p class="kosong">${S.tot ? 'Ulasan mulai dicatat dari order berikutnya.' : 'Belum ada ulasan. Antar satu order dulu.'}</p>`);
}
const OC_R = () => orderConfig.rating;
