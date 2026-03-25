import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Streak logic:
 * - Each friendship has a streak that increases when BOTH users
 *   send at least one message to each other within a 24-hour window.
 * - If neither messages within 24h, streak resets to 0.
 * - user1_messaged_today / user2_messaged_today track daily activity
 *   (user1 = the user with the smaller UUID in the friendship).
 *
 * Score logic:
 * - +1 per message sent
 * - +5 when starting a new streak (streak goes from 0 to 1)
 * - +1 for each day a streak is maintained
 */

export function useStreaks() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["streaks", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data: friendships, error: fErr } = await supabase
        .from("friendships")
        .select("id, user_id_1, user_id_2")
        .or(`user_id_1.eq.${user.id},user_id_2.eq.${user.id}`);
      if (fErr) throw fErr;
      if (!friendships?.length) return [];

      const fIds = friendships.map((f) => f.id);
      const { data: streaks, error: sErr } = await supabase
        .from("streaks")
        .select("*")
        .in("friendship_id", fIds);
      if (sErr) throw sErr;

      return streaks?.map((s) => {
        const friendship = friendships.find((f) => f.id === s.friendship_id);
        return { ...s, friendship };
      }) || [];
    },
    enabled: !!user,
  });
}

export function useStreakForFriend(friendUserId: string | undefined) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["streak", user?.id, friendUserId],
    queryFn: async () => {
      if (!user || !friendUserId) return null;
      const [id1, id2] = [user.id, friendUserId].sort();
      const { data: friendship } = await supabase
        .from("friendships")
        .select("id")
        .eq("user_id_1", id1)
        .eq("user_id_2", id2)
        .single();
      if (!friendship) return null;

      const { data: streak } = await supabase
        .from("streaks")
        .select("*")
        .eq("friendship_id", friendship.id)
        .single();
      return streak;
    },
    enabled: !!user && !!friendUserId,
  });
}
