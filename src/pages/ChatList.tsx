import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import Layout from "@/components/Layout";
import { Plus, MessageCircle, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import NewChatDialog from "@/components/NewChatDialog";
import { formatDistanceToNow } from "date-fns";
import { faIR } from "date-fns/locale";

interface ConversationItem {
  id: string;
  otherUser: { user_id: string; display_name: string; username: string; avatar_url: string };
  lastMessage?: { content: string; created_at: string };
}

export default function ChatList() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [showNewChat, setShowNewChat] = useState(false);
  const [search, setSearch] = useState("");

  const fetchConversations = async () => {
    if (!user) return;

    const { data: participations } = await supabase
      .from("conversation_participants")
      .select("conversation_id")
      .eq("user_id", user.id);

    if (!participations || participations.length === 0) {
      setConversations([]);
      return;
    }

    const convIds = participations.map((p) => p.conversation_id);

    const { data: otherParticipants } = await supabase
      .from("conversation_participants")
      .select("conversation_id, user_id")
      .in("conversation_id", convIds)
      .neq("user_id", user.id);

    if (!otherParticipants) return;

    const otherUserIds = [...new Set(otherParticipants.map((p) => p.user_id))];
    const { data: profiles } = await supabase.from("profiles").select("*").in("user_id", otherUserIds);
    const profileMap = new Map(profiles?.map((p) => [p.user_id, p]));

    const items: ConversationItem[] = [];

    for (const part of otherParticipants) {
      const profile = profileMap.get(part.user_id);
      if (!profile) continue;

      const { data: lastMsg } = await supabase
        .from("messages")
        .select("content, created_at")
        .eq("conversation_id", part.conversation_id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      items.push({
        id: part.conversation_id,
        otherUser: profile as any,
        lastMessage: lastMsg || undefined,
      });
    }

    items.sort((a, b) => {
      const aTime = a.lastMessage?.created_at || "";
      const bTime = b.lastMessage?.created_at || "";
      return bTime.localeCompare(aTime);
    });

    setConversations(items);
  };

  useEffect(() => {
    fetchConversations();
  }, [user]);

  const filtered = conversations.filter((c) =>
    c.otherUser.display_name.toLowerCase().includes(search.toLowerCase()) ||
    c.otherUser.username.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div className="max-w-lg mx-auto p-4">
        <div className="relative mb-4">
          <Search className="absolute right-3 top-3 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجوی گفتگو..."
            className="w-full bg-muted/50 border border-border rounded-xl py-2.5 pr-10 pl-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>هنوز گفتگویی ندارید</p>
            <p className="text-sm mt-1">یک گفتگوی جدید شروع کنید!</p>
          </div>
        )}

        {filtered.map((conv, i) => (
          <motion.button
            key={conv.id}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => navigate(`/chat/${conv.id}`)}
            className="w-full glass-card rounded-2xl p-3 mb-2 flex items-center gap-3 hover:bg-accent/50 transition text-right"
          >
            <div className="w-12 h-12 rounded-full gradient-primary flex items-center justify-center text-primary-foreground font-bold shrink-0">
              {conv.otherUser.avatar_url ? (
                <img src={conv.otherUser.avatar_url} className="w-12 h-12 rounded-full object-cover" />
              ) : (
                conv.otherUser.display_name[0]
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm">{conv.otherUser.display_name}</span>
                {conv.lastMessage && (
                  <span className="text-[10px] text-muted-foreground">
                    {formatDistanceToNow(new Date(conv.lastMessage.created_at), { addSuffix: true, locale: faIR })}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {conv.lastMessage?.content || "گفتگوی جدید"}
              </p>
            </div>
          </motion.button>
        ))}

        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => setShowNewChat(true)}
          className="fixed bottom-20 left-4 w-14 h-14 rounded-full gradient-primary text-primary-foreground shadow-lg flex items-center justify-center z-40"
        >
          <Plus className="w-6 h-6" />
        </motion.button>

        {showNewChat && (
          <NewChatDialog
            open={showNewChat}
            onClose={() => setShowNewChat(false)}
            onChatCreated={(convId) => {
              setShowNewChat(false);
              navigate(`/chat/${convId}`);
            }}
          />
        )}
      </div>
    </Layout>
  );
}
