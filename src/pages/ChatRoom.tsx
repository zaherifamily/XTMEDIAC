import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowRight, Send } from "lucide-react";
import { motion } from "framer-motion";
import Header from "@/components/Header";

interface Message {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

interface OtherUser {
  display_name: string;
  username: string;
  avatar_url: string;
}

export default function ChatRoom() {
  const { id: conversationId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [otherUser, setOtherUser] = useState<OtherUser | null>(null);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!conversationId || !user) return;

    fetchMessages();
    fetchOtherUser();

    const channel = supabase
      .channel(`chat-${conversationId}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${conversationId}`,
      }, (payload) => {
        setMessages((prev) => [...prev, payload.new as Message]);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [conversationId, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchMessages = async () => {
    const { data } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId!)
      .order("created_at", { ascending: true });
    if (data) setMessages(data);
  };

  const fetchOtherUser = async () => {
    const { data: participants } = await supabase
      .from("conversation_participants")
      .select("user_id")
      .eq("conversation_id", conversationId!)
      .neq("user_id", user!.id);

    if (participants && participants[0]) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name, username, avatar_url")
        .eq("user_id", participants[0].user_id)
        .single();
      if (profile) setOtherUser(profile as OtherUser);
    }
  };

  const sendMessage = async () => {
    if (!text.trim() || !user || sending) return;
    setSending(true);
    await supabase.from("messages").insert({
      conversation_id: conversationId!,
      sender_id: user.id,
      content: text.trim(),
    });
    setText("");
    setSending(false);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 glass-card border-b px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate("/chat")} className="text-foreground">
          <ArrowRight className="w-5 h-5" />
        </button>
        <div className="w-9 h-9 rounded-full gradient-primary flex items-center justify-center text-primary-foreground text-sm font-bold">
          {otherUser?.avatar_url ? (
            <img src={otherUser.avatar_url} className="w-9 h-9 rounded-full object-cover" />
          ) : (
            otherUser?.display_name?.[0] || "؟"
          )}
        </div>
        <div>
          <p className="font-bold text-sm">{otherUser?.display_name || "..."}</p>
          <p className="text-[10px] text-muted-foreground" dir="ltr">@{otherUser?.username}</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {messages.map((msg, i) => {
          const isMine = msg.sender_id === user?.id;
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.02 }}
              className={`flex ${isMine ? "justify-start" : "justify-end"}`}
            >
              <div
                className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${
                  isMine
                    ? "gradient-primary text-primary-foreground rounded-bl-sm"
                    : "bg-muted text-foreground rounded-br-sm"
                }`}
              >
                {msg.content}
                <div className={`text-[9px] mt-1 ${isMine ? "text-primary-foreground/60" : "text-muted-foreground"}`}>
                  {new Date(msg.created_at).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
            </motion.div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="sticky bottom-0 glass-card border-t p-3 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          placeholder="پیام بنویسید..."
          className="flex-1 bg-muted/50 border border-border rounded-xl py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={sendMessage}
          disabled={!text.trim() || sending}
          className="w-11 h-11 rounded-xl gradient-primary text-primary-foreground flex items-center justify-center disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </motion.button>
      </div>
    </div>
  );
}
