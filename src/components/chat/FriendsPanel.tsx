import { useState } from "react";
import { useFriends, useFriendRequests, useAcceptFriendRequest, useRejectFriendRequest, useSendFriendRequest, useRemoveFriend, useBlockUser, useBlocks, useUnblockUser } from "@/hooks/useFriends";
import { useSearchUsers } from "@/hooks/useProfile";
import { useCreateConversation } from "@/hooks/useChat";
import { useStreakForFriend } from "@/hooks/useStreaks";
import { useAuth } from "@/contexts/AuthContext";
import { X, Search, UserPlus, Check, XIcon, MessageSquare, Flame, Ban, UserMinus, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface FriendsPanelProps {
  onClose: () => void;
  onStartChat: (conversationId: string) => void;
}

export default function FriendsPanel({ onClose, onStartChat }: FriendsPanelProps) {
  const { user } = useAuth();
  const { data: friends, isLoading } = useFriends();
  const { data: requests } = useFriendRequests();
  const { data: blocks } = useBlocks();
  const acceptRequest = useAcceptFriendRequest();
  const rejectRequest = useRejectFriendRequest();
  const sendRequest = useSendFriendRequest();
  const removeFriend = useRemoveFriend();
  const blockUser = useBlockUser();
  const unblockUser = useUnblockUser();
  const createConversation = useCreateConversation();
  const [searchQuery, setSearchQuery] = useState("");
  const { data: searchResults } = useSearchUsers(searchQuery);

  const handleStartChat = async (friendUserId: string) => {
    const conv = await createConversation.mutateAsync({ type: "dm", memberIds: [friendUserId] });
    onStartChat(conv.id);
  };

  const handleSendRequest = (userId: string) => {
    sendRequest.mutate(userId, {
      onSuccess: () => toast.success("Friend request sent!"),
      onError: (e: any) => toast.error(e.message || "Failed to send request"),
    });
  };

  const filteredSearch = searchResults?.filter(
    (u: any) => u.user_id !== user?.id && !blocks?.some((b: any) => b.blocked_id === u.user_id)
  );

  return (
    <div className="flex flex-col h-full">
      <div className="h-14 border-b flex items-center px-4 justify-between shrink-0">
        <h3 className="font-display font-semibold text-foreground">Friends</h3>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted"><X className="w-4 h-4" /></button>
      </div>

      <Tabs defaultValue="friends" className="flex-1 flex flex-col">
        <TabsList className="mx-3 mt-3">
          <TabsTrigger value="friends" className="flex-1 text-xs">
            Friends {friends?.length ? `(${friends.length})` : ""}
          </TabsTrigger>
          <TabsTrigger value="requests" className="flex-1 text-xs">
            Requests {requests?.incoming?.length ? `(${requests.incoming.length})` : ""}
          </TabsTrigger>
          <TabsTrigger value="search" className="flex-1 text-xs">Add</TabsTrigger>
          <TabsTrigger value="blocked" className="flex-1 text-xs">Blocked</TabsTrigger>
        </TabsList>

        <TabsContent value="friends" className="flex-1 overflow-y-auto sculk-scrollbar px-3 pb-3">
          {!friends?.length ? (
            <div className="text-center py-8 text-sm text-muted-foreground">
              <p>No friends yet</p>
              <p className="text-xs mt-1">Search for people to add!</p>
            </div>
          ) : (
            <div className="space-y-1 mt-2">
              {friends.map((f: any) => (
                <FriendItem
                  key={f.id}
                  friend={f}
                  onChat={() => handleStartChat(f.friend_profile.user_id)}
                  onRemove={() => removeFriend.mutate(f.id)}
                  onBlock={() => blockUser.mutate(f.friend_profile.user_id)}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="requests" className="flex-1 overflow-y-auto sculk-scrollbar px-3 pb-3">
          {requests?.incoming?.length ? (
            <div className="space-y-1 mt-2">
              <p className="text-xs text-muted-foreground font-medium px-1 mb-2">Incoming</p>
              {requests.incoming.map((r: any) => (
                <div key={r.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-semibold text-primary">
                    {r.sender?.display_name?.[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{r.sender?.display_name}</p>
                    <p className="text-xs text-muted-foreground">@{r.sender?.username}</p>
                  </div>
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => acceptRequest.mutate(r.id)}>
                    <Check className="w-4 h-4 text-online" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => rejectRequest.mutate(r.id)}>
                    <XIcon className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-sm text-muted-foreground">No pending requests</div>
          )}
          {requests?.outgoing?.length ? (
            <div className="space-y-1 mt-4">
              <p className="text-xs text-muted-foreground font-medium px-1 mb-2">Sent</p>
              {requests.outgoing.map((r: any) => (
                <div key={r.id} className="flex items-center gap-3 p-2 rounded-lg">
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-semibold text-muted-foreground">
                    {r.receiver?.display_name?.[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-foreground">{r.receiver?.display_name}</p>
                    <p className="text-xs text-muted-foreground">Pending...</p>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </TabsContent>

        <TabsContent value="search" className="flex-1 overflow-y-auto sculk-scrollbar px-3 pb-3">
          <div className="relative mt-2">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              placeholder="Search by username or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 text-sm"
            />
          </div>
          <div className="space-y-1 mt-2">
            {filteredSearch?.map((u: any) => {
              const isFriend = friends?.some((f: any) => f.friend_profile?.user_id === u.user_id);
              const hasPending = requests?.outgoing?.some((r: any) => r.receiver_id === u.user_id) || requests?.incoming?.some((r: any) => r.sender_id === u.user_id);
              return (
                <div key={u.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-semibold text-primary">
                    {u.display_name?.[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{u.display_name}</p>
                    <p className="text-xs text-muted-foreground">@{u.username}</p>
                  </div>
                  {isFriend ? (
                    <span className="text-xs text-muted-foreground">Friends</span>
                  ) : hasPending ? (
                    <span className="text-xs text-muted-foreground">Pending</span>
                  ) : (
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleSendRequest(u.user_id)}>
                      <UserPlus className="w-4 h-4 text-primary" />
                    </Button>
                  )}
                </div>
              );
            })}
            {searchQuery.length >= 2 && !filteredSearch?.length && (
              <p className="text-center text-sm text-muted-foreground py-4">No users found</p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="blocked" className="flex-1 overflow-y-auto sculk-scrollbar px-3 pb-3">
          {!blocks?.length ? (
            <div className="text-center py-8 text-sm text-muted-foreground">No blocked users</div>
          ) : (
            <div className="space-y-1 mt-2">
              {blocks.map((b: any) => (
                <div key={b.id} className="flex items-center gap-3 p-2 rounded-lg">
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                    <Ban className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-foreground">{b.blocked_id.slice(0, 8)}...</p>
                  </div>
                  <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => unblockUser.mutate(b.blocked_id)}>
                    Unblock
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function FriendItem({ friend, onChat, onRemove, onBlock }: any) {
  const profile = friend.friend_profile;
  return (
    <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 group">
      <div className="relative">
        <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-sm font-semibold text-primary">
          {profile?.display_name?.[0]?.toUpperCase()}
        </div>
        <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-card ${profile?.is_online ? "bg-online" : "bg-offline"}`} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-medium text-foreground truncate">{profile?.display_name}</p>
          <span className="text-xs text-muted-foreground">⚡{profile?.score || 0}</span>
        </div>
        <p className="text-xs text-muted-foreground">@{profile?.username}</p>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onChat} title="Message">
          <MessageSquare className="w-3.5 h-3.5" />
        </Button>
        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onRemove} title="Remove friend">
          <UserMinus className="w-3.5 h-3.5 text-destructive" />
        </Button>
        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onBlock} title="Block">
          <Shield className="w-3.5 h-3.5 text-destructive" />
        </Button>
      </div>
    </div>
  );
}
