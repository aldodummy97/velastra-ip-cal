import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Save, GraduationCap, RotateCcw, ChevronDown, BookOpen } from "lucide-react";
import { toast } from "sonner";
import {
  getColorLabel,
  getGradePoint,
  ColorLabel,
} from "@/lib/ips-calculator";

interface Semester { id: string; name: string; academic_year: string; }
interface ClassItem { id: string; name: string; semester_id: string; }
interface Course { id: string; name: string; sks: number; class_id: string; }

const STATUS_CONFIG: Record<ColorLabel, { bg: string; text: string; icon: string; glow: string }> = {
  Hijau: { bg: "bg-emerald-600", text: "WAJIB AJARI TEMANNYA", icon: "🚀", glow: "shadow-emerald-500/30" },
  Biru: { bg: "bg-blue-600", text: "PERTAHANKAN (CUMLAUDE)", icon: "✨", glow: "shadow-blue-500/30" },
  Kuning: { bg: "bg-amber-500", text: "TINGKATKAN SEMANGAT BELAJAR", icon: "📝", glow: "shadow-amber-500/30" },
  Merah: { bg: "bg-rose-600", text: "BELAJAR LEBIH GIAT!", icon: "⚡", glow: "shadow-rose-500/30" },
};

const Index = () => {
  const [nama, setNama] = useState(() => localStorage.getItem("v_nama") || "");
  const [nim, setNim] = useState(() => localStorage.getItem("v_nim") || "");
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedSemester, setSelectedSemester] = useState(() => localStorage.getItem("v_sem") || "");
  const [selectedClass, setSelectedClass] = useState(() => localStorage.getItem("v_cls") || "");
  const [nilaiMap, setNilaiMap] = useState<Record<string, string>>(() => JSON.parse(localStorage.getItem("v_nilai") || "{}"));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    localStorage.setItem("v_nama", nama);
    localStorage.setItem("v_nim", nim);
    localStorage.setItem("v_sem", selectedSemester);
    localStorage.setItem("v_cls", selectedClass);
    localStorage.setItem("v_nilai", JSON.stringify(nilaiMap));
  }, [nama, nim, selectedSemester, selectedClass, nilaiMap]);

  useEffect(() => {
    supabase.from("semesters").select("*").eq("is_active", true).order("created_at").then(({ data }) => {
      if (data) setSemesters(data);
    });
  }, []);

  useEffect(() => {
    if (!selectedSemester) { setClasses([]); return; }
    supabase.from("classes").select("*").eq("semester_id", selectedSemester).order("name").then(({ data }) => {
      if (data) setClasses(data);
    });
  }, [selectedSemester]);

  useEffect(() => {
    if (!selectedClass) { setCourses([]); return; }
    supabase.from("courses").select("*").eq("class_id", selectedClass).order("created_at").then(({ data }) => {
      if (data) setCourses(data);
    });
  }, [selectedClass]);

  const { filledCount, totalSks } = useMemo(() => {
    let filled = 0, sks = 0;
    courses.forEach(c => {
      const v = nilaiMap[c.id];
      if (v !== undefined && v !== "") { filled++; sks += c.sks; }
    });
    return { filledCount: filled, totalSks: sks };
  }, [courses, nilaiMap]);

  const ips = useMemo(() => {
    if (courses.length === 0) return "0.00";
    let sumBobot = 0, sumSks = 0;
    courses.forEach(c => {
      const v = nilaiMap[c.id];
      if (v !== undefined && v !== "") {
        const num = parseFloat(v);
        if (!isNaN(num)) {
          const gp = getGradePoint(num);
          sumBobot += gp.point * c.sks;
          sumSks += c.sks;
        }
      }
    });
    return sumSks === 0 ? "0.00" : (sumBobot / sumSks).toFixed(2);
  }, [courses, nilaiMap]);

  const ipsNum = parseFloat(ips);
  const colorLabel = ipsNum > 0 ? getColorLabel(ipsNum) : "Merah";
  const status = STATUS_CONFIG[colorLabel];

  const handleSync = async () => {
    if (!nama.trim()) { toast.error("Nama wajib diisi!"); return; }
    if (!/^\d{10}$/.test(nim)) { toast.error("NIM harus 10 digit angka!"); return; }
    if (!selectedSemester || !selectedClass) { toast.error("Pilih semester dan kelas!"); return; }
    if (ipsNum === 0) { toast.error("Masukkan nilai terlebih dahulu!"); return; }

    setLoading(true);
    const { error } = await supabase.from("student_results").upsert(
      {
        nim: nim.trim(),
        name: nama.trim(),
        class_id: selectedClass,
        semester_id: selectedSemester,
        color_label: colorLabel,
      },
      { onConflict: "nim,semester_id" }
    );

    if (error) {
      toast.error("Gagal simpan ke server");
      console.error(error);
    } else {
      toast.success("Warna berhasil disimpan!");
    }
    setLoading(false);
  };

  const getGradeBadge = (val: string) => {
    if (!val || val === "") return { letter: "-", active: false };
    const num = parseFloat(val);
    if (isNaN(num)) return { letter: "-", active: false };
    return { letter: getGradePoint(num).letter, active: true };
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-black text-foreground tracking-tight leading-none">VELASTA IPS CAL</h1>
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Kalkulator Indeks Prestasi</p>
            </div>
          </div>
          <a href="/admin" className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest hover:text-foreground transition-colors px-3 py-1.5 rounded-lg hover:bg-secondary">
            Admin →
          </a>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Step 1: Profile Section */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <div className="flex items-center gap-2 mb-4">
            <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-black flex items-center justify-center">1</span>
            <span className="text-xs font-black text-foreground uppercase tracking-widest">Data Mahasiswa</span>
          </div>
          <div className="bg-card rounded-2xl p-6 shadow-sm border border-border">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Nama</label>
                <input
                  type="text"
                  className="w-full px-4 py-3 bg-secondary border border-border rounded-xl font-semibold text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all text-sm"
                  placeholder="Nama lengkap..."
                  value={nama}
                  onChange={e => setNama(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">NIM</label>
                <input
                  type="text"
                  className="w-full px-4 py-3 bg-secondary border border-border rounded-xl font-semibold text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all text-sm"
                  placeholder="10 digit NIM"
                  maxLength={10}
                  value={nim}
                  onChange={e => setNim(e.target.value.replace(/\D/g, ""))}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Semester</label>
                <div className="relative">
                  <select
                    className="w-full px-4 py-3 bg-secondary border border-border rounded-xl font-semibold text-foreground outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all appearance-none text-sm pr-10"
                    value={selectedSemester}
                    onChange={e => { setSelectedSemester(e.target.value); setSelectedClass(""); setNilaiMap({}); }}
                  >
                    <option value="">Pilih Semester</option>
                    {semesters.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.academic_year})</option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Kelas</label>
                <div className="relative">
                  <select
                    className="w-full px-4 py-3 bg-secondary border border-border rounded-xl font-semibold text-foreground outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all appearance-none text-sm pr-10"
                    value={selectedClass}
                    onChange={e => { setSelectedClass(e.target.value); setNilaiMap({}); }}
                    disabled={!selectedSemester}
                  >
                    <option value="">Pilih Kelas</option>
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Step 2: Input Nilai */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08 }}
        >
          <div className="flex items-center gap-2 mb-4">
            <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-black flex items-center justify-center">2</span>
            <span className="text-xs font-black text-foreground uppercase tracking-widest">Input Nilai</span>
          </div>

          {courses.length > 0 ? (
            <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
              <div className="px-6 py-4 border-b border-border flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs font-bold text-muted-foreground">
                    {filledCount}/{courses.length} mata kuliah · {totalSks} SKS terisi
                  </span>
                </div>
                <button
                  onClick={() => setNilaiMap({})}
                  className="flex items-center gap-1.5 text-[10px] font-bold text-destructive hover:text-destructive/80 uppercase tracking-widest transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-[10px] font-black text-muted-foreground uppercase tracking-widest border-b border-border bg-secondary/40">
                      <th className="px-6 py-4 w-[45%]">Mata Kuliah</th>
                      <th className="px-4 py-4 text-center w-[12%]">SKS</th>
                      <th className="px-4 py-4 text-center w-[22%]">Nilai Angka</th>
                      <th className="px-4 py-4 text-center w-[21%]">Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {courses.map((c, i) => {
                      const v = nilaiMap[c.id] || "";
                      const badge = getGradeBadge(v);
                      return (
                        <tr key={c.id} className={`transition-colors hover:bg-accent/30 ${i % 2 === 0 ? '' : 'bg-secondary/20'}`}>
                          <td className="px-6 py-4">
                            <span className="font-semibold text-sm text-foreground">{c.name}</span>
                          </td>
                          <td className="px-4 py-4 text-center">
                            <span className="inline-flex items-center justify-center bg-secondary text-muted-foreground font-black text-xs w-8 h-8 rounded-lg">{c.sks}</span>
                          </td>
                          <td className="px-4 py-4 text-center">
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              max="100"
                              className="w-20 text-center py-2.5 border border-border rounded-xl font-bold text-sm text-foreground bg-background outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all"
                              value={v}
                              onChange={e => setNilaiMap(p => ({ ...p, [c.id]: e.target.value }))}
                              placeholder="0"
                            />
                          </td>
                          <td className="px-4 py-4 text-center">
                            <span className={`inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-black min-w-[44px] transition-all ${
                              badge.active
                                ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                                : "bg-secondary text-muted-foreground"
                            }`}>
                              {badge.letter}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : selectedClass ? (
            <div className="bg-card rounded-2xl border border-border p-12 text-center">
              <BookOpen className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-semibold text-muted-foreground">Belum ada mata kuliah untuk kelas ini</p>
            </div>
          ) : (
            <div className="bg-card rounded-2xl border border-dashed border-border p-12 text-center">
              <GraduationCap className="w-8 h-8 text-muted-foreground/50 mx-auto mb-3" />
              <p className="text-sm font-semibold text-muted-foreground">Pilih semester dan kelas untuk mulai input nilai</p>
            </div>
          )}
        </motion.section>

        {/* Step 3: IPS Result */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.16 }}
        >
          <div className="flex items-center gap-2 mb-4">
            <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-black flex items-center justify-center">3</span>
            <span className="text-xs font-black text-foreground uppercase tracking-widest">Hasil IPS</span>
          </div>

          <div
            className={`relative overflow-hidden rounded-3xl shadow-2xl ${status.glow} ${status.bg} ips-transition`}
            style={{ transition: "background-color 0.8s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.8s ease" }}
          >
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3" />
            <div className="absolute bottom-0 left-0 w-60 h-60 bg-black/5 rounded-full translate-y-1/2 -translate-x-1/4" />
            <div className="absolute top-1/2 right-1/4 w-40 h-40 bg-white/5 rounded-full" />

            <div className="relative z-10 p-8 md:p-12">
              {/* Top bar */}
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-white/60 animate-pulse" />
                  <span className="text-[10px] font-black text-white/60 uppercase tracking-[0.3em]">
                    Live Calculation
                  </span>
                </div>
                <div className="px-3 py-1.5 bg-white/10 backdrop-blur-sm rounded-lg border border-white/10">
                  <span className="text-[10px] font-black text-white/80 uppercase tracking-widest">
                    {filledCount}/{courses.length} MK
                  </span>
                </div>
              </div>

              {/* Main IPS display */}
              <div className="text-center mb-10">
                <h3 className="text-[11px] font-bold text-white/50 uppercase tracking-[0.3em] mb-2">
                  Indeks Prestasi Sementara
                </h3>
                <div className="relative inline-block">
                  <div className="text-[96px] sm:text-[120px] md:text-[140px] font-black leading-none tracking-tighter text-white drop-shadow-lg">
                    {ips}
                  </div>
                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-3/4 h-1 bg-white/20 rounded-full">
                    <motion.div
                      className="h-full bg-white/60 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((ipsNum / 4) * 100, 100)}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                    />
                  </div>
                </div>
              </div>

              {/* Status + Action row */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 flex items-center justify-center text-3xl shrink-0">
                    {status.icon}
                  </div>
                  <div>
                    <p className="text-white font-black text-sm uppercase tracking-wide leading-tight">
                      {status.text}
                    </p>
                    <p className="text-white/50 font-bold text-[10px] uppercase tracking-widest mt-1">
                      Kategori: {colorLabel}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-center sm:items-end gap-3 shrink-0">
                  <button
                    onClick={handleSync}
                    disabled={loading}
                    className="px-8 py-4 bg-white rounded-2xl font-black shadow-xl hover:shadow-2xl hover:scale-[1.03] active:scale-[0.97] transition-all text-primary group flex items-center gap-3"
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                    ) : (
                      <Save className="w-5 h-5 group-hover:scale-110 transition-transform" />
                    )}
                    <span className="text-base uppercase tracking-wide">Simpan Warna</span>
                  </button>
                  <div className="px-4 py-3 bg-white/10 backdrop-blur-sm rounded-xl border border-white/15 max-w-[280px] text-center">
                    <p className="text-[11px] font-bold text-white/90 leading-relaxed">
                      🔒 Simpan warna tanpa IP
                    </p>
                    <p className="text-[10px] font-medium text-white/50 mt-1 leading-relaxed">
                      Untuk pendataan angkatan — IP kamu aman, yang tersimpan hanya kategori warna.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.section>
      </main>

      {/* Footer */}
      <footer className="max-w-6xl mx-auto px-4 sm:px-6 py-6 border-t border-border mt-4">
        <p className="text-[10px] text-muted-foreground text-center font-medium tracking-wide">
          © 2026 Velasta · Kalkulator IPS Mahasiswa
        </p>
      </footer>
    </div>
  );
};

export default Index;
