# PRD: Statistik Pemain per Musim

## Tujuan

Pastikan statistik pemain skuad klub yang dikelola user tercatat dan tampil untuk
setiap musim serta kompetisi. Statistik tidak boleh hanya muncul di Season 1,
sementara pemain klub lain memiliki statistik lengkap.

Dokumen ini adalah mandat implementasi untuk Claude: analisis singkat untuk
menemukan titik putus, lalu ubah kode, tes, dan verifikasi hasilnya. Jangan
berhenti setelah membuat diagnosis atau rekomendasi. Jangan menganggap perubahan
bobot gol atau perubahan tampilan sebagai perbaikan sebelum jalur record benar.

## Bukti bug

- Pada gambar Career Hub Chelsea, tanggal **30 Juni 2028**, kalender menunjukkan
  **2027/28 · Week 53**. Filter statistik adalah **This Season (All Comps)**,
  tetapi seluruh pemain user memiliki 0 penampilan, menit, gol, dan assist.
- Pesan tabel menyatakan belum ada match performance untuk filter tersebut.
- Profil pemain yang sama menunjukkan Season 1 memiliki 36 penampilan dan
  statistik non-zero, tetapi Season 2 tetap 0.
- Pada tampilan pemain non-user yang dibagikan sebelumnya, statistik lintas
  musim terisi. Jadi jangan menyimpulkan bahwa semua data statistik gagal dimuat.

**Implikasi:** masalah Season 2 bukan sekadar algoritma pemilihan pencetak gol.
Tabel menampilkan pesan kosong karena tidak ada record yang cocok dengan filter
tim dan musim, atau record tersimpan dengan identitas yang tidak cocok.

## User story

Sebagai manajer klub, saya ingin melihat penampilan, menit, gol, assist, dan
rating pemain saya untuk musim yang sedang berjalan maupun musim lampau, baik
pertandingan dimainkan langsung maupun disimulasikan/dilewati.

## File dan alur terkait

| File | Peran yang perlu diperiksa |
| --- | --- |
| [`CareerHubScreen.tsx`](../ui/src/menus/4career-hub/CareerHubScreen.tsx) | Menyimpan hasil pertandingan langsung; menyimulasikan fixture yang dilewati; memiliki backfill statistik pemain dan transisi musim. |
| [`StartingMatch.tsx`](../ui/src/menus/match_menu/starting_match/StartingMatch.tsx) | Menghasilkan `playerStats` dari tallies match engine untuk pertandingan langsung. |
| [`fixturesData.ts`](../ui/src/menus/4career-hub/office/fixtures/fixturesData.ts) | Menyimpan hasil fixture, membangun status/score fixture, dan menghapus cache hasil saat transisi musim. ID liga saat ini berbentuk `fix-lg-${idx + 1}` tanpa tahun musim. |
| [`playerStatsLogic.ts`](../ui/src/menus/4career-hub/office/player_stats/playerStatsLogic.ts) | Membentuk record, melakukan upsert/merge, memvalidasi record, serta mengagregasi statistik dengan `teamId`, `seasonYear`, dan `playerId`. |
| [`StatisticsTable.tsx`](../ui/src/menus/4career-hub/squad/squad_hub/menu/StatisticsTable.tsx) | Memfilter record berdasarkan `record.teamId === clubId`, lalu musim dan kompetisi. Menampilkan pesan kosong jika hasil filter tidak memiliki record. |
| [`PlayerProfileScreen.tsx`](../ui/src/menus/4career-hub/squad/squad_hub/menu/PlayerProfileScreen.tsx) | Meminta statistik karier pemain dengan filter `clubId` dan rentang musim karier. |
| [`PlayerSearchDetailView.tsx`](../ui/src/menus/4career-hub/transfers/player_search/PlayerSearchDetailView.tsx) | Tampilan pembanding yang mengagregasi statistik pemain tanpa filter klub. |
| [`playerStats.test.ts`](../ui/tests/career/playerStats.test.ts) | Tes logika agregasi dan estimasi saat ini; belum membuktikan seluruh alur fixture Season 2 pada Career Hub. |

### Alur saat ini yang harus diverifikasi

1. Pertandingan langsung mengembalikan `playerStats` dari `StartingMatch.tsx`.
   `CareerHubScreen.tsx` menyimpannya dengan `teamId`, `seasonYear`, dan
   `fixtureId`.
2. Fixture yang dilewati dibuat melalui `simulateSkippedMatch` dan
   `recordFixtureResult`. Pembuatan statistik pemain user tidak terjadi di
   jalur tersebut secara langsung; statistik bergantung pada backfill di
   `CareerHubScreen.tsx`.
3. Backfill hanya dapat membuat record bila fixture terlihat `played`, memiliki
   score yang dapat diparse, roster pemain tersedia, dan effect selesai menulis.
