PRD Game Manajer Sepak Bola
Dec 23, 2026 · @hiim
Hasil analisis
Rancangan awal sudah kuat di sisi fitur inti, tetapi ada satu kesalahan teknis besar: Electron hanya untuk desktop, sehingga tidak bisa menghasilkan .apk. Gantinya adalah Tauri 2.
Yang perlu diperbaiki
Tertulis di rancangan awal	Perbaikan	Alasan
Electron untuk .exe dan .apk	Tauri 2	Mendukung Windows dan Android dengan backend Rust
Backend Rust + C++	Rust sepenuhnya	Satu bahasa, satu sistem build
React/Vue	React + TypeScript	Harus dipilih satu sebelum mulai
Simulasi < beberapa detik	Target angka per perangkat	“Beberapa detik” tidak bisa diuji
Transfer status	Status transfer: dijual, dipinjamkan, tidak dijual	Istilah belum jelas
Flag “Edited” untuk leaderboard	Flag “Edited” pada save	Game offline ini belum punya leaderboard
Storage permission/SAF testing	SAF hanya untuk impor/ekspor save dan database	Save biasa cukup di penyimpanan privat aplikasi
Tick 0,5–1 detik	Fisika 0,25 detik, keputusan pemain 0,5–1 detik	Bola bergerak terlalu jauh dalam 1 detik
Yang belum ada
Fitur yang kurang	Prioritas
Karier manajer: profil, reputasi, lamaran, pemecatan	Wajib v1
AI klub lawan: transfer, taktik, rotasi, pergantian manajer	Wajib v1
Perkembangan pemain: usia, regresi, pensiun, regen	Wajib v1
Staf: rekrutmen, kualitas, delegasi tugas	Wajib v1
Disiplin: kartu, suspensi, denda	Wajib v1
Data generator (nama, klub, pemain fiktif)	Wajib v1
Migrasi save antar versi game	Wajib v1
Tutorial, tingkat bantuan, pencarian global	Wajib v1
Sejarah, rekor, dan penghargaan	Versi 1.x
Bahasa Indonesia dan Inggris, aksesibilitas, audio	Versi 1.x
Tim nasional dan sepak bola wanita	Versi 2
Visi dan ruang lingkup
Game ini adalah simulasi manajemen klub sepak bola yang offline, mendalam, dan bisa dimainkan di desktop maupun ponsel dari satu codebase.
Tujuan
• Pemain merasa keputusan taktik, transfer, dan ruang ganti benar-benar memengaruhi hasil.
• Satu karier bisa dimainkan minimal 10 musim tanpa dunia game menjadi tidak masuk akal.
• Format save sama di Windows dan Android.
Non-goals v1
• Pertandingan 3D.
• Lisensi resmi klub, liga, atau pemain. Gunakan data fiktif dan editor komunitas.
• Multiplayer online.
• Sinkronisasi cloud.
Persona
Persona	Kebutuhan	Dampak desain
Ahli taktik (desktop)	Data detail, kontrol penuh	Multi-panel, tooltip, shortcut keyboard
Pemain santai (ponsel)	Satu pekan selesai dalam beberapa menit	Navigasi bawah, instant result, delegasi ke staf
Pembangun klub	Karier panjang, akademi	Sejarah, rekor, perkembangan pemuda
Loop utama: baca inbox → atur latihan dan skuad → siapkan taktik → mainkan pertandingan → evaluasi → urus transfer dan keuangan → maju ke hari berikutnya.
Tech stack dan arsitektur
Seluruh logika game ditulis dengan Rust; TypeScript hanya menampilkan data dan mengirim perintah. Tauri 2 membangun APK dan AAB Android (minimal Android 7.0) serta aplikasi Windows.
[widget]
Lapisan	Pilihan	Fungsi
Shell aplikasi	Tauri 2	Membungkus .exe dan .apk
Frontend	TypeScript, React, Vite	Seluruh tampilan
State UI	Zustand, TanStack Query	State lokal dan cache data dari Rust
Tabel besar	TanStack Table dan Virtual	Daftar ribuan pemain tetap lancar
Pitch 2D	PixiJS	Menggambar pertandingan
Backend	Rust	Simulasi, AI, aturan, save
Database	SQLite lewat rusqlite	Penyimpanan lokal
Paralel	rayon	Simulasi liga latar belakang
Acak	rand_chacha dengan seed	Hasil bisa direproduksi
Kontrak tipe	ts-rs	Tipe TypeScript dibuat otomatis dari Rust
Pengujian	cargo test, proptest, Vitest	Aturan, keseimbangan, UI
Struktur workspace
• core-domain: klub, pemain, kontrak, aturan kompetisi.
• match-engine: pertandingan, tanpa ketergantungan pada UI atau database.
• world-sim: kalender, AI klub, transfer, keuangan.
• persistence: skema, migrasi, save/load.
• cli-tools: balancing dan data generator.
• app-tauri: perintah dan event untuk UI.
• ui: aplikasi React.
Aturan arsitektur: UI tidak pernah membaca SQLite langsung. Pertandingan dikirim ke UI sebagai aliran event, sehingga viewer 2D dan instant result memakai engine yang sama.
Spesifikasi fitur
Ada 14 modul. Tanda (v1.x) atau (v2) berarti fitur ditunda dari rilis pertama.
1. Karier manajer
• Buat profil: nama, kebangsaan, usia, latar belakang pemain, lisensi kepelatihan.
• Atribut manajer: taktik, motivasi, pembinaan pemuda, negosiasi.
• Reputasi naik turun sesuai hasil dan trofi.
• Lowongan, lamaran, wawancara, tawaran klub lain, pengunduran diri, pemecatan.
• Status tanpa klub: tetap bisa memajukan waktu dan mencari pekerjaan.
2. Dunia, kompetisi, dan kalender
• Hierarki: konfederasi → negara → kompetisi → klub → tim utama, cadangan, U-18 → pemain dan staf.
• Liga, piala domestik, piala kontinental, super cup, play-off, pramusim dan laga uji coba.
• Aturan data-driven: promosi/degradasi, tie-breaker, kuota pemain asing, pendaftaran skuad, homegrown, jendela transfer.
• Penjadwalan ulang, bentrok jadwal, jeda internasional.
• Maju per hari atau lompat ke pertandingan; berhenti otomatis untuk hal penting.
• Pilihan liga: simulasi penuh, ringkas, atau hanya data.
3. Pemain dan perkembangan
• Atribut teknis, mental, fisik, dan kiper (skala 1–20).
• Atribut tersembunyi: konsistensi, big match, rentan cedera, ambisi, profesionalisme, loyalitas.
• Current Ability dan Potential Ability tidak ditampilkan sebagai angka.
• Posisi, kemahiran posisi, kaki dominan, traits.
• Kepribadian, kondisi, kebugaran, ketajaman, moral, form.
• Perkembangan berdasarkan usia, menit bermain, latihan, mentor; regresi, pensiun, regen.
4. Staf
• Asisten, pelatih, fisio, dokter, analis, scout, direktur olahraga, kepala akademi.
• Kontrak, gaji, rekrutmen, atribut yang memengaruhi kualitas kerja.
• Delegasi: latihan, pramusim, perpanjangan kontrak, konferensi pers, tim muda.
• Saran dan laporan staf, dengan kemungkinan salah menilai.
5. Taktik dan set piece
• Instruksi terpisah saat menguasai bola, tanpa bola, dan transisi; peran pemain bisa berbeda di tiap fase (pendekatan yang juga dipakai FM26).
• Formasi bebas, role dan duty, instruksi individu dan penjagaan khusus lawan.
• Mentalitas, tempo, lebar, pressing, garis pertahanan, build-up.
• Familiaritas taktik naik lewat latihan dan pertandingan.
• Beberapa slot taktik, preset, kapten, penendang.
• Set piece creator: corner, free kick, penalti, lemparan; menyerang dan bertahan.
6. Match engine dan hari pertandingan
• Simulasi 22 pemain dan bola: posisi, keputusan, stamina, moral, cuaca, lapangan, wasit.
• Offside, pelanggaran, kartu, cedera, VAR, injury time, perpanjangan waktu, adu penalti.
• Tampilan 2D: highlight kunci, diperpanjang, penuh, komentar teks, instant result.
• Ubah taktik saat laga, pergantian sesuai aturan kompetisi, teriakan dari touchline.
• Pra-laga: analisis lawan dan susunan pemain. Pasca-laga: rating dan laporan.
• Analitik: xG, xGA, PPDA, heatmap, pass map, shot map.
7. Latihan
• Jadwal mingguan berisi blok fisik, taktik, teknik, set piece, pemulihan.
• Fokus individu, latihan posisi dan trait baru, mentoring.
• Beban kerja, kejenuhan, kamp pramusim.
8. Medis dan disiplin
• Jenis cedera, lama pemulihan, risiko kambuh, opsi operasi atau terapi, laporan fisio.
• Akumulasi kartu dan suspensi per kompetisi.
• Pelanggaran disiplin, peringatan, denda.
9. Scouting dan rekrutmen
• Penugasan per wilayah, usia, peran; pengetahuan negara bertambah.
• Laporan berupa rentang bintang yang makin akurat seiring pengamatan.
• Pencarian dan filter, shortlist, perbandingan pemain, kontrak hampir habis.
• Rapat rekrutmen dan rekomendasi staf.
10. Transfer dan kontrak
• Status: dijual, dipinjamkan, tidak dijual.
• Beli, jual, pinjam (opsi atau wajib beli, pembagian gaji), bebas transfer, tukar pemain.
• Release clause, sell-on, cicilan, bonus performa, buy-back.
• Negosiasi agen: status skuad, gaji, bonus, fee agen, loyalty bonus.
• Izin kerja, batas pendaftaran, deadline day, rumor.
11. Keuangan dan infrastruktur
• Anggaran transfer dan gaji, arus kas bulanan, utang.
• Tiket, hak siar, hadiah kompetisi, sponsor, merchandise.
• Proyek stadion, fasilitas latihan, akademi.
• Aturan FFP/PSR dan sanksinya; krisis keuangan dan pergantian pemilik (v1.x).
12. Akademi
• Youth intake tahunan; kualitasnya dipengaruhi fasilitas, rekrutmen, dan kepala akademi.
• Promosi ke tim utama, tutor, jalur pinjaman, klub afiliasi.
13. Ruang ganti, media, dan board
• Hierarki pemain, kelompok sosial, atmosfer, konflik.
• Janji (menit bermain, posisi, target) yang dilacak dan berakibat bila diingkari.
• Team talk, obrolan individu, rapat tim.
• Visi klub, confidence meter, permintaan ke board.
• Suporter, konferensi pers, berita.
14. Sistem, antarmuka, dan modding
• Inbox dengan prioritas, pencarian global, halaman statistik, tutorial, glosarium.
• Sejarah klub, rekor, penghargaan, hall of fame (v1.x).
• Atomic save, rolling autosave, kompresi, migrasi versi, impor/ekspor save.
• Editor sebelum dan saat bermain; save hasil edit ditandai “Edited”.
• Paket data komunitas berupa file JSON atau CSV.
• Bahasa Indonesia dan Inggris, ukuran teks, mode buta warna, audio (v1.x).
• Tim nasional dan sepak bola wanita (v2).
Persyaratan non-fungsional
Angka di bawah adalah usulan target awal, dikalibrasi ulang setelah ada prototipe.
Aspek	Target
Perangkat acuan	Ponsel Android RAM 4 GB; PC RAM 8 GB
Instant result 1 laga	< 0,5 detik di ponsel
Maju 1 hari (5 liga aktif)	< 3 detik di ponsel, < 1 detik di PC
Respons UI	< 100 ms; simulasi berjalan di thread terpisah
Save dan load	< 5 detik untuk karier 10 musim
Ukuran APK	< 150 MB
Keandalan	Save tidak rusak saat aplikasi ditutup paksa
Offline	100% bisa dimainkan tanpa internet
Determinisme: seed, versi engine, dan urutan input yang sama harus memberi hasil yang sama. Hasil bilangan pecahan bisa berbeda antara PC dan ARM, jadi uji lintas perangkat sejak awal dan pakai fixed-point bila perlu.
Keseimbangan engine: jalankan ribuan pertandingan otomatis, lalu periksa rata-rata gol, tembakan, kartu, cedera, dan persentase menang tuan rumah terhadap rentang sepak bola nyata.
Roadmap dan risiko
Build Android diuji sejak Milestone 0, agar masalah ponsel tidak baru ketahuan di akhir.
Milestone	Isi	Selesai bila
0. Fondasi	Skema SQLite, data generator, kalender, save/load, build .exe dan .apk kosong	Satu musim jadwal berjalan di PC dan ponsel
1. Match engine	Engine tanpa UI, CLI balancing	Statistik 10.000 laga masuk rentang target
2. Vertical slice	Skuad, taktik dasar, inbox, pitch 2D, layout adaptif	Satu liga bisa dimainkan satu musim
3. Loop manajemen	Transfer, kontrak, keuangan, scouting, AI klub, moral	10 musim otomatis tanpa klub bangkrut massal atau skuad kosong
4. Kedalaman	Latihan, medis, akademi, media, karier manajer, editor	Semua fitur wajib v1 berfungsi
5. Rilis	Tutorial, optimasi, uji ponsel, installer, tanda tangan APK	Beta tanpa bug perusak save
Risiko utama
Risiko	Mitigasi
Ruang lingkup terlalu besar	Kunci MVP: 1 negara, 2 divisi, 1 piala
Match engine terasa tidak realistis	Bangun lebih dulu, ukur dengan data, sediakan replay dari seed
Tampilan data padat sulit dipakai di ponsel	Rancang layar ponsel dan desktop bersamaan
Masalah hak nama, logo, dan wajah	Data resmi bawaan sepenuhnya fiktif
Keputusan yang masih terbuka
[ ] Judul game.
[ ] Negara dan liga fiktif untuk MVP.
[ ] Model bisnis: gratis, sekali bayar, atau donasi.
[ ] Distribusi: itch.io, Steam, Google Play, atau unduhan langsung.