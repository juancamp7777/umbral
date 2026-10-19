"use client";
import { authJsonHeaders } from "@/lib/auth-fetch";

export type ApiResult<T = any> = { ok: boolean; status: number; data: T & { error?: string } };

/** Llama a /api/live/* con la sesión del usuario. Nunca lanza: devuelve { ok, status, data }. */
export async function liveApi<T = any>(path: string, body: Record<string, unknown>): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`/api/live/${path}`, {
      method: "POST",
      headers: await authJsonHeaders(),
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: "SIN_CONEXION" } as any };
  }
}
