# Kuis Pencerdasan Angkatan Skhole: catatan serah terima

## Konteks
- Pemilik: mahasiswa baru SBM ITB, peserta Akademi Skhole 2026 (Skhole-ITB Mengajar), kelompok mentoring Sirius.
- Tujuan: kuis pilihan ganda ala Quizizz untuk satu angkatan CaSkhole, dimainkan dari satu link Vercel tanpa akun.
- Materi: Day 0, Day 1, Day 2, Day 4, Day 5, dan Mentoring Days Out. Day 3 tidak ada di sumber.
- Bahasa: semua teks yang dilihat pemain berbahasa Indonesia.

## Struktur situs (Desember 2026)
- `index.html` berisi beranda satu halaman (hero, peta `#peta`, kuis `#kuis`, kotak pendapat) dan halaman materi `#<pulau>/<nomor pos>`. Selama kuis dimainkan, `body.fokus` menyembunyikan bagian beranda lainnya.
- Tema: "Before the last petal falls, find the prince." Gayanya elegan, bukan lucu: warna permata yang dalam (zamrud, anggur, safir, ametis), garis emas tipis `#dcb463`, ikon garis, sudut tegas. Jangan pakai ilustrasi kartun atau warna cerah.
- Latar `img/langit.webp` dari panitia HANYA untuk peta. Setiap adegan intro, beranda, kuis, dan pulau punya latarnya sendiri. Warna pulau ada di field `c` (terang) dan `w` (dalam) pada JSON materi. Gambar lain berupa SVG. Logo dari panitia (putihnya sudah dihapus), tanpa tulisan melingkar.
- Intro empat adegan (`#intro`, `data-a` 1 sampai 4) muncul sekali per kunjungan (sessionStorage `skhole-intro`). Gerbang menunggu ketukan, lalu adegan maju sendiri. Bulan dan moto adalah elemen yang sama di semua adegan, hanya posisinya yang berubah. Keluar lewat lingkaran emas (`.iris`).
- Pindah pulau (`lewatTirai`): peta mendekat ke planet, tirai langit (`#tirai`) menutup, kartu nama pulau muncul, lalu tirai membuka. Alamat dibaca ulang saat tirai tertutup supaya ketukan terakhir yang menang. Pindah pos memakai animasi balik kertas. Semua gerak mati kalau `prefers-reduced-motion` aktif.
- Peta dibagi per materi, bukan per Day: 11 pulau (58 pos) + Planet Pangeran (kuis akhir). Halaman pulau hanya berisi materi, tanpa soal.
- Isi materi ada di JSON `<script id="materi">`, disusun dari naskah modul versi 4 (docx). Tiap blok berupa `[jenis, isi]` dan digambar oleh `BLOK`. Teks memakai `**tebal**` dan `*miring*`. Baris umum: `[judul, penjelasan, contoh, label contoh]`.
- Model penyajian dipilih sesuai bentuk materinya: `flip` (kartu balik), `buka` (buka tutup), `sakelar` (perbandingan), `tap`, `langkah` (urutan), `huruf` (singkatan), `matriks` (SWOT/TOWS), `tangga`, `siklus` (Gibbs), `waktu` (sejarah), `tulang` (fishbone), `rantai` (5 Whys, How-How), `lapis` (gap analysis), `pohon` (issue tree), `rakit` (perakit kalimat), `rice` (penghitung), `logo` (titik ketuk di `img/logo-skhole.webp`, logo resmi Skhole), `tabel`, `rumah`, `proker` (bagan dan pencari), `pandu` (pemilih framework), ditambah `p`, `h`, `list`, `tags`, `quote`, `note`. Model "pilih satu" memakai mesin yang sama: `.px`, `[data-k]`, `[data-p]`.
- Contoh yang memakai "Rumah Belajar X" adalah ilustrasi, bukan data asli.
- Pulau bertanda centang setelah semua posnya dibuka (localStorage `skhole-baca-2`). Kotak pendapat hanya tersimpan di perangkat (localStorage `skhole-pendapat`).
- Font judul: Britannic Bold kalau terpasang di perangkat, selain itu Philosopher. Font isi: Figtree. Jangan pakai font bergaya poster panitia.
- Bank 156 soal ada di `<script id="data">`; field `s` sekarang nama pulau. Pilihan kuis: semua materi (masuk papan skor) atau per materi.

