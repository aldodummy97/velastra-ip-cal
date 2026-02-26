import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { GraduationCap, Calculator, Send, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import {
  CourseGrade,
  calculateIPS,
  getColorLabel,
  getColorClasses,
  getGradePoint,
  ColorLabel,
} from "@/lib/ips-calculator";

interface Semester { id: string; name: string; academic_year: string; }
interface ClassItem { id: string; name: string; semester_id: string; }
interface Course { id: string; name: string; sks: number; class_id: string; }

const Index = () => {
  const [name, setName] = useState("");
  const [nim, setNim] = useState("");
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedSemester, setSelectedSemester] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [grades, setGrades] = useState<CourseGrade[]>([]);
  const [ips, setIps] = useState<number | null>(null);
  const [colorLabel, setColorLabel] = useState<ColorLabel | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Fetch semesters
  useEffect(() => {
    supabase.from("semesters").select("*").eq("is_active", true).then(({ data }) => {
      if (data) setSemesters(data);
    });
  }, []);

  // Fetch classes when semester changes
  useEffect(() => {
    if (!selectedSemester) { setClasses([]); return; }
    supabase.from("classes").select("*").eq("semester_id", selectedSemester).then(({ data }) => {
      if (data) setClasses(data);
    });
    setSelectedClass("");
    setGrades([]);
    setIps(null);
    setColorLabel(null);
    setSubmitted(false);
  }, [selectedSemester]);

  // Fetch courses when class changes
  useEffect(() => {
    if (!selectedClass) { setCourses([]); setGrades([]); return; }
    supabase.from("courses").select("*").eq("class_id", selectedClass).then(({ data }) => {
      if (data) {
        setCourses(data);
        setGrades(data.map(c => ({ courseId: c.id, courseName: c.name, sks: c.sks, nilai: null })));
      }
    });
    setIps(null);
    setColorLabel(null);
    setSubmitted(false);
  }, [selectedClass]);

  // Real-time IPS calculation
  useEffect(() => {
    const result = calculateIPS(grades);
    setIps(result);
    setColorLabel(result !== null ? getColorLabel(result) : null);
  }, [grades]);

  const updateGrade = (index: number, value: string) => {
    const num = parseFloat(value);
    setGrades(prev => prev.map((g, i) =>
      i === index ? { ...g, nilai: isNaN(num) ? null : Math.min(100, Math.max(0, num)) } : g
    ));
  };

  const handleSubmit = async () => {
    if (!name.trim()) { toast.error("Nama wajib diisi"); return; }
    if (!/^\d{10}$/.test(nim)) { toast.error("NIM harus 10 digit angka"); return; }
    if (!selectedSemester || !selectedClass) { toast.error("Pilih semester dan kelas"); return; }
    if (ips === null) { toast.error("Lengkapi nilai terlebih dahulu"); return; }

    const label = getColorLabel(ips);

    // Upsert: same NIM + semester = overwrite
    const { error } = await supabase.from("student_results").upsert(
      {
        nim: nim.trim(),
        name: name.trim(),
        class_id: selectedClass,
        semester_id: selectedSemester,
        color_label: label,
      },
      { onConflict: "nim,semester_id" }
    );

    if (error) {
      toast.error("Gagal menyimpan data");
      console.error(error);
    } else {
      toast.success("Data berhasil disimpan!");
      setSubmitted(true);
    }
  };

  const colors = getColorClasses(colorLabel);

  return (
    <div className={`min-h-screen ips-transition ${colorLabel ? colors.bgLight : "bg-background"}`}>
      {/* Header */}
      <header className="border-b border-border/50 backdrop-blur-md bg-background/80 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">Velastra</h1>
              <p className="text-xs text-muted-foreground">Kalkulator IPS — AP D1 Audit</p>
            </div>
          </div>
          <a href="/admin" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
            Admin
          </a>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          {/* Title */}
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold tracking-tight mb-2">Hitung IPS Kamu</h2>
            <p className="text-muted-foreground">Masukkan data dan nilai untuk menghitung Indeks Prestasi Sementara</p>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Left: Input Form */}
            <div className="space-y-6">
              {/* Identity */}
              <Card className="glass-card p-6 space-y-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-primary" /> Identitas
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Nama</Label>
                    <Input id="name" placeholder="Nama lengkap" value={name} onChange={e => setName(e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="nim">NIM (10 digit)</Label>
                    <Input id="nim" placeholder="1234567890" maxLength={10} value={nim} onChange={e => setNim(e.target.value.replace(/\D/g, ""))} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Semester</Label>
                    <Select value={selectedSemester} onValueChange={setSelectedSemester}>
                      <SelectTrigger><SelectValue placeholder="Pilih semester" /></SelectTrigger>
                      <SelectContent>
                        {semesters.map(s => (
                          <SelectItem key={s.id} value={s.id}>{s.name} ({s.academic_year})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Kelas</Label>
                    <Select value={selectedClass} onValueChange={setSelectedClass} disabled={!selectedSemester}>
                      <SelectTrigger><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
                      <SelectContent>
                        {classes.map(c => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </Card>

              {/* Grades Input */}
              {grades.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className="glass-card p-6 space-y-4">
                    <h3 className="font-semibold">Nilai Mata Kuliah</h3>
                    <div className="space-y-3">
                      {grades.map((g, i) => (
                        <div key={g.courseId} className="flex items-center gap-3">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{g.courseName}</p>
                            <p className="text-xs text-muted-foreground">{g.sks} SKS</p>
                          </div>
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step={0.1}
                            placeholder="0-100"
                            className="w-24 text-center"
                            value={g.nilai ?? ""}
                            onChange={e => updateGrade(i, e.target.value)}
                          />
                          <span className="text-xs font-mono w-8 text-center text-muted-foreground">
                            {g.nilai !== null ? getGradePoint(g.nilai).letter : "—"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </Card>
                </motion.div>
              )}
            </div>

            {/* Right: Result */}
            <div className="space-y-6">
              <Card className={`glass-card p-8 text-center ips-transition ${colorLabel ? `border-2 ${colors.border}` : ""}`}>
                <h3 className="font-semibold mb-6">Hasil Perhitungan</h3>
                
                <AnimatePresence mode="wait">
                  <motion.div
                    key={ips?.toString() ?? "empty"}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  >
                    <div className={`text-7xl font-bold tracking-tighter mb-2 ${colorLabel ? colors.text : "text-muted-foreground"}`}>
                      {ips !== null ? ips.toFixed(2) : "—"}
                    </div>
                    {colorLabel && (
                      <motion.div
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold ${colors.bg} text-primary-foreground`}
                      >
                        <span className="w-2 h-2 rounded-full bg-primary-foreground/80 animate-pulse-glow" />
                        {colorLabel}
                      </motion.div>
                    )}
                  </motion.div>
                </AnimatePresence>

                {/* Grade breakdown */}
                <div className="mt-8 grid grid-cols-4 gap-2 text-xs">
                  {[
                    { label: "Hijau", desc: "> 3.80", color: "bg-ips-hijau" },
                    { label: "Biru", desc: "3.50-3.79", color: "bg-ips-biru" },
                    { label: "Kuning", desc: "3.00-3.49", color: "bg-ips-kuning" },
                    { label: "Merah", desc: "< 3.00", color: "bg-ips-merah" },
                  ].map(c => (
                    <div key={c.label} className="flex flex-col items-center gap-1">
                      <div className={`w-3 h-3 rounded-full ${c.color}`} />
                      <span className="font-medium">{c.label}</span>
                      <span className="text-muted-foreground">{c.desc}</span>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Submit */}
              {ips !== null && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <Button onClick={handleSubmit} className="w-full h-12 text-base gap-2" disabled={submitted}>
                    <Send className="w-4 h-4" />
                    {submitted ? "Data Tersimpan ✓" : "Simpan Hasil"}
                  </Button>
                </motion.div>
              )}
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
};

export default Index;
