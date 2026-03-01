import { useState, useEffect, useRef } from "react";
import * as XLSX from "xlsx";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, RefreshCw, BookOpen, Upload, Download, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";

interface Semester { id: string; name: string; academic_year: string; is_active: boolean; }
interface ClassItem { id: string; name: string; semester_id: string; }
interface Course { id: string; name: string; sks: number; class_id: string; }

export function CurriculumManager() {
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedSemester, setSelectedSemester] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [newSemName, setNewSemName] = useState("");
  const [newSemYear, setNewSemYear] = useState("");
  const [newClassName, setNewClassName] = useState("");
  const [newCourseName, setNewCourseName] = useState("");
  const [newCourseSks, setNewCourseSks] = useState("2");

  const fetchSemesters = async () => {
    const { data } = await supabase.from("semesters").select("*").order("created_at", { ascending: false });
    if (data) setSemesters(data);
  };

  const fetchClasses = async () => {
    if (!selectedSemester) { setClasses([]); return; }
    const { data } = await supabase.from("classes").select("*").eq("semester_id", selectedSemester);
    if (data) setClasses(data);
  };

  const fetchCourses = async () => {
    if (!selectedClass) { setCourses([]); return; }
    const { data } = await supabase.from("courses").select("*").eq("class_id", selectedClass);
    if (data) setCourses(data);
  };

  useEffect(() => { fetchSemesters(); }, []);
  useEffect(() => { fetchClasses(); setSelectedClass(""); }, [selectedSemester]);
  useEffect(() => { fetchCourses(); }, [selectedClass]);

  const addSemester = async () => {
    if (!newSemName || !newSemYear) return;
    const { error } = await supabase.from("semesters").insert({ name: newSemName, academic_year: newSemYear });
    if (error) toast.error("Gagal menambah semester");
    else { toast.success("Semester ditambahkan"); setNewSemName(""); setNewSemYear(""); fetchSemesters(); }
  };

  const addClass = async () => {
    if (!newClassName || !selectedSemester) return;
    const { error } = await supabase.from("classes").insert({ name: newClassName, semester_id: selectedSemester });
    if (error) toast.error("Gagal menambah kelas");
    else { toast.success("Kelas ditambahkan"); setNewClassName(""); fetchClasses(); }
  };

  const addCourse = async () => {
    const trimmedName = newCourseName.trim();
    if (!trimmedName || !selectedClass) { toast.error("Nama mata kuliah tidak boleh kosong"); return; }
    const sksNum = parseInt(newCourseSks);
    if (isNaN(sksNum) || sksNum < 1 || sksNum > 6) { toast.error("SKS harus antara 1-6"); return; }
    const { error } = await supabase.from("courses").insert({ name: trimmedName, sks: sksNum, class_id: selectedClass });
    if (error) toast.error("Gagal menambah mata kuliah");
    else { toast.success("Mata kuliah ditambahkan"); setNewCourseName(""); setNewCourseSks("2"); fetchCourses(); }
  };

  const deleteSemester = async (id: string) => {
    await supabase.from("semesters").delete().eq("id", id);
    fetchSemesters(); toast.success("Semester dihapus");
  };

  const deleteClass = async (id: string) => {
    await supabase.from("classes").delete().eq("id", id);
    fetchClasses(); toast.success("Kelas dihapus");
  };

  const deleteCourse = async (id: string) => {
    await supabase.from("courses").delete().eq("id", id);
    fetchCourses(); toast.success("Mata kuliah dihapus");
  };

  const resetAll = async () => {
    if (!confirm("Yakin ingin mereset semua kurikulum? Data mahasiswa terkait juga akan terhapus.")) return;
    await supabase.from("semesters").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    fetchSemesters();
    setClasses([]);
    setCourses([]);
    toast.success("Kurikulum direset");
  };

  // Import CSV: format "nama_mk,sks" per line
  const handleImportCourses = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedClass) return;

    setImporting(true);
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<{ nama_mk: string; sks: number }>(sheet);

      const coursesToInsert = rows
        .map(row => ({
          name: String(row.nama_mk || "").trim(),
          sks: parseInt(String(row.sks)) || 2,
          class_id: selectedClass,
        }))
        .filter(c => c.name);

      if (coursesToInsert.length === 0) {
        toast.error("Tidak ada data valid ditemukan");
        return;
      }

      const { error } = await supabase.from("courses").insert(coursesToInsert);
      if (error) {
        toast.error("Gagal mengimpor data");
      } else {
        toast.success(`${coursesToInsert.length} mata kuliah berhasil diimpor`);
        fetchCourses();
      }
    } catch {
      toast.error("Gagal membaca file");
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const downloadTemplate = () => {
    const templateData = [
      { nama_mk: "Pengantar Akuntansi", sks: 3 },
      { nama_mk: "Ekonomi Mikro", sks: 3 },
      { nama_mk: "Statistika", sks: 2 },
    ];
    const ws = XLSX.utils.json_to_sheet(templateData);
    ws["!cols"] = [{ wch: 30 }, { wch: 8 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Mata Kuliah");
    XLSX.writeFile(wb, "template_matakuliah.xlsx");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-primary" /> Manajemen Kurikulum
        </h2>
        <Button variant="destructive" size="sm" onClick={resetAll} className="gap-1">
          <RefreshCw className="w-3.5 h-3.5" /> Reset
        </Button>
      </div>

      {/* Semester & Kelas — 2 kolom */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Semesters */}
        <Card className="p-5 space-y-4">
          <h3 className="font-semibold text-sm">Semester</h3>
          <div className="space-y-2">
            <Input placeholder="Nama (cth: Semester 1)" value={newSemName} onChange={e => setNewSemName(e.target.value)} />
            <Input placeholder="Tahun (cth: 2024/2025)" value={newSemYear} onChange={e => setNewSemYear(e.target.value)} />
            <Button size="sm" onClick={addSemester} className="w-full gap-1"><Plus className="w-3.5 h-3.5" /> Tambah</Button>
          </div>
          <div className="space-y-1.5 max-h-60 overflow-auto">
            {semesters.map(s => (
              <div key={s.id} className={`flex items-center justify-between p-2 rounded-lg text-sm cursor-pointer hover:bg-accent ${selectedSemester === s.id ? "bg-accent font-medium" : ""}`}
                onClick={() => setSelectedSemester(s.id)}>
                <span>{s.name} ({s.academic_year})</span>
                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={e => { e.stopPropagation(); deleteSemester(s.id); }}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            ))}
          </div>
        </Card>

        {/* Classes */}
        <Card className="p-5 space-y-4">
          <h3 className="font-semibold text-sm">Kelas</h3>
          {selectedSemester ? (
            <>
              <div className="flex gap-2">
                <Input placeholder="Nama kelas (cth: A)" value={newClassName} onChange={e => setNewClassName(e.target.value)} />
                <Button size="sm" onClick={addClass}><Plus className="w-3.5 h-3.5" /></Button>
              </div>
              <div className="space-y-1.5 max-h-60 overflow-auto">
                {classes.map(c => (
                  <div key={c.id} className={`flex items-center justify-between p-2 rounded-lg text-sm cursor-pointer hover:bg-accent ${selectedClass === c.id ? "bg-accent font-medium" : ""}`}
                    onClick={() => setSelectedClass(c.id)}>
                    <span>{c.name}</span>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={e => { e.stopPropagation(); deleteClass(c.id); }}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
                {classes.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">Belum ada kelas</p>}
              </div>
            </>
          ) : (
            <p className="text-xs text-muted-foreground text-center py-8">Pilih semester dulu</p>
          )}
        </Card>
      </div>

      {/* Mata Kuliah — full width */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm">Mata Kuliah</h3>
          {selectedClass && (
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={downloadTemplate} className="gap-1.5 text-xs">
                <Download className="w-3.5 h-3.5" /> Template CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={importing}
                className="gap-1.5 text-xs"
              >
                {importing ? (
                  <div className="w-3.5 h-3.5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                Import CSV
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={handleImportCourses}
              />
            </div>
          )}
        </div>

        {selectedClass ? (
          <>
            <div className="flex gap-2">
              <Input placeholder="Nama Mata Kuliah" value={newCourseName} onChange={e => setNewCourseName(e.target.value)} className="flex-1" />
              <Input type="text" inputMode="numeric" pattern="[0-9]*" placeholder="SKS" value={newCourseSks} onChange={e => { const v = e.target.value.replace(/[^0-9]/g, ""); setNewCourseSks(v); }} className="w-20" />
              <Button size="sm" onClick={addCourse} className="gap-1"><Plus className="w-3.5 h-3.5" /> Tambah</Button>
            </div>

            {courses.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">No</TableHead>
                    <TableHead>Mata Kuliah</TableHead>
                    <TableHead className="w-[80px] text-center">SKS</TableHead>
                    <TableHead className="w-[60px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {courses.map((c, i) => (
                    <TableRow key={c.id}>
                      <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell className="text-center">{c.sks}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteCourse(c.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-xs text-muted-foreground text-center py-6">Belum ada mata kuliah. Tambah manual atau import CSV.</p>
            )}
          </>
        ) : (
          <div className="text-center py-10 space-y-2">
            <FileSpreadsheet className="w-8 h-8 text-muted-foreground/40 mx-auto" />
            <p className="text-xs text-muted-foreground">Pilih semester dan kelas untuk mengelola mata kuliah</p>
          </div>
        )}
      </Card>
    </div>
  );
}
