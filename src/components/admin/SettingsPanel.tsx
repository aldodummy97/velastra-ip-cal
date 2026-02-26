import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Settings, Key } from "lucide-react";
import { toast } from "sonner";

export function SettingsPanel() {
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const updateCredentials = async () => {
    setLoading(true);
    const updates: any = {};
    if (newEmail) updates.email = newEmail;
    if (newPassword) updates.password = newPassword;

    if (Object.keys(updates).length === 0) {
      toast.error("Masukkan email atau password baru");
      setLoading(false);
      return;
    }

    const { error } = await supabase.auth.updateUser(updates);
    if (error) toast.error("Gagal update: " + error.message);
    else {
      toast.success("Kredensial berhasil diperbarui");
      setNewEmail("");
      setNewPassword("");
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6 max-w-lg">
      <h2 className="text-2xl font-bold flex items-center gap-2">
        <Settings className="w-6 h-6 text-primary" /> Pengaturan
      </h2>

      <Card className="p-6 space-y-4">
        <h3 className="font-semibold flex items-center gap-2">
          <Key className="w-4 h-4 text-primary" /> Ubah Kredensial Admin
        </h3>
        <div className="space-y-3">
          <div>
            <Label>Email Baru (opsional)</Label>
            <Input type="email" placeholder="admin-baru@velastra.id" value={newEmail} onChange={e => setNewEmail(e.target.value)} />
          </div>
          <div>
            <Label>Password Baru (opsional)</Label>
            <Input type="password" placeholder="••••••••" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
          </div>
          <Button onClick={updateCredentials} disabled={loading} className="w-full">
            {loading ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
