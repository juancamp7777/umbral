"use client";

import { memo, useCallback, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { toast } from "sonner"; // Para reportar brechas de red

interface PostCardProps {
  post: {
    id: string;
    content: string;
    author: string;
    created_at: string;
    category?: string;
    likes_count?: number;
  };
  user: { id: string; user_metadata?: { display_name?: string } } | null;
  onLikeUpdate: (postId: string, newLikes: number) => void;
  isLikedInitial?: boolean; // 🛰️ Nuevo sensor: ¿Ya estamos sincronizados?
}

const PostCard = memo(
  function PostCard({ post, user, onLikeUpdate, isLikedInitial = false }: PostCardProps) {
    const [isLiked, setIsLiked] = useState(isLikedInitial);
    const [localLikes, setLocalLikes] = useState(post.likes_count || 0);

    // ⚡ INTERACCIÓN ATÓMICA CON OPTIMISTIC UI
    const handleLike = useCallback(async () => {
      if (!user) {
        toast.error("IDENTIDAD NO DETECTADA: Acceso restringido.");
        return;
      }

      // 🚀 Disparo Optimista: Cambiamos la interfaz antes que la DB
      const originalLiked = isLiked;
      const originalCount = localLikes;
      
      const newLikedStatus = !isLiked;
      const newCount = newLikedStatus ? localLikes + 1 : Math.max(0, localLikes - 1);

      setIsLiked(newLikedStatus);
      setLocalLikes(newCount);
      onLikeUpdate(post.id, newCount);

      // 📡 Sincronización con el Núcleo (RPC)
      const { data, error } = await supabase.rpc("toggle_post_like", {
        target_post_id: post.id,
        target_user_id: user.id,
      });

      if (error) {
        // 🚨 Protocolo de Reversión: Si el búnker rechaza la señal, volvemos atrás
        console.error("❌ FALLO DE PULSO:", error.message);
        setIsLiked(originalLiked);
        setLocalLikes(originalCount);
        onLikeUpdate(post.id, originalCount);
        toast.error("ERROR DE SINCRONÍA: Señal rechazada.");
      }
    }, [post.id, user, isLiked, localLikes, onLikeUpdate]);

    return (
      <article className="bg-[#0A0A0A] border border-white/5 p-6 rounded-[24px] transition-all hover:border-blue-500/40 hover:bg-[#0F0F0F] group relative overflow-hidden mb-4">
        {/* 🔮 Efecto visual de fondo calibrado */}
        <div className={`absolute top-0 right-0 w-32 h-32 blur-[80px] transition-all duration-700 ${isLiked ? 'bg-blue-600/20' : 'bg-blue-600/5'}`}></div>

        <header className="flex justify-between items-start mb-5 relative z-10">
          <div className="flex items-center gap-4">
            <div className={`w-11 h-11 rounded-xl border border-white/10 flex items-center justify-center font-black transition-all duration-500 shadow-inner ${isLiked ? 'bg-blue-600/30 text-blue-300 scale-110' : 'bg-white/5 text-blue-500'}`}>
              {post.author?.[0]?.toUpperCase() || "O"}
            </div>
            <div>
              <h4 className="text-xs font-black uppercase italic text-white tracking-[0.2em] flex items-center gap-2">
                {post.author}
                <span className={`w-1 h-1 rounded-full ${isLiked ? 'bg-blue-400 animate-ping' : 'bg-blue-900'}`}></span>
              </h4>
              <p className="text-[9px] text-gray-500 uppercase font-mono tracking-tighter">
                SYNC_LOG: {new Date(post.created_at).toLocaleTimeString()}
              </p>
            </div>
          </div>
          <div className="text-[10px] font-black px-4 py-1.5 bg-white/5 border border-white/10 rounded-full text-blue-400 italic backdrop-blur-md">
            {post.category || "CÓDIGO_FUERZA"}
          </div>
        </header>

        <section className="relative z-10 mb-6">
          <div className="text-[15px] text-gray-300 leading-relaxed font-light tracking-wide italic selection:bg-blue-500/30">
            {post.content}
          </div>
        </section>

        <footer className="flex items-center gap-6 border-t border-white/5 pt-5 relative z-10">
          <button
            onClick={handleLike}
            className={`flex items-center gap-3 group/btn px-4 py-2 rounded-xl border transition-all active:scale-95 ${
              isLiked ? 'bg-blue-600/10 border-blue-500/50' : 'bg-white/5 border-white/5 hover:border-blue-500/50'
            }`}
          >
            <span className={`text-xl transition-transform duration-500 ${isLiked ? 'scale-125 drop-shadow-[0_0_12px_rgba(168,85,247,0.8)]' : 'group-hover/btn:scale-125 grayscale opacity-50'}`}>
              ⚡
            </span>
            <div className="flex flex-col items-start">
              <span className={`text-[10px] font-black leading-none ${isLiked ? 'text-blue-400' : 'text-gray-600'}`}>
                {isLiked ? 'SINCRONIZADO' : 'FRECUENCIA'}
              </span>
              <span className="text-[12px] font-mono text-white/80 leading-none mt-1">
                {localLikes}
              </span>
            </div>
          </button>
        </footer>
      </article>
    );
  },
  (prev, next) => (
    prev.post.likes_count === next.post.likes_count &&
    prev.post.content === next.post.content &&
    prev.user?.id === next.user?.id
  )
);

export default PostCard;
