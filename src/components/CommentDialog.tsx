import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send, Trash2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { faIR } from "date-fns/locale";
import { motion } from "framer-motion";

interface Comment {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
  profile?: { display_name: string; username: string; avatar_url: string };
}

export default function CommentDialog({ postId, open, onClose }: { postId: string; open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) fetchComments();
  }, [open]);

  const fetchComments = async () => {
    const { data } = await supabase
      .from("post_comments")
      .select("*")
      .eq("post_id", postId)
      .order("created_at", { ascending: true });

    if (data) {
      const userIds = [...new Set(data.map((c) => c.user_id))];
      const { data: profiles } = await supabase.from("profiles").select("*").in("user_id", userIds);
      const profileMap = new Map(profiles?.map((p) => [p.user_id, p]));
      setComments(data.map((c) => ({ ...c, profile: profileMap.get(c.user_id) as any })));
    }
  };

  const sendComment = async () => {
    if (!text.trim() || !user) return;
    setLoading(true);
    await supabase.from("post_comments").insert({
      post_id: postId,
      user_id: user.id,
      content: text.trim(),
    });
    setText("");
    await fetchComments();
    setLoading(false);
  };

  const deleteComment = async (id: string) => {
    await supabase.from("post_comments").delete().eq("id", id);
    fetchComments();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>نظرات</DialogTitle>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto space-y-3 py-2">
          {comments.length === 0 && (
            <p className="text-center text-muted-foreground text-sm py-8">هنوز نظری ثبت نشده</p>
          )}
          {comments.map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex gap-2 group"
            >
              <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center text-primary-foreground text-xs font-bold shrink-0">
                {c.profile?.display_name?.[0] || "؟"}
              </div>
              <div className="flex-1 bg-muted/50 rounded-xl p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">{c.profile?.display_name}</span>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-muted-foreground">
                      {formatDistanceToNow(new Date(c.created_at), { addSuffix: true, locale: faIR })}
                    </span>
                    {user?.id === c.user_id && (
                      <button onClick={() => deleteComment(c.id)} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-sm mt-1">{c.content}</p>
              </div>
            </motion.div>
          ))}
        </div>
        <div className="flex gap-2 pt-2 border-t border-border">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="نظر خود را بنویسید..."
            className="bg-muted/50"
            onKeyDown={(e) => e.key === "Enter" && sendComment()}
          />
          <Button onClick={sendComment} disabled={loading || !text.trim()} size="icon" className="gradient-primary text-primary-foreground rounded-xl shrink-0">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
