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
  if (!token) return null;
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}

/** ¿Puede este usuario entrar a la sala de esta comunidad? ¿Como profe o como alumno? */
export async function roomAccess(supabase: SupabaseClient, user: User, communityId: string): Promise<RoomAccess> {
  if (!isUuid(communityId)) return { ok: false, reason: "BAD_ROOM" };
  const [{ data: comm }, { data: prof }] = await Promise.all([
    supabase.from("communities").select("id, owner_id, title, slug").eq("id", communityId).maybeSingle(),
    supabase.from("profiles").select("role, display_name").eq("id", user.id).maybeSingle(),
  ]);
  if (!comm) return { ok: false, reason: "NO_ROOM" };

  const rawName =
    (typeof prof?.display_name === "string" && prof.display_name.trim()) ||
    (typeof user.user_metadata?.display_name === "string" && user.user_metadata.display_name.trim()) ||
    (user.email || "").split("@")[0] ||
    "Invitado";
  const name = rawName.slice(0, 40);
  const isAdmin = prof?.role === "admin";

  if (comm.owner_id === user.id || isAdmin) return { ok: true, role: "host", name, community: comm };
  if (FREEMIUM_COMMUNITIES) return { ok: true, role: "member", name, community: comm };

  const { data: purchase } = await supabase
    .from("purchases")
    .select("expires_at")
    .eq("community_id", communityId)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();
  if (purchase && (!purchase.expires_at || Date.parse(purchase.expires_at) + GRACE_MS >= Date.now())) {
    return { ok: true, role: "member", name, community: comm };
  }
  return { ok: false, reason: "NO_ACCESS" };
}

export function liveKitConfigured(): boolean {
  return !!(process.env.LIVEKIT_API_KEY && process.env.LIVEKIT_API_SECRET);
}

export function roomService(): RoomServiceClient {
  return new RoomServiceClient(LIVEKIT_HTTP_URL, process.env.LIVEKIT_API_KEY!, process.env.LIVEKIT_API_SECRET!);
}

export type RoomState = { classroom: boolean; recordingId: string | null };

/** Estado de la sala guardado en la metadata de LiveKit (modo clase, grabación activa). */
export async function getRoomState(roomName: string): Promise<RoomState> {
  try {
    const rooms = await roomService().listRooms([roomName]);
    const md = rooms?.[0]?.metadata ? JSON.parse(rooms[0].metadata) : {};
    return { classroom: md?.classroom === true, recordingId: typeof md?.recordingId === "string" ? md.recordingId : null };
  } catch {
    return { classroom: false, recordingId: null };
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
}): Promise<string> {
  const at = new AccessToken(process.env.LIVEKIT_API_KEY!, process.env.LIVEKIT_API_SECRET!, {
    identity: opts.identity,
    name: opts.name,
    ttl: "4h",
    metadata: JSON.stringify({ role: opts.role }),
    attributes: { role: opts.role },
  });
  const sources = publishSources(opts.role, opts.classroom);
  at.addGrant({
    roomJoin: true,
    room: opts.roomName,
    canSubscribe: true,
    canPublish: sources.length > 0,
    canPublishSources: sources,
    canPublishData: true, // chat, reacciones y subtítulos
    canUpdateOwnMetadata: true, // idioma y mano levantada
  });
  return at.toJwt();
}
