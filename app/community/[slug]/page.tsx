"use client";

import { useParams } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { useLang } from "../../context/LanguageContext";
import CommunityTabs from "../components/CommunityTabs";

export default function CommunityPage() {
  const params = useParams();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;

  const { isMember, isAdmin } = useAuth();
  const { t } = useLang();

  const [community, setCommunity] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);
  const [likes, setLikes] = useState<Record<string, number>>({});

  async function loadLikes() {
    const { data } = await supabase.from("post_likes").select("post_id");

    if (!data) return;

    const count: Record<string, number> = {};
    data.forEach((l) => {
      count[l.post_id] = (count[l.post_id] || 0) + 1;
    });

    setLikes(count);
  }

  async function loadPosts() {
    if (!slug) return;

    await loadLikes();

    const { data } = await supabase
      .from("posts")
      .select("*")
      .eq("community_slug", slug)
      .order("created_at", { ascending: false });

    if (data) setPosts(data);

    setLoadingPosts(false);
  }

  useEffect(() => {
    async function loadCommunity() {
      if (!slug) return;

      const { data } = await supabase
        .from("communities")
        .select("*")
        .eq("slug", slug)
        .single();

      if (data) {
        setCommunity(data);
        loadPosts();
      }
    }

    loadCommunity();
  }, [slug]);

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
      setTimeout(loadPosts, 300);
    }

    setPosting(false);
  }

  if (!community) {
    return <p style={{ opacity: 0.6 }}>Cargando comunidad…</p>;
  }

  const locked = community.is_premium && !isMember && !isAdmin;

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
                    <div className="post-editor">
                      <textarea
                        placeholder="Escribe algo que valga la pena leer…"
                        value={newPost}
                        onChange={(e) => setNewPost(e.target.value)}
                      />

                      {newPost.trim() && (
                        <div className="post-editor-actions">
                          <button
                            className="button-primary"
                            onClick={handleCreatePost}
                            disabled={posting}
                          >
                            {posting ? "Publicando…" : "Publicar"}
                          </button>
                        </div>
                      )}
                    </div>

                    {loadingPosts && <p>Cargando conversaciones…</p>}

                    {posts.map((post) => (
                      <article
                        key={post.id}
                        className="post-card post-enter"
                      >
                        <header className="post-header">
                          <span className="post-author">
                            {post.author}
                          </span>
                        </header>

                        <div className="post-body">
                          <p>{post.content}</p>
                        </div>

                        <footer className="post-footer">
                          <button
                            className="like-button"
                            onClick={async () => {
                              await supabase.from("post_likes").insert({
                                post_id: post.id,
                              });

                              loadPosts();
                            }}
                          >
                            ❤️ {likes[post.id] || 0}
                          </button>

                          <span className="post-date">
                            {new Date(post.created_at).toLocaleDateString()}
                          </span>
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
        .order("created_at", { ascending: true });

      if (data) setComments(data);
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

          <div className="comment-meta">
            {c.author} · {new Date(c.created_at).toLocaleDateString()}
          </div>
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
