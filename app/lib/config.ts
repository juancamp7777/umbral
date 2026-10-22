// 🎛️ Configuración de modelo de negocio (freemium)
//
// FREEMIUM_COMMUNITIES = true  → entrar/ver comunidades es GRATIS para todo
//   usuario logueado. La maquinaria de pago (RequireMembership, /membership,
//   webhooks) queda INTACTA; esto solo decide la POLÍTICA de acceso.
//   Para volver a cobrar por comunidad: poner en false. (Reversible al instante.)
//
// Las herramientas de lujo (MarketPredator = has_predator, AI Oracle = créditos)
// y los productos/recursos que venden los creadores NO se ven afectados por esto;
// se siguen cobrando igual.
export const FREEMIUM_COMMUNITIES = true;

// 🏷️ WHITE-LABEL (multi-tenant)
// WHITE_LABEL = false → TODO resuelve al tenant maestro (umbral.network) sin leer
//   host ni base de datos: comportamiento idéntico al de hoy, cero latencia.
// WHITE_LABEL = true  → se activa la resolución por dominio (subdominios + dominios
//   propios), el theming por tenant y el scoping por tenant.
// Se deja en false hasta que todas las fases estén probadas. (Reversible al instante.)
export const WHITE_LABEL = true;

// ⚡ MERCADO P2P DE ENERGÍA
// Apagado: el cobro llegaba pero la energía nunca se entregaba (la función fallaba después del
// pago) y un vendedor podía publicar energía que no tenía. Se vuelve a prender cuando exista con
// depósito en garantía y el historial único de energía.
export const P2P_MARKET_ENABLED = false;

// 🦊 BOTONES VIEJOS DE METAMASK / HELIO (fundar, nodo extra y productos de los creadores)
// Escondidos: abren enlaces de pago de Helio que no entregan la compra (el aviso viejo espera un
// formato que Helio no manda y su token nunca se configuró), así que la persona pagaba y no
// recibía el acceso. Los productos de Umbral ya cobran con cripto por el camino nuevo, que sí
// confirma cada cobro (CryptoPayButton). Se vuelven a mostrar cuando estos pagos se confirmen
// por ese mismo camino.
export const LEGACY_CRYPTO_LINKS_ENABLED = false;
