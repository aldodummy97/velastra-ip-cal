import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Trash2, Download, Users, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { motion } from "framer-motion";

const COLOR_MAP: Record<string, string> = {
  Hijau: "hsl(152, 60%, 45%)",
  Biru: "hsl(215, 75%, 55%)",
  Kuning: "hsl(42, 90%, 55%)",
  Merah: "hsl(0, 75%, 55%)",
};

interface StudentResult {
  id: string;
  nim: string;
  name: string;
  color_label: string;
  created_at: string;
  class_id: string;
  semester_id: string;
  classes?: { name: string } | null;
  semesters?: { name: string; academic_year: string } | null;
}

export function StudentMonitor() {
  const [results, setResults] = useState<StudentResult[]>([]);
  const [semesters, setSemesters] = useState<{ id: string; name: string; academic_year: string }[]>([]);
  const [classes, setClasses] = useState<{ id: string; name: string; semester_id: string }[]>([]);
  const [search, setSearch] = useState("");
  const [filterColor, setFilterColor] = useState("all");
  const [filterSemester, setFilterSemester] = useState("all");
  const [filterClass, setFilterClass] = useState("all");
  const [loading, setLoading] = useState(true);

  const fetchResults = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("student_results")
      .select("*, classes(name), semesters(name, academic_year)")
      .order("created_at", { ascending: false });

    if (data) setResults(data as any);
    setLoading(false);
  };

  useEffect(() => {
    fetchResults();
    supabase.from("semesters").select("*").order("created_at").then(({ data }) => { if (data) setSemesters(data); });
    supabase.from("classes").select("*").order("name").then(({ data }) => { if (data) setClasses(data); });
  }, []);

  const filteredClasses = filterSemester === "all" ? classes : classes.filter(c => c.semester_id === filterSemester);

  const filtered = results.filter(r => {
    const matchSearch = !search || r.nim.includes(search) || r.name.toLowerCase().includes(search.toLowerCase());
    const matchColor = filterColor === "all" || r.color_label === filterColor;
    const matchSemester = filterSemester === "all" || r.semester_id === filterSemester;
    const matchClass = filterClass === "all" || r.class_id === filterClass;
    return matchSearch && matchColor && matchSemester && matchClass;
  });

  const colorCounts = filtered.reduce((acc, r) => {
    acc[r.color_label] = (acc[r.color_label] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const pieData = Object.entries(colorCounts).map(([name, value]) => ({ name, value }));

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("student_results").delete().eq("id", id);
    if (error) toast.error("Gagal menghapus");
    else { toast.success("Data dihapus"); fetchResults(); }
  };

  const handleExport = () => {
    const csv = [
      "NIM,Nama,Kelas,Semester,Warna,Tanggal",
      ...filtered.map(r =>
        `${r.nim},"${r.name}",${(r.classes as any)?.name ?? ""},${(r.semesters as any)?.name ?? ""},${r.color_label},${new Date(r.created_at).toLocaleDateString("id-ID")}`
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "velastra-data.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Monitoring Mahasiswa</h2>
        <Button variant="outline" size="sm" className="gap-2" onClick={handleExport}>
          <Download className="w-4 h-4" /> Export CSV
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <Users className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="text-2xl font-bold">{filtered.length}</p>
            <p className="text-xs text-muted-foreground">Total Data</p>
          </div>
        </Card>
        {["Hijau", "Biru", "Kuning", "Merah"].map(c => (
          <Card key={c} className="p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center`} style={{ backgroundColor: COLOR_MAP[c] + "20" }}>
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: COLOR_MAP[c] }} />
            </div>
            <div>
              <p className="text-2xl font-bold">{colorCounts[c] || 0}</p>
              <p className="text-xs text-muted-foreground">{c}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Pie Chart */}
        <Card className="p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" /> Distribusi Warna
          </h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={COLOR_MAP[entry.name] || "#888"} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-center text-muted-foreground py-10 text-sm">Belum ada data</p>
          )}
        </Card>

        {/* Table */}
        <Card className="p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Cari NIM atau Nama..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={filterSemester} onValueChange={(val) => { setFilterSemester(val); setFilterClass("all"); }}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Semester" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Semester</SelectItem>
                {semesters.map(s => (
                  <SelectItem key={s.id} value={s.id}>{s.name} ({s.academic_year})</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterClass} onValueChange={setFilterClass}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Kelas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Kelas</SelectItem>
                {filteredClasses.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterColor} onValueChange={setFilterColor}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua</SelectItem>
                <SelectItem value="Hijau">Hijau</SelectItem>
                <SelectItem value="Biru">Biru</SelectItem>
                <SelectItem value="Kuning">Kuning</SelectItem>
                <SelectItem value="Merah">Merah</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-auto max-h-[400px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>NIM</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead>Kelas</TableHead>
                  <TableHead>Semester</TableHead>
                  <TableHead>Warna</TableHead>
                  <TableHead className="w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-sm">{r.nim}</TableCell>
                    <TableCell>{r.name}</TableCell>
                    <TableCell>{(r.classes as any)?.name ?? "-"}</TableCell>
                    <TableCell>{(r.semesters as any)?.name ?? "-"}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLOR_MAP[r.color_label] }} />
                        {r.color_label}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(r.id)} className="h-8 w-8 text-destructive hover:text-destructive">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      {loading ? "Memuat..." : "Tidak ada data"}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>
    </div>
  );
}
