import { useAuth } from "@/contexts/AuthContext";
import AuthPage from "./AuthPage";
import ChatPage from "./ChatPage";
import { Loader2 } from "lucide-react";

export default function Index() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-4">
            <span className="text-primary-foreground font-display text-2xl font-bold">S</span>
          </div>
          <Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" />
        </div>
      </div>
    );
  }

  return user ? <ChatPage /> : <AuthPage />;
}
