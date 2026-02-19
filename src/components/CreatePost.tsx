import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { ImagePlus, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { motion } from "framer-motion";
import { toast } from "sonner";

export default function CreatePost({ onCreated }: { onCreated?: () => void }) {
  const { user, profile } = useAuth();
  const [content, setContent] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async () => {
    if (!content.trim() && !imageFile) return;
    if (!user) return;
    setLoading(true);

    let image_url = "";

    if (imageFile) {
      const ext = imageFile.name.split(".").pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("post-images")
        .upload(path, imageFile);
      if (!uploadError) {
        const { data: urlData } = supabase.storage.from("post-images").getPublicUrl(path);
        image_url = urlData.publicUrl;
      }
    }

    const { error } = await supabase.from("posts").insert({
      user_id: user.id,
      content: content.trim(),
      image_url,
    });

    if (error) {
      toast.error("خطا در ارسال پست");
    } else {
      setContent("");
      setImageFile(null);
      setImagePreview(null);
      toast.success("پست منتشر شد!");
      onCreated?.();
    }
    setLoading(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="glass-card rounded-2xl p-4 mb-4"
    >
      <div className="flex gap-3">
        <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-primary-foreground text-sm font-bold shrink-0">
          {profile?.display_name?.[0] || "؟"}
        </div>
        <div className="flex-1 space-y-3">
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="چه خبر؟ بنویس..."
            className="bg-transparent border-none resize-none text-sm min-h-[60px] p-0 focus-visible:ring-0"
          />
          {imagePreview && (
            <div className="relative inline-block">
              <img src={imagePreview} alt="preview" className="max-h-40 rounded-xl" />
              <button
                onClick={() => { setImageFile(null); setImagePreview(null); }}
                className="absolute top-1 right-1 bg-background/80 rounded-full p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-border pt-3">
            <button onClick={() => fileRef.current?.click()} className="text-primary hover:text-primary/80 transition">
              <ImagePlus className="w-5 h-5" />
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
            <Button
              onClick={handleSubmit}
              disabled={loading || (!content.trim() && !imageFile)}
              size="sm"
              className="gradient-primary text-primary-foreground rounded-xl gap-1"
            >
              <Send className="w-4 h-4" />
              انتشار
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
