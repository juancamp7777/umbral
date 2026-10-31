import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isLang, LANG_HEADER, PATH_HEADER } from "./app/lib/lang";

export default async function proxy(request: any) {
  // 🌐 Para el servidor: qué página es y si la URL pide un idioma (?lang=es). Las mismas
  // cabeceras que mande el navegador se descartan: solo valen las que pone este proxy.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete(LANG_HEADER);
  requestHeaders.set(PATH_HEADER, request.nextUrl?.pathname || "/");
  const urlLang = request.nextUrl?.searchParams?.get("lang");
  if (isLang(urlLang)) requestHeaders.set(LANG_HEADER, urlLang);

  let response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) return response;

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      get(name: string) {
        return request.cookies.get(name)?.value;
      },
      set(name: string, value: string, options: CookieOptions) {
        request.cookies.set({ name, value, ...options });
        response = NextResponse.next({ request: { headers: requestHeaders } });
        response.cookies.set({ name, value, ...options });
      },
      remove(name: string, options: CookieOptions) {
        request.cookies.set({ name, value: "", ...options });
        response = NextResponse.next({ request: { headers: requestHeaders } });
        response.cookies.set({ name, value: "", ...options });
      },
    },
  });

  // Refresca la sesión sin bloquear el renderizado
  await supabase.auth.getUser();

  return response;
}

export const config = {
  matcher: [
    /*
     * Solo protegemos rutas de páginas reales.
     * Esto evita que el Header y los estilos se pongan lentos.
     */
    "/((?!_next/static|_next/image|favicon.ico|api|.*\\.(?:svg|png|jpg|jpeg|gif|webp|txt|xml)$).*)",
  ],
};
