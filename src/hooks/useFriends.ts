import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function useFriends() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["friends", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("friendships")
        .select(`
          *,
          user1_profile:profiles!friendships_user_id_1_fkey(*),
          user2_profile:profiles!friendships_user_id_2_fkey(*)
        `)
        .or(`user_id_1.eq.${user.id},user_id_2.eq.${user.id}`);
      if (error) throw error;
      return data?.map((f: any) => ({
        ...f,
        friend_profile: f.user_id_1 === user.id ? f.user2_profile : f.user1_profile,
      })) || [];
    },
    enabled: !!user,
  });
}

export function useFriendRequests() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["friend-requests", user?.id],
    queryFn: async () => {
      if (!user) return { incoming: [], outgoing: [] };
      const { data, error } = await supabase
        .from("friend_requests")
        .select(`*, sender:profiles!friend_requests_sender_id_fkey(*), receiver:profiles!friend_requests_receiver_id_fkey(*)`)
        .eq("status", "pending")
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);
      if (error) throw error;
      const incoming = data?.filter((r: any) => r.receiver_id === user.id) || [];
      const outgoing = data?.filter((r: any) => r.sender_id === user.id) || [];
      return { incoming, outgoing };
    },
    enabled: !!user,
  });
}

export function useSendFriendRequest() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (receiverId: string) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("friend_requests")
        .insert({ sender_id: user.id, receiver_id: receiverId });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["friend-requests"] }),
  });
}

export function useAcceptFriendRequest() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (requestId: string) => {
      if (!user) throw new Error("Not authenticated");
      // Get the request first
      const { data: request, error: fetchError } = await supabase
        .from("friend_requests")
        .select("*")
        .eq("id", requestId)
        .single();
      if (fetchError) throw fetchError;

      // Update request status
      const { error: updateError } = await supabase
        .from("friend_requests")
        .update({ status: "accepted" })
        .eq("id", requestId);
      if (updateError) throw updateError;

      // Create friendship (ensure user_id_1 < user_id_2)
      const [id1, id2] = [request.sender_id, request.receiver_id].sort();
      const { data: friendship, error: friendError } = await supabase
        .from("friendships")
        .insert({ user_id_1: id1, user_id_2: id2 })
        .select()
        .single();
      if (friendError) throw friendError;

      // Create streak record
      await supabase.from("streaks").insert({ friendship_id: friendship.id });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["friend-requests"] });
      qc.invalidateQueries({ queryKey: ["friends"] });
    },
  });
}

export function useRejectFriendRequest() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (requestId: string) => {
      const { error } = await supabase
        .from("friend_requests")
        .update({ status: "rejected" })
        .eq("id", requestId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["friend-requests"] }),
  });
}

export function useRemoveFriend() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (friendshipId: string) => {
      const { error } = await supabase.from("friendships").delete().eq("id", friendshipId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["friends"] }),
  });
}

export function useBlockUser() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (blockedId: string) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("blocks").insert({ blocker_id: user.id, blocked_id: blockedId });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["blocks"] });
      qc.invalidateQueries({ queryKey: ["friends"] });
    },
  });
}

export function useBlocks() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["blocks", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase.from("blocks").select("*").eq("blocker_id", user.id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });
}

export function useUnblockUser() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (blockedId: string) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("blocks").delete().eq("blocker_id", user.id).eq("blocked_id", blockedId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["blocks"] }),
  });
}
