import { useState, useRef, useEffect } from "react";
import { useMessages, useSendMessage, useDeleteMessage, useReportMessage } from "@/hooks/useChat";
import { useStreakForFriend } from "@/hooks/useStreaks";
import { ArrowLeft, Smile, Send, Trash2, Flag, MoreVertical, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { formatDistanceToNow, format } from "date-fns";
import data from "@emoji-mart/data";
import Picker from "@emoji-mart/react";
import { supabase } from "@/integrations/supabase/client";

interface ChatViewProps {
  conversation: any;
  currentUserId: string;
  onBack: () => void;
}

export default function ChatView({ conversation, currentUserId, onBack }: ChatViewProps) {
  const { data: messages, isLoading } = useMessages(conversation.id);
  const sendMessage = useSendMessage();
  const deleteMessage = useDeleteMessage();
  const reportMessage = useReportMessage();
  const [input, setInput] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [reportDialog, setReportDialog] = useState<{ messageId: string; userId: string } | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const isGroup = conversation.type === "group";
  const otherMember = !isGroup
    ? conversation.members?.find((m: any) => m.user_id !== currentUserId)
    : null;
  const chatName = isGroup
    ? conversation.name || "Group Chat"
    : otherMember?.profile?.display_name || "Chat";

  const { data: streak } = useStreakForFriend(otherMember?.user_id);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Typing indicator via realtime presence
  useEffect(() => {
    const channel = supabase.channel(`typing-${conversation.id}`, {
      config: { presence: { key: currentUserId } },
    });

    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState();
      const typing = Object.keys(state).filter((k) => k !== currentUserId);
      setTypingUsers(typing);
    });

    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversation.id, currentUserId]);

  const handleTyping = () => {
    const channel = supabase.channel(`typing-${conversation.id}`);
    channel.track({ typing: true });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      channel.untrack();
    }, 2000);
  };

  const handleSend = () => {
    if (!input.trim()) return;
    sendMessage.mutate({ conversationId: conversation.id, content: input.trim() });
    setInput("");
    setShowEmoji(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleDelete = (messageId: string) => {
    deleteMessage.mutate({ messageId, conversationId: conversation.id });
    toast.success("Message deleted");
  };

  const handleReport = () => {
    if (!reportDialog || !reportReason.trim()) return;
    reportMessage.mutate(
      { messageId: reportDialog.messageId, reportedUserId: reportDialog.userId, reason: reportReason },
      {
        onSuccess: () => {
          toast.success("Report submitted");
          setReportDialog(null);
          setReportReason("");
        },
      }
    );
  };

  const handleEmojiSelect = (emoji: any) => {
    setInput((prev) => prev + emoji.native);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="h-14 border-b flex items-center px-4 gap-3 shrink-0 bg-card">
        <button onClick={onBack} className="md:hidden p-1">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div className="relative">
          <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold ${isGroup ? "bg-accent/20 text-accent" : "bg-primary/20 text-primary"}`}>
            {isGroup ? "#" : chatName[0]?.toUpperCase()}
          </div>
          {!isGroup && otherMember?.profile?.is_online && (
            <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-online border-2 border-card" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-foreground truncate">{chatName}</h3>
          {!isGroup && otherMember?.profile && (
            <p className="text-xs text-muted-foreground">
              {otherMember.profile.is_online ? "Online" : `Last seen ${formatDistanceToNow(new Date(otherMember.profile.last_seen_at || Date.now()))} ago`}
            </p>
          )}
        </div>
        {streak && streak.current_streak > 0 && (
          <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-streak-fire/10" title={`${streak.current_streak} day streak!`}>
            <Flame className="w-4 h-4 text-streak-fire animate-pulse-streak" />
            <span className="text-xs font-semibold text-streak-fire">{streak.current_streak}</span>
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto sculk-scrollbar p-4 space-y-3 bg-chat-bg">
        {isLoading ? (
          <div className="text-center text-muted-foreground text-sm py-8">Loading messages...</div>
        ) : messages?.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground text-sm">No messages yet, say hi! 👋</p>
          </div>
        ) : (
          messages?.map((msg: any) => {
            const isOwn = msg.sender_id === currentUserId;
            return (
              <div key={msg.id} className={`flex ${isOwn ? "justify-end" : "justify-start"} group`}>
                <div className={`max-w-[75%] ${isOwn ? "order-2" : ""}`}>
                  {isGroup && !isOwn && (
                    <p className="text-[10px] text-muted-foreground mb-0.5 ml-1">
                      {msg.sender?.display_name}
                    </p>
                  )}
                  <div className="flex items-end gap-1">
                    {isOwn && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1">
                            <MoreVertical className="w-3.5 h-3.5 text-muted-foreground" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleDelete(msg.id)} className="text-destructive">
                            <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                    <div className={`px-3 py-2 rounded-2xl text-sm ${
                      isOwn
                        ? "bg-chat-bubble-own text-chat-bubble-own-fg rounded-br-md"
                        : "bg-chat-bubble-other text-chat-bubble-other-fg rounded-bl-md"
                    }`}>
                      {msg.content}
                    </div>
                    {!isOwn && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1">
                            <MoreVertical className="w-3.5 h-3.5 text-muted-foreground" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem onClick={() => setReportDialog({ messageId: msg.id, userId: msg.sender_id })}>
                            <Flag className="w-3.5 h-3.5 mr-2" /> Report
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                  <p className={`text-[10px] text-muted-foreground mt-0.5 ${isOwn ? "text-right mr-1" : "ml-1"}`}>
                    {format(new Date(msg.created_at), "h:mm a")}
                  </p>
                </div>
              </div>
            );
          })
        )}
        {typingUsers.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div className="flex gap-0.5">
              <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
              <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
            </div>
            Someone is typing...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t bg-card relative">
        {showEmoji && (
          <div className="absolute bottom-16 left-3 z-50">
            <Picker data={data} onEmojiSelect={handleEmojiSelect} theme="auto" previewPosition="none" skinTonePosition="none" />
          </div>
        )}
        <div className="flex items-center gap-2">
          <button onClick={() => setShowEmoji(!showEmoji)} className="p-2 rounded-lg hover:bg-muted transition-colors">
            <Smile className="w-5 h-5 text-muted-foreground" />
          </button>
          <Input
            value={input}
            onChange={(e) => { setInput(e.target.value); handleTyping(); }}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="flex-1"
          />
          <Button size="icon" onClick={handleSend} disabled={!input.trim()}>
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Report Dialog */}
      <Dialog open={!!reportDialog} onOpenChange={(open) => !open && setReportDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report Message</DialogTitle>
          </DialogHeader>
          <Textarea
            placeholder="Describe why you're reporting this message..."
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            maxLength={500}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReportDialog(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReport} disabled={!reportReason.trim()}>Submit Report</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
