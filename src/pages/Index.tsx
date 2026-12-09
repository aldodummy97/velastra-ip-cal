import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Save, GraduationCap, RotateCcw, BookOpen, Plus, Trash2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getColorLabel,
  getGradePoint,
  ColorLabel,
} from "@/lib/ips-calculator";

interface Semester { id: string; name: string; academic_year: string; }
interface ClassItem { id: string; name: string; semester_id: string; }
interface Course { id: string; name: string; sks: number; class_id: string; }
interface CustomCourse { id: string; name: string; sks: number; }

type Mode = "velastra" | "custom";

const STATUS_CONFIG: Record<ColorLabel, { bg: string; text: string; icon: string; glow: string }> = {
  Hijau: { bg: "bg-emerald-600", text: "WAJIB AJARI TEMANNYA", icon: "🚀", glow: "shadow-emerald-500/30" },
  Biru: { bg: "bg-blue-600", text: "PERTAHANKAN (CUMLAUDE)", icon: "✨", glow: "shadow-blue-500/30" },
  Kuning: { bg: "bg-amber-500", text: "TINGKATKAN SEMANGAT BELAJAR", icon: "📝", glow: "shadow-amber-500/30" },
  Merah: { bg: "bg-rose-600", text: "BELAJAR LEBIH GIAT!", icon: "⚡", glow: "shadow-rose-500/30" },
};

