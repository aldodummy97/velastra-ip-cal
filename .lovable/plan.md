
# Menyesuaikan Tampilan dengan Tema Velastra (Navy + Gold)

## Ringkasan
Mengadopsi palet warna dari project Velastra yang menggunakan kombinasi **Navy (biru tua)** dan **Gold (emas)** untuk tampilan yang lebih premium dan konsisten dengan branding Velastra.

## Perubahan Warna

Warna utama dari Velastra:
- **Primary**: Navy (220 60% 20%) -- biru tua gelap
- **Accent**: Gold (42 70% 55%) -- emas
- **Secondary**: Gold light (42 50% 88%) -- emas muda
- **Background**: Cream-ish (210 20% 98%)
- **Sidebar**: Navy gelap dengan aksen gold

## File yang Diubah

### 1. `src/index.css`
- Update semua CSS variable `:root` agar sesuai dengan palet Velastra (navy, gold, cream)
- Update sidebar variables ke navy gelap + gold
- Tambah custom variables: `--navy`, `--navy-light`, `--navy-dark`, `--gold`, `--gold-light`, `--gold-dark`, `--cream`
- Tambah font Playfair Display untuk heading
- Tambah utility class: `.text-gradient-gold`, `.bg-navy-gradient`, `.font-display`
- Tetap pertahankan variabel IPS color (hijau, biru, kuning, merah) karena itu untuk fitur kalkulator

### 2. `tailwind.config.ts`
- Tambah warna `navy`, `gold`, `cream` di extend colors
- Tambah font `display: ["Playfair Display", "serif"]`
- Tambah animasi tambahan dari Velastra: `float`, `shimmer`, `fade-up`, `fade-in`, `scale-in`, `slide-up`

### 3. `src/pages/Index.tsx` dan `src/pages/AdminLogin.tsx`
- Sesuaikan tampilan agar memanfaatkan warna navy + gold baru (jika ada hardcoded colors)

## Yang Tidak Berubah
- Warna IPS (Hijau, Biru, Kuning, Merah) tetap dipertahankan untuk fitur kalkulator
- Semua komponen UI shadcn/ui tetap berfungsi karena menggunakan CSS variables
- Dark mode variables akan di-skip karena Velastra tidak punya dark mode (bisa ditambah nanti)

## Hasil Akhir
Tampilan keseluruhan berubah dari tema biru standar menjadi tema **Navy + Gold** yang premium dan konsisten dengan branding Velastra.
