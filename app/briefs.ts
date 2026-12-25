import {initial} from './seed'
import {type Project,type Task} from './model'

type Brief={
 context:string
 steps:string[]
 example:string
 output:string
 out:string
 refs:string
 criteria?:string[]
 done?:string[]
}

const briefs:Record<number,Brief>={
 1:{
  context:'Saat dua orang mengerjakan web dan satu orang mengerjakan API, masing-masing harus bisa menjalankan bagiannya tanpa menunggu layanan analisis. Dokumen arsitektur menjadi titik awal bagi anggota baru untuk memahami alur satu permintaan dari browser sampai ke server.',
  steps:[
   'Petakan tanggung jawab apps/web, apps/api, contracts, tools dan docs. Tunjukkan lokasi kode, contoh respons dan perintah pengujian untuk setiap bagian.',
   'Jelaskan jalur GET /health dari React melalui proxy Vite ke FastAPI. Pisahkan jalur ini dari server contoh di port 4010 agar data simulasi tidak dianggap sebagai hasil penelitian.',
   'Cantumkan versi alat, perintah instalasi dari root, port bawaan dan cara mengganti target API tanpa mengubah kode aplikasi.'
  ],
  example:'Jika port 8000 dipakai layanan lain, jalankan FastAPI di 8011 dan arahkan API_PROXY_TARGET ke sana. Setelah Vite dijalankan ulang, browser tetap memanggil /health melalui port 5173.',
  output:'README mengarahkan anggota baru ke panduan setup, diagram arsitektur aktif dan konfigurasi lokal. Pembaca bisa membedakan komponen yang sudah berjalan dari rancangan integrasi berikutnya.',
  out:'Penyediaan server produksi, skema PostgreSQL, eksekusi R dan pengelolaan kredensial klien.',
  refs:'README.md · docs/architecture.md · docs/environment.md · docs/conventions.md\nDipakai oleh IKTB-002 dan IKTB-003.'
 },
 2:{
  context:'Tim frontend membutuhkan cara sederhana untuk memastikan API dapat dijangkau sebelum endpoint penelitian tersedia. Respons harus stabil agar masalah koneksi bisa dibedakan dari masalah pada data atau mesin analisis.',
  steps:[
   'Siapkan aplikasi FastAPI di apps/api dengan dependensi yang dapat dipasang memakai uv dan lockfile proyek. Pastikan konfigurasi bawaan dapat digunakan tanpa file .env.',
   'Sediakan GET /health tanpa parameter atau login. Kembalikan HTTP 200 dengan objek JSON {"status":"ok"}. Hindari operasi jaringan dan akses berkas penelitian pada rute ini.',
   'Gunakan TestClient untuk memeriksa kode HTTP dan seluruh isi JSON. Jalankan uv run --directory apps/api --locked python -m pytest -q dari root proyek.'
  ],
  example:'Saat dokumentasi API dinonaktifkan dengan IKTB_DOCS_ENABLED=false, /docs boleh mengembalikan 404. Permintaan GET /health tetap harus menghasilkan 200 dan status ok.',
  output:'Layanan lokal yang dapat dijalankan dengan Uvicorn, kontrak respons yang bisa dipakai React dan tes regresi yang gagal bila kontrak berubah.',
  out:'Pemeriksaan kesiapan database, autentikasi, koneksi ke worker R dan pemantauan infrastruktur.',
  refs:'apps/api/app/main.py · apps/api/tests/test_health.py · docs/environment.md\nKontrak ini dipakai oleh IKTB-003.'
 },
 3:{
  context:'Anggota frontend perlu membuktikan bahwa aplikasi React dapat berbicara dengan FastAPI sejak hari pertama. Layar cek koneksi juga menjadi contoh penanganan respons dan kegagalan untuk fitur berikutnya.',
  steps:[
   'Pasang dependensi di apps/web dengan pnpm sesuai lockfile. Gunakan React, TypeScript dan Vite, lalu dokumentasikan cara menjalankan aplikasi dari root repo.',
   'Sambungkan tombol Cek koneksi ke GET /health lewat proxy Vite. Baca alamat backend dari API_PROXY_TARGET agar port dapat diganti tanpa mengubah komponen.',
   'Tampilkan keadaan awal, sedang memeriksa, berhasil dan gagal. Cegah permintaan ganda saat menunggu, batasi penantian lima detik dan sediakan aksi Cek lagi.'
  ],
  example:'Mulai dengan FastAPI mati, lalu tekan Cek koneksi. Setelah pesan gagal terlihat, nyalakan API dan tekan Cek lagi. Tampilan harus beralih ke Terhubung tanpa memuat ulang halaman.',
  output:'Aplikasi di apps/web beserta panduan uji manual dan perintah lint serta build. Di panel Network, permintaan dari browser menuju /health pada origin aplikasi.',
  out:'Peta, tampilan indikator, login admin, integrasi data penelitian dan deployment produksi.',
  refs:'IKTB-002 · apps/web/README.md · apps/web/src/App.tsx · apps/web/vite.config.ts · docs/environment.md'
 },
 4:{
  context:'Ketiga anggota tim bisa berpindah antara web dan API. Pada repo privat dengan GitHub Free, tim mengandalkan pengaman di setiap clone dan pemeriksaan PR untuk mengurangi risiko perubahan langsung ke main.',
  steps:[
   'Sediakan installer lokal untuk pre-commit dan pre-push. Jelaskan apa yang harus diperiksa bila clone sudah memakai hooks lain atau core.hooksPath khusus.',
   'Tolak commit di main dan push dengan tujuan main, termasuk HEAD:main. Gunakan repo sementara saat menguji penolakan agar remote proyek tidak tersentuh.',
   'Jalankan pemeriksaan yang sama di laptop dan GitHub Actions melalui sh tools/check.sh. Cakup Ruff, pytest, tes kontrak dan hooks, format web, lint, serta build TypeScript.'
  ],
  example:'Commit ke branch fitur boleh dilanjutkan jika diff valid. Push dari branch fitur dengan tujuan main harus ditolak oleh pre-push. Uji kedua jalur dengan node --test tools/hooks.test.mjs.',
  output:'Installer, pengujian hook, workflow CI dan panduan dari pembuatan branch sampai review dan squash merge. Panduan menjelaskan bahwa setiap clone memerlukan pemasangan hook sendiri.',
  out:'Upgrade paket GitHub, aturan proteksi server berbayar dan deployment otomatis setelah merge.',
  refs:'PR #1 · docs/pull-requests.md · .githooks/ · tools/install-hooks.sh · tools/check.sh · .github/workflows/'
 },
 5:{
  context:'Admin bisa memperbaiki data tahun yang sudah dipublikasikan. Pengunjung harus tetap melihat hasil yang terakhir diterbitkan selama koreksi diperiksa. Tim membutuhkan definisi yang sama sebelum merancang tabel, endpoint dan status pada layar admin.',
  steps:[
   'Bedakan tahun analisis, versi data, pekerjaan perhitungan dan hasil untuk satu provinsi. Dokumentasikan siapa yang dapat mengubah draf, menghitung dan menerbitkan.',
   'Gambarkan siklus versi data dan siklus pekerjaan R secara terpisah. Jelaskan apa yang terjadi ketika perhitungan gagal, draf diedit lagi atau publikasi mengganti versi lama.',
   'Tuliskan aturan V01–V09 beserta contoh. Tandai K01–K04 sebagai keputusan yang masih perlu divalidasi oleh klien agar implementasi dapat melacak asumsi.'
  ],
  example:'Tahun 2025 memiliki v1 terbit dan v2 sedang diperbaiki. Ketika perhitungan v2 gagal, publik tetap mendapat v1. Setelah v2 berhasil dihitung, publikasi masih memerlukan tindakan admin.',
  output:'Glosarium, diagram siklus dan contoh kasus batas yang dapat dirujuk saat membuat kontrak API dan skenario pengujian.',
  out:'Pembuatan tabel produksi, implementasi transisi status dan persetujuan akhir atas K01–K04.',
  refs:'PR #2 · GLOSSARY.md · docs/domain-model.md bagian 1–6 · PRD bagian Versi data\nValidasi lanjutan ada di IKTB-007.'
 },
 6:{
  context:'Proposal memuat 18 indikator, sedangkan instrumen memuat 16. Dua sumber juga memakai definisi diabetes melitus (DM) yang berbeda. Jika perbedaan ini dibiarkan, validasi unggahan bisa menolak nilai sah dan profil provinsi bisa menampilkan satuan yang keliru.',
  steps:[
   'Cocokkan setiap indikator berdasarkan definisi, sumber dan komponen indeks. Tandai PM2.5 dan rumah layak huni yang belum tersedia, lalu bedakan tenaga kesehatan dari fasilitas kesehatan.',
   'Bandingkan prevalensi DM dalam persen pada Tabel 3.6 dengan DM terdiagnosis per 100.000 penduduk di instrumen. Catat pembilang, penyebut, tahun penduduk dan dampaknya pada validasi.',
   'Minta peneliti membedakan indikator untuk uji coba dan publikasi. Catat setiap pengganti yang disetujui, batas penggunaannya dan kapan keputusan perlu ditinjau ulang.'
  ],
  example:'Nilai sintetis 125 melampaui batas persentase. Nilai 125 per 100.000 tidak dapat ditolak dengan aturan yang sama. Tunjukkan kedua interpretasi saat membahas OQ-004.',
  output:'Tabel perbandingan proposal, instrumen dan keputusan peneliti per indikator. Baris yang belum memperoleh jawaban tetap ditandai terbuka untuk IKTB-012.',
  out:'Mengganti nilai sumber, memilih variabel pengganti atau menentukan metode penelitian atas nama klien.',
  refs:'OQ-002 · OQ-004 · Proposal Tabel 3.6 · Instrumen Excel, sheet PARAMETER\nTerkait IKTB-008 dan IKTB-012.',
  criteria:['Perbedaan indikator terdaftar','Satuan dan definisi DM diperiksa','Peneliti menetapkan daftar uji dan rilis, termasuk status ketiga indikator yang belum tersedia atau masih memakai pengganti.'],
  done:['Tabel perbandingan memuat sumber, keputusan atau status terbuka, serta rujukan jawaban klien untuk setiap perbedaan.']
 },
 7:{
  context:'Dua admin dapat membuka tahun yang sama pada waktu berbeda. Tim perlu menyepakati kapan perubahan aman disimpan dan kapan layar tinjauan harus diperbarui agar hasil lama tidak terbit tanpa sengaja.',
  steps:[
   'Bahas K01 dan K02 dengan contoh dua admin. Tentukan tindakan yang terkunci saat pekerjaan antre atau berjalan dan cara menangani publikasi dari tinjauan yang sudah kedaluwarsa.',
   'Untuk K03, sepakati data aktivitas yang dipertahankan setelah penghapusan tahun, termasuk pelaku, waktu, tindakan dan lama penyimpanan.',
   'Untuk K04, periksa urutan pembanding saat tahun yang sama sudah terbit, tahun sebelumnya kosong atau belum ada pembanding. Bedakan kondisi tanpa data dari hasil nol perpindahan.'
  ],
  example:'Admin A meninjau hasil B untuk v2. Admin lain menghitung ulang v2 dan menghasilkan C. Usulan K02 meminta A meninjau C dahulu. Catat persetujuan atau alternatif klien, termasuk pesan yang perlu dilihat A.',
  output:'Matriks K01–K04 berisi kondisi awal, tindakan admin, respons yang diharapkan, data yang tetap terlihat oleh publik dan status persetujuan. Sinkronkan hasil review dengan model domain.',
  out:'Implementasi transaksi database, mekanisme penguncian, endpoint publikasi dan komponen antarmuka.',
  refs:'IKTB-005 · docs/domain-model.md bagian 4–6 · OQ-021–OQ-025\nMenentukan skenario tinjauan di IKTB-011.',
  criteria:['Empat usulan tercatat','Contoh batas tersedia','Setiap usulan memiliki jawaban klien yang menjelaskan perilaku yang harus diterapkan pada kondisi batas.'],
  done:['Model domain mencerminkan keputusan terakhir dan membedakan aturan yang masih terbuka.','Catatan review menautkan setiap keputusan ke OQ dan contoh uji untuk FE serta BE.']
 },
 8:{
  context:'Tim belum bisa mengunci format unggahan, validasi dan hasil pembanding selama sumber penelitian belum selaras. Tujuan koordinasi ini adalah mendapatkan keputusan yang bisa ditelusuri saat tim menulis kode atau menguji hasil.',
  steps:[
   'Kelompokkan OQ-001–OQ-004 untuk berkas resmi, indikator rilis, definisi CNR dan satuan DM. Minta contoh berkas atau perhitungan untuk jawaban yang menentukan aturan validasi.',
   'Lanjutkan dengan OQ-005–OQ-007 untuk skala IK-TB, perhitungan ulang bobot PCA dan paket acuan 2025. Catat versi berkas yang dirujuk peneliti.',
   'Periksa kolom Jawaban Klien. Bedakan jawaban final, jawaban parsial dan pertanyaan yang masih kosong. Hubungkan setiap keputusan dengan tiket terdampak dan pertahankan hambatan yang belum selesai.'
  ],
  example:'Jika klien memilih skala IK-TB tetapi belum menyebut batas nilai dan cara tampil, catat pilihan itu sebagai jawaban parsial. Minta satu contoh nilai masukan dan hasil tampilan sebelum menutup OQ-005.',
  output:'Ringkasan tujuh keputusan dengan bukti, dampak ke produk, penanggung jawab tindak lanjut dan daftar tiket yang siap dilanjutkan.',
  out:'Mengisi kolom jawaban atas nama klien, mengesahkan metode atau mengirim data penelitian ke repo.',
  refs:'Spreadsheet klarifikasi klien · OQ-001–OQ-007 · docs/support/open-question.md (lokal)\nMemengaruhi IKTB-006, IKTB-010, IKTB-012, IKTB-013 dan IKTB-015.',
  criteria:['Daftar klarifikasi tersedia','Ketujuh OQ memiliki jawaban yang dapat ditindaklanjuti beserta contoh atau versi sumber bila diperlukan.','Setiap perubahan kebutuhan terhubung ke tiket terkait dan hambatan yang tersisa tetap terlihat.'],
  done:['Rekap keputusan dan pertanyaan susulan telah diperiksa tim terhadap kolom Jawaban Klien.']
 },
 9:{
  context:'PRD menggabungkan halaman publik, pekerjaan admin, API dan analisis statistik. Tim membutuhkan cara menelusuri satu kebutuhan dari teks PRD sampai tiket yang mengimplementasikannya dan bukti yang dipakai peneliti saat menerima hasil.',
  steps:[
   'Inventarisasi kebutuhan Must dan Should dengan kode atau bagian sumber, pelaku dan hasil yang diharapkan. Catat kebutuhan lintas halaman seperti versi terbit, aksesibilitas dan kondisi gagal.',
   'Petakan tiap kebutuhan ke Milestone dan Epic. Pisahkan tugas FE, BE, Data atau QA bila hasilnya bisa ditinjau sendiri. Gunakan kembali tiket yang sudah ada agar tidak ada pekerjaan ganda.',
   'Untuk setiap tiket, tulis batas pekerjaan, dependensi, keputusan terbuka, kasus normal dan kasus gagal. Hubungkan ke Form F jika kasusnya tersedia. Tandai kebutuhan yang belum memiliki bukti uji.'
  ],
  example:'FE-10 mencakup perjalanan unggah hingga publikasi. IKTB-011 menangani interaksi admin dengan data simulasi dan IKTB-015 memeriksa kode wilayah. Keduanya belum mencakup eksekusi R atau transaksi publikasi, jadi kedua bagian itu masih harus terlihat sebagai celah.',
  output:'Peta PRD, Epic, tiket dan kasus uji yang dapat disaring berdasarkan prioritas. Tim bisa menemukan kebutuhan yang belum tertangani tanpa membaca semua kartu satu per satu.',
  out:'Implementasi fitur, janji tanggal rilis dan penetapan estimasi akhir tanpa pembahasan bersama tim.',
  refs:'PRD bagian Fitur, FE-01–FE-14, Backend, Non-fungsional dan Kriteria penerimaan · Form F · IKTB-005 · IKTB-008',
  criteria:['Tugas awal punya scope dan checklist','Setiap kebutuhan Must terhubung ke tiket dan skenario penerimaan yang dapat ditelusuri.','Urutan kerja mencantumkan tiket pendahulu serta keputusan klien yang masih menghalangi implementasi.'],
  done:['Tim meninjau cakupan per halaman dan menyelesaikan tumpang tindih tiket.','Urutan prioritas dan daftar celah yang tersisa disepakati dan dicatat di backlog.']
 },
 10:{
  context:'Peneliti perlu membuktikan bahwa hasil yang disajikan website sama dengan hasil analisis acuan 2025. Berkas lama masih menggunakan IK-Risiko di sejumlah keluaran, sehingga hasil tersebut belum cukup untuk menyatakan IK-TB lolos uji.',
  steps:[
   'Minta paket OQ-007 berisi masukan, parameter, versi skrip, versi paket R, keluaran mode Excel dan matriks yang disahkan. Tandai setiap berkas yang belum tersedia.',
   'Periksa kelengkapan 38 kode BPS dan keunikannya sebelum mencocokkan hasil. Gunakan kunci provinsi dan variabel untuk LISA serta kunci indikator untuk bobot. Jangan mengandalkan urutan baris.',
   'Bandingkan angka sebelum pembulatan tampilan. Laporkan nilai acuan, nilai aktual dan selisih absolut. Cocokkan label zona dan klaster setelah koreksi FDR secara persis. Tandai entri hilang sebagai kegagalan.'
  ],
  example:'Untuk data sintetis, acuan 0,5000 dan aktual 0,5001 masih di batas toleransi. Nilai 0,5002 gagal. Jika satu zona berbeda, laporan tetap gagal walaupun semua angka berada dalam toleransi.',
  output:'Pengujian yang dapat dijalankan kembali dan laporan selisih per kunci. Pisahkan hasil uji mekanisme dengan data sintetis dari hasil penerimaan resmi yang membutuhkan paket peneliti.',
  out:'Menyesuaikan rumus agar tes lulus, menetapkan sendiri nilai acuan atau memasukkan data asli ke repo.',
  refs:'PRD bagian Kriteria penerimaan · KU04 · KU09 · OQ-007 · OQ-016 · IKTB-013',
  criteria:['Selisih absolut setiap angka hasil_provinsi, hasil_lisa dan bobot paling besar 0,0001.','Semua 38 kode unik ditemukan dan tiap zona cocok dengan mode Excel serta sheet MATRIKS yang disahkan.','Klaster CNR dan IK-TB cocok per provinsi setelah koreksi FDR yang disepakati.'],
  done:['Laporan menyertakan versi acuan, cara menjalankan perbandingan serta rincian setiap ketidakcocokan.','Peneliti memvalidasi laporan pada paket 2025 resmi. Uji sintetis saja belum cukup.']
 },
 11:{
  context:'Admin perlu memasukkan data tahunan, memperbaiki kesalahan dan memeriksa hasil sebelum publikasi. Prototipe ini dipakai untuk menguji apakah pengguna tahu langkah berikutnya saat berkas ditolak, perhitungan gagal atau versi lama masih tayang.',
  steps:[
   'Buat lima tahap dengan respons simulasi di apps/web. Mulai dari unduh template dan pilih tahun, unggah .xlsx, periksa validasi, jalankan perhitungan, lalu tinjau dan terbitkan.',
   'Saat API mengembalikan 422, tampilkan sheet, baris, kolom, nilai dan alasan per kesalahan. Untuk 409, minta konfirmasi sebelum mencoba timpa. Pisahkan peringatan nilai ekstrem dari kesalahan yang wajib diperbaiki.',
   'Simulasikan antre, berjalan, gagal dan sukses. Saat berjalan, tampilkan status dan cegah permintaan hitung ganda. Setelah sukses, tampilkan sebaran zona dan provinsi yang berubah. Minta tindakan eksplisit untuk menerbitkan.'
  ],
  example:'Unggahan pertama memiliki kode ganda. Admin melihat lokasi sel dan tidak bisa menghitung. Setelah unggahan kedua valid, simulasi pekerjaan gagal. Pengguna harus bisa mencoba lagi tanpa menampilkan versi kerja sebagai data publik.',
  output:'Alur interaktif dengan data sintetis dan daftar skenario untuk reviewer. Ukur waktu alur normal untuk dibandingkan dengan sasaran PRD di bawah 15 menit. Uji pengguna final dilakukan terpisah.',
  out:'Parser Excel produksi, penyimpanan database, eksekusi R, perhitungan statistik di browser dan publikasi data nyata.',
  refs:'FE-10 · FE-14 · KU09–KU12 · contracts/invalid.json · IKTB-007 · IKTB-015\nKonfirmasi tahun unggahan dan aturan tinjauan melalui OQ-013 serta OQ-021–OQ-025.',
  criteria:['Kesalahan 422 menunjuk sel dan alasannya. Perhitungan terkunci hingga berkas diperbaiki.','Peringatan dan konflik tahun memiliki konfirmasi terpisah. Membatalkan tidak mengubah data.','Hanya hasil sukses yang dapat ditinjau dan diterbitkan. Kegagalan menyediakan aksi pemulihan.'],
  done:['Reviewer dapat mengulang alur normal, unggahan ditolak, konflik tahun, peringatan dan kegagalan hitung dengan data sintetis.','PR menyertakan bukti alur dan seluruh pemeriksaan CI lulus.']
 },
 12:{
  context:'Satu indikator digunakan oleh template Excel, validator, proses R dan halaman Metadata. Tanpa kamus yang sama, angka mentah dapat dihitung ulang dua kali atau ditampilkan dengan satuan yang keliru.',
  steps:[
   'Buat satu entri per kode indikator. Catat nama kolom, definisi operasional, komponen P/S/KA, arah, satuan sumber, satuan hasil, sumber, tahun data dan status persetujuan.',
   'Pisahkan nilai yang diunggah dari nilai turunan di v_input_r. Untuk setiap turunan, catat pembilang, penyebut, konversi satuan, penanganan nilai kosong dan penanda imputasi sesuai keputusan peneliti.',
   'Cocokkan DATA_MENTAH, SUMBER dan PARAMETER. Tandai kode ganda, sumber yang hilang, perbedaan satuan dan indikator pengganti. Teruskan setiap perbedaan ke OQ yang relevan.'
  ],
  example:'Jika suatu kolom berisi jumlah kasus dan penyebut disimpan dalam ribuan penduduk, tulis kedua satuan secara eksplisit. Tunjukkan di mana konversi dilakukan agar R dan frontend tidak mengulang konversi yang sama.',
  output:'Kamus data berversi yang bisa ditelusuri dari kolom Excel ke masukan R dan label publik. Sertakan satu contoh sintetis dari nilai mentah sampai nilai tampil dan daftar keputusan yang masih terbuka.',
  out:'Mengesahkan rumus, menetapkan metode bobot PCA, mengubah workbook sumber atau mengimplementasikan pipeline impor.',
  refs:'IKTB-006 · IKTB-008 · OQ-001–OQ-008 · OQ-010 · PRD bagian Variabel turunan dan Template Excel · FE-06',
  criteria:['Setiap indikator wajib memiliki kode unik, definisi, komponen, arah, satuan, tahun dan sumber yang jelas.','Untuk setiap nilai turunan, tim dapat menemukan masukan mentah, satuan, tahapan konversi dan lokasi perhitungannya.'],
  done:['Peneliti mengonfirmasi satuan dan daftar indikator rilis. Keputusan tersebut dapat ditelusuri ke sumbernya.','BE, FE dan Data meninjau satu contoh dari Excel hingga Metadata menggunakan kamus yang sama.']
 },
 13:{
  context:'API menaruh pekerjaan analisis di antrean PostgreSQL. Worker menjalankan skrip R untuk satu versi data. Tim backend dan peneliti perlu menyepakati bentuk masukan, keluaran dan tanda keberhasilan agar hasil suatu versi tidak tercampur dengan versi lain.',
  steps:[
   'Dokumentasikan alur dari antrean job ke Rscript analisis_ik_tb.R <versi_id>. Petakan v_input_r, parameter dan kunci kode BPS. Bandingkan dengan mode excel yang memakai fungsi hitung yang sama.',
   'Susun kontrak per tabel hasil. Cantumkan tipe, satuan, kunci unik dan nilai yang boleh kosong untuk hasil_provinsi, hasil_lisa, bobot serta ringkasan statistik. Sertakan zona, Jenks, Moran, Spearman dan regresi NB sesuai PRD.',
   'Definisikan satu job aktif per versi, batas 10 menit, penanganan kode keluar gagal dan stderr, pencatatan versi skrip serta penyimpanan hasil dalam satu transaksi. Tandai perbedaan antara skrip saat ini dan target integrasi.'
  ],
  example:'Saat v1 sudah terbit dan worker berhenti di tengah penulisan hasil v2, tidak boleh ada hasil parsial yang dapat diterbitkan. Job v2 harus tercatat gagal dan v1 tetap tersedia. Pengulangan memerlukan tindakan eksplisit.',
  output:'Dokumen kontrak dengan contoh masukan dan keluaran sintetis, daftar gap skrip, skenario sukses dan gagal, serta pemilik tindak lanjut untuk setiap gap. Contoh resmi menunggu paket acuan OQ-007.',
  out:'Menulis worker produksi, mengubah rumus penelitian, menjalankan BYM2 di server atau menerbitkan hasil otomatis.',
  refs:'PRD bagian Tabel database, Antrean dan aturan job R, Perubahan skrip R · IKTB-012 · OQ-007 · OQ-016\nDigunakan untuk uji IKTB-010.',
  criteria:['Masukan dapat ditelusuri ke versi_id, kode BPS dan definisi indikator. Kedua mode eksekusi terdokumentasi.','Kunci, tipe, satuan dan contoh baris tersedia untuk hasil provinsi, LISA, bobot dan ringkasan.','Dokumen menjelaskan hasil yang terlihat saat timeout atau proses gagal, termasuk pencegahan hasil parsial.'],
  done:['Peneliti memeriksa contoh dan menyetujui pembagian perubahan antara skrip R dan aplikasi.','Kontrak, skenario kegagalan dan daftar perbedaan skrip tersedia dalam dokumentasi tim.']
 },
 14:{
  context:'Pengunjung yang memilih provinsi dari peta ingin memahami posisi wilayahnya dibanding provinsi lain. Profil harus menjelaskan arti angka, peringkat dan zona sekaligus menunjukkan nilai yang berasal dari imputasi.',
  steps:[
   'Rancang halaman ketika belum ada pilihan, saat memuat, saat data tersedia dan ketika permintaan gagal. Pertahankan konteks tahun dan provinsi saat pengguna berpindah dari peta.',
   'Urutkan ringkasan CNR, IK-TB, P, S, KA, zona, arah intervensi dan klaster LISA. Susun rincian indikator dengan satuan, peringkat dari 38 provinsi, posisi terhadap median dan keterangan imputasi.',
   'Siapkan rancangan pada lebar 375, 768 dan 1280 piksel. Gunakan teks pendamping warna dan urutan fokus keyboard yang jelas. Tandai aturan simbol beban tersembunyi, nilai seri, pembulatan dan perbandingan dua provinsi yang menunggu konfirmasi.'
  ],
  example:'Gunakan contoh sintetis provinsi di atas median dengan satu indikator hasil imputasi. Pengguna harus dapat menemukan peringkat, membaca satuan dan memahami tanda imputasi tanpa mengandalkan warna atau hover.',
  output:'Rancangan responsif, contoh keadaan kosong dan gagal, serta anotasi pemetaan komponen ke GET /api/{tahun}/provinsi/{kode}. Cantumkan data yang harus disediakan API agar FE tidak menghitung peringkat atau median.',
  out:'Integrasi API produksi, perhitungan statistik di browser dan implementasi perbandingan berdampingan sebelum OQ-019 diputuskan.',
  refs:'FE-03 · FE-14 · KU05 · KU07 · OQ-017–OQ-020 · PRD bagian Design system dan Halaman publik · IKTB-012',
  criteria:['Pengunjung dapat membaca komponen indeks, zona, peringkat, posisi terhadap median dan tanda imputasi pada tiap ukuran layar.','Keadaan tanpa pilihan memberi petunjuk, keadaan memuat terlihat, dan kegagalan menyediakan cara mencoba lagi.'],
  done:['Skenario data sintetis diperiksa pada ketiga lebar layar termasuk navigasi keyboard dan pembacaan tanpa warna.','Tim meninjau rancangan dan mencatat kebutuhan field API serta keputusan yang masih menunggu klien.']
 },
 15:{
  context:'Saat admin mengunggah data tahunan, setiap baris harus mewakili tepat satu provinsi. File dengan 38 baris masih bisa kehilangan satu wilayah jika kode lain muncul dua kali. Jika lolos, hasil analisis bisa terhubung ke provinsi yang salah di peta.',
  steps:[
   'Ambil kode BPS, nama provinsi dan posisi sel dari sheet DATA_MENTAH. Gunakan daftar 38 wilayah dari batas_wilayah yang sesuai edisi data. Selama OQ-001 dan OQ-014 terbuka, gunakan referensi sintetis untuk tes.',
   'Periksa jumlah baris, kode kosong, kode ganda dan kode yang tidak ada di referensi. Bandingkan himpunan kode untuk menemukan wilayah yang hilang. Cocokkan nama tanpa membedakan kapital dan spasi sebagai pemeriksaan tambahan. Jangan mengganti kode salah berdasarkan nama.',
   'Kumpulkan temuan dalam satu respons HTTP 422 dari POST /api/admin/unggah. Sertakan sheet, baris, kolom, nilai dan alasan untuk setiap sel bermasalah. Laporkan wilayah yang tidak memiliki baris sebagai masalah kelengkapan file. Tolak seluruh unggahan sebelum menulis data.'
  ],
  example:'Dalam berkas sintetis berisi 38 baris data, salin kode di baris Excel 5 ke baris 12. Respons harus menunjukkan lokasi duplikat dan kode yang hilang. Draf lama tetap utuh. Setelah kode dikoreksi, file boleh lanjut ke validasi indikator.',
  output:'Validator kode wilayah yang bisa diuji terpisah, contoh respons untuk tim FE dan rangkaian tes regresi. Catat format kode dan edisi referensi yang perlu dikonfirmasi sebelum uji dengan data resmi.',
  out:'Validasi angka indikator, deteksi nilai ekstrem, konfirmasi timpa tahun, pemrosesan statistik R dan tampilan wizard.',
  refs:'OQ-001 · OQ-014 · KU12 · PRD bagian Template dan validasi Excel · contracts/invalid.json\nKoordinasikan bentuk error dengan IKTB-011.',
  criteria:['38 kode unik yang cocok dengan referensi lolos pemeriksaan wilayah, termasuk saat urutan baris berubah.','Berkas 37 atau 39 baris, kode kosong, ganda, tidak dikenal atau nama yang tidak cocok ditolak tanpa menyimpan sebagian data.','Respons 422 mengidentifikasi lokasi, nilai dan alasan kesalahan sel. Hasil pemeriksaan juga menunjukkan kode yang hilang.'],
  done:['Tes otomatis mencakup berkas valid, variasi kapital dan spasi, kesalahan ganda dalam satu berkas serta bukti draf lama tidak berubah.','Contoh respons diperiksa bersama FE, pemeriksaan CI lulus dan PR telah ditinjau serta digabung ke main.']
 }
}

// Only update untouched starter text on the shared IK-TB board. Retain user
// edits, assignments and the exact state of every existing checklist item.
function describe(t:Task):Task {
 const original=initial.tasks.find(s=>s.id===t.id)
 const b=briefs[t.id]
 if(!b||!original||t.title!==original.title)return t
 const description=[b.context,'Ruang lingkup',b.steps.map((s,i)=>(i+1)+'. '+s).join('\n'),'Contoh kasus',b.example,'Hasil yang diharapkan',b.output].join('\n\n')
 const refine=(key:'ac'|'dod',texts?:string[])=>{
  const list=t[key]
  if(!texts||list.length!==texts.length||!list.every((c,i)=>c.text===original[key][i]?.text))return list
  return list.map((c,i)=>c.done?c:{...c,text:texts[i]})
 }
 return {...t,
  description:t.description===original.description?description:t.description,
  out:t.out===original.out?b.out:t.out,
  reference:t.reference===original.reference?b.refs:t.reference,
  ac:refine('ac',b.criteria),dod:refine('dod',b.done)
 }
}
export function detailTeam(project:Project):Project{
 if(project.key!=='IKTB'||project.briefVersion)return project
 return {...project,briefVersion:1,tasks:project.tasks.map(describe)}
}

