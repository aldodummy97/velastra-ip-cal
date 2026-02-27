import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { CurriculumManager } from "@/components/admin/CurriculumManager";
import { StudentMonitor } from "@/components/admin/StudentMonitor";
import { SettingsPanel } from "@/components/admin/SettingsPanel";
import { GraduationCap, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("monitor");
  const [user, setUser] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const checkAdminAccess = async (userId: string) => {
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId);
      
      const isAdmin = roles?.some(r => r.role === "admin");
      if (!isAdmin) {
        toast.error("Akses ditolak: Anda bukan admin");
        await supabase.auth.signOut();
        navigate("/admin");
        return false;
      }
      return true;
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        setUser(null);
        navigate("/admin");
        return;
      }
      // Only do role check on initial sign-in, not on token refresh
      if (event === "SIGNED_IN" || event === "INITIAL_SESSION") {
        const allowed = await checkAdminAccess(session.user.id);
        if (allowed) setUser(session.user);
      } else if (event === "TOKEN_REFRESHED") {
        // Keep existing user on token refresh
        setUser(prev => prev ?? session.user);
      }
    });

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) {
        navigate("/admin");
        return;
      }
      const allowed = await checkAdminAccess(session.user.id);
      if (allowed) setUser(session.user);
      else navigate("/admin");
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Berhasil logout");
    navigate("/admin");
  };

  if (!user) return null;

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AdminSidebar activeTab={activeTab} onTabChange={setActiveTab} />
        <div className="flex-1 flex flex-col">
          {/* Top bar */}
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

          {/* Content */}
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
