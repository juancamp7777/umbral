"use client";

import { useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useLang } from "@/context/LanguageContext";
import CommunityTabs from "../components/CommunityTabs";

export default function CommunityPage() {
  const params = useParams();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;

  const { isAdmin } = useAuth();
  const { t } = useLang();

  const [community, setCommunity] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);
  const [likes, setLikes] = useState<Record<string, number>>({});

  // ================= COMMUNITY =================

  useEffect(() => {
    async function loadCommunity() {
      if (!slug) return;

      const { data, error } = await supabase
        .from("communities")
        .select("*")
        .eq("slug", slug)
        .single();

      if (!error && data) {
        setCommunity(data);
      } else {
        setCommunity(null);
      }
    }

    loadCommunity();
  }, [slug]);

  // ================= POSTS =================

  useEffect(() => {
    if (!community) return;

    loadPosts();
  }, [community]);

  async function loadPosts() {
    if (!slug) return;

    setLoadingPosts(true);

    const { data } = await supabase
      .from("posts")
      .select("*")
      .eq("community_slug", slug)
      .order("created_at", { ascending: false });

    setPosts(data || []);

    await loadLikes(data || []);

    setLoadingPosts(false);
  }

  // ================= LIKES =================

  async function loadLikes(postsData: any[]) {
    if (!postsData.length) return;

    const ids = postsData.map((p) => p.id);

    const { data } = await supabase
      .from("post_likes")
      .select("post_id")
      .in("post_id", ids);

    const count: Record<string, number> = {};

    data?.forEach((l) => {
      count[l.post_id] = (count[l.post_id] || 0) + 1;
    });

    setLikes(count);
  }

  // ================= CREATE POST =================

  async function handleCreatePost() {
    if (!newPost.trim()) return;

    setPosting(true);

    const { error } = await supabase.from("posts").insert({
      community_slug: slug,
      title: "Publicación",
      content: newPost,
      author: "Miembro de la comunidad",
    });

    if (!error) {
      setNewPost("");
      loadPosts();
    }

    setPosting(false);
  }

  // ================= STATES =================

  // ================= STATES =================

  const [hasAccess, setHasAccess] = useState(false);

  if (community === null) {
    return (
      <main className="community-page">
        <p style={{ opacity: 0.6 }}>Cargando comunidad…</p>
      </main>
    );
  }

  // 🔥 CONTROL DE ACCESO PREMIUM REAL
  const locked = community.is_premium && !hasAccess && !isAdmin;

  useEffect(() => {
    async function checkAccess() {
      if (!community) return;

      if (isAdmin) {
        setHasAccess(true);
        return;
      }

      const { data } = await supabase
        .from("purchases")
        .select("*")
        .eq("community_id", community.id)
        .eq("status", "active")
        .maybeSingle();

      setHasAccess(!!data);
    }

    checkAccess();
  }, [community, isAdmin]);

  // ================= UI =================

  return (
    <main className="community-page">
      <section className="community-hero">
        <h1>{community.title}</h1>
        <p>{community.description}</p>

        {community.is_premium && (
          <span className="community-badge">Premium</span>
        )}
      </section>

      {locked ? (
        <section className="community-locked">
          <h2>{t.lockedTitle}</h2>
          <p>{t.lockedDescription}</p>

          <Link href="/membership" className="button-primary">
            {t.activate}
          </Link>
        </section>
      ) : (
        <section className="community-layout">
          <aside className="community-sidebar">
            <div className="sidebar-block">
              <h3>Sobre la comunidad</h3>
              <p>{community.description}</p>
            </div>
          </aside>

          <CommunityTabs>
            {(tab) => {
              if (tab === "feed") {
                return (
                  <section className="community-feed">
                    {/* EDITOR */}
                    <div className="post-editor">
                      <textarea
                        placeholder="Escribe algo…"
                        value={newPost}
                        onChange={(e) => setNewPost(e.target.value)}
                      />

                      {newPost.trim() && (
                        <button
                          className="button-primary"
                          onClick={handleCreatePost}
                          disabled={posting}
                        >
                          {posting ? "Publicando…" : "Publicar"}
                        </button>
                      )}
                    </div>

                    {loadingPosts && <p>Cargando conversaciones…</p>}

                    {posts.map((post) => (
                      <article key={post.id} className="post-card">
                        <header className="post-header">{post.author}</header>

                        <div className="post-body">{post.content}</div>

                        <footer className="post-footer">
                          <button
                            className="like-button"
                            onClick={async () => {
                              await supabase
                                .from("post_likes")
                                .insert({ post_id: post.id });

                              loadPosts();
                            }}
                          >
                            ❤️ {likes[post.id] || 0}
                          </button>
                        </footer>

                        <Comments postId={post.id} />
                      </article>
                    ))}
                  </section>
                );
              }

              if (tab === "events") return <h2>Eventos próximamente</h2>;
              if (tab === "resources") return <h2>Recursos próximamente</h2>;
              if (tab === "members") return <h2>Miembros próximamente</h2>;

              return null;
            }}
          </CommunityTabs>
        </section>
      )}
    </main>
  );
}

// ================= COMMENTS =================

function Comments({ postId }: { postId: string }) {
  const { t } = useLang();

  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");

  useEffect(() => {
    async function loadComments() {
      const { data } = await supabase
        .from("comments")
        .select("*")
        .eq("post_id", postId)
        .order("created_at");

      setComments(data || []);
    }

    loadComments();
  }, [postId]);

  async function handleAddComment() {
    if (!newComment.trim()) return;

    await supabase.from("comments").insert({
      post_id: postId,
      content: newComment,
      author: "Miembro de la comunidad",
    });

    setComments((prev) => [
      ...prev,
      {
        content: newComment,
        author: "Miembro de la comunidad",
        created_at: new Date().toISOString(),
      },
    ]);

    setNewComment("");
  }

  return (
    <div className="comments">
      {comments.map((c, i) => (
        <div key={i} className="comment">
          <div className="comment-body">{c.content}</div>
        </div>
      ))}

      <div className="comment-editor">
        <input
          placeholder={t.commentPlaceholder}
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />

        <button onClick={handleAddComment}>{t.reply}</button>
      </div>
    </div>
  );
}
