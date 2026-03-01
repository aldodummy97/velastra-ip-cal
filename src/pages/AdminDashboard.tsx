import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { CurriculumManager } from "@/components/admin/CurriculumManager";
import { StudentMonitor } from "@/components/admin/StudentMonitor";
import { SettingsPanel } from "@/components/admin/SettingsPanel";
import { GraduationCap, LogOut, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useAuthReady } from "@/hooks/useAuthReady";
import { useEffect } from "react";

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("monitor");
  const navigate = useNavigate();
  const { user, isReady, isAdmin } = useAuthReady({ requireAdmin: true });

  useEffect(() => {
    if (isReady && (!user || isAdmin === false)) {
      if (isAdmin === false) {
        toast.error("Akses ditolak: Anda bukan admin");
      }
      navigate("/admin");
    }
  }, [isReady, user, isAdmin, navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Berhasil logout");
    navigate("/admin");
  };

  if (!isReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Memuat dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AdminSidebar activeTab={activeTab} onTabChange={setActiveTab} />
        <div className="flex-1 flex flex-col">
          <header className="h-14 border-b border-border flex items-center justify-between px-4">
            <div className="flex items-center gap-3">
              <SidebarTrigger />
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-primary" />
                <span className="font-semibold text-sm">Velastra Admin</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground">{user.email}</span>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-1">
                <LogOut className="w-3.5 h-3.5" /> Keluar
              </Button>
            </div>
          </header>

          <main className="flex-1 p-6 overflow-auto">
            {activeTab === "monitor" && <StudentMonitor />}
            {activeTab === "curriculum" && <CurriculumManager />}
            {activeTab === "settings" && <SettingsPanel />}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default AdminDashboard;