4. Tampilan skuad kemudian membuang semua record yang `teamId`-nya tidak sama
   persis dengan `clubId`, lalu membuang semua record yang `seasonYear`-nya
   tidak sama dengan musim saat ini.
5. Cache hasil fixture berada di `sessionStorage` dan dibersihkan ketika
   `resetCareerMatchData()` dipanggil saat transisi musim. Statistik pemain
   tersimpan terpisah di `localStorage`.

## Rencana eksekusi implementasi

Claude harus mengikuti urutan ini dan mengubah source code pada giliran yang
sama:

### 1. Pastikan titik putus dengan bukti

- Gunakan alur kode dan tes untuk menelusuri satu fixture user dari hasil
  pertandingan sampai angka tampil di Squad Hub.
- Catat nilai `currentDate`, `getSeasonStartYear(currentDate)`,
  `careerTeam.id`/`clubId`, jumlah fixture played dengan score valid, dan jumlah
  record tersimpan menurut `teamId`, `seasonYear`, `source`, serta kompetisi.
- Periksa kecocokan `fixtureId` dan `playerId` antara roster, record, dan filter
  tampilan.
- Jika save pengguna tidak tersedia di lingkungan Claude, buat repro integrasi
  deterministik yang mensimulasikan kondisi **30 Juni 2028 / Season 2027**.
- Setelah bukti menunjukkan titik putus, langsung perbaiki. Jangan menunggu
  akses save pengguna sebagai alasan untuk berhenti.

### 2. Buat satu jalur pencatatan untuk tim user

- Pertandingan langsung: simpan player lines asli dari match engine.
- Quick-sim, fixture overdue, dan auto-skip: setelah score dihasilkan, bentuk
  dan simpan player lines estimasi untuk skuad user dari roster dan score
  fixture tersebut.
- Pencatatan tim user harus selesai sinkron sebelum melakukan lookup async
  roster klub lain. Backfill async boleh menjadi recovery tambahan, bukan satu
  satunya jalur penyimpanan.
- Bila hasil aktual tersedia, hasil aktual menang atas estimasi.

### 3. Amankan identitas record dan data lintas musim

- Jadikan kunci record konsisten dan idempoten berdasarkan save, klub, musim,
  kompetisi, dan fixture. Pastikan fixture IDs yang sekarang berbentuk
  `fix-lg-N` tidak mencampur hasil antar musim.
- Gunakan `getSeasonStartYear(date)` untuk seluruh jalur. Contoh wajib:
  `2028-06-30` menghasilkan `seasonYear = 2027`.
- Cocokkan `teamId` yang ditulis dengan `clubId` yang digunakan tabel dan profil.
- Bila mengubah fixture ID, migrasikan/dukung record lama agar statistik Season
  1 tidak hilang.
- Jalankan backfill Season 2 sebelum `resetCareerMatchData()` menghapus hasil
  fixture. Verifikasi coverage: semua fixture user yang dimainkan harus punya
  record pemain atau menghasilkan error yang terlihat.

### 4. Perbaiki observabilitas kondisi kosong

- Jangan tampilkan data roster bernilai nol seolah statistik berhasil dihitung
  ketika fixture musim itu telah dimainkan tetapi record tidak ditemukan.
- Pertahankan nol untuk pemain yang memang tidak tampil dan untuk musim yang
  belum memainkan pertandingan.
- Tampilkan/log error yang dapat ditindaklanjuti saat penyimpanan, parsing,
  pemetaan ID, atau recovery gagal.
- Jangan membuat statistik historis palsu bila skor sumber sudah tidak tersedia.

### 5. Tambahkan tes, lalu verifikasi implementasi

- Tambahkan tes integrasi untuk pertandingan langsung, quick-sim, auto-skip,
  backfill, dan transisi musim. Tes harus memeriksa hasil setelah record dibaca
  kembali dengan filter klub/musim yang sama seperti UI.
- Tambahkan kasus regresi untuk **30 Juni 2028 / Season 2027**, dengan fixture
  user yang dimainkan dan pemain yang memiliki menit bermain.
- Pastikan backfill berulang tidak menggandakan penampilan dan tidak menimpa
  record `match_engine`.
- Jalankan tes terarah, build UI, dan `git diff --check`. Perbaiki kegagalan
  sebelum melaporkan selesai.

## Persyaratan fungsional

1. **Satu sumber kebenaran untuk musim.** Tanggal 30 Juni 2028 harus masuk
   Season 2027/28 (`seasonYear = 2027`), baik untuk hasil langsung, quick-sim,
   backfill, maupun tampilan.
2. **Semua jalur pertandingan tercakup.** Catat statistik untuk pertandingan
   langsung, quick-sim/skip, fixture overdue, dan simulasi end-of-season.
3. **Persistensi idempoten.** Satu record per save, tim, musim, kompetisi, dan
   fixture. Pemrosesan ulang tidak boleh menggandakan penampilan.
