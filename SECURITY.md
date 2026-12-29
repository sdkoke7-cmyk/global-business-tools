# SECURITY — Global Business Tools (Protokol Permanen)

Prinsip: least privilege, defense in depth, secure development, regular review.
Tidak ada keamanan 100%; tujuan meminimalkan risiko, deteksi cepat, pemulihan siap.
JANGAN pernah meminta/menyimpan password, OTP, recovery codes, private key pemilik.
Login/verifikasi akun hanya oleh pemilik di halaman resmi.

## Arsitektur aman saat ini
- Situs statis HTML/CSS/JS, tanpa backend/database/login/admin/API berbayar → permukaan serangan kecil.
- Satu-satunya script pihak ketiga: Cloudflare Web Analytics (static.cloudflareinsights.com).
- Tanpa dependency runtime; input kalkulator divalidasi di browser, output textContent (tanpa innerHTML/eval).
- Security headers via `_headers`: CSP, nosniff, Referrer-Policy, X-Frame-Options/frame-ancestors,
  Permissions-Policy, COOP. Catatan: CSP script-src masih 'unsafe-inline' untuk pesan i18n inline;
  target perbaikan: eksternalisasi pesan ke file JS lalu hapus 'unsafe-inline'.
- File internal (LAPORAN.md, README.md, SECURITY.md, products/, tests/, scripts/, i18n/)
  TIDAK ikut zip deploy publik.

## Checklist pemilik (ACTION REQUIRED — hanya pemilik bisa)
- [ ] GitHub: aktifkan 2FA/passkey, simpan recovery codes offline, cek sesi/perangkat,
      collaborator & GitHub Apps (akses minimum, hanya repo ini), secret scanning + push protection,
      branch protection main (require PR/review bila memungkinkan tanpa mengunci diri).
- [ ] Cloudflare: aktifkan MFA/passkey, cek sesi/API tokens (hapus yang tidak dikenal,
      token minimum, jangan pakai Global API Key rutin), notifikasi login.
- [ ] Google (Search Console/email): verifikasi 2 langkah/passkey, recovery email/nomor milik sendiri,
      cek perangkat & aktivitas keamanan.
- [ ] Password unik kuat tiap akun (password manager), jangan dipakai ulang.
- [ ] Nanti AdSense/affiliate/pembayaran: daftar atas nama sendiri, MFA, jangan klik tautan
      "verifikasi/monetisasi cepat" dari email/chat (phishing).

## Monitoring berkala hemat token (bulanan / saat deploy)
1. Cek commit & deployment terakhir dikenal (GitHub + Cloudflare Pages).
2. Scan secret di source, cek script eksternal baru, cek header publik.
3. Cek Search Console (masalah keamanan/manual action) & Analytics (lonjakan aneh).
4. Backup baru setelah perubahan besar; uji zip terbuka.

## Backup & pemulihan website
- Backup: `~/workspace/backups/global-business-tools-YYYY-MM-DD.zip` (source+konfigurasi, tanpa credential)
  + riwayat GitHub + zip deploy.
- Pulihkan: unzip backup → jalankan tests → buat zip deploy (tanpa file internal) →
  upload ke Cloudflare Pages project yang sama → verifikasi homepage/kalkulator/file verifikasi Google.
- Cloudflare Pages juga menyimpan deployment sebelumnya untuk rollback cepat.

## Jika ada serangan / indikasi pengambilalihan
1. Identifikasi ancaman & aset terdampak; hentikan deployment mencurigakan; jangan hapus bukti.
2. Beri tahu pemilik segera; pemilik amankan akun (ganti password, cabut sesi/token asing, cek MFA)
   lewat halaman resmi.
3. Cabut token terkompromi via prosedur resmi; periksa collaborator/Apps/API tokens.
4. Pulihkan website dari backup bersih; periksa script/redirect asing.
5. Verifikasi sebelum klaim pulih; buat laporan insiden + pencegahan.

## Aturan perubahan
- Periksa diff sebelum deploy; deployment hanya dari source sah.
- Jangan upload secret ke GitHub; jangan ubah email pemulihan/MFA/kepemilikan tanpa pemilik.
- Jangan private-kan/hapus repo, hapus backup, atau beli layanan keamanan tanpa persetujuan pemilik.
