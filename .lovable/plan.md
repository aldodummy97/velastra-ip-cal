

## Plan: Mode Custom — Kalkulator IPS untuk Semua Mahasiswa

### Tujuan
Menambah mode "Custom" di mana mahasiswa dari **luar Velastra** bisa input mata kuliah dan SKS sendiri secara bebas, tanpa harus pilih semester/kelas dari database. Ini membuat kalkulator bisa dipakai **semua mahasiswa universitas manapun**.

### Perubahan di `src/pages/Index.tsx`

**1. Tambah toggle mode di Step 1 (Data Mahasiswa)**
- Dua tab/toggle: **"Velastra"** (default, pakai semester & kelas dari DB) dan **"Custom"** (input sendiri)
- Kalau pilih Custom: field Semester & Kelas disembunyikan, diganti info text "Tambah mata kuliah sendiri di bawah"

**2. Banner pengumuman**
- Di atas Step 2, tampilkan banner info: "🎓 Bukan mahasiswa Velastra? Gunakan mode Custom untuk input mata kuliah dan SKS sendiri!"
- Banner hanya muncul saat mode Velastra aktif, sebagai awareness

**3. Mode Custom di Step 2 (Input Nilai)**
- Saat mode Custom aktif:
  - Tampilkan form inline: input **Nama Mata Kuliah** + input **SKS** (1-6) + tombol **Tambah**
  - Mata kuliah custom tampil di tabel sama, dengan badge "Custom" dan tombol hapus (trash icon)
  - Disimpan di localStorage (`v_custom_mk`) — tidak perlu pilih kelas
  - Nilai juga disimpan di localStorage seperti biasa

**4. Kalkulasi IPS**
- `allCourses = mode === "velastra" ? courses : customCourses`
- `filledCount`, `totalSks`, dan `ips` dihitung dari `allCourses`

**5. Simpan Warna**
- Mode Custom: tombol "Simpan Warna" di-disable atau disembunyikan (karena tidak ada class_id/semester_id untuk disimpan ke DB)
- Atau tampilkan pesan: "Simpan warna hanya tersedia untuk mahasiswa Velastra"

### File yang diubah
- `src/pages/Index.tsx` — satu-satunya file yang perlu diubah

### Yang TIDAK berubah
- Database — tidak ada migrasi
- Mode Velastra tetap berfungsi persis seperti sekarang
- Privasi: tetap tidak menyimpan nilai/IPS ke database

