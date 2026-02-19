import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Search } from "lucide-react";
import { motion } from "framer-motion";

interface UserItem {
  user_id: string;
  username: string;
  display_name: string;
  avatar_url: string;
}

export default function NewChatDialog({
  open,
  onClose,
  onChatCreated,
}: {
  open: boolean;
  onClose: () => void;
  onChatCreated: (convId: string) => void;
}) {
  const { user } = useAuth();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) fetchUsers();
  }, [open]);

  const fetchUsers = async () => {
    const { data } = await supabase.from("profiles").select("*").neq("user_id", user?.id || "");
    if (data) setUsers(data as UserItem[]);
  };

  const startChat = async (otherUserId: string) => {
    if (!user || loading) return;
    setLoading(true);

    // Check if conversation already exists
    const { data: myConvs } = await supabase
      .from("conversation_participants")
      .select("conversation_id")
      .eq("user_id", user.id);

    if (myConvs) {
      for (const conv of myConvs) {
        const { data: otherPart } = await supabase
          .from("conversation_participants")
          .select("id")
          .eq("conversation_id", conv.conversation_id)
          .eq("user_id", otherUserId)
          .maybeSingle();

        if (otherPart) {
          setLoading(false);
          onChatCreated(conv.conversation_id);
          return;
        }
      }
    }

    // Create new conversation with client-generated ID
    const convId = crypto.randomUUID();
    const { error: convError } = await supabase.from("conversations").insert({ id: convId });
    if (convError) { setLoading(false); return; }
    
    const { error: partError } = await supabase.from("conversation_participants").insert([
      { conversation_id: convId, user_id: user.id },
      { conversation_id: convId, user_id: otherUserId },
    ]);
    if (partError) { setLoading(false); return; }
    
    setLoading(false);
    onChatCreated(convId);
  };

  const filtered = users.filter(
    (u) =>
      u.display_name.toLowerCase().includes(search.toLowerCase()) ||
      u.username.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>گفتگوی جدید</DialogTitle>
        </DialogHeader>
        <div className="relative mb-3">
          <Search className="absolute right-3 top-2.5 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجوی کاربر..."
            className="w-full bg-muted/50 border border-border rounded-xl py-2 pr-10 pl-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
        <div className="max-h-60 overflow-y-auto space-y-1">
          {filtered.length === 0 && <p className="text-center text-muted-foreground text-sm py-4">کاربری یافت نشد</p>}
          {filtered.map((u, i) => (
            <motion.button
              key={u.user_id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => startChat(u.user_id)}
              disabled={loading}
              className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-accent/50 transition text-right"
            >
              <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-primary-foreground text-sm font-bold shrink-0">
                {u.avatar_url ? (
                  <img src={u.avatar_url} className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  u.display_name[0]
                )}
              </div>
              <div>
                <p className="font-bold text-sm">{u.display_name}</p>
                <p className="text-xs text-muted-foreground" dir="ltr">@{u.username}</p>
              </div>
            </motion.button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
