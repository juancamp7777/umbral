import { tL } from "./languages";

/**
 * ❓ Preguntas frecuentes de Umbral, escritas como las haría un cliente.
 * Una sola fuente para la página /faq, sus datos estructurados (schema.org FAQPage) y
 * /llms-full.txt. Todo lo que dicen tiene que ser cierto hoy: si cambia un precio o una
 * función, se cambia aquí.
 */

export type FaqItem = { id: string; q: string; a: string };
export type FaqSection = { id: string; title: string; items: FaqItem[] };

export function faqSections(lang: string): FaqSection[] {
  return [
    {
      id: "empezar",
      title: tL(lang, "Empezar", "Getting started"),
      items: [
        {
          id: "que-es",
          q: tL(lang, "¿Qué es Umbral?", "What is Umbral?"),
          a: tL(
            lang,
            "Una plataforma para crear tu comunidad online y vivir de ella: publicaciones, sala en vivo con traducción, clases grabadas, recursos para descargar, misiones y niveles. Vendes tus productos, recursos y clases, y cobras por PayPal. Funciona en español, inglés, portugués, alemán, ruso y francés.",
            "A platform to build your online community and earn from it: posts, a live room with translation, recorded classes, downloadable resources, missions and levels. You sell your products, resources and classes and get paid through PayPal. It works in Spanish, English, Portuguese, German, Russian and French.",
          ),
        },
        {
          id: "cuanto-cuesta",
          q: tL(lang, "¿Cuánto cuesta crear una comunidad en Umbral?", "How much does it cost to create a community on Umbral?"),
          a: tL(
            lang,
            "Nada. Fundar tu comunidad es gratis, sin mensualidad ni costo por miembro. Umbral solo cobra una comisión cuando vendes algo.",
            "Nothing. Founding your community is free, with no monthly fee and no per-member cost. Umbral only takes a fee when you sell something.",
          ),
        },
        {
          id: "programar",
          q: tL(lang, "¿Necesito saber programar?", "Do I need to know how to code?"),
          a: tL(
            lang,
            "No. Creas la comunidad, subes tus recursos y programas tus clases desde el navegador, sin código.",
            "No. You create the community, upload your resources and schedule your classes from the browser, with no code.",
          ),
        },
        {
          id: "alternativa-skool",
          q: tL(lang, "¿Umbral es una alternativa a Skool o Discord?", "Is Umbral an alternative to Skool or Discord?"),
          a: tL(
            lang,
            "Sí. Como en Skool, tienes publicaciones, clases, recursos y niveles para motivar a tus miembros. En Umbral fundar es gratis y solo pagas una comisión cuando vendes. Además trae sala en vivo con subtítulos y voz traducidos a 13 idiomas, un radar de clientes (MarketPredator) y la opción de tener tu propia marca.",
            "Yes. As on Skool, you get posts, classes, resources and levels to keep your members motivated. On Umbral founding is free and you only pay a fee when you sell. It also has a live room with captions and voice translated into 13 languages, a customer radar (MarketPredator) and the option to run it under your own brand.",
          ),
        },
      ],
    },
    {
      id: "cobrar",
      title: tL(lang, "Cobrar", "Getting paid"),
      items: [
        {
          id: "como-cobro",
          q: tL(lang, "¿Cómo cobro a mis miembros?", "How do I charge my members?"),
          a: tL(
            lang,
            "Vendes productos, recursos y clases dentro de tu comunidad. Lo que pagan por PayPal te llega directo a tu cuenta de PayPal.",
            "You sell products, resources and classes inside your community. What members pay through PayPal goes straight to your PayPal account.",
          ),
        },
        {
          id: "comision",
          q: tL(lang, "¿Qué comisión cobra Umbral?", "What fee does Umbral charge?"),
          a: tL(
            lang,
            "5% al empezar, 4% después de unos US$2.000 en ventas y 3% después de unos US$10.000. Baja sola. La comisión se va sumando en tu panel de creador y la pagas desde ahí; si pasa de US$50 o lleva más de 15 días sin pagar, tus cobros por PayPal se pausan hasta que la pagas.",
            "5% when you start, 4% after about US$2,000 in sales and 3% after about US$10,000. It goes down on its own. The fee adds up in your creator dashboard and you pay it from there; if it goes over US$50 or stays unpaid for more than 15 days, your PayPal payments pause until you pay it.",
          ),
        },
        {
          id: "entrar",
          q: tL(lang, "¿Entrar a una comunidad cuesta?", "Does it cost anything to join a community?"),
          a: tL(
            lang,
            "No. Entrar a las comunidades es gratis; solo pagas lo que cada creador venda.",
            "No. Joining communities is free; you only pay for what each creator sells.",
          ),
        },
      ],
    },
    {
      id: "herramientas",
      title: tL(lang, "Clases y herramientas", "Classes and tools"),
      items: [
        {
          id: "clases-en-vivo",
          q: tL(lang, "¿Puedo dar clases en vivo?", "Can I teach live classes?"),
          a: tL(
            lang,
            "Sí. Cada comunidad tiene una sala en vivo con video, con subtítulos y voz traducidos a 13 idiomas. Las clases quedan grabadas con subtítulos y chat, y puedes programarlas con un enlace para invitar. La sala y la traducción son gratis.",
            "Yes. Every community has a live video room with captions and voice translated into 13 languages. Classes are recorded with captions and chat, and you can schedule them with an invite link. The room and the translation are free.",
          ),
        },
        {
          id: "energia",
          q: tL(lang, "¿Qué es la energía (⚡)?", "What is energy (⚡)?"),
          a: tL(
            lang,
            "Es la recompensa por participar: se gana publicando, comentando, recibiendo likes, entrando a clases en vivo, usando el Modo Enfoque e invitando gente. Sirve para desbloquear recursos y clases, y te hace subir de nivel.",
            "It's the reward for taking part: you earn it by posting, commenting, getting likes, joining live classes, using Focus Mode and inviting people. It unlocks resources and classes, and it levels you up.",
          ),
        },
        {
          id: "marketpredator",
          q: tL(lang, "¿Qué es MarketPredator?", "What is MarketPredator?"),
          a: tL(
            lang,
            "Un radar de clientes: busca en internet, en muchos idiomas, a personas que piden lo que tú ofreces y te redacta el primer mensaje. Tú decides a quién escribir. Cuesta US$29 por 30 días.",
            "A customer radar: it searches the internet, in many languages, for people asking for what you offer and drafts your first message. You decide whom to write to. It costs US$29 for 30 days.",
          ),
        },
        {
          id: "creditos-ia",
          q: tL(lang, "¿Qué son los créditos de IA?", "What are AI credits?"),
          a: tL(
            lang,
            "Sirven para el asistente, el plan de acción y el asesor de precios. Vienen en paquetes de US$9 (50 créditos), US$29 (250) y US$99 (1.000), y cada consulta usa 1 crédito.",
            "They power the assistant, the action plan and the pricing advisor. They come in packs of US$9 (50 credits), US$29 (250) and US$99 (1,000), and each request uses 1 credit.",
          ),
        },
      ],
    },
    {
      id: "marca",
      title: tL(lang, "Marca propia y confianza", "Your own brand and trust"),
      items: [
        {
          id: "marca-blanca",
          q: tL(lang, "¿Puedo tener Umbral con mi propia marca y dominio?", "Can I run Umbral under my own brand and domain?"),
          a: tL(
            lang,
            "Sí, con la marca blanca: tu logo, tu nombre y tus colores, en tunombre.umbral.network o en tu propio dominio, y solo con tus comunidades. Cuesta US$49 por 30 días.",
            "Yes, with the white label: your logo, your name and your colors, on yourname.umbral.network or your own domain, with only your communities. It costs US$49 for 30 days.",
          ),
        },
        {
          id: "seguridad",
          q: tL(lang, "¿Es seguro?", "Is it secure?"),
          a: tL(
            lang,
            "Para cambiar datos de pago o mover dinero se pide la verificación en dos pasos. Y el dinero de tus ventas no pasa por Umbral: llega directo a tu PayPal.",
            "Changing payment details or moving money asks for two-step verification. And the money from your sales doesn't go through Umbral: it goes straight to your PayPal.",
          ),
        },
        {
          id: "quien",
          q: tL(lang, "¿Quién está detrás de Umbral?", "Who is behind Umbral?"),
          a: tL(
            lang,
            "Umbral lo opera Nexus Flow, en Colombia; su fundador es Juan Sebastián Campos Malaver. Puedes escribir a umbral.communities@gmail.com o usar la página de soporte.",
            "Umbral is operated by Nexus Flow, in Colombia; its founder is Juan Sebastián Campos Malaver. You can write to umbral.communities@gmail.com or use the support page.",
          ),
        },
      ],
    },
  ];
}
