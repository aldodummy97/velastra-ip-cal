import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, RefreshCw, BookOpen } from "lucide-react";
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

  // New item states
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
    if (!newCourseName || !selectedClass) return;
    const { error } = await supabase.from("courses").insert({ name: newCourseName, sks: parseInt(newCourseSks), class_id: selectedClass });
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

      <div className="grid lg:grid-cols-3 gap-6">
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

        {/* Courses */}
        <Card className="p-5 space-y-4">
          <h3 className="font-semibold text-sm">Mata Kuliah</h3>
          {selectedClass ? (
            <>
              <div className="space-y-2">
                <Input placeholder="Nama Mata Kuliah" value={newCourseName} onChange={e => setNewCourseName(e.target.value)} />
                <div className="flex gap-2">
                  <Input type="number" min={1} max={6} placeholder="SKS" value={newCourseSks} onChange={e => setNewCourseSks(e.target.value)} className="w-20" />
                  <Button size="sm" onClick={addCourse} className="flex-1 gap-1"><Plus className="w-3.5 h-3.5" /> Tambah</Button>
                </div>
              </div>
              <div className="space-y-1.5 max-h-60 overflow-auto">
                {courses.map(c => (
                  <div key={c.id} className="flex items-center justify-between p-2 rounded-lg text-sm hover:bg-accent">
                    <span>{c.name} <span className="text-muted-foreground">({c.sks} SKS)</span></span>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => deleteCourse(c.id)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
                {courses.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">Belum ada mata kuliah</p>}
              </div>
            </>
          ) : (
            <p className="text-xs text-muted-foreground text-center py-8">Pilih kelas dulu</p>
          )}
        </Card>
      </div>
    </div>
  );
}
