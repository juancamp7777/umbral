"use client";

import { useParams } from "next/navigation";
import { communities } from "../../data/communities";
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

  const [posts, setPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [likes, setLikes] = useState<Record<string, number>>({});

  const community = communities.find((c) => c.slug === slug);

  useEffect(() => {
    supabase!.auth.getUser().then(({ data }) => {
      setUser(data.user);
    });
  }, []);

  async function loadLikes() {
    const { data } = await supabase!.from("post_likes").select("post_id");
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

    const { data } = await supabase!
      .from("posts")
      .select("*")
      .eq("community_slug", slug)
      .order("created_at", { ascending: false });

    if (data) setPosts(data);
    setLoadingPosts(false);
  }

  useEffect(() => {
    loadPosts();
  }, [slug]);

  async function handleCreatePost() {
    if (!newPost.trim() || !user) return;

    setPosting(true);

    const contentToSend = newPost;
    setNewPost("");

    const { error } = await supabase!.from("posts").insert({
      community_slug: slug,
      title: "Publicación",
      content: contentToSend,
      author: "Miembro de la comunidad",
    });

    if (!error) {
      setTimeout(loadPosts, 300);
    }

    setPosting(false);
  }

  if (!community) {
    return (
      <main className="community-page">
        <h1>Comunidad no encontrada</h1>
      </main>
    );
  }

  const locked = community.isPremium && !isMember && !isAdmin;

  return (
    <main className="community-page">

      {/* HERO */}
      <section className="community-hero">
        <h1>{community.title}</h1>
        <p>{community.description}</p>
        {community.isPremium && <span className="community-badge">Premium</span>}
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

          {/* SIDEBAR */}
          <aside className="community-sidebar">
            <div className="sidebar-block">
              <h3>Sobre la comunidad</h3>
              <p>{community.description}</p>
            </div>

            <div className="sidebar-block">
              <h3>Detalles</h3>
              <ul>
                <li>{community.members} miembros</li>
                <li>Categoría: {community.category}</li>
              </ul>
            </div>
          </aside>

          {/* TABS */}
          <CommunityTabs>
            {(tab) => {

              if (tab === "feed") {
                return (
                  <section className="community-feed">

                    {/* EDITOR */}
                    <div className="post-editor">
                      <textarea
                        placeholder="Escribe algo que valga la pena leer…"
                        value={newPost}
                        onChange={(e) => setNewPost(e.target.value)}
                        rows={4}
                      />

                      {newPost.trim().length > 0 && (
                        <div className="post-editor-actions">
                          <span className="post-hint">
                            La comunidad valora la claridad y la intención
                          </span>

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

                    {loadingPosts && (
                      <p className="feed-status">Cargando conversaciones…</p>
                    )}

                    {!loadingPosts && posts.length === 0 && (
                      <p className="feed-status">
                        Aún no hay conversaciones. Sé la primera voz.
                      </p>
                    )}

                    {!loadingPosts &&
                      posts.map((post) => (
                        <article key={post.id} className="post-card">
                          <div className="post-body">
                            <p>{post.content}</p>
                          </div>

                          <footer className="post-footer">
                            <button
                              className="like-button"
                              onClick={async () => {
                                await supabase!.from("post_likes").insert({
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

              if (tab === "events") {
                return <h2>Eventos próximamente</h2>;
              }

              if (tab === "resources") {
                return <h2>Recursos próximamente</h2>;
              }

              if (tab === "members") {
                return <h2>Miembros próximamente</h2>;
              }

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

  async function handleAddComment() {
    if (!newComment.trim()) return;

    await supabase!.from("comments").insert({
      post_id: postId,
      content: newComment,
      author: "Miembro de la comunidad",
    });

    setComments((prev) => [...prev, { content: newComment }]);
    setNewComment("");
  }

  return (
    <div className="comments">
      {comments.map((c, i) => (
        <p key={i}>{c.content}</p>
      ))}

      <input
        placeholder={t.commentPlaceholder}
        value={newComment}
        onChange={(e) => setNewComment(e.target.value)}
      />

      <button onClick={handleAddComment}>
        {t.reply}
      </button>
    </div>
  );
}
