import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Shield, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function AdminPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    checkAdmin();
  }, [user]);

  const checkAdmin = async () => {
    if (!user) return;
    const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
    const admin = data?.some((r: any) => r.role === "admin");
    setIsAdmin(!!admin);
    if (admin) fetchReports();
    else setLoading(false);
  };

  const fetchReports = async () => {
    const { data, error } = await supabase
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error) setReports(data || []);
    setLoading(false);
  };

  const updateReport = async (id: string, status: string) => {
    const { error } = await supabase.from("reports").update({ status }).eq("id", id);
    if (error) {
      toast.error("Failed to update report");
    } else {
      toast.success(`Report ${status}`);
      fetchReports();
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Shield className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-xl font-display font-semibold text-foreground">Admin Access Required</h1>
          <p className="text-muted-foreground mt-1">You don't have permission to view this page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-display font-bold text-foreground mb-6">Admin - Reports</h1>
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>
        ) : reports.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">No reports to review</p>
        ) : (
          <div className="space-y-3">
            {reports.map((r) => (
              <div key={r.id} className="bg-card border rounded-xl p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">Report #{r.id.slice(0, 8)}</p>
                    <p className="text-xs text-muted-foreground mt-1">Reason: {r.reason}</p>
                    <p className="text-xs text-muted-foreground">Status: <span className={r.status === "pending" ? "text-streak-fire" : "text-online"}>{r.status}</span></p>
                    <p className="text-xs text-muted-foreground">Reporter: {r.reporter_id.slice(0, 8)}...</p>
                    <p className="text-xs text-muted-foreground">Reported: {r.reported_user_id.slice(0, 8)}...</p>
                    {r.message_id && <p className="text-xs text-muted-foreground">Message: {r.message_id.slice(0, 8)}...</p>}
                    <p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString()}</p>
                  </div>
                  {r.status === "pending" && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => updateReport(r.id, "reviewed")}>
                        <CheckCircle className="w-3.5 h-3.5 mr-1" /> Reviewed
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => updateReport(r.id, "dismissed")}>
                        <XCircle className="w-3.5 h-3.5 mr-1" /> Dismiss
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
