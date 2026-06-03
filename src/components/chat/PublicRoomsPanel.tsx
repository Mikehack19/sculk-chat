import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Hash, Users, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface PublicRoomsPanelProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
}

function usePublicRooms() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["public-rooms", user?.id],
    queryFn: async () => {
      const { data: rooms, error } = await supabase
        .from("conversations")
        .select(`*, conversation_members(user_id)`)
        .eq("is_public", true)
        .order("created_at", { ascending: true });
      if (error) throw error;

      const memberConvIds = new Set(
        (rooms || [])
          .flatMap((r: any) => r.conversation_members)
          .filter((m: any) => m.user_id === user?.id)
          .map((_: any) => _.conversation_id ?? _.conversation_id)
      );

      return (rooms || []).map((r: any) => ({
        ...r,
        memberCount: r.conversation_members?.length ?? 0,
        isMember: r.conversation_members?.some((m: any) => m.user_id === user?.id) ?? false,
      }));
    },
    enabled: !!user,
  });
}

function useJoinRoom() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (conversationId: string) => {
      const { error } = await supabase
        .from("conversation_members")
        .insert({ conversation_id: conversationId, user_id: user!.id });
      if (error && error.code !== "23505") throw error; // ignore duplicate
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["public-rooms"] });
      qc.invalidateQueries({ queryKey: ["conversations"] });
    },
    onError: () => toast.error("Could not join room"),
  });
}

export default function PublicRoomsPanel({ selectedId, onSelect }: PublicRoomsPanelProps) {
  const { data: rooms, isLoading } = usePublicRooms();
  const joinRoom = useJoinRoom();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!rooms?.length) {
    return (
      <div className="text-center py-8 px-4">
        <p className="text-sm text-muted-foreground">No public rooms yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-1 p-2">
      {rooms.map((room: any) => (
        <div
          key={room.id}
          className={`rounded-lg border p-3 transition-colors ${
            room.id === selectedId ? "bg-muted border-primary/50" : "bg-card border-border hover:bg-muted/50"
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
              <Hash className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">{room.name}</p>
              {room.description && (
                <p className="text-xs text-muted-foreground mt-0.5 truncate">{room.description}</p>
              )}
              <div className="flex items-center gap-1 mt-1">
                <Users className="w-3 h-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">{room.memberCount} member{room.memberCount !== 1 ? "s" : ""}</span>
              </div>
            </div>
            {room.isMember ? (
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-xs shrink-0"
                onClick={() => onSelect(room.id)}
              >
                Open <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            ) : (
              <Button
                size="sm"
                className="h-7 px-2 text-xs shrink-0"
                disabled={joinRoom.isPending}
                onClick={async () => {
                  await joinRoom.mutateAsync(room.id);
                  onSelect(room.id);
                }}
              >
                {joinRoom.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : "Join"}
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
