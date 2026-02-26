import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Save } from "lucide-react";
import { toast } from "sonner";
import {
  CourseGrade,
  calculateIPS,
  getColorLabel,
  getGradePoint,
  ColorLabel,
} from "@/lib/ips-calculator";

interface Semester { id: string; name: string; academic_year: string; }
interface ClassItem { id: string; name: string; semester_id: string; }
interface Course { id: string; name: string; sks: number; class_id: string; }

const STATUS_CONFIG: Record<ColorLabel, { bg: string; text: string; icon: string }> = {
  Hijau: { bg: "bg-emerald-600", text: "WAJIB AJARI TEMANNYA", icon: "🚀" },
  Biru: { bg: "bg-blue-600", text: "PERTAHANKAN (CUMLAUDE)", icon: "✨" },
  Kuning: { bg: "bg-amber-500", text: "TINGKATKAN SEMANGAT BELAJAR", icon: "📝" },
  Merah: { bg: "bg-rose-600", text: "BELAJAR LEBIH GIAT!", icon: "⚡" },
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

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem("v_nama", nama);
    localStorage.setItem("v_nim", nim);
    localStorage.setItem("v_sem", selectedSemester);
    localStorage.setItem("v_cls", selectedClass);
    localStorage.setItem("v_nilai", JSON.stringify(nilaiMap));
  }, [nama, nim, selectedSemester, selectedClass, nilaiMap]);

  // Fetch semesters
  useEffect(() => {
    supabase.from("semesters").select("*").eq("is_active", true).order("created_at").then(({ data }) => {
      if (data) setSemesters(data);
    });
  }, []);

  // Fetch classes
  useEffect(() => {
    if (!selectedSemester) { setClasses([]); return; }
    supabase.from("classes").select("*").eq("semester_id", selectedSemester).order("name").then(({ data }) => {
      if (data) setClasses(data);
    });
  }, [selectedSemester]);

  // Fetch courses
  useEffect(() => {
    if (!selectedClass) { setCourses([]); return; }
    supabase.from("courses").select("*").eq("class_id", selectedClass).order("created_at").then(({ data }) => {
      if (data) setCourses(data);
    });
  }, [selectedClass]);

  // Calculate IPS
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
    <div className="max-w-5xl mx-auto px-4 py-12">
      {/* Profile Section */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="bg-card rounded-[32px] p-8 shadow-sm border border-border mb-10"
      >
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-black text-foreground uppercase tracking-tight">Velastra IPS</h1>
          <a href="/admin" className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest hover:text-foreground transition-colors">
            Admin →
          </a>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <input
            type="text"
            className="px-5 py-4 bg-secondary border border-border rounded-2xl font-bold text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/30 transition-all"
            placeholder="Nama Mahasiswa..."
            value={nama}
            onChange={e => setNama(e.target.value)}
          />
          <input
            type="text"
            className="px-5 py-4 bg-secondary border border-border rounded-2xl font-bold text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/30 transition-all"
            placeholder="NIM (10 digit)"
            maxLength={10}
            value={nim}
            onChange={e => setNim(e.target.value.replace(/\D/g, ""))}
          />
          <select
            className="px-5 py-4 bg-secondary border border-border rounded-2xl font-bold text-foreground outline-none focus:ring-2 focus:ring-primary/30 transition-all"
            value={selectedSemester}
            onChange={e => { setSelectedSemester(e.target.value); setSelectedClass(""); setNilaiMap({}); }}
          >
            <option value="">Pilih Semester</option>
            {semesters.map(s => (
              <option key={s.id} value={s.id}>{s.name} ({s.academic_year})</option>
            ))}
          </select>
          <select
            className="px-5 py-4 bg-secondary border border-border rounded-2xl font-bold text-foreground outline-none focus:ring-2 focus:ring-primary/30 transition-all"
            value={selectedClass}
            onChange={e => { setSelectedClass(e.target.value); setNilaiMap({}); }}
            disabled={!selectedSemester}
          >
            <option value="">Pilih Kelas</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </motion.section>

      {/* IPS Result Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className={`rounded-[40px] px-8 py-12 md:px-14 md:py-16 shadow-2xl ips-transition ${status.bg} flex flex-col md:flex-row items-center justify-between`}
        style={{ transition: "background-color 0.8s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.8s ease" }}
      >
        <div className="text-center md:text-left">
          <h3 className="text-[10px] font-black opacity-80 uppercase tracking-[0.2em] mb-4 text-white">
            Indeks Prestasi Sementara
          </h3>
          <div className="text-[100px] md:text-[130px] font-black leading-none mb-8 tracking-tighter text-white">
            {ips}
          </div>
          <div className="inline-block px-6 py-4 bg-white/20 rounded-2xl border border-white/30 font-black text-[12px] uppercase text-white">
            {status.icon} {status.text}
          </div>
        </div>
        <div className="flex flex-col items-center md:items-end gap-4 mt-12 md:mt-0">
          <button
            onClick={handleSync}
            disabled={loading}
            className="w-[280px] p-8 bg-white rounded-[32px] font-black shadow-2xl hover:scale-105 active:scale-95 transition-all text-primary"
          >
            <div className="flex items-center justify-center gap-4 text-2xl uppercase">
              {loading ? (
                <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
              ) : (
                <Save className="w-6 h-6" />
              )}
              SIMPAN WARNA
            </div>
            <div className="text-[11px] mt-2 opacity-60 font-bold uppercase tracking-widest text-center text-muted-foreground">
              KATEGORI: {colorLabel}
            </div>
          </button>
          <p className="text-[11px] font-black opacity-80 uppercase tracking-widest text-white">
            *HANYA SIMPAN WARNA TANPA IP
          </p>
        </div>
      </motion.div>

      {/* Courses Table */}
      {courses.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="bg-card rounded-[40px] shadow-sm border border-border overflow-hidden mt-10"
        >
          <div className="p-8 border-b border-border bg-secondary/50 flex justify-between items-center">
            <span className="font-black text-foreground uppercase text-sm">Input Nilai Mata Kuliah</span>
            <button
              onClick={() => setNilaiMap({})}
              className="text-xs font-bold text-destructive hover:text-destructive/80 uppercase tracking-widest transition-colors"
            >
              Reset
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-secondary/50">
                <tr className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                  <th className="px-10 py-6">Mata Kuliah</th>
                  <th className="px-4 py-6 text-center">SKS</th>
                  <th className="px-4 py-6 text-center">Nilai Angka</th>
                  <th className="px-4 py-6 text-center">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {courses.map(c => {
                  const v = nilaiMap[c.id] || "";
                  const badge = getGradeBadge(v);
                  return (
                    <tr key={c.id} className="hover:bg-accent/30 transition-colors">
                      <td className="px-10 py-5 font-bold text-foreground">{c.name}</td>
                      <td className="px-4 py-5 text-center font-black text-muted-foreground">
                        <span className="bg-secondary px-3 py-1 rounded-lg text-sm">{c.sks}</span>
                      </td>
                      <td className="px-4 py-5 text-center">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          className="w-16 text-center py-2 border-2 border-border rounded-xl font-black text-foreground bg-background outline-none focus:border-primary transition-colors"
                          value={v}
                          onChange={e => setNilaiMap(p => ({ ...p, [c.id]: e.target.value }))}
                          placeholder="0.0"
                        />
                      </td>
                      <td className="px-4 py-5 text-center">
                        <span className={`px-4 py-1.5 rounded-xl text-xs font-black min-w-[45px] inline-block ${
                          badge.active
                            ? "bg-primary text-primary-foreground shadow-lg"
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
        </motion.section>
      )}

      {/* Empty state */}
      {courses.length === 0 && selectedClass && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20 text-muted-foreground">
          <p className="text-sm font-bold uppercase tracking-widest">Belum ada mata kuliah untuk kelas ini</p>
        </motion.div>
      )}

      {!selectedClass && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20 text-muted-foreground">
          <p className="text-sm font-bold uppercase tracking-widest">Pilih semester dan kelas untuk mulai</p>
        </motion.div>
      )}
    </div>
  );
};

export default Index;
