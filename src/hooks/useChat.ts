import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";

export function useConversations() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["conversations", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data: memberships, error: memError } = await supabase
        .from("conversation_members")
        .select("conversation_id")
        .eq("user_id", user.id);
      if (memError) throw memError;
      if (!memberships?.length) return [];

      const ids = memberships.map((m) => m.conversation_id);
      const { data, error } = await supabase
        .from("conversations")
        .select(`
          *,
          conversation_members(*, profile:profiles!conversation_members_user_id_fkey(*)),
          messages(id, content, sender_id, created_at, deleted_at)
        `)
        .in("id", ids)
        .order("updated_at", { ascending: false });
      if (error) throw error;

      return data?.map((c: any) => {
        const sortedMessages = (c.messages || []).sort(
          (a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        return {
          ...c,
          last_message: sortedMessages[0] || null,
          members: c.conversation_members || [],
        };
      }) || [];
    },
    enabled: !!user,
  });

  // Real-time subscription for new conversations
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("conversations-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "conversation_members", filter: `user_id=eq.${user.id}` }, () => {
        qc.invalidateQueries({ queryKey: ["conversations"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "conversations" }, () => {
        qc.invalidateQueries({ queryKey: ["conversations"] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, qc]);

  return query;
}

export function useMessages(conversationId: string | null) {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["messages", conversationId],
    queryFn: async () => {
      if (!conversationId) return [];
      const { data, error } = await supabase
        .from("messages")
        .select(`*, sender:profiles!messages_sender_id_fkey(*)`)
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    enabled: !!conversationId,
  });

  // Real-time messages
  useEffect(() => {
    if (!conversationId) return;
    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${conversationId}`,
      }, () => {
        qc.invalidateQueries({ queryKey: ["messages", conversationId] });
        qc.invalidateQueries({ queryKey: ["conversations"] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [conversationId, qc]);

  return query;
}

export function useSendMessage() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ conversationId, content }: { conversationId: string; content: string }) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("messages").insert({
        conversation_id: conversationId,
        sender_id: user.id,
        content,
      });
      if (error) throw error;

      // Update conversation updated_at
      await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);

      // Update score (+1 per message sent)
      const { data: profile } = await supabase.from("profiles").select("score").eq("user_id", user.id).single();
      if (profile) {
        await supabase.from("profiles").update({ score: profile.score + 1 }).eq("user_id", user.id);
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["messages", vars.conversationId] });
      qc.invalidateQueries({ queryKey: ["conversations"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
  });
}

export function useDeleteMessage() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ messageId, conversationId }: { messageId: string; conversationId: string }) => {
      // Hard delete
      const { error } = await supabase.from("messages").delete().eq("id", messageId);
      if (error) throw error;
      return conversationId;
    },
    onSuccess: (conversationId) => {
      qc.invalidateQueries({ queryKey: ["messages", conversationId] });
      qc.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

export function useCreateConversation() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ type, name, memberIds }: { type: "dm" | "group"; name?: string; memberIds: string[] }) => {
      if (!user) throw new Error("Not authenticated");

      // For DMs, check if conversation already exists
      if (type === "dm" && memberIds.length === 1) {
        const otherId = memberIds[0];
        const { data: existing } = await supabase
          .from("conversation_members")
          .select("conversation_id")
          .eq("user_id", user.id);

        if (existing) {
          for (const mem of existing) {
            const { data: conv } = await supabase
              .from("conversations")
              .select("*, conversation_members(*)")
              .eq("id", mem.conversation_id)
              .eq("type", "dm")
              .single();
            if (conv && conv.conversation_members?.length === 2) {
              const memberUserIds = conv.conversation_members.map((m: any) => m.user_id);
              if (memberUserIds.includes(otherId)) {
                return conv;
              }
            }
          }
        }
      }

      const { data: conv, error } = await supabase
        .from("conversations")
        .insert({ type, name: name || null, created_by: user.id })
        .select()
        .single();
      if (error) throw error;

      // Add all members including creator
      const allMembers = [user.id, ...memberIds].map((uid) => ({
        conversation_id: conv.id,
        user_id: uid,
      }));
      const { error: memError } = await supabase.from("conversation_members").insert(allMembers);
      if (memError) throw memError;

      return conv;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

export function useReportMessage() {
  return useMutation({
    mutationFn: async ({ messageId, reportedUserId, reason }: { messageId?: string; reportedUserId: string; reason: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("reports").insert({
        reporter_id: user.id,
        reported_user_id: reportedUserId,
        message_id: messageId || null,
        reason,
      });
      if (error) throw error;
    },
  });
}
