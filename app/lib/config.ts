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
