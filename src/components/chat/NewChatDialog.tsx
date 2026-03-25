import { useState } from "react";
import { useFriends } from "@/hooks/useFriends";
import { useCreateConversation } from "@/hooks/useChat";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";

interface NewChatDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (conversationId: string) => void;
}

export default function NewChatDialog({ open, onOpenChange, onCreated }: NewChatDialogProps) {
  const { data: friends } = useFriends();
  const createConversation = useCreateConversation();
  const [isGroup, setIsGroup] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);

  const toggleFriend = (userId: string) => {
    setSelectedFriends((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleCreate = async () => {
    if (selectedFriends.length === 0) {
      toast.error("Select at least one friend");
      return;
    }
    if (isGroup && !groupName.trim()) {
      toast.error("Enter a group name");
      return;
    }

    try {
      const type = isGroup ? "group" as const : "dm" as const;
      const conv = await createConversation.mutateAsync({
        type,
        name: isGroup ? groupName : undefined,
        memberIds: selectedFriends,
      });
      onCreated(conv.id);
      setSelectedFriends([]);
      setGroupName("");
      setIsGroup(false);
    } catch (e: any) {
      toast.error(e.message || "Failed to create chat");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display">New Conversation</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Checkbox id="isGroup" checked={isGroup} onCheckedChange={(c) => { setIsGroup(!!c); setSelectedFriends([]); }} />
            <Label htmlFor="isGroup" className="text-sm">Create a group chat</Label>
          </div>

          {isGroup && (
            <div>
              <Label>Group Name</Label>
              <Input value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="e.g., Study Group" maxLength={50} />
            </div>
          )}

          <div>
            <Label className="text-sm">Select {isGroup ? "members" : "a friend"}</Label>
            <div className="mt-2 max-h-48 overflow-y-auto sculk-scrollbar space-y-1">
              {!friends?.length ? (
                <p className="text-sm text-muted-foreground text-center py-4">Add friends first to start chatting!</p>
              ) : (
                friends.map((f: any) => {
                  const profile = f.friend_profile;
                  const isSelected = selectedFriends.includes(profile.user_id);
                  return (
                    <button
                      key={f.id}
                      onClick={() => {
                        if (!isGroup) {
                          setSelectedFriends([profile.user_id]);
                        } else {
                          toggleFriend(profile.user_id);
                        }
                      }}
                      className={`w-full flex items-center gap-3 p-2 rounded-lg text-left transition-colors ${isSelected ? "bg-primary/10" : "hover:bg-muted/50"}`}
                    >
                      <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-semibold text-primary">
                        {profile?.display_name?.[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{profile?.display_name}</p>
                        <p className="text-xs text-muted-foreground">@{profile?.username}</p>
                      </div>
                      {isSelected && <div className="w-2 h-2 rounded-full bg-primary" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <Button onClick={handleCreate} className="w-full" disabled={selectedFriends.length === 0 || createConversation.isPending}>
            {createConversation.isPending ? "Creating..." : isGroup ? "Create Group" : "Start Chat"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
