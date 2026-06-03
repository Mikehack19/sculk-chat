import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useUpdateProfile } from "@/hooks/useProfile";
import { MessageSquarePlus, Users, UserCircle, Sun, Moon, LogOut, Search, Loader2, Hash, Gamepad2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import NewChatDialog from "./NewChatDialog";
import PublicRoomsPanel from "./PublicRoomsPanel";
import { formatDistanceToNow } from "date-fns";

interface ChatSidebarProps {
  conversations: any[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpenFriends: () => void;
  onOpenProfile: () => void;
  profile: any;
  theme: string;
  onToggleTheme: () => void;
  isLoading: boolean;
}

export default function ChatSidebar({
  conversations,
  selectedId,
  onSelect,
  onOpenFriends,
  onOpenProfile,
  profile,
  theme,
  onToggleTheme,
  isLoading,
}: ChatSidebarProps) {
  const { signOut, user } = useAuth();
  const [search, setSearch] = useState("");
  const [showNewChat, setShowNewChat] = useState(false);
  const [tab, setTab] = useState<"chats" | "rooms">("chats");

  const filtered = conversations.filter((c: any) => {
    if (!search) return true;
    const name = getConversationName(c, user?.id || "");
    return name.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b hidden md:block">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-display text-sm font-bold">S</span>
            </div>
            <span className="font-display font-bold text-lg text-foreground">Sculk</span>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={onToggleTheme} className="p-2 rounded-lg hover:bg-muted transition-colors" title="Toggle theme">
              {theme === "light" ? <Moon className="w-4 h-4 text-muted-foreground" /> : <Sun className="w-4 h-4 text-muted-foreground" />}
            </button>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="p-3 space-y-2">
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => setShowNewChat(true)}>
            <MessageSquarePlus className="w-3.5 h-3.5 mr-1" /> New Chat
          </Button>
          <Button size="sm" variant="outline" onClick={onOpenFriends} title="Friends">
            <Users className="w-3.5 h-3.5" />
          </Button>
          <Button size="sm" variant="outline" onClick={onOpenProfile} title="Profile">
            <UserCircle className="w-3.5 h-3.5" />
          </Button>
          <a href="/arcade.html" target="_blank" rel="noopener">
            <Button size="sm" variant="outline" title="Play Games">
              <Gamepad2 className="w-3.5 h-3.5" />
            </Button>
          </a>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            placeholder="Search chats..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-sm"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b mx-3 mb-1">
        <button
          onClick={() => setTab("chats")}
          className={`flex-1 py-1.5 text-xs font-semibold transition-colors ${tab === "chats" ? "border-b-2 border-primary text-primary" : "text-muted-foreground hover:text-foreground"}`}
        >
          Chats
        </button>
        <button
          onClick={() => setTab("rooms")}
          className={`flex-1 py-1.5 text-xs font-semibold flex items-center justify-center gap-1 transition-colors ${tab === "rooms" ? "border-b-2 border-primary text-primary" : "text-muted-foreground hover:text-foreground"}`}
        >
          <Hash className="w-3 h-3" /> Public Rooms
        </button>
      </div>

      {/* Conversations / Rooms list */}
      <div className="flex-1 overflow-y-auto sculk-scrollbar">
        {tab === "rooms" ? (
          <PublicRoomsPanel selectedId={selectedId} onSelect={onSelect} />
        ) : isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-8 px-4">
            <p className="text-sm text-muted-foreground">
              {search ? "No chats found" : "No conversations yet"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Start by adding friends!
            </p>
          </div>
        ) : (
          filtered.map((conv: any) => (
            <ConversationItem
              key={conv.id}
              conversation={conv}
              isSelected={conv.id === selectedId}
              currentUserId={user?.id || ""}
              onClick={() => onSelect(conv.id)}
            />
          ))
        )}
      </div>

      {/* User bar */}
      <div className="p-3 border-t">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-semibold text-primary">
            {profile?.display_name?.[0]?.toUpperCase() || "?"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{profile?.display_name || "Loading..."}</p>
            <p className="text-xs text-muted-foreground truncate">@{profile?.username}</p>
          </div>
          <button onClick={signOut} className="p-2 rounded-lg hover:bg-muted transition-colors" title="Sign out">
            <LogOut className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      <NewChatDialog open={showNewChat} onOpenChange={setShowNewChat} onCreated={(id) => { onSelect(id); setShowNewChat(false); }} />
    </div>
  );
}

function getConversationName(conv: any, currentUserId: string): string {
  if (conv.type === "group") return conv.name || "Group Chat";
  const otherMember = conv.members?.find((m: any) => m.user_id !== currentUserId);
  return otherMember?.profile?.display_name || "Chat";
}

function ConversationItem({ conversation, isSelected, currentUserId, onClick }: any) {
  const name = getConversationName(conversation, currentUserId);
  const lastMsg = conversation.last_message;
  const isGroup = conversation.type === "group";

  // Get other user's online status for DMs
  const otherMember = conversation.members?.find((m: any) => m.user_id !== currentUserId);
  const isOnline = !isGroup && otherMember?.profile?.is_online;

  return (
    <button
      onClick={onClick}
      className={`w-full px-3 py-2.5 flex items-center gap-3 hover:bg-muted/50 transition-colors text-left ${isSelected ? "bg-muted" : ""}`}
    >
      <div className="relative shrink-0">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold ${isGroup ? "bg-accent/20 text-accent" : "bg-primary/20 text-primary"}`}>
          {isGroup ? "#" : name[0]?.toUpperCase() || "?"}
        </div>
        {!isGroup && (
          <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card ${isOnline ? "bg-online" : "bg-offline"}`} />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-foreground truncate">{name}</span>
          {lastMsg && (
            <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
              {formatDistanceToNow(new Date(lastMsg.created_at), { addSuffix: false })}
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground truncate mt-0.5">
          {lastMsg?.deleted_at ? "Message deleted" : lastMsg?.content || "No messages yet"}
        </p>
      </div>
    </button>
  );
}
