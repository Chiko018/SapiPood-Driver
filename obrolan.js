// obrolan.js: semua kalimat warga dan driver SapiPood, plus mesin supaya omongannya saling dijawab.
// Dimuat SESUDAH logat.js. Kalimat di sini menimpa KATA lama yang kuncinya sama.
//
// Cara baca kunci:  pembicara _ kejadian [lawan] nomor
//   pembicara  d = driver, c = laki-laki, w = perempuan
//   lawan      hanya untuk kalimat driver yang menyebut orang: c = Kang, w = Teh, b = Pak, i = Bu
//   contoh     d_sapaw2 = driver menyapa Teteh, pilihan ke-2.   w_sami1 = perempuan menjawab "sama-sama"
(() => {
  const K = {
    // ================= SAPAAN =================
    // driver menyapa (ikut orangnya)
    d_sapac: ['Punten, Kang!', 'Kang! Sehat, Kang?', 'Eh, Kang! Lagi nongkrong aja nih?'],
    d_sapaw: ['Punten, Teh!', 'Eh, Teteh! Mau ke mana, Teh?', 'Teh! Cuacanya panas euy, ya?'],
    d_sapab: ['Punten, Pak!', 'Pak! Sehat, Pak?', 'Mangga, Pak!'],
    d_sapai: ['Punten, Bu!', 'Bu! Sehat, Bu?', 'Mangga, Bu!'],
    d_sapa: ['Punten, ngiring lewat!', 'Punten, punten!', 'Mangga, duluan ya!'],
    // orang menyapa driver duluan
    c_sapa: ['Mangga, Kang! Hati-hati di jalan!', 'Euy, narik terus, Kang! Udah dapet berapa?', 'Eh, Kang! Dari mana?', 'Kang! Gacor nggak hari ini?'],
    w_sapa: ['Mangga, Kang! Hati-hati ya!', 'Eh, Kang ojol! Lagi narik, Kang?', 'Kang, panas-panas gini masih narik?'],
    // orang menjawab sapaan driver
    c_balas: ['Mangga, Kang!', 'Eh, mangga, mangga!', 'Yo, Kang! Semangat narikna!', 'Alhamdulillah, sehat, Kang!'],
    w_balas: ['Mangga, Kang!', 'Eh, iya, Kang! Mangga!', 'Iya, Kang, semangat ya!', 'Alhamdulillah, Kang!'],

    // ================= AMBIL MAKANAN =================
    d_ambilc: ['Punten, Kang! Mau ambil orderan SapiPood.', 'Kang, pesenan SapiPood udah jadi belum?'],
    d_ambilw: ['Punten, Teh! Mau ambil orderan SapiPood.', 'Teh, pesenan SapiPood udah jadi belum?'],
    c_siap: ['Oh, siap, Kang! Bentar ya, dibungkus dulu.', 'Ada, Kang! Tinggal diiket, bentar.', 'Siap! Tunggu sakeudeung ya, Kang.'],
    w_siap: ['Oh, iya, Kang! Bentar ya, dibungkus dulu.', 'Ada, Kang! Ini lagi diiket.', 'Siap, Kang! Tunggu sakeudeung, ya.'],
    c_nih: ['Nih, Kang! Udah lengkap semua.', 'Nih, Kang! Awas, kuahnya masih panas.', 'Nih! Sambelnya udah di dalem ya, Kang.'],
    w_nih: ['Nih, Kang! Udah lengkap, ya.', 'Ini, Kang! Awas tumpah kuahnya.', 'Ini ya, Kang! Sendoknya udah di dalem.'],

    // ================= AMBIL PAKET =================
    d_paketc: ['Punten, Kang! Mau jemput paket.', 'Kang, paket yang mau dikirim yang mana?'],
    d_paketw: ['Punten, Teh! Mau jemput paket.', 'Teh, paket yang mau dikirim yang mana?'],
    c_paket: ['Yang ini, Kang! Dicek dulu alamatnya.', 'Oh, iya! Bentar, diambilin dulu.', 'Ada, Kang! Resinya udah ditempel.'],
    w_paket: ['Yang ini, Kang! Dicek dulu alamatnya, ya.', 'Oh, iya, Kang! Bentar, diambilin dulu.', 'Ada, Kang! Resinya udah ditempel, kok.'],
    c_nihp: ['Nih, Kang! Jangan dibanting ya, barang pecah belah.', 'Nih! Agak berat, Kang. Ati-ati.', 'Nih, Kang! Titip ya, jangan sampe kehujanan.'],
    w_nihp: ['Ini, Kang! Jangan dibanting ya, gampang pecah.', 'Ini, Kang! Agak berat, ati-ati.', 'Nih, Kang! Titip ya, jangan sampe kehujanan.'],

    // ================= MAKASIH DAN BALASANNYA =================
    d_nuhunc: ['Siap! Nuhun, Kang!', 'Oke, Kang, nuhun! Jalan dulu ya!', 'Nuhun pisan, Kang!'],
    d_nuhunw: ['Siap! Nuhun, Teh!', 'Oke, Teh, nuhun! Jalan dulu ya!', 'Nuhun pisan, Teh!'],
    d_nuhunb: ['Siap! Nuhun, Pak!', 'Nuhun pisan, Pak! Sehat-sehat ya, Pak!'],
    d_nuhuni: ['Siap! Nuhun, Bu!', 'Nuhun pisan, Bu! Sehat-sehat ya, Bu!'],
    d_nuhun: ['Nuhun, ya!', 'Siap, nuhun!'],
    c_sami: ['Sami-sami, Kang! Ati-ati!', 'Yo, sami-sami!', 'Siap, Kang! Jangan ngebut!', 'Sami-sami! Lancar terus, Kang!'],
    w_sami: ['Sami-sami, Kang! Ati-ati, ya!', 'Iya, Kang, sami-sami!', 'Sami-sami! Jangan ngebut, ya!', 'Iya, Kang! Lancar terus rejekinya!'],

    // ================= SAMPAI DI PELANGGAN =================
    d_antarc: ['Punten, Kang! SapiPood!', 'Kang, pesenannya nih!'],
    d_antarw: ['Punten, Teh! SapiPood!', 'Teh, pesenannya nih!'],
    d_antarb: ['Punten, Pak! SapiPood!', 'Pak, ini pesenannya, Pak!'],
    d_antari: ['Punten, Bu! SapiPood!', 'Bu, ini pesenannya, Bu!'],
    d_antar: ['Punteeen! SapiPood!', 'Pakeeet!'],
    c_datang: ['Nah, dateng juga! Sini, Kang!', 'Oh, iya, Kang! Saya yang pesen.', 'Sini, Kang, sini!'],
    w_datang: ['Nah, dateng juga! Sini, Kang!', 'Oh, iya, Kang! Saya yang pesen.', 'Eh, cepet juga, Kang!'],
    c_nuhun: ['Nah, sip! Nuhun ya, Kang! Bintang lima, lah!', 'Mantap! Nuhun, Kang!', 'Masih anget, euy! Nuhun, Kang!'],
    w_nuhun: ['Nuhun pisan ya, Kang! Ini ditambahin dikit.', 'Wah, cepet! Nuhun, Kang!', 'Makasih ya, Kang! Bintang lima, deh!'],
    d_samic: ['Sami-sami, Kang! Mangga!', 'Siap, Kang! Ditunggu orderan lagi!'],
    d_samiw: ['Sami-sami, Teh! Mangga!', 'Siap, Teh! Ditunggu orderan lagi!'],
    d_samib: ['Sami-sami, Pak! Mangga, Pak!', 'Siap, Pak! Mangga!'],
    d_samii: ['Sami-sami, Bu! Mangga, Bu!', 'Siap, Bu! Mangga!'],
    // khusus paket (tidak ada urusan laper, dingin, atau kuah)
    c_nuhunp: ['Nah, sampe juga paketnya! Nuhun, Kang!', 'Mantap, aman! Nuhun ya, Kang!', 'Sip! Bintang lima, lah, Kang!'],
    w_nuhunp: ['Wah, paketnya dateng! Nuhun, Kang!', 'Aman ya, Kang? Nuhun pisan!', 'Makasih, Kang! Bintang lima, deh!'],
    d_titip: ['Ditaro di sini ya! Difoto dulu, cekrek.', 'Nah, aman. Foto dulu biar nggak dituduh.'],

    // ================= PELANGGAN KESAL =================
    c_telat: ['Dari mana aja, anjing?! Udah dingin nih!', 'Lama banget, goblog! Saya udah laper dari tadi!', 'Ini nganter makanan apa muter-muter dulu, hah?!'],
    w_telat: ['Ya ampun, lama banget sih! Udah dingin, anjir!', 'Kang, ini tuh buat makan siang, bukan sahur!', 'Dari mana aja sih, Kang?! Kesel tau nggak!'],
    c_ancur: ['Apaan ini, anjing?! Ancur gini! Dilempar apa gimana?!', 'Goblog! Ini makanan apa muntahan kucing?!', 'Heh! Bawa barang yang bener atuh, tolol!'],
    w_ancur: ['Euleuh, ancur gini! Gimana sih, goblog?!', 'Ih, anjir! Tumpah semua! Siapa yang mau makan?!', 'Ya Allah, ini diapain aja, Kang?! Bonyok semua!'],
    d_alesan: ['Hampura, hampura! Macetnya parah, sumpah!', 'Maaf banget, jalannya ancur, euy!', 'Maaf, maaf! Tadi bannya kempes di jalan!', 'Aduh, maaf! Tadi nyasar masuk gang!'],
    c_telatp: ['Dari mana aja, anjing?! Paketnya ditungguin dari tadi!', 'Lama banget, goblog! Ini barang penting, tau!'],
    w_telatp: ['Ya ampun, lama banget sih paketnya, anjir!', 'Ke mana aja sih, Kang?! Kesel tau nggak!'],
    c_ancurp: ['Anjing! Paket aing penyok gini! Dibanting, hah?!', 'Goblog! Ini paket apa bola?! Bonyok semua!'],
    w_ancurp: ['Ih, penyok gini! Diapain aja sih, goblog?!', 'Ya ampun, ancur! Ini barang mahal, anjir!'],
    c_kesel: ['Alesan! Bintang satu, siah!', 'Bodo amat! Besok-besok jangan gini lagi!', 'Ah, udahlah! Sana, sana!', 'Halah, alesan wae! Udah, sini!'],
    w_kesel: ['Alesan terus! Bintang satu, ya!', 'Ih, nyebelin! Udah, sana!', 'Ya udah lah! Jangan gini lagi, Kang!', 'Halah, macet wae alesannya!'],

    // ================= CHAT DAN TELEPON =================
    c_lila: ['Kang, di mana? Lama pisan. Udah laper nih.', 'Woy, sampe mana sih?! Laper ini, anjing!'],
    w_lila: ['Kang, masih jauh? Udah laper banget nih.', 'Kang, nyasar ke mana sih? Lama banget, ih!'],
    c_lilap: ['Kang, di mana? Paketnya ditungguin nih.', 'Woy, sampe mana sih?! Paketnya dibawa kabur, hah?!'],
    w_lilap: ['Kang, masih jauh? Paketnya mau dipake nih.', 'Kang, nyasar ke mana sih? Lama banget, ih!'],
    c_telpp: ['Halo! Heh, anjing, di mana maneh?! Paket aing mana, goblog?! Jangan dibawa kabur, siah!'],
    w_telpp: ['Halo! Heh, ke mana aja sih?! Paketnya mau dipake, goblog! Cepetan!'],
    d_otw: ['OTW! Bentar lagi sampe, nih!', 'Siap, ini udah deket, kok!'],
    d_sabar: ['Sabar atuh! Macet ini, macet!', 'Iya, iya! Ini juga lagi digas!'],
    c_telp: ['Halo! Heh, anjing, di mana maneh?! Ditungguin dari tadi, goblog! Bisa nganterin nggak sih?!', 'Halo! Ke mana aja, setan?! Udah dingin kali makanan aing! Cepetan, atau dikasih bintang satu!'],
    w_telp: ['Halo! Heh, ke mana aja sih?! Udah sejam, goblog! Sejam!', 'Halo! Niat kerja nggak sih, hah?! Udah, batalin aja sekalian! Bintang satu, siah!'],
    d_telp: ['Iya, iya, maaf! Ini udah deket, sumpah!', 'Waduh, maaf! Bentar lagi, bentar!', 'Siap, siap! Jangan marah-marah atuh!'],

    // ================= BENSIN, BENGKEL, WARUNG KOPI =================
    d_bensinc: ['Kang, isi bensin, Kang! Penuhin!', 'Punten, Kang! Bensinnya, Kang.'],
    d_bensinw: ['Teh, isi bensin, Teh! Penuhin!', 'Punten, Teh! Bensinnya, Teh.'],
    c_bensin: ['Siap, Kang! Buka dulu tangkinya.', 'Mangga, Kang! Rokoknya matiin dulu, ya.'],
    w_bensin: ['Siap, Kang! Buka dulu tangkinya.', 'Mangga, Kang! Jangan sambil ngerokok, ya.'],
    c_bensinok: ['Beres, Kang! Udah penuh.', 'Udah, Kang! Aman sampe malem.'],
    w_bensinok: ['Udah penuh ya, Kang!', 'Beres, Kang! Aman sampe malem.'],
    d_bengkelc: ['Kang, tolong dicek, Kang! Bunyinya nggak enak.', 'Kang, servis, Kang! Bodinya pada lecet nih.'],
    d_bengkelw: ['Teh, tolong dicek, Teh! Bunyinya nggak enak.', 'Teh, servis, Teh! Bodinya pada lecet nih.'],
    c_bengkel: ['Euh, ini mah abis nabrak ya, Kang?', 'Siap! Sok, duduk dulu, Kang.', 'Waduh, parah ini mah. Tunggu, ya!'],
    w_bengkel: ['Siap! Sok, duduk dulu, Kang.', 'Waduh, abis nabrak ya, Kang?'],
    w_bengkelok: ['Beres, Kang! Udah enakeun lagi.'],
    c_bengkelok: ['Beres, Kang! Udah enakeun lagi.', 'Udah, Kang! Jangan dipake nabrak lagi, ya.'],
    d_kopic: ['Kang, kopi item satu! Jangan manis-manis.', 'Kang, kopi atuh satu! Ngantuk, euy.'],
    d_kopiw: ['Teh, kopi item satu! Jangan manis-manis.', 'Teh, kopi atuh satu! Ngantuk, euy.'],
    c_kopi: ['Siap! Gorengannya sekalian, Kang?', 'Mangga, duduk dulu, Kang!'],
    w_kopi: ['Siap! Gorengannya sekalian, Kang?', 'Mangga, duduk dulu, Kang!'],
    d_bokek: ['Yah, duitnya kurang, euy. Malu aing.', 'Anjir, dompet tinggal debu doang.'],

    // ================= DRIVER NGOMONG SENDIRI =================
    d_mulai: ['Bismillah! Semoga gacor hari ini.', 'Hayu ah, narik! Cicilan nungguin.', 'Yok, yok! Online dulu.'],
    d_order: ['Nah, masuk! Gas!', 'Alhamdulillah, ada yang nyantol.', 'Order, euy! Hayu, meluncur!'],
    d_sepi: ['Sepi pisan, anjir. Pada puasa apa?', 'Mana ini ordernya, euy? Anyep banget.'],
    d_gacor: ['Anjir, gacor euy hari ini!', 'Gila, nyantol terus! Mantap!'],
    d_tip: ['Anjir, dikasih tip! Alhamdulillah!', 'Lumayan, buat kopi!'],
    d_opik: ['Anjing! Orderan fiktif! Kurang kerjaan, goblog!', 'Setan! Nggak ada orangnya! Rugi aing!'],
    d_hujan: ['Yah, hujan lagi, hujan lagi. Baju aja belum kering, euy.', 'Anjir, hujan! Jas hujan di mana, ya?'],
    d_poldur: ['Aduh! Polisi tidur, anjing! Pinggang aing!', 'Anjir! Ini polisi tidur apa gunung?!'],
    d_lubang: ['Aduh, anjing! Jalan apa kolam ini teh?!', 'Anjir, lobang! Pajak dipake apa sih?!'],
    d_macet: ['Woy! Maju atuh, anjing! Malah diem!', 'Anjir, macet wae! Kapan nyampenya ini?'],
    d_mogok: ['Yah, abis bensin segala. Dorong deh, dorong.', 'Anjing, mogok! Nasib, nasib.'],
    d_bensintipis: ['Waduh, bensin tipis. Cari bensin dulu, ah.'],
    d_cape: ['Aduh, cape euy. Pinggang mau copot.', 'Ngantuk, anjir. Ngopi dulu, lah.'],
    d_rusak: ['Anjir, motor aing udah kayak rongsokan.', 'Bunyi apa lagi itu? Ke bengkel dulu, lah.'],
    d_nyasar: ['Lah, kok buntu? Nyasar ini mah, anjir.', 'Ini alamatnya di mana, sih? Muter wae aing.'],
    d_gang: ['Punten, punten! Numpang lewat!', 'Sempit pisan gangnya, euy. Pelan, pelan.'],
    d_malam: ['Udah malem gini, masih narik aja. Demi dapur.', 'Sepi, euy. Merinding aing.'],
    d_balik: ['Alhamdulillah, cukup buat hari ini. Balik, ah!', 'Udah, ah! Balik, mandi, tidur.'],
    d_gerutu: ['Anjing, lah. Kehujanan, kepanasan, dimarahin juga. Nasib, nasib.', 'Iya, sabar. Ongkir sepuluh ribu, marahnya sejuta. Kehed.', 'Si goblog. Macet kayak gini pengen cepet. Dikira motor aing bisa terbang?', 'Ya Allah, susah amat cari duit. Pengen balik aing mah.'],
    d_opang: ['Anjir, opang! Kabur, kabur!', 'Mampus, ada opang! Gas, gas!'],

    // ================= MARAH DI JALAN =================
    d_marah: ['Woy, anjing! Liat-liat atuh, goblog!', 'Bisa bawa kendaraan nggak sih, tolol?!', 'Anjing! Ampir modar aing, siah!', 'Goblog! Emang ini jalan punya nini maneh?!', 'Mata disimpen di mana, anjing?! Di dengkul?!', 'Si kehed! Yang bener atuh jalannya, belegug!'],
    d_ngamuk: ['Sini siah! Naon, hah?! Naon?!', 'Ngajak ribut, maneh?! Hayu! Siapa yang takut, goblog?!', 'Anjing, turun maneh! Jangan kabur, siah!'],
    c_marah: ['Heh! Matanya di mana, anjing?!', 'Anjing! Yang bener atuh bawa motor teh!', 'Aduh, si goblog! Ampir ketabrak aing!', 'Bisa bawa motor nggak sih, maneh teh, tolol?!', 'Woy! Mau mati, hah?! Jangan ngajak-ngajak, goblog!'],
    w_marah: ['Ih, si goblog! Ampir ketabrak, tau nggak!', 'Heh! Matanya di mana sih, anjir?!', 'Bisa bawa motor nggak sih?! Belegug!', 'Astaga! Jantung aing ampir copot, setan!'],
    c_ngamuk: ['Sini siah, jangan kabur! Aing gebukin, sia!', 'Tanggung jawab, bagong! Jangan kabur, siah!', 'Anjing! Sini, maneh! Belum pernah ditonjok, hah?!'],
    w_ngamuk: ['Sini siah! Aing gampar, geura!', 'Heh, jangan kabur! Tanggung jawab, goblog!'],
    c_mobil: ['Woy, borokokok! Mobil belum lunas ini, anjing!', 'Anjing! Lecet mobil aing! Ganti, siah!'],
    w_emak: ['Apa?! Apa liat-liat?! Aing duluan yang lewat!', 'Sein kanan belok kiri, terserah aing atuh! Minggir!', 'Heh, yang muda ngalah! Nggak diajarin, hah?!'],
    c_lawan: ['Woy! Lawan arah, goblog! Lawan arah!', 'Heh, anjing! Pengen mati, maneh?!'],
    w_lawan: ['Eh, eh, eh! Lawan arah, belegug!', 'Heh! Jalurnya di sana, goblog!'],
    c_trotoar: ['Woy! Ini trotoar, anjing! Jalan motor mah di sana!', 'Turun, kehed! Jalan segitu lebar, malah ke sini!'],
    w_trotoar: ['Astaga! Ini trotoar, goblog! Ini orang, bukan polisi tidur!', 'Heh! Turun nggak?! Ini buat jalan kaki!'],
    c_ngebut: ['Woy! Pelan atuh, anjing! Ini gang, bukan sirkuit!', 'Pelan, kehed! Banyak anak kecil di sini!', 'Heh! Gang sempit gini, ngebut wae, siah!'],
    w_ngebut: ['Heh, pelan-pelan atuh! Banyak anak main, goblog!', 'Astaga! Ngebut di gang! Ketabrak anak aing, siah!'],
    c_gelut: ['Turun maneh, anjing! Hayu, gelut sama aing!', 'Apa, hah?! Nggak terima?! Turun, siah!'],
    w_gelut: ['Turun! Sini, aing tampar maneh!'],
    d_gelut: ['Hayu! Dikira aing takut, hah?!', 'Sok, maju! Maju siah, anjing!'],
    d_kalah: ['Aduh, aduh. Udah, udah. Ampun.'],
    d_menang: ['Tuh! Kerasa? Makanya jangan banyak gaya, goblog!'],
    c_ampun: ['Ampun, Kang, ampun! Udah, udah!'],
    w_ampun: ['Udah, Kang, udah! Hampura atuh!'],
    d_maafc: ['Maaf, Kang, maaf! Sumpah, nggak sengaja!', 'Hampura, Kang! Nggak keliatan tadi!'],
    d_maafw: ['Maaf, Teh, maaf! Sumpah, nggak sengaja!', 'Hampura, Teh! Nggak keliatan tadi!'],
    d_maaf: ['Maaf, maaf! Sumpah, nggak sengaja!'],
    c_maaf: ['Iya, udah lah. Yang bener atuh bawa motor teh.', 'Ya udah, sana! Lain kali liat-liat!'],
    w_maaf: ['Ya udah atuh, lah. Jangan gitu lagi, ah!', 'Iya, iya. Ati-ati atuh, Kang!'],

    // ================= OPANG =================
    c_opang: ['Woy, woy, woy! Ojol dari mana, maneh?! Jangan narik di sini!', 'Cegat, cegat! Jangan dikasih kabur!', 'Pengen selamet mah bayar dulu, siah!', 'Barudak! Ada ojol, nih! Cegat di depan!', 'Sini siah, anjing! Enak pisan narik di wilayah orang!', 'Udah dibilangin, jangan masuk sini! Budek, maneh?!', 'Bayar, siah! Nggak bisa balik kalo belum bayar!', 'Kejar, kejar! Tuh, ke sana, si anjing!'],

    // ================= TUKANG PARKIR (jukir.js). kalah dan menang = dia yang kalah atau menang =================
    c_parkir: ['Kiri, kiri, terus! Op! Parkirnya, Kang.', 'Priiit! Parkir dulu, Kang! Goceng.'],
    d_parkirkasih: ['Nih, Kang! Pas ya.', 'Nih! Perasaan tadi nggak ada orang, euy.'],
    d_parkirlebih: ['Nih, sepuluh ribu! Sisanya buat ngopi, Kang.'],
    d_parkirnolak: ['Lah, cuma semenit, Kang! Masa bayar?', 'Nggak ada, Kang! Tadi markir sendiri, kok!'],
    c_parkirnuhun: ['Nuhun, Kang! Terus, terus, aman!', 'Nah, gitu atuh! Mangga, Kang!'],
    c_parkirmarah: ['Heh, anjing! Ini wilayah aing! Bayar, siah!', 'Goceng doang pelit, goblog! Mau ribut, hah?!'],
    c_parkirkalah: ['Ampun, Kang, ampun! Nih ceban, damai ya!'],
    c_parkirmenang: ['Hahaha! Goceng, sini! Makanya jangan pelit!'],
  };

  const KATA = window.KATA ||= {}, LAMA = window.LAMA ||= {}, LOGAT = window.LOGAT ||= {}, LAMA_K = { ...KATA }, suaraBaru = [];
  // kelompok yang ditulis ulang di sini menggantikan seluruh kelompok lama, jadi tidak ada sisa kalimat lama yang ikut terpilih
  const dasar = k => k.replace(/\d+$/, '');
  for (const k of Object.keys(KATA)) if (K[dasar(k)] || k === 'c_warung') delete KATA[k];
  for (const g in K) K[g].forEach((teks, i) => { const k = g + (i + 1); KATA[k] = teks; if (LAMA_K[k] !== teks) { if (!window.LOGAT_BARU?.[k]) { delete LOGAT[k]; delete LAMA[k]; } suaraBaru.push(k); } });
  if (window.LOGAT_BARU) { Object.assign(LOGAT, window.LOGAT_BARU); Object.assign(LAMA, window.LAMA_BARU || {}); }

  // Bu/Ibu = i, Pak/Koh = b, perempuan lain = w, laki-laki lain = c
  const sebutan = (nama = '', jk) => /^(Bu|Ibu|Emak)\b/i.test(nama) ? 'i' : /^(Pak|Bapak|Koh|Haji|Abah)\b/i.test(nama) ? 'b' : jk === 'w' || jk === 'f' || /^(Mbak|Kak|Teh|Dek|Neng)\b/i.test(nama) ? 'w' : 'c';

  // Urutan siapa ngomong apa. d = driver, l = lawan bicara
  const ALUR = {
    sapa: ['d:sapa', 'l:balas'],
    ambil: ['d:ambil', 'l:siap'], ambilBeres: ['l:nih', 'd:nuhun', 'l:sami'],
    paket: ['d:paket', 'l:paket'], paketBeres: ['l:nihp', 'd:nuhun', 'l:sami'],
    antar: ['d:antar'], antarBeresP: ['l:nuhunp', 'd:sami'], antarBeres: ['l:nuhun', 'd:sami'],
    antarTelatP: ['l:telatp', 'd:alesan', 'l:kesel'], antarAncurP: ['l:ancurp', 'd:alesan', 'l:kesel'],
    antarTelat: ['l:telat', 'd:alesan', 'l:kesel'], antarAncur: ['l:ancur', 'd:alesan', 'l:kesel'],
    bensin: ['d:bensin', 'l:bensin'], bensinBeres: ['l:bensinok', 'd:nuhun', 'l:sami'],
    bengkel: ['d:bengkel', 'l:bengkel'], bengkelBeres: ['l:bengkelok', 'd:nuhun', 'l:sami'],
    kopi: ['d:kopi', 'l:kopi'], kopiBeres: ['d:nuhun', 'l:sami'],
    senggol: ['l:marah', 'd:maaf', 'l:maaf'],
    parkir: ['l:parkir'], parkirKasih: ['d:parkirkasih', 'l:parkirnuhun'], parkirLebih: ['d:parkirlebih', 'l:parkirnuhun'], parkirNolak: ['d:parkirnolak', 'l:parkirmarah'], parkirKalah: ['l:parkirkalah'], parkirMenang: ['l:parkirmenang'], parkirSindir: ['d:menang'], parkirAduh: ['d:kalah'],
  };

  // alat = { ucap, pilih, nanti, AKU, jauh(s), teks(s, kalimat, lama) }. Semuanya sudah ada di game.js
  function buat({ ucap, pilih, nanti, AKU, jauh, teks }) {
    let kini = null;
    const batal = () => { kini = null; };
    // saring = { kelompok: teks => boleh dipakai }, awal = kalimat teks tanpa rekaman yang diucapkan lawan lebih dulu, kata(teks) dipanggil tiap kalimat lawan benar-benar keluar
    // s = sumber suara lawan { g, tg, o }, jk = 'c' atau 'w', nama = nama pelanggan (boleh kosong). Mengembalikan kira-kira lamanya dalam detik
    function main(alur, s, jk, { nama = '', jeda = 0, selesai, saring = {}, awal = '', kata } = {}) {
      const L = ALUR[alur]; if (!L || !s?.g) return 0; jk = jk === 'f' || jk === 'w' ? 'w' : 'c'; const sb = sebutan(nama, jk);
      const langkah = L.map(q => { const [a, j] = q.split(':'); return { a, k: a === 'd' ? pilih('d', j + sb) || pilih('d', j + (sb === 'i' ? 'w' : sb === 'b' ? 'c' : sb)) || pilih('d', j) : pilih(jk, j, saring[j.replace(/p$/, '')]), kata: a === 'l' && kata }; }).filter(q => q.k); if (awal) langkah.unshift({ a: 'l', teks: awal, kata });
      if (kini && kini.g === s.g && kini.sisa) { kini.L.push(...langkah); kini.selesai = selesai || kini.selesai; return 0; } // masih ngobrol sama orang yang sama: sambung, jangan dipotong
      const ob = kini = { g: s.g, L: langkah, selesai, sisa: 1 }; let i = 0;
      const maju = () => { if (kini !== ob) return; if (i >= ob.L.length || !s.g.parent || jauh(s) > 14) { ob.sisa = 0; kini = null; ob.selesai?.(); return; } const q = ob.L[i++]; const lm = q.teks ? teks(s, q.teks, 2.2) : ucap(q.a === 'd' ? AKU : s, q.k); if (lm && q.kata) q.kata(q.teks || KATA[q.k]); nanti((lm || .4) + .18, maju); };
      jeda ? nanti(jeda, maju) : maju(); return langkah.reduce((t, q) => t + (q.teks ? 2.2 : LAMA[q.k] || 1.1 + KATA[q.k].length * .062) + .18, jeda);
    }
    return { main, batal, get sibuk() { return !!kini; }, sebutan };
  }
  window.Obrolan = { buat, sebutan, ALUR, suaraBaru, KALIMAT: K };
})();
