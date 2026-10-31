import { tL } from "./languages";

/**
 * 🏷️ Título y descripción de las páginas públicas de Umbral, en el idioma de la visita.
 * Las páginas son de cliente y no pueden declarar sus metadatos: el layout los toma de aquí.
 * Lo que no está aquí usa el título y la descripción generales.
 */
export function pageMeta(path: string, lang: string): { title?: string; description?: string } {
  switch (path) {
    case "/pricing":
      return {
        title: tL(lang, "Precios", "Pricing"),
        description: tL(
          lang,
          "Fundar tu comunidad en Umbral es gratis, sin mensualidad ni costo por miembro. Umbral cobra 5% solo cuando vendes, y baja a 4% y 3% con las ventas.",
          "Founding your community on Umbral is free, with no monthly fee and no per-member cost. Umbral takes 5% only when you sell, going down to 4% and 3% as sales grow.",
        ),
      };
    case "/explore":
      return {
        title: tL(lang, "Explorar comunidades", "Explore communities"),
        description: tL(
          lang,
          "Comunidades abiertas en Umbral para aprender con clases en vivo, cursos grabados y recursos. Entrar es gratis.",
          "Open communities on Umbral to learn with live classes, recorded courses and resources. Joining is free.",
        ),
      };
    case "/predator":
      return {
        title: "MarketPredator",
        description: tL(
          lang,
          "Radar de clientes: busca en internet, en muchos idiomas, a personas que piden lo que tú ofreces y te redacta el primer mensaje. US$29 por 30 días.",
          "Customer radar: it searches the internet, in many languages, for people asking for what you offer and drafts your first message. US$29 for 30 days.",
        ),
      };
    case "/white-label":
      return {
        title: tL(lang, "Marca blanca", "White label"),
        description: tL(
          lang,
          "Tu propia plataforma de comunidades con tu logo, tu nombre, tus colores y tu dominio, sobre el motor de Umbral. US$49 por 30 días.",
          "Your own community platform with your logo, name, colors and domain, powered by Umbral. US$49 for 30 days.",
        ),
      };
    case "/support":
      return {
        title: tL(lang, "Soporte", "Support"),
        description: tL(lang, "Cuéntanos qué pasó y te respondemos.", "Tell us what happened and we'll get back to you."),
      };
    case "/register":
      return {
        title: tL(lang, "Crear cuenta", "Create account"),
        description: tL(lang, "Crea tu cuenta gratis en Umbral para unirte a comunidades o fundar la tuya.", "Create your free Umbral account to join communities or found your own."),
      };
    case "/login":
      return { title: tL(lang, "Iniciar sesión", "Log in") };
    case "/terms":
      return { title: tL(lang, "Términos", "Terms") };
    case "/privacy":
      return { title: tL(lang, "Privacidad", "Privacy") };
  }
  return {};
}
