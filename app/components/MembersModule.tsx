"use client";
import { tL } from "@/lib/languages";
import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { levelFor, formatEnergy } from "../lib/levels";

type Person = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  xp: number;
  earned_30d: number;
  posts: number;
  is_owner: boolean;
};

export default function MembersModule({ lang, community, user }: any) {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!community?.id) return;
    let alive = true;
    (async () => {
      const { data, error } = await supabase.rpc("community_people", { p_community: community.id });
      if (!alive) return;
      if (error) {
        setFailed(true);
        setPeople([]);
      } else {
        setPeople(((data as any[]) || []).map((p) => ({ ...p, xp: Number(p.xp), earned_30d: Number(p.earned_30d) })));
      }
    })();
    return () => {
      alive = false;
    };
  }, [community?.id]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (people || []).filter((p) => !term || p.display_name.toLowerCase().includes(term));
  }, [people, q]);

  return (
    <section className="animate-in fade-in duration-500 space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-white">{tL(lang, "Miembros", "Members")}</h2>
          <p className="mt-1 text-sm text-gray-400">
            {people === null
              ? tL(lang, "Cargando…", "Loading…")
              : tL(lang, "{n} personas en la comunidad", "{n} people in the community").replace("{n}", String(people.length))}
          </p>
        </div>
        {(people?.length || 0) > 6 && (
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tL(lang, "Buscar por nombre", "Search by name")}
            className="w-full rounded-xl border border-white/10 bg-black/60 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500 sm:w-64"
          />
        )}
      </header>

      {!user && (
        <div className="rounded-3xl border border-dashed border-white/10 p-10 text-center text-sm text-gray-400">
          {tL(lang, "Inicia sesión para ver a los miembros.", "Sign in to see the members.")}
        </div>
      )}

      {user && failed && (
        <div className="rounded-3xl border border-dashed border-white/10 p-10 text-center text-sm text-gray-400">
          {tL(lang, "No se pudo cargar la lista. Recarga la página.", "Couldn't load the list. Reload the page.")}
        </div>
      )}

      {user && people === null && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-3xl border border-white/5 bg-white/[0.03]" />
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => {
          const lv = levelFor(p.xp, lang);
          const isMe = user?.id === p.user_id;
          return (
            <article
              key={p.user_id}
              className={`rounded-3xl border bg-[#0b0b0f] p-5 transition ${
                isMe ? "border-blue-500/40" : "border-white/10 hover:border-white/20"
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  {p.avatar_url ? (
                    <img src={p.avatar_url} alt="" className="h-14 w-14 rounded-2xl object-cover" />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 font-display text-xl font-bold text-white">
                      {(p.display_name || "?").charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="absolute -bottom-1.5 -right-1.5 rounded-lg bg-white px-1.5 py-0.5 text-[11px] font-bold text-black">
                    {lv.level}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-base font-bold text-white">{p.display_name}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px]">
                    <span className="text-blue-300">{lv.name}</span>
                    {p.is_owner && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-medium text-amber-300">
                        {tL(lang, "Creador", "Creator")}
                      </span>
                    )}
                    {isMe && (
                      <span className="rounded-full bg-blue-600/20 px-2 py-0.5 font-medium text-blue-300">{tL(lang, "Tú", "You")}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
                  <div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.round(lv.progress * 100)}%` }} />
                </div>
                <p className="mt-1.5 text-[11px] text-gray-500">
                  {lv.next
                    ? tL(lang, "{xp} XP · siguiente nivel en {next}", "{xp} XP · next level at {next}")
                        .replace("{xp}", formatEnergy(p.xp, lang))
                        .replace("{next}", formatEnergy(lv.next, lang))
                    : tL(lang, "{xp} XP · nivel máximo", "{xp} XP · max level").replace("{xp}", formatEnergy(p.xp, lang))}
                </p>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/5 pt-4">
                <div>
                  <dt className="text-[11px] text-gray-500">{tL(lang, "Publicaciones", "Posts")}</dt>
                  <dd className="text-lg font-semibold text-white">{p.posts}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-gray-500">{tL(lang, "Ganó aquí (30 días)", "Earned here (30 days)")}</dt>
                  <dd className="text-lg font-semibold text-amber-300">⚡{formatEnergy(p.earned_30d, lang)}</dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>

      {user && people !== null && !failed && shown.length === 0 && (
        <p className="text-center text-sm text-gray-500">{tL(lang, "Nadie coincide con esa búsqueda.", "Nobody matches that search.")}</p>
      )}
    </section>
  );
}
