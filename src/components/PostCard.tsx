import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Heart, MessageCircle, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { faIR } from "date-fns/locale";
import CommentDialog from "./CommentDialog";
import { useNavigate } from "react-router-dom";

interface Post {
  id: string;
  user_id: string;
  content: string;
  image_url: string;
  created_at: string;
}

interface Profile {
  user_id: string;
  username: string;
  display_name: string;
  avatar_url: string;
}

export default function PostCard({ post, profile: authorProfile }: { post: Post; profile?: Profile }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [commentCount, setCommentCount] = useState(0);
  const [showComments, setShowComments] = useState(false);

  useEffect(() => {
    fetchLikes();
    fetchCommentCount();
  }, [post.id]);

  const fetchLikes = async () => {
    const { count } = await supabase
      .from("post_likes")
      .select("*", { count: "exact", head: true })
      .eq("post_id", post.id);
    setLikes(count || 0);

    if (user) {
      const { data } = await supabase
        .from("post_likes")
        .select("id")
        .eq("post_id", post.id)
        .eq("user_id", user.id)
        .maybeSingle();
      setLiked(!!data);
    }
  };

  const fetchCommentCount = async () => {
    const { count } = await supabase
      .from("post_comments")
      .select("*", { count: "exact", head: true })
      .eq("post_id", post.id);
    setCommentCount(count || 0);
  };

  const toggleLike = async () => {
    if (!user) return;
    if (liked) {
      await supabase.from("post_likes").delete().eq("post_id", post.id).eq("user_id", user.id);
      setLikes((p) => p - 1);
      setLiked(false);
    } else {
      await supabase.from("post_likes").insert({ post_id: post.id, user_id: user.id });
      setLikes((p) => p + 1);
      setLiked(true);
    }
  };

  const deletePost = async () => {
    await supabase.from("posts").delete().eq("id", post.id);
  };

  const isOwner = user?.id === post.user_id;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-2xl p-4 mb-3"
      >
        <div className="flex gap-3">
          <button
            onClick={() => authorProfile && navigate(`/profile/${authorProfile.user_id}`)}
            className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-primary-foreground text-sm font-bold shrink-0"
          >
            {authorProfile?.avatar_url ? (
              <img src={authorProfile.avatar_url} className="w-10 h-10 rounded-full object-cover" />
            ) : (
              authorProfile?.display_name?.[0] || "؟"
            )}
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <button
                onClick={() => authorProfile && navigate(`/profile/${authorProfile.user_id}`)}
                className="flex items-center gap-2"
              >
                <span className="font-bold text-sm">{authorProfile?.display_name || "کاربر"}</span>
                <span className="text-xs text-muted-foreground" dir="ltr">@{authorProfile?.username}</span>
              </button>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(post.created_at), { addSuffix: true, locale: faIR })}
                </span>
                {isOwner && (
                  <button onClick={deletePost} className="text-muted-foreground hover:text-destructive transition">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
            <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap">{post.content}</p>
            {post.image_url && (
              <img src={post.image_url} alt="" className="mt-3 rounded-xl max-h-72 w-full object-cover" />
            )}
            <div className="flex items-center gap-6 mt-3 pt-2 border-t border-border/50">
              <motion.button
                whileTap={{ scale: 1.3 }}
                onClick={toggleLike}
                className={`flex items-center gap-1.5 text-sm transition ${liked ? "text-red-500" : "text-muted-foreground hover:text-red-400"}`}
              >
                <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} />
                <span>{likes || ""}</span>
              </motion.button>
              <button
                onClick={() => setShowComments(true)}
                className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{commentCount || ""}</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      {showComments && (
        <CommentDialog
          postId={post.id}
          open={showComments}
          onClose={() => { setShowComments(false); fetchCommentCount(); }}
        />
      )}
    </>
  );
}
