import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useParams, useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import PostCard from "@/components/PostCard";
import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";
import { motion } from "framer-motion";

interface ProfileData {
  user_id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string;
}

export default function UserProfile() {
  const { userId } = useParams<{ userId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [posts, setPosts] = useState<any[]>([]);

  useEffect(() => {
    if (!userId) return;
    fetchProfile();
    fetchPosts();
  }, [userId]);

  const fetchProfile = async () => {
    const { data } = await supabase.from("profiles").select("*").eq("user_id", userId!).single();
    if (data) setProfile(data as ProfileData);
  };

  const fetchPosts = async () => {
    const { data } = await supabase.from("posts").select("*").eq("user_id", userId!).order("created_at", { ascending: false });
    if (data) setPosts(data);
  };

  const startChat = async () => {
    if (!user || !userId) return;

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
          .eq("user_id", userId)
          .maybeSingle();
        if (otherPart) {
          navigate(`/chat/${conv.conversation_id}`);
          return;
        }
      }
    }

    const convId = crypto.randomUUID();
    const { error: convError } = await supabase.from("conversations").insert({ id: convId });
    if (convError) return;
    
    await supabase.from("conversation_participants").insert([
      { conversation_id: convId, user_id: user.id },
      { conversation_id: convId, user_id: userId },
    ]);
    navigate(`/chat/${convId}`);
  };

  if (!profile) return <Layout><div className="text-center py-16 text-muted-foreground">در حال بارگذاری...</div></Layout>;

  return (
    <Layout>
      <div className="max-w-lg mx-auto p-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card rounded-2xl p-6 mb-4 text-center">
          <div className="w-20 h-20 rounded-full gradient-primary flex items-center justify-center text-primary-foreground text-2xl font-bold mx-auto mb-3 overflow-hidden">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} className="w-full h-full object-cover" />
            ) : (
              profile.display_name[0]
            )}
          </div>
          <h2 className="text-lg font-bold">{profile.display_name}</h2>
          <p className="text-sm text-muted-foreground" dir="ltr">@{profile.username}</p>
          {profile.bio && <p className="text-sm mt-2">{profile.bio}</p>}

          {user?.id !== userId && (
            <Button onClick={startChat} className="mt-4 gradient-primary text-primary-foreground rounded-xl gap-2">
              <MessageCircle className="w-4 h-4" />
              آغاز گفتگو
            </Button>
          )}
        </motion.div>

        <h3 className="font-bold mb-3">پست‌ها</h3>
        {posts.map((post) => (
          <PostCard key={post.id} post={post} profile={profile as any} />
        ))}
        {posts.length === 0 && (
          <p className="text-center text-muted-foreground text-sm py-8">هنوز پستی منتشر نکرده</p>
        )}
      </div>
    </Layout>
  );
}
