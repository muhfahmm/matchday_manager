Untuk game football manager yang ingin terasa matang, taktis, dan tidak berbau AI slop (yang biasanya identik dengan dark slate ungu-biru neon, glassmorphism berlebihan, gradient pastel generic, kartu rounded 24px seragam, dan ikon line-art tipis yang sama semua), kuncinya adalah mengambil arah visual dari dokumen olahraga, broadcast, dan editorial nyata—bukan template SaaS AI.

1. Arah Palet Warna (Pilih 1 Kepribadian, Jangan Campur Semua)

Gunakan rasio 70 / 20 / 10: permukaan kerja dominan, struktur/tabel/navigasi, lalu aksen status (yang maknanya harus konsisten di seluruh game).

Opsi A: Tactical Pitch & Broadcast (Paling Aman & Otentik)
Surface / Canvas: #0F1412 (hijau-arang gelap, bukan biru-ungu) & #171E1B
Elevated Panel / Row Alt: #1F2824
Hairline Border: #2D3A34 (1px tegas, tanpa glow)
Text Primary / Secondary: #EDF2EE / #9AA8A0
Accent Utama (Aksi/Fokus): #10B981 atau #34D399 (dipakai hemat untuk active tab / in-possession)
Semantic Status: Hijau fit (#22C55E), Amber doubt/fatigue (#EAB308), Merah injured/banned (#EF4444), Scout/Loan (#38BDF8)
Opsi B: Broadsheet & Scouting Ledger (Sangat Anti-AI Slop, Khas Analytics)
Surface / Canvas: #F4F1EA (warm newsprint, nyaman di outdoor untuk .apk) & #EBE6DC
Elevated Panel: #FAF8F4
Hairline Border: #C8C1B4
Text Primary / Secondary: #181A18 / #575C56
Accent Utama: #14532D (forest ink) + secondary stamp #B45309 (ochre untuk transfer deadline / warning)
Opsi C: Club Identity Skinning (Wajib untuk Replayability)
UI Chrome tetap netral (Opsi A atau B) agar keterbacaan tabel tidak rusak.
Club Accent hanya masuk di header klub, crest strip, progress bar ekspektasi board, dan kit mini—bukan mewarnai seluruh background halaman.
2. Cara Menghapus "Rasa AI Slop" di UI/UX
Matikan Effect Kosmetik: Hapus backdrop-blur berlapis, drop shadow besar, gradient mesh ungu-cyan, dan floating card yang melayang tanpa batas.
Tipografi Berbasis Angka (Tabular Figures):
Gunakan font-variant-numeric: tabular-nums di rating, gaji, xG, menit, dan umur agar kolom tidak goyang saat tick berjalan.
Pasangkan sans tajam (untuk label/navigasi) dengan monospace (untuk kode taktik, seed, ID, timestamp, ledger keuangan).
Kepadatan Informasi yang Jujur (FM > Mobile Card):
Jangan menyembunyikan 1 data di balik 1 card raksasa. Gunakan tabel padat, row height ringkas, sticky header, dan zebra/hairline yang konsisten.
Hindari badge pil warna-warni di tiap sel; pakai titik kecil, bar mikro, atau text weight saja.
Domain-Specific Visuals (Bukan Ikon Generik):
Ganti ikon sparkle/bintang generik dengan pitch mini SVG, jersey swatch, kartu kuning/merah, sparkline bentuk 5 laga terakhir, dan radar / percentile bar yang tajam.
Micro-Texture yang Punya Fungsi:
Noise sangat halus (2–4%) hanya di matchday header atau newspaper archive, bukan di seluruh viewport.
Garis batas putus-putus untuk zona offside/batas playoff/relegation di klasemen.
3. Adaptasi UX .exe (Desktop) vs .apk (Mobile)
.exe (Dense Workspace): Left rail 3-level, split view (daftar pemain di kiri, inspector taktik/kontrak di kanan), keyboard shortcut (Space advance, 1–5 tabs), hover attribute breakdown.
.apk (Action & Triage): Bottom bar 4–5 menu utama, swipe antar match di inbox, tap-to-pin kolom penting di tabel (Nama + OVR/Form), bottom sheet untuk pergantian pemain saat live match.
Konsistensi Kontrak Visual: Color coding atribut (misal 1–5 abu, 6–10 muted teal, 11–15 amber, 16–20 emerald/gold) harus identik di kedua platform agar muscle memory tidak patah.