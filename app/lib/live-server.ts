/**
 * 🎥 Sala en vivo (LiveKit) — lógica de servidor compartida por las rutas /api/live/*.
 * SOLO SERVIDOR: usa la llave service-role de Supabase y las credenciales de LiveKit.
 *
 * Reglas:
 *  - Para entrar hay que tener sesión. La identidad en la sala es el id del usuario (nadie
 *    puede hacerse pasar por otro ni sacar al profe entrando con su mismo nombre).
 *  - Profe (anfitrión) = dueño de la comunidad o admin de Umbral. Puede moderar.
 *  - Alumno = cualquiera con acceso a la comunidad (hoy: todo usuario con sesión, porque las
 *    comunidades son gratis — FREEMIUM_COMMUNITIES; si se apaga, se exige membresía activa).
 */

import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { AccessToken, RoomServiceClient, TrackSource } from "livekit-server-sdk";
import { FREEMIUM_COMMUNITIES } from "@/lib/config";

// Servidor de LiveKit que ya usaba la sala (el mismo proyecto de LIVEKIT_API_KEY/SECRET).
// UMBRAL_LIVEKIT_URL permite cambiarlo sin tocar código si algún día se cambia de proyecto.
export const LIVEKIT_WS_URL = (
  process.env.UMBRAL_LIVEKIT_URL || "wss://umbralbunker-11jz7oy0.livekit.cloud"
)
  .replace(/^https:/, "wss:")
  .replace(/^http:/, "ws:");
export const LIVEKIT_HTTP_URL = LIVEKIT_WS_URL.replace(/^wss:/, "https:").replace(/^ws:/, "http:");

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const GRACE_MS = 7 * 24 * 60 * 60 * 1000;

export type LiveRole = "host" | "member";

export type RoomAccess =
  | {
      ok: true;
      role: LiveRole;
      name: string;
      kind: "community" | "event";
      communityId: string;
      eventId: string | null;
      title: string;
      community: { id: string; owner_id: string; title: string | null; slug: string | null };
    }
  | { ok: false; reason: "BAD_ROOM" | "NO_ROOM" | "NO_ACCESS" };

export function serviceSupabase(): SupabaseClient {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Usuario de la sesión enviada como "Authorization: Bearer <token>" (o null). */
export async function userFromRequest(req: Request, supabase: SupabaseClient): Promise<User | null> {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  return userFromToken(supabase, token);
}

/** Usuario de un token de sesión (también sirve para avisos enviados al cerrar la pestaña). */
export async function userFromToken(supabase: SupabaseClient, token: unknown): Promise<User | null> {
  if (typeof token !== "string" || !token || token.length > 4096) return null;
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}

async function hasCommunityAccess(supabase: SupabaseClient, userId: string, communityId: string): Promise<boolean> {
  if (FREEMIUM_COMMUNITIES) return true;
  const { data: purchase } = await supabase
    .from("purchases")
    .select("expires_at")
    .eq("community_id", communityId)
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();
  return !!purchase && (!purchase.expires_at || Date.parse(purchase.expires_at) + GRACE_MS >= Date.now());
}

/**
 * ¿Puede este usuario entrar a esta sala? ¿Como profe o como alumno?
 * La sala es una comunidad (pestaña "Comunicaciones") o un evento (clase en vivo programada,
 * gratis o con entrada pagada).
 */
export async function roomAccess(supabase: SupabaseClient, user: User, roomId: string): Promise<RoomAccess> {
  if (!isUuid(roomId)) return { ok: false, reason: "BAD_ROOM" };
  const [{ data: commRoom }, { data: prof }] = await Promise.all([
    supabase.from("communities").select("id, owner_id, title, slug").eq("id", roomId).maybeSingle(),
    supabase.from("profiles").select("role, display_name").eq("id", user.id).maybeSingle(),
  ]);

  const rawName =
    (typeof prof?.display_name === "string" && prof.display_name.trim()) ||
    (typeof user.user_metadata?.display_name === "string" && user.user_metadata.display_name.trim()) ||
    (user.email || "").split("@")[0] ||
    "Invitado";
  const name = rawName.slice(0, 40);
  const isAdmin = prof?.role === "admin";

  if (commRoom) {
    const base = { name, kind: "community" as const, communityId: commRoom.id, eventId: null, title: commRoom.title || "", community: commRoom };
    if (commRoom.owner_id === user.id || isAdmin) return { ok: true, role: "host", ...base };
    if (await hasCommunityAccess(supabase, user.id, commRoom.id)) return { ok: true, role: "member", ...base };
    return { ok: false, reason: "NO_ACCESS" };
  }

  // Clase programada (evento)
  const { data: ev } = await supabase.from("community_events").select("id, community_id, title").eq("id", roomId).maybeSingle();
  if (!ev) return { ok: false, reason: "NO_ROOM" };
  const [{ data: comm }, { data: ticket }] = await Promise.all([
    supabase.from("communities").select("id, owner_id, title, slug").eq("id", ev.community_id).maybeSingle(),
    supabase.from("community_products").select("price").eq("id", ev.id).maybeSingle(),
  ]);
  if (!comm) return { ok: false, reason: "NO_ROOM" };
  const base = { name, kind: "event" as const, communityId: comm.id, eventId: ev.id, title: ev.title || comm.title || "", community: comm };
  if (comm.owner_id === user.id || isAdmin) return { ok: true, role: "host", ...base };

  const isPaid = Number(ticket?.price || 0) > 0;
  if (!isPaid) {
    return (await hasCommunityAccess(supabase, user.id, comm.id)) ? { ok: true, role: "member", ...base } : { ok: false, reason: "NO_ACCESS" };
  }
  const { data: bought } = await supabase
    .from("purchases_products")
    .select("id")
    .eq("product_id", ev.id)
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1);
  return bought && bought.length ? { ok: true, role: "member", ...base } : { ok: false, reason: "NO_ACCESS" };
}

export function liveKitConfigured(): boolean {
  return !!(process.env.LIVEKIT_API_KEY && process.env.LIVEKIT_API_SECRET);
}

export function roomService(): RoomServiceClient {
  return new RoomServiceClient(LIVEKIT_HTTP_URL, process.env.LIVEKIT_API_KEY!, process.env.LIVEKIT_API_SECRET!);
}

export type RoomState = { classroom: boolean; recordingId: string | null; recordingStartedAt: string | null };

/** Estado de la sala guardado en la metadata de LiveKit (modo clase, grabación activa). */
export async function getRoomState(roomName: string): Promise<RoomState> {
  try {
    const rooms = await roomService().listRooms([roomName]);
    const md = rooms?.[0]?.metadata ? JSON.parse(rooms[0].metadata) : {};
    return {
      classroom: md?.classroom === true,
      recordingId: typeof md?.recordingId === "string" ? md.recordingId : null,
      recordingStartedAt: typeof md?.recordingStartedAt === "string" ? md.recordingStartedAt : null,
    };
  } catch {
    return { classroom: false, recordingId: null, recordingStartedAt: null };
  }
}

export async function setRoomState(roomName: string, patch: Partial<RoomState>): Promise<RoomState> {
  const current = await getRoomState(roomName);
  const next = { ...current, ...patch };
  const svc = roomService();
  try {
    await svc.updateRoomMetadata(roomName, JSON.stringify(next));
  } catch {
    // La sala aún no existe (nadie ha entrado): se crea con ese estado.
    await svc.createRoom({ name: roomName, emptyTimeout: 300, metadata: JSON.stringify(next) });
  }
  return next;
}

/** Fuentes que puede publicar cada rol. En modo clase, el alumno no publica audio/video. */
export function publishSources(role: LiveRole, classroom: boolean, allowedToSpeak = false): TrackSource[] {
  if (role === "host") {
    return [TrackSource.CAMERA, TrackSource.MICROPHONE, TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO];
  }
  if (classroom && !allowedToSpeak) return [];
  return [TrackSource.CAMERA, TrackSource.MICROPHONE];
}

export async function createJoinToken(opts: {
  roomName: string;
  identity: string;
  name: string;
  role: LiveRole;
  classroom: boolean;
  lang?: string;
  speak?: string;
}): Promise<string> {
  const attributes: Record<string, string> = { role: opts.role, hand: "0" };
  if (opts.lang) attributes.lang = opts.lang;
  if (opts.speak) attributes.speak = opts.speak;
  const at = new AccessToken(process.env.LIVEKIT_API_KEY!, process.env.LIVEKIT_API_SECRET!, {
    identity: opts.identity,
    name: opts.name,
    ttl: "4h",
    metadata: JSON.stringify({ role: opts.role }),
    attributes,
  });
  const sources = publishSources(opts.role, opts.classroom);
  at.addGrant({
    roomJoin: true,
    room: opts.roomName,
    canSubscribe: true,
    canPublish: sources.length > 0,
    canPublishSources: sources,
    canPublishData: true, // chat, reacciones, subtítulos, encuestas y archivos
    // El nombre, el rol, el idioma y la mano levantada los pone SOLO el servidor (/api/live/me):
    // así nadie se cambia el nombre a "Profe" ni se marca como anfitrión desde el navegador.
    canUpdateOwnMetadata: false,
  });
  return at.toJwt();
}

/** Permisos completos de un alumno (LiveKit los reemplaza enteros al actualizarlos). */
export function memberPermission(canSpeak: boolean) {
  const sources = canSpeak ? [TrackSource.CAMERA, TrackSource.MICROPHONE] : [];
  return {
    canSubscribe: true,
    canPublish: canSpeak,
    canPublishData: true,
    canPublishSources: sources,
    canUpdateMetadata: false,
    hidden: false,
    recorder: false,
  };
}

/** ¿Este participante es profe? (solo los profes pueden compartir pantalla) */
export function isHostParticipant(p: { permission?: { canPublishSources?: TrackSource[] } }): boolean {
  return !!p?.permission?.canPublishSources?.includes(TrackSource.SCREEN_SHARE);
}

/**
 * Freno simple por persona (en memoria de cada servidor). No reemplaza un límite global, pero
 * evita que alguien dispare cientos de traducciones o mensajes por segundo.
 */
const buckets = new Map<string, number[]>();
export function rateLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    buckets.set(key, recent);
    return true;
  }
  recent.push(now);
  buckets.set(key, recent);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.length || now - v[v.length - 1] > 10 * 60_000) buckets.delete(k);
  }
  return false;
}