const Index = () => {
  const [mode, setMode] = useState<Mode>(() => (localStorage.getItem("v_mode") as Mode) || "velastra");
  const [nama, setNama] = useState(() => localStorage.getItem("v_nama") || "");
  const [nim, setNim] = useState(() => localStorage.getItem("v_nim") || "");
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedSemester, setSelectedSemester] = useState(() => localStorage.getItem("v_sem") || "");
  const [selectedClass, setSelectedClass] = useState(() => localStorage.getItem("v_cls") || "");
  const [nilaiMap, setNilaiMap] = useState<Record<string, string>>(() => JSON.parse(localStorage.getItem("v_nilai") || "{}"));
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [loadingSemesters, setLoadingSemesters] = useState(true);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [loadingCourses, setLoadingCourses] = useState(false);

  // Custom mode state
  const [customCourses, setCustomCourses] = useState<CustomCourse[]>(() => JSON.parse(localStorage.getItem("v_custom_mk") || "[]"));
  const [customNilaiMap, setCustomNilaiMap] = useState<Record<string, string>>(() => JSON.parse(localStorage.getItem("v_custom_nilai") || "{}"));
  const [newMkName, setNewMkName] = useState("");
  const [newMkSks, setNewMkSks] = useState("2");

  useEffect(() => {
    localStorage.setItem("v_mode", mode);
    localStorage.setItem("v_nama", nama);
    localStorage.setItem("v_nim", nim);
    localStorage.setItem("v_sem", selectedSemester);
    localStorage.setItem("v_cls", selectedClass);
    localStorage.setItem("v_nilai", JSON.stringify(nilaiMap));
    localStorage.setItem("v_custom_mk", JSON.stringify(customCourses));
    localStorage.setItem("v_custom_nilai", JSON.stringify(customNilaiMap));
  }, [mode, nama, nim, selectedSemester, selectedClass, nilaiMap, customCourses, customNilaiMap]);

  useEffect(() => {
    setLoadingSemesters(true);
    supabase.from("semesters").select("*").eq("is_active", true).order("created_at").then(({ data }) => {
      if (data) setSemesters(data);
      setLoadingSemesters(false);
    });
  }, []);

  useEffect(() => {
    if (!selectedSemester) { setClasses([]); return; }
    setLoadingClasses(true);
    supabase.from("classes").select("*").eq("semester_id", selectedSemester).order("name").then(({ data }) => {
      if (data) setClasses(data);
      setLoadingClasses(false);
    });
  }, [selectedSemester]);

  useEffect(() => {
    if (!selectedClass) { setCourses([]); return; }
    setLoadingCourses(true);
    supabase.from("courses").select("*").eq("class_id", selectedClass).order("created_at").then(({ data }) => {
      if (data) setCourses(data);
      setLoadingCourses(false);
    });
  }, [selectedClass]);

  // Determine which courses to use based on mode
  const activeCourses = useMemo(() => {
    if (mode === "velastra") return courses.map(c => ({ id: c.id, name: c.name, sks: c.sks, isCustom: false }));
    return customCourses.map(c => ({ id: c.id, name: c.name, sks: c.sks, isCustom: true }));
  }, [mode, courses, customCourses]);

  const activeNilaiMap = mode === "velastra" ? nilaiMap : customNilaiMap;
  const setActiveNilaiMap = mode === "velastra" ? setNilaiMap : setCustomNilaiMap;

  const { filledCount, totalSks } = useMemo(() => {
    let filled = 0, sks = 0;
    activeCourses.forEach(c => {
      const v = activeNilaiMap[c.id];
      if (v !== undefined && v !== "") { filled++; sks += c.sks; }
    });
    return { filledCount: filled, totalSks: sks };
  }, [activeCourses, activeNilaiMap]);

  const ips = useMemo(() => {
    if (activeCourses.length === 0) return "0.00";
    let sumBobot = 0, sumSks = 0;
    activeCourses.forEach(c => {
      const v = activeNilaiMap[c.id];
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
  }, [activeCourses, activeNilaiMap]);

  const ipsNum = parseFloat(ips);
  const colorLabel = ipsNum > 0 ? getColorLabel(ipsNum) : "Merah";
  const status = STATUS_CONFIG[colorLabel];

  const handleAddCustomCourse = () => {
    const trimmed = newMkName.trim();
    if (!trimmed) { toast.error("Nama mata kuliah wajib diisi!"); return; }
    const sksVal = parseInt(newMkSks);
    if (isNaN(sksVal) || sksVal < 1 || sksVal > 6) { toast.error("SKS harus antara 1-6!"); return; }
    const newCourse: CustomCourse = { id: `custom_${crypto.randomUUID()}`, name: trimmed, sks: sksVal };
    setCustomCourses(prev => [...prev, newCourse]);
    setNewMkName("");
    setNewMkSks("2");
    toast.success("Mata kuliah ditambahkan!");
  };

  const handleDeleteCustomCourse = (id: string) => {
    setCustomCourses(prev => prev.filter(c => c.id !== id));
    setCustomNilaiMap(prev => { const n = { ...prev }; delete n[id]; return n; });
  };

  const handleSync = async () => {
    const trimmedNama = nama.trim();
    if (!trimmedNama || trimmedNama.length > 100) { toast.error("Nama wajib diisi (maks 100 karakter)!"); return; }
    if (!/^[a-zA-Z\s'.,-]+$/.test(trimmedNama)) { toast.error("Nama hanya boleh huruf dan spasi!"); return; }
    if (!/^\d{10}$/.test(nim)) { toast.error("NIM harus 10 digit angka!"); return; }
    if (!selectedSemester || !selectedClass) { toast.error("Pilih semester dan kelas!"); return; }
    if (ipsNum === 0) { toast.error("Masukkan nilai terlebih dahulu!"); return; }

    setLoading(true);
    const { error } = await supabase.from("student_results").insert({
      nim: nim.trim(),
      name: nama.trim(),
      class_id: selectedClass,
      semester_id: selectedSemester,
      color_label: colorLabel,
    });

    if (error) {
      if (error.code === "23505") {
        toast.error("Data untuk NIM dan semester ini sudah ada");
      } else {
        toast.error("Gagal simpan ke server");
      }
    } else {
      setShowSuccess(true);
    }
    setLoading(false);
  };

  const getGradeBadge = (val: string) => {
    if (!val || val === "") return { letter: "-", active: false };
    const num = parseFloat(val);
    if (isNaN(num)) return { letter: "-", active: false };
    return { letter: getGradePoint(num).letter, active: true };
  };

  const showCourseTable = mode === "velastra" ? (selectedClass && courses.length > 0) : customCourses.length > 0;
  const showEmptyCustom = mode === "custom" && customCourses.length === 0;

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
              <h1 className="text-lg font-black text-foreground tracking-tight leading-none">VELASTRA IPS CALCULATOR</h1>
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Kalkulator Indeks Prestasi Sementara</p>
            </div>
          </div>
          <a href="https://genvelastra.my.id" target="_blank" rel="noopener noreferrer" className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest hover:text-foreground transition-colors px-3 py-1.5 rounded-lg hover:bg-secondary">
            Portal Velastra →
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
          <div className="bg-card rounded-2xl p-6 shadow-sm border border-border space-y-4">
            {/* Mode Toggle */}
            <div className="flex items-center gap-1 p-1 bg-secondary rounded-xl w-fit">
              <button
                onClick={() => setMode("velastra")}
                className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${
                  mode === "velastra"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Velastra
              </button>
              <button
                onClick={() => setMode("custom")}
                className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${
                  mode === "custom"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Custom
              </button>
            </div>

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
              {mode === "velastra" && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Semester</label>
                    {loadingSemesters ? (
                      <Skeleton className="w-full h-[50px] rounded-xl" />
                    ) : (
                      <Select
                        value={selectedSemester}
                        onValueChange={(val) => { setSelectedSemester(val); setSelectedClass(""); setNilaiMap({}); }}
                      >
                        <SelectTrigger className="w-full px-4 py-3 bg-secondary border border-border rounded-xl font-semibold text-foreground text-sm h-auto">
                          <SelectValue placeholder="Pilih Semester" />
                        </SelectTrigger>
                        <SelectContent>
                          {semesters.map(s => (
                            <SelectItem key={s.id} value={s.id}>{s.name} ({s.academic_year})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Kelas</label>
                    {loadingClasses ? (
                      <Skeleton className="w-full h-[50px] rounded-xl" />
                    ) : (
                      <Select
                        value={selectedClass}
                        onValueChange={(val) => { setSelectedClass(val); setNilaiMap({}); }}
                        disabled={!selectedSemester}
                      >
                        <SelectTrigger className="w-full px-4 py-3 bg-secondary border border-border rounded-xl font-semibold text-foreground text-sm h-auto">
                          <SelectValue placeholder="Pilih Kelas" />
                        </SelectTrigger>
                        <SelectContent>
                          {classes.map(c => (
                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </>
              )}
              {mode === "custom" && (
                <div className="sm:col-span-2 flex items-end">
                  <p className="text-xs text-muted-foreground font-medium px-1 pb-3">
                    ✏️ Tambah mata kuliah & SKS sendiri di bagian bawah
                  </p>
                </div>
              )}
            </div>
          </div>
        </motion.section>

        {/* Banner — only in Velastra mode */}
        {mode === "velastra" && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-accent/50 border border-border rounded-xl px-5 py-3 flex items-center gap-3"
          >
            <span className="text-lg">🎓</span>
            <p className="text-xs text-foreground font-medium">
              Bukan mahasiswa Velastra? Gunakan mode <button onClick={() => setMode("custom")} className="font-black text-primary underline underline-offset-2">Custom</button> untuk input mata kuliah dan SKS sendiri!
            </p>
          </motion.div>
        )}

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

          {/* Custom mode: Add course form */}
          {mode === "custom" && (
            <div className="bg-card rounded-2xl p-5 shadow-sm border border-border mb-4">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-3">Tambah Mata Kuliah</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  className="flex-1 px-4 py-3 bg-secondary border border-border rounded-xl font-semibold text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all text-sm"
                  placeholder="Nama Mata Kuliah"
                  value={newMkName}
                  onChange={e => setNewMkName(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleAddCustomCourse()}
                />
                <Select value={newMkSks} onValueChange={setNewMkSks}>
                  <SelectTrigger className="w-full sm:w-24 px-4 py-3 bg-secondary border border-border rounded-xl font-semibold text-foreground text-sm h-auto">
                    <SelectValue placeholder="SKS" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5, 6].map(n => (
                      <SelectItem key={n} value={String(n)}>{n} SKS</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <button
                  onClick={handleAddCustomCourse}
                  className="px-5 py-3 bg-primary text-primary-foreground rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                >
                  <Plus className="w-4 h-4" />
                  Tambah
                </button>
              </div>
            </div>
          )}

          {loadingCourses && mode === "velastra" ? (
            <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden p-6 space-y-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-5 flex-1 rounded" />
                  <Skeleton className="h-8 w-10 rounded-lg" />
                  <Skeleton className="h-10 w-20 rounded-xl" />
                  <Skeleton className="h-8 w-12 rounded-lg" />
                </div>
              ))}
            </div>
          ) : showCourseTable ? (
            <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
              <div className="px-6 py-4 border-b border-border flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs font-bold text-muted-foreground">
                    {filledCount}/{activeCourses.length} mata kuliah · {totalSks} SKS terisi
                  </span>
                </div>
                <button
                  onClick={() => setActiveNilaiMap(mode === "velastra" ? {} as any : {} as any)}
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
                      <th className="px-6 py-4 w-[40%]">Mata Kuliah</th>
                      <th className="px-4 py-4 text-center w-[12%]">SKS</th>
                      <th className="px-4 py-4 text-center w-[20%]">Nilai Angka</th>
                      <th className="px-4 py-4 text-center w-[18%]">Grade</th>
                      {mode === "custom" && <th className="px-4 py-4 text-center w-[10%]"></th>}
                    </tr>
                  </thead>
                  <tbody>
                    {activeCourses.map((c, i) => {
                      const v = activeNilaiMap[c.id] || "";
                      const badge = getGradeBadge(v);
                      return (
                        <tr key={c.id} className={`transition-colors hover:bg-accent/30 ${i % 2 === 0 ? '' : 'bg-secondary/20'}`}>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm text-foreground">{c.name}</span>
                              {c.isCustom && (
                                <span className="text-[9px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded">Custom</span>
                              )}
                            </div>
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
                              onChange={e => {
                                const val = e.target.value;
                                if (val === "" || (parseFloat(val) >= 0 && parseFloat(val) <= 100)) {
                                  setActiveNilaiMap(p => ({ ...p, [c.id]: val }));
                                }
                              }}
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
                          {mode === "custom" && (
                            <td className="px-4 py-4 text-center">
                              <button
                                onClick={() => handleDeleteCustomCourse(c.id)}
                                className="p-2 text-muted-foreground hover:text-destructive transition-colors rounded-lg hover:bg-destructive/10"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : showEmptyCustom ? (
            <div className="bg-card rounded-2xl border border-dashed border-border p-12 text-center">
              <Plus className="w-8 h-8 text-muted-foreground/50 mx-auto mb-3" />
              <p className="text-sm font-semibold text-muted-foreground">Tambah mata kuliah di atas untuk mulai menghitung IPS</p>
            </div>
          ) : mode === "velastra" && selectedClass ? (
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
            <div className="absolute top-0 right-0 w-96 h-96 bg-white/[0.04] rounded-full -translate-y-1/2 translate-x-1/3" />
            <div className="absolute bottom-0 left-0 w-72 h-72 bg-black/[0.04] rounded-full translate-y-1/2 -translate-x-1/4" />

            <div className="relative z-10 p-8 md:p-10 lg:p-12">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-white/60 animate-pulse" />
                  <span className="text-[10px] font-black text-white/50 uppercase tracking-[0.3em]">
                    Live Calculation
                  </span>
                </div>
                <div className="px-3 py-1.5 bg-white/10 backdrop-blur-sm rounded-lg border border-white/10">
                  <span className="text-[10px] font-black text-white/70 uppercase tracking-widest">
                    {filledCount}/{activeCourses.length} MK
                  </span>
                </div>
              </div>

              <div className="text-center mb-8">
                <h3 className="text-[11px] font-bold text-white/40 uppercase tracking-[0.3em] mb-1">
                  Indeks Prestasi Sementara
                </h3>
                <div className="relative inline-block">
                  <div className="text-[88px] sm:text-[110px] md:text-[130px] font-black leading-none tracking-tighter text-white drop-shadow-lg">
                    {ips}
                  </div>
                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2/3 h-1 bg-white/15 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-white/50 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((ipsNum / 4) * 100, 100)}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-center mb-8">
                <div className="inline-flex items-center gap-3 px-5 py-3 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/15">
                  <span className="text-2xl">{status.icon}</span>
                  <div>
                    <p className="text-white font-black text-xs uppercase tracking-wide leading-tight">
                      {status.text}
                    </p>
                    <p className="text-white/40 font-bold text-[10px] uppercase tracking-widest">
                      Kategori: {colorLabel}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action area */}
              {mode === "velastra" ? (
                <div className="bg-white/[0.08] backdrop-blur-sm rounded-2xl border border-white/10 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-start gap-3 text-left flex-1 min-w-0">
                    <span className="text-lg shrink-0 mt-0.5">🔒</span>
                    <div>
                      <p className="text-[12px] font-bold text-white/90 leading-snug">
                        Simpan warna tanpa IP
                      </p>
                      <p className="text-[10px] font-medium text-white/45 leading-relaxed mt-0.5">
                        Untuk pendataan angkatan — IP kamu aman, hanya kategori warna yang tersimpan.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleSync}
                    disabled={loading}
                    className="shrink-0 px-7 py-3.5 bg-white rounded-xl font-black shadow-lg hover:shadow-xl hover:scale-[1.03] active:scale-[0.97] transition-all text-primary group flex items-center gap-2.5"
                  >
                    {loading ? (
                      <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                    ) : (
                      <Save className="w-4 h-4 group-hover:scale-110 transition-transform" />
                    )}
                    <span className="text-sm uppercase tracking-wide">Simpan Warna</span>
                  </button>
                </div>
              ) : (
                <div className="bg-white/[0.08] backdrop-blur-sm rounded-2xl border border-white/10 p-5 text-center">
                  <p className="text-[11px] font-medium text-white/50">
                    ℹ️ Mode Custom — hasil hanya untuk kalkulasi pribadi, tidak disimpan ke server.
                  </p>
                </div>
              )}
            </div>
          </div>
        </motion.section>
      </main>

      {/* Footer */}
      <footer className="max-w-6xl mx-auto px-4 sm:px-6 py-6 border-t border-border mt-4">
        <p className="text-[10px] text-muted-foreground text-center font-medium tracking-wide">
          © 2026 Velastra · Velastra Akademik x Kopume
        </p>
      </footer>

      {/* Success Popup */}
      <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
        <DialogContent className="sm:max-w-md text-center space-y-4">
          <DialogTitle className="sr-only">Berhasil</DialogTitle>
          <div className="text-5xl">🎉</div>
          <h3 className="text-xl font-black text-foreground">Berhasil Disimpan!</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Terimakasih udah submit warna IP, ini untuk bahan evaluasi temen-temen akademik!
          </p>
          <button
            onClick={() => setShowSuccess(false)}
            className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-bold text-sm hover:opacity-90 transition-opacity"
          >
            Oke, Siap! 👍
          </button>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Index;
