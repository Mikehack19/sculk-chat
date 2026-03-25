import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useStreaks } from "@/hooks/useStreaks";
import { X, Flame, Trophy, Calendar } from "lucide-react";

interface ProfilePanelProps {
  onClose: () => void;
}

export default function ProfilePanel({ onClose }: ProfilePanelProps) {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { data: streaks } = useStreaks();

  const activeStreaks = streaks?.filter((s) => s.current_streak > 0) || [];
  const longestStreak = Math.max(profile?.longest_streak || 0, ...activeStreaks.map((s) => s.longest_streak));

  return (
    <div className="flex flex-col h-full">
      <div className="h-14 border-b flex items-center px-4 justify-between shrink-0">
        <h3 className="font-display font-semibold text-foreground">Profile</h3>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted"><X className="w-4 h-4" /></button>
      </div>

      <div className="flex-1 overflow-y-auto sculk-scrollbar p-4 space-y-6">
        {/* Avatar & name */}
        <div className="text-center">
          <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto text-2xl font-bold text-primary">
            {profile?.display_name?.[0]?.toUpperCase() || "?"}
          </div>
          <h2 className="text-lg font-semibold text-foreground mt-3">{profile?.display_name}</h2>
          <p className="text-sm text-muted-foreground">@{profile?.username}</p>
        </div>

        {/* Score */}
        <div className="bg-muted rounded-xl p-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <Trophy className="w-5 h-5 text-score-gold" />
            <span className="text-2xl font-display font-bold text-foreground">{profile?.score || 0}</span>
          </div>
          <p className="text-xs text-muted-foreground">Sculk Score</p>
        </div>

        {/* Streak Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-muted rounded-xl p-3 text-center">
            <Flame className="w-5 h-5 text-streak-fire mx-auto mb-1" />
            <p className="text-lg font-bold text-foreground">{activeStreaks.length}</p>
            <p className="text-[10px] text-muted-foreground">Active Streaks</p>
          </div>
          <div className="bg-muted rounded-xl p-3 text-center">
            <Calendar className="w-5 h-5 text-primary mx-auto mb-1" />
            <p className="text-lg font-bold text-foreground">{longestStreak}</p>
            <p className="text-[10px] text-muted-foreground">Longest Streak</p>
          </div>
        </div>

        {/* Active streaks list */}
        {activeStreaks.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-foreground mb-2">Active Streaks</h4>
            <div className="space-y-2">
              {activeStreaks.map((s: any) => (
                <div key={s.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                  <span className="text-sm text-foreground">
                    {s.friendship?.user_id_1 === user?.id ? "Friend" : "Friend"}
                  </span>
                  <div className="flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-streak-fire" />
                    <span className="text-sm font-semibold text-streak-fire">{s.current_streak}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Info */}
        <div className="text-xs text-muted-foreground space-y-1">
          <p>📧 {user?.email}</p>
          <p>📅 Joined {new Date(profile?.created_at || "").toLocaleDateString()}</p>
        </div>
      </div>
    </div>
  );
}