4. **Identitas konsisten.** Record yang dibuat harus menggunakan ID klub dan
   ID pemain yang sama dengan filter tampilan. Periksa collision karena
   `fix-lg-N` saat ini tidak membawa `seasonYear`; tambahkan identitas musim
   dengan aman bila diperlukan dan sesuaikan seluruh pembaca/penulis hasil
   fixture.
5. **Persist sebelum hasil pertandingan dibersihkan.** Pastikan backfill
   selesai dan terverifikasi sebelum transisi musim menghapus cache hasil.
   Jangan bergantung pada effect yang mungkin dibatalkan oleh rerender atau
   perubahan musim.
6. **Prioritas sumber data.** Record aktual `match_engine` tidak boleh ditimpa
   estimasi. Estimasi hanya digunakan jika record aktual memang tidak tersedia.
7. **Agregasi.** Appearance dihitung untuk pemain yang memiliki menit bermain;
   menit, gol, assist, dan rating dijumlahkan dari record unik pada musim dan
   klub yang diminta.
8. **Tanpa statistik palsu.** Jangan mengarang statistik historis saat score
   atau player line tidak tersedia. Jika data lama tidak dapat dipulihkan,
   nyatakan data hilang dan jangan menyamarkannya sebagai statistik resmi.
9. **Kondisi tanpa pertandingan.** Musim baru yang belum memiliki pertandingan
   boleh bernilai 0. Musim yang fixture-nya sudah dimainkan tidak boleh dianggap
   normal 0 hanya karena record gagal disimpan.

## Kriteria penerimaan

- Pada kondisi screenshot **30 Juni 2028, 2027/28 Week 53**, jika Chelsea telah
  menyelesaikan 36 pertandingan liga, tabel skuad untuk
  **This Season (All Comps)** memiliki record Season 2 dan angka penampilan
  pemain yang dimainkan lebih besar dari 0.
- Profil Cole Palmer menampilkan Season 2 dari record klub dan musim yang sama;
  bukan hanya Season 1.
- Untuk pertandingan langsung, statistik yang tersimpan cocok dengan tally
  match engine dan tidak berubah setelah backfill.
- Untuk quick-sim/fixture overdue, score dan roster menghasilkan record pemain
  user sebelum hasil fixture di-reset.
- Mengulang backfill menghasilkan jumlah record dan total yang sama.
- Season 1 tetap tidak berubah; pemain klub lain tidak kehilangan statistik.
- Saat tanggal masuk musim baru tanpa pertandingan, baris musim baru boleh 0.
- Tidak ada error storage atau parse yang ditelan diam-diam.

## Rencana tes

1. **Unit:** pemetaan tanggal ke `seasonYear`, pembentukan identity key fixture,
   merge actual-vs-estimate, deduplikasi, dan agregasi berdasarkan klub/musim.
2. **Integrasi pertandingan langsung:** hasil mengandung scorer/assist, record
   tersimpan dengan `teamId` dan `seasonYear` yang benar, lalu muncul di tabel
   skuad dan profil.
3. **Integrasi quick-sim:** simulasikan satu fixture yang belum dimainkan;
   pastikan record skuad user terbentuk dari score dan tidak menunggu lookup
   klub lain.
4. **Integrasi musim penuh:** proses semua fixture Season 2 sampai 30 Juni,
   jalankan backfill dan transisi, lalu pastikan Season 2 tetap tersedia setelah
   `resetCareerMatchData()`.
5. **Regression UI:** buktikan bahwa pesan kosong hanya muncul ketika memang
   belum ada record yang cocok, bukan ketika fixture sudah dimainkan tetapi
   pencatatannya gagal.

## Instruksi untuk Claude

> **Kerjakan perbaikannya sekarang; jangan hanya memberi analisis atau rencana.**
> Kamu boleh mengubah source code dan tes yang diperlukan. Ikuti bagian Rencana
> eksekusi implementasi di atas: temukan titik putus antara hasil fixture,
> player match record, dan filter UI; perbaiki pencatatan pertandingan langsung
> serta quick-sim/auto-skip; pastikan `teamId`, `seasonYear`, `fixtureId`, dan
> `playerId` konsisten; simpan sebelum reset musim; dan tambahkan tes integrasi
> yang membuktikan kasus Season 2 pada 30 Juni 2028 tidak lagi kosong. Jangan
> berhenti setelah membuat logging atau melihat angka di UI. Jalankan tes,
> build, dan pemeriksaan diff; iterasikan sampai lulus. Jangan menurunkan filter,
> mengubah angka nol menjadi angka buatan, atau mengarang statistik historis
> tanpa score sumber. Pada laporan akhir, sebutkan root cause yang terbukti,
> file yang diubah, hasil verifikasi, dan batas pemulihan save lama.