## Yang sudah selesai
- `index.html`: situs statis satu file berisi CSS, JS, dan bank 156 soal: pilihan ganda (`t: "pg"`), benar/salah (`bs`), pilih beberapa (`multi`), urutkan (`urut`), isian singkat (`isian`). Data ada di JSON `<script id="data">`.
  - Setiap ronde berisi 20 soal: 14 pilihan ganda + 6 jenis lain, dan setiap jenis muncul minimal sekali. Latihan per materi memakai semua soal pulau itu (6 sampai 19 soal).
  - Timer per jenis: pg/bs 20 detik, multi/isian 30 detik, urut 40 detik. Bonus kecepatan dihitung dari timer jenis itu. Poin benar = 600 + hingga 400 bonus kecepatan + 100 kalau streak 3 atau lebih.
  - Pembahasan soal yang salah, tombol "Salin hasil", dan placeholder nama "contoh: Ashraf".
  - Papan skor memanggil `/api/skor`. Selama endpoint itu belum ada, halaman masuk "mode pratinjau" dan memakai localStorage.
- Sudah dites dengan Playwright di ukuran HP (390 px) dan desktop (1280 px), tanpa error JS.

## Backend papan skor (sudah dibuat)
- `api/skor.js`: Vercel Function (Node.js) untuk GET, POST, dan DELETE `/api/skor`.
- `lib/validasi.js`: validasi body POST.
- Data disimpan di Upstash Redis (Vercel Marketplace). Env var yang dibaca: `KV_REST_API_URL` dan `KV_REST_API_TOKEN`, atau `UPSTASH_REDIS_REST_URL` dan `UPSTASH_REDIS_REST_TOKEN`.
- Reset panitia: buka `/?panitia`, tekan tombol reset, lalu masukkan kode. Kodenya adalah nilai env var `SKOR_ADMIN_SECRET`. Kalau env var itu kosong, reset nonaktif.
- Tes: `npm test`. Butuh `redis-server` lokal. `test/fake-upstash.js` meniru REST API Upstash.

## Deploy
- Proyek Vercel `kuis-akademi-skhole-2026` (link: https://pencerdasan-caskhole26.vercel.app; alamat lama kuisakademiskhole26.vercel.app dialihkan ke sini) tersambung ke repo **`freezyyhelloww/kuis-akademi-skhole-2026`**, branch `main`. Push ke repo ini langsung ter-deploy. Repo `kuis-akademi-skhole` yang lama tidak tersambung ke Vercel.
- Vercel, Framework Preset: Other, tanpa build command. File `index.html` disajikan statis, `api/skor.js` menjadi function.

## Kontrak API (sudah dipakai oleh `index.html`, jangan diubah):
   - `GET /api/skor` mengembalikan array JSON `[{id, name, score, correct, total, at}]`, paling banyak 50 entri, urut dari skor tertinggi.
   - `POST /api/skor` menerima body JSON `{id, name, score, correct, total, at}`.
     - Simpan hanya kalau skor ini lebih tinggi dari skor `id` yang sama, sehingga tiap orang punya satu skor terbaik.
     - `id` adalah id acak per perangkat dari localStorage (`skhole-id`).
   - Validasi di server:
     - `name` berupa string 1 sampai 30 karakter, tanpa HTML.
     - `total` harus 20.
     - `correct` di antara 0 dan 20.
     - `score` di antara 0 dan 20 × 1100.
     - Tolak semua body lain dengan status 400.
   - Saran implementasi: sorted set `skor` (member = id, score = skor) ditambah hash `skor:info` untuk menyimpan detail per id.
   - Respons POST yang sukses: `{saved: true|false, best}`. Body yang ditolak mendapat 400 `{error}`.
   - Server juga menolak skor yang tidak mungkin, yaitu kalau `score` di luar `correct × 600` sampai `correct × 1100`.

## File pendamping (di luar folder ini)
- Catatan: 67 soal tambahan (Desember 2026) disusun dari modul dan ada di `index.html`. File xlsx Quizizz sudah diperbarui ke 120 soal (sheet pertama berisi semua soal, lalu satu sheet per Day). `questions.py` belum ikut diperbarui.
- `questions.py`: sumber bank soal dalam bentuk (section, soal, jawaban benar, 3 pengecoh, pembahasan).
- `Kuis Skhole untuk Quizizz.xlsx`: soal yang sama dalam format impor Quizizz/Wayground.
- `Modul Pencerdasan Angkatan Skhole 2026.pdf`: modul rangkuman materi (font Times, 12 pt, spasi 1,5, judul 14 pt).
