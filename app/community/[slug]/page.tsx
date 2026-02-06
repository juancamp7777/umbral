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
  const [loadingCommunity, setLoadingCommunity] = useState(true);

  const [posts, setPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);
  const [likes, setLikes] = useState<Record<string, number>>({});

  /* ---------------- COMMUNITY LOAD ---------------- */

  useEffect(() => {
    async function loadCommunity() {
      if (!slug) return;

      const { data, error } = await supabase
        .from("communities")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      if (error || !data) {
        console.error("Community not found:", slug);
      }

      setCommunity(data || null);
      setLoadingCommunity(false);
    }

    loadCommunity();
  }, [slug]);

  /* ---------------- POSTS ---------------- */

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
    loadPosts();
  }, [slug]);

  /* ---------------- CREATE POST ---------------- */

  async function handleCreatePost() {
    if (!newPost.trim()) return;

    setPosting(true);

    await supabase.from("posts").insert({
      community_slug: slug,
      title: "Publicación",
      content: newPost,
      author: "Miembro de la comunidad",
    });

    setNewPost("");
    loadPosts();
    setPosting(false);
  }

  /* ---------------- STATES ---------------- */

  if (loadingCommunity) {
    return <p style={{ opacity: 0.6 }}>Cargando comunidad…</p>;
  }

  if (!community) {
    return <p style={{ opacity: 0.6 }}>Comunidad no encontrada</p>;
  }

  const locked = community.is_premium && !isMember && !isAdmin;

  /* ---------------- UI ---------------- */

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
          <Link href="/membership" className="button-primary">
            {t.activate}
          </Link>
        </section>
      ) : (
        <section className="community-layout">
          <CommunityTabs>
            {(tab) => {
              if (tab === "feed") {
                return (
                  <section className="community-feed">

                    <div className="post-editor">
                      <textarea
                        placeholder="Escribe algo..."
                        value={newPost}
                        onChange={(e) => setNewPost(e.target.value)}
                      />

                      {newPost && (
                        <button
                          className="button-primary"
                          onClick={handleCreatePost}
                        >
                          Publicar
                        </button>
                      )}
                    </div>

                    {loadingPosts && <p>Cargando conversaciones…</p>}

                    {posts.map((post) => (
                      <article key={post.id} className="post-card">
                        <p>{post.content}</p>

                        <footer className="post-footer">
                          ❤️ {likes[post.id] || 0}
                        </footer>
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

