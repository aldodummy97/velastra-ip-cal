
## Masalah: Dashboard Blank Setelah Lama Ditinggal

### Penyebab
Saat halaman di-refresh setelah lama ditinggal, ada **race condition**:
1. `onAuthStateChange` bisa terpanggil sebelum session selesai di-restore dari storage
2. Pada baris `if (!user) return null;` -- dashboard menampilkan **kosong total** selama proses pengecekan auth
3. Jika token sudah expired dan refresh gagal, user hanya melihat layar blank tanpa penjelasan

### Solusi: Buat `useAuthReady` Hook

Membuat hook khusus yang memastikan auth state sudah stabil sebelum render apapun, plus menampilkan loading state yang jelas.

### Langkah Implementasi

**1. Buat file `src/hooks/useAuthReady.ts`**
- Hook yang mengelola 3 state: `isReady` (boolean), `user` (User | null), dan loading
- Panggil `getSession()` terlebih dahulu untuk restore session dari storage
- Setup `onAuthStateChange` untuk perubahan selanjutnya
- `isReady` baru `true` setelah `getSession()` selesai

**2. Update `src/pages/AdminDashboard.tsx`**
- Ganti logic auth manual dengan `useAuthReady()` hook
- Tampilkan loading spinner/skeleton saat `!isReady` (bukan blank)
- Redirect ke `/admin` jika `isReady && !user`
- Pindahkan admin role check ke dalam hook atau setelah user ready
- Hapus duplikasi pengecekan `getSession` dan `onAuthStateChange` yang saling bentrok

**3. Update `src/components/admin/StudentMonitor.tsx`**
- Pastikan query data hanya jalan saat user sudah ready (tidak fetch saat auth belum stabil)

### Detail Teknis

```text
Alur Sebelum (bermasalah):
onAuthStateChange fires --> async checkAdmin --> getSession fires --> async checkAdmin
(dua proses paralel yang bisa saling override)

Alur Sesudah (diperbaiki):
getSession() selesai --> isReady = true --> render dashboard
onAuthStateChange --> update user state (untuk sign-out, token refresh)
```

Perubahan ini memastikan:
- Tidak ada layar blank -- selalu ada loading indicator
- Session di-restore dengan benar sebelum query data
- Token refresh tidak memicu redirect yang tidak perlu
- User yang session-nya benar-benar expired akan di-redirect ke login dengan pesan yang jelas
