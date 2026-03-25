import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useConversations, useCreateConversation } from "@/hooks/useChat";
import { useFriends, useFriendRequests } from "@/hooks/useFriends";
import { useProfile, useUpdateProfile } from "@/hooks/useProfile";
import { useTheme } from "@/contexts/ThemeContext";
import ChatSidebar from "@/components/chat/ChatSidebar";
import ChatView from "@/components/chat/ChatView";
import FriendsPanel from "@/components/chat/FriendsPanel";
import ProfilePanel from "@/components/chat/ProfilePanel";
import { supabase } from "@/integrations/supabase/client";
import { Menu, Users, UserCircle } from "lucide-react";

export default function ChatPage() {
  const { user } = useAuth();
  const { data: conversations, isLoading } = useConversations();
  const { data: profile } = useProfile();
  const updateProfile = useUpdateProfile();
  const { theme, toggleTheme } = useTheme();
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [showSidebar, setShowSidebar] = useState(true);
  const [rightPanel, setRightPanel] = useState<"none" | "friends" | "profile">("none");

  // Set online presence
  useEffect(() => {
    if (user) {
      updateProfile.mutate({ is_online: true });
      const handleBeforeUnload = () => {
        navigator.sendBeacon && supabase.from("profiles").update({ is_online: false, last_seen_at: new Date().toISOString() }).eq("user_id", user.id);
      };
      window.addEventListener("beforeunload", handleBeforeUnload);
      return () => {
        window.removeEventListener("beforeunload", handleBeforeUnload);
        updateProfile.mutate({ is_online: false });
      };
    }
  }, [user]);

  // Sync theme preference from profile
  useEffect(() => {
    if (profile?.theme_preference && profile.theme_preference !== theme) {
      const root = document.documentElement;
      root.classList.remove("light", "dark");
      root.classList.add(profile.theme_preference);
    }
  }, [profile?.theme_preference]);

  const selectedConversation = conversations?.find((c: any) => c.id === selectedConversationId);

  return (
    <div className="h-screen flex overflow-hidden bg-background">
      {/* Mobile header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-12 bg-card border-b flex items-center px-3 z-50">
        <button onClick={() => setShowSidebar(!showSidebar)} className="p-1.5">
          <Menu className="w-5 h-5 text-foreground" />
        </button>
        <span className="font-display font-bold text-foreground ml-2">Sculk</span>
        <div className="ml-auto flex gap-2">
          <button onClick={() => setRightPanel(rightPanel === "friends" ? "none" : "friends")} className="p-1.5">
            <Users className="w-5 h-5 text-muted-foreground" />
          </button>
          <button onClick={() => setRightPanel(rightPanel === "profile" ? "none" : "profile")} className="p-1.5">
            <UserCircle className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>
      </div>

      {/* Sidebar */}
      <div className={`${showSidebar ? "flex" : "hidden"} md:flex flex-col w-full md:w-72 lg:w-80 border-r bg-card shrink-0 md:relative fixed inset-0 z-40 md:z-0 pt-12 md:pt-0`}>
        <ChatSidebar
          conversations={conversations || []}
          selectedId={selectedConversationId}
          onSelect={(id) => { setSelectedConversationId(id); setShowSidebar(false); }}
          onOpenFriends={() => { setRightPanel("friends"); setShowSidebar(false); }}
          onOpenProfile={() => { setRightPanel("profile"); setShowSidebar(false); }}
          profile={profile}
          theme={theme}
          onToggleTheme={() => {
            toggleTheme();
            updateProfile.mutate({ theme_preference: theme === "light" ? "dark" : "light" });
          }}
          isLoading={isLoading}
        />
      </div>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0 pt-12 md:pt-0">
        {selectedConversation ? (
          <ChatView
            conversation={selectedConversation}
            currentUserId={user?.id || ""}
            onBack={() => { setSelectedConversationId(null); setShowSidebar(true); }}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <span className="text-primary font-display text-3xl font-bold">S</span>
              </div>
              <h2 className="text-xl font-display font-semibold text-foreground">Welcome to Sculk</h2>
              <p className="text-muted-foreground mt-1">Select a chat or start a new conversation</p>
            </div>
          </div>
        )}
      </div>

      {/* Right panel */}
      {rightPanel !== "none" && (
        <div className="fixed md:relative inset-0 md:inset-auto z-50 md:z-0 md:w-80 lg:w-96 border-l bg-card md:flex flex-col pt-12 md:pt-0">
          <div className="absolute inset-0 bg-background/50 md:hidden" onClick={() => setRightPanel("none")} />
          <div className="relative z-10 w-80 ml-auto md:w-full h-full bg-card overflow-y-auto">
            {rightPanel === "friends" && <FriendsPanel onClose={() => setRightPanel("none")} onStartChat={(userId) => setSelectedConversationId(userId)} />}
            {rightPanel === "profile" && <ProfilePanel onClose={() => setRightPanel("none")} />}
          </div>
        </div>
      )}
    </div>
  );
}
