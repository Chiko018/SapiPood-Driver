// Semua angka sistem order, menunggu, dan nongkrong. Aman diubah: simpan file ini, lalu muat ulang game.
// Waktu dalam detik, jarak dalam meter, uang dalam rupiah. Pengali di bawah 1 = order lebih cepat datang, di atas 1 = lebih lama.
const orderConfig = {
  tunggu: {
    min: 20, maks: 60,        // waktu tunggu dasar, diacak di antara dua angka ini
    palingLama: 90,           // menunggu tidak pernah lebih lama dari ini
    palingCepat: 8,           // dan tidak pernah lebih cepat dari ini
    orderPertama: 15,         // order pertama di awal main datang paling lama segini
  },
  lokasi: {
    ramai: .6,                // dekat warteg, pasar, atau ruko: 40% lebih cepat
    sepi: 1.3,                // jalan sepi: 30% lebih lama
    jarakWarung: 36,          // sedekat ini dari warteg, kafe, atau gerobak dihitung ramai
    jarakRuko: 9,             // sedekat ini dari blok pasar atau deretan ruko penuh dihitung ramai
    jarakSepi: 60,            // sejauh ini dari semua area ramai dihitung jalan sepi
  },
  jam: {
    ramai: [[7, 9], [11, 13], [18, 20]], kaliRamai: .7,
    sepi: [[23, 4]], kaliSepi: 1.5,    // tengah malam
  },
  hujan: { kaliTunggu: .7, kaliOngkir: 1.3 },
  ongkir: {
    makananDasar: 6500, makananPerMeter: 26, paketDasar: 6000, paketPerMeter: 25, paketPerKilo: 700,
    kaliMalam: 1.25,          // setelah jam 18
    peluangPaket: .4,         // kalau pilihan Paket di HP menyala
    jarakJemput: 420,         // tempat jemput dicari yang tidak lebih jauh dari ini
  },
  rating: {
    awal: 4.6, dariOrderTerakhir: 20,        // rating akun baru, belum mempercepat atau memperlambat
    bagus: 4.9, kaliBagus: .8, jelek: 3.5, kaliJelek: 1.3,
  },
  menolak: { dariTawaranTerakhir: 8, kaliPalingLambat: 1.5, performaTurun: 3 }, // kalau semua tawaran terakhir ditolak, tunggu 1,5x
  masuk: { waktuTerima: 12, autoBidMenerima: 1.6, getar: [260, 120, 260], ulangBunyi: 3.2 },
  stamina: {
    naikMotor: .11, jalan: .16, lari: .55, berhenti: .02,    // berkurang per detik
    nongkrong: 1.1, ngopi: 3,                                // pulih per detik saat duduk
    lemas: 20, lajuSaatLemas: .85,                           // di bawah angka ini motor lebih pelan dan tidak bisa lari
    ngopiWarung: 30,                                         // tambahan langsung dari warkop pinggir jalan
  },
  nongkrong: {
    jarakParkir: 11,          // tombol "Nongkrong" muncul kalau motor berhenti sedekat ini
    hargaKopi: 5000, lamaKopi: 45, kaliPercepat: 2,
    temanMin: 2, temanMaks: 4, orangDekatMaks: 5,
    jedaOrderTeman: [22, 48], jedaTemanBaru: [14, 30], jedaObrolan: [4, 9], jarakTampil: 85,
  },
};
