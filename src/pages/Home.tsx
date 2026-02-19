import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import CreatePost from "@/components/CreatePost";
import PostCard from "@/components/PostCard";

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

export default function Home() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [profiles, setProfiles] = useState<Map<string, Profile>>(new Map());

  const fetchPosts = async () => {
    const { data } = await supabase
      .from("posts")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) {
      setPosts(data);
      const userIds = [...new Set(data.map((p) => p.user_id))];
      if (userIds.length > 0) {
        const { data: profs } = await supabase.from("profiles").select("*").in("user_id", userIds);
        if (profs) {
          setProfiles(new Map(profs.map((p) => [p.user_id, p as Profile])));
        }
      }
    }
  };

  useEffect(() => {
    fetchPosts();

    const channel = supabase
      .channel("posts-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, () => {
        fetchPosts();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  return (
    <Layout>
      <div className="max-w-lg mx-auto p-4">
        <CreatePost onCreated={fetchPosts} />
        {posts.map((post) => (
          <PostCard key={post.id} post={post} profile={profiles.get(post.user_id)} />
        ))}
        {posts.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <p className="text-lg">هنوز پستی وجود ندارد</p>
            <p className="text-sm mt-1">اولین پست را منتشر کنید!</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
