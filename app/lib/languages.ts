import { AUTO } from "./auto-translations";

// Textos inline multi-idioma. es/en se devuelven TAL CUAL (nunca se rompen);
// de/ru/pt/fr buscan su traduccion en AUTO y, si falta, caen a ingles (igual que antes).
export function tL(lang: string, es: string, en: string): string {
  if (lang === "es") return es;
  if (lang === "en") return en;
  const row = AUTO[es];
  return (row && (row as any)[lang]) || en;
}

export const translations: any = {
  es: {
    // --- EXPLORE ---
    explore: "Explorar",
    directory: "Directorio Global de Autoridades Activas",
    howToUse: "¿Cómo usar Umbral?",
    guideStep1: "1. Elige un Mundo",
    guideStep1Desc:
      "Cada tarjeta abajo es un 'Umbral'. Haz clic en uno para entrar a ver qué están compartiendo.",
    guideStep2: "2. Regala Energía",
    guideStep2Desc:
      "Si te gusta algo, dale al rayo (Like). Eso te da puntos a ti y al dueño para subir de nivel.",
    guideStep3: "3. Desbloquea",
    guideStep3Desc:
      "Con tus puntos de energía puedes abrir archivos gratis, o pagar una moneda para entrar al instante.",
    closeGuide: "Entendido, cerrar manual de vuelo ✕",
    noResults: "Búsqueda sin resultados en la base de datos",
    foundFirst: "+ Fundar primer Umbral",
    details: "Ver Detalles",
    premium: "Premium",
    syncing: "Sincronizando Umbrales...",
    error: "⚠️ Nodo Desconectado:",

    // --- COMUNIDAD & TABS ---
    feed: "FEED",
    events: "EVENTOS",
    resources: "RECURSOS",
    members: "MIEMBROS",
    energyRequired: "Energía Requerida",
    unlocked: "DESBLOQUEADO",
    accessDirect: "ADQUIRIR ACCESO DIRECTO",

    // --- HEADER ---
    navExplore: "Explorar",
    navAuthority: "Código de Autoridad",
    navProjects: "Mis Proyectos",
    navFundGod: "⚡ Fundar (Modo Dios)",
    navFundNormal: "Fundar Comunidad",
    navAdmin: "Panel Control",
    navLogout: "Cerrar Sesión",
    navLogin: "Entrar",
    navRegister: "Únete",
    navYourOwn: "Tu propio Umbral", navFound: "FUNDAR", navCommandCenter: "CENTRO DE MANDO", navMyLevel: "MI NIVEL", navSupport: "Soporte", navManifesto: "MANIFIESTO", navBenefits: "BENEFICIOS",
    quickStartGuide: "Guía de inicio rápido", closeArchitecture: "Cerrar Arquitectura", decryptNetworkLaw: "Descifrar Ley de Red",
    lawBroadcasterDesc: "Autoridad para emitir señales de alta frecuencia a toda la red.", lawOracleDesc: "Sincronía neuronal: El Oráculo aprende de tu conocimiento privado.", lawFiscalDesc: "Optimización de capital: Reducción permanente de peaje al 3%.",
    telActiveOperators: "OPERADORES ACTIVOS", telScanning: "ESCANEANDO FRECUENCIAS ALPHA", footerPricing: "PRECIOS", telHuntingNodes: "Nodos de Caza", telOperators: "Operadores", telAlphaCluster: "⚠️ CLÚSTER_ALPHA", telRadarSignal: "📡 SEÑAL_RADAR", telScanningCells: "ESCANEANDO_CÉLULAS...", telAlphaDetected: "Alpha Detectado", telPriorityTarget: "Objetivo Prioritario", telOperatorOnline: "Operador Online", initiatingProtocols: "Iniciando protocolos...",

    // --- FORMS ---
    formTitle: "Título del Umbral",
    formDesc: "Descripción del Nodo",
    formCreate: "Crear Nueva Realidad",
    formSlug: "Slug Único (url)",
    formCategory: "Categoría",
    formPremium: "Activar Acceso Premium",
    formSave: "Guardar Cambios",
    formCancel: "Cancelar Sincronización",
    communityJoin: "Unirse al Umbral",
    communityLeave: "Abandonar Nodo",

    // --- LANDING ---
    heroTitle: "Soberanía Digital para Mentes de Autoridad",
    heroSubtitle:
      "No es una red social. Es un ecosistema de umbrales privados donde el conocimiento y la energía fluyen sin ruido.",
    heroCTA: "ENTRAR AL VACÍO",
    realCommunitiesTitle: "COMUNIDADES REALES",
    realCommunitiesDesc:
      "Nodos de autoridad donde el acceso es un privilegio, no un derecho automático.",
    deepConversationsTitle: "CONEXIÓN PROFUNDA",
    deepConversationsDesc:
      "Protocolos de comunicación diseñados para el intercambio de valor real.",
    intentionalAccessTitle: "ACCESO INTENCIONAL",
    intentionalAccessDesc:
      "Cada bit de información requiere una carga de energía. El contenido basura no sobrevive aquí.",
    notSocialTitle: "UMBRAL NO ES SOCIAL",
    notSocialDesc:
      "Aquí no hay algoritmos de distracción. Solo hay soberanía, privacidad y archivos de alto valor.",

    // --- CREATION ---
    foundNodeGod: "⚡ Fundar Nodo: Modo Dios",
    foundNewThreshold: "Fundar Nuevo Umbral",
    architechtAccess: "Acceso de Arquitecto",
    networkStatus: "Estado de Red",
    nodesUsed: "Nodos utilizados",
    expansionRequired: "Expansión de Red Requerida",
    limitExceeded: "Límite excedido. Peaje de expansión:",
    formName: "Nombre del Umbral",
    formPurpose: "Propósito / Misión",
    formPrice: "Tributo Mensual (USD)",
    btnCreateFree: "ESTABLECER AUTORIDAD GRATIS",
    btnSyncing: "SINCRONIZANDO...",
    paymentNote: "El nodo se activará automáticamente tras el pago",

    // --- AUTH ---
    loginTitle: "Sincronizar Identidad",
    loginSubtitle: "Introduce tus credenciales para acceder al vacío.",
    emailLabel: "Correo Electrónico",
    passwordLabel: "Código de Acceso (Password)",
    btnLogin: "INICIAR SESIÓN",
    noAccount: "¿Aún no tienes vínculo?",
    btnGoRegister: "REGISTRARSE",
    loginError: "Fallo de sincronización: Revisa tus datos.",
    registerTitle: "Elige tu Camino",
    registerSubtitle: "¿Cómo deseas manifestarte en la red?",
    memberTitle: "Iniciado (Member)",
    memberDesc:
      "Accede a umbrales, consume conocimiento y carga energía en nodos existentes.",
    creatorTitle: "Arquitecto (Creator)",
    creatorDesc:
      "Funda tus propios umbrales, distribuye archivos de valor y gobierna tu propia red.",

    // --- ADMIN ---
    adminPanel: "Panel de Comando",
    adminSubtitle: "Gestión de Infraestructura de Comunidades",
    adminVisualId: "Identidad Visual",
    adminNetworkDir: "Dirección de Red (Slug)",
    adminPurpose: "Propósito del Umbral",
    adminPremiumStatus: "Estado Premium",
    adminBtnCreate: "Establecer Nueva Comunidad",
    adminSuccess: "Comunidad maestra establecida correctamente",
    adminPlaceholderTitle: "Título de la Comunidad",
    adminPlaceholderDesc: "Descripción técnica...",

    // --- CONTROL PANEL / RESOURCES ---
    cpTitle: "Gestión de Recursos",
    cpSubtitle: "Despliega nuevo valor en este Umbral.",
    cpDestLabel: "Elegir Destino (Sección)",
    cpDestPlaceholder: "Selecciona dónde aterrizar el recurso",
    cpProdName: "Nombre del Recurso",
    cpProdDesc: "Descripción técnica o contenido",
    cpEnergyReq: "Energía Requerida (Costo)",
    cpBtnCreate: "DESPLEGAR RECURSO",
    cpNoDestinations: "No hay destinos. Crea uno en el Panel de Comando.",
    cpSelectContent: "Seleccionar Recurso (Video/Carpeta/PDF)",
    cpNoResources: "No hay archivos subidos en esta comunidad aún.",

    // --- LOCK SYSTEM ---
    lockTitle: "Acceso Restringido",
    lockSubtitle:
      "Este recurso requiere una carga de energía para ser desbloqueado.",
    lockBtnPay: "DESBLOQUEAR RECURSO",
    lockBalance: "Tu Energía Actual",
    lockRequired: "Energía Requerida",
    lockFooter: "Una vez desbloqueado, el acceso será permanente en tu bóveda.",

    // --- VAULT (FINAL) ---
    finalVaultTitle: "Bóveda de Activos TEST",
    finalVaultSub: "Protocolos y materiales adquiridos en la red",
    finalVaultEmpty: "La bóveda está vacía. Adquiere activos en el Umbral.",
    finalVaultSync: "Sincronizando Bóveda...",
    finalVaultOpen: "Abrir Protocolo",
    finalVaultGo: "Ir al Explorador",
    activeMemberships: "Membresías Activas",
    expiresOn: "Expira el",

    supportTitle: "Soporte de Red",
    supportSub: "Reporta fallos en la matriz o solicita asistencia",
    supportSubject: "Asunto / Categoría",
    supportMessage: "Mensaje / Detalles técnico",
    supportBtn: "ENVIAR REPORTE",
    supportSuccess: "Reporte enviado. El Arquitecto revisará tu señal.",
    supportTelegram: "Vínculo Directo (Telegram)",

    devHubTitle: "Protocolos de Expansión",
    devHubSub: "Propón integraciones y mejoras técnicas para la red",
    devTitleLabel: "Título de la propuesta",
    devDescLabel: "Descripción de la mejora",
    devCodeLabel: "Snippet de código (opcional)",
    devBtnSend: "ENVIAR AL ARQUITECTO",
    devStatusReview: "En Revisión",

    supTitle: "EL FIN DE LA OBSOLESCENCIA",
    supSub: "Por qué Umbral es el nuevo estándar y los demás son solo ruido.",
    supReason1Title: "Arquitectura Soberana",
    supReason1Desc:
      "Mientras otros dependen de nubes frágiles, nosotros construimos sobre protocolos de acero digital.",
    supReason2Title: "Sin Intermediarios",
    supReason2Desc:
      "El 95% de la energía va al Creador. Las plataformas tradicionales son parásitos; nosotros somos el ecosistema.",
    supReason3Title: "Evolución Constante",
    supReason3Desc:
      "Nuestro Dev Hub nos hace mutar más rápido de lo que ellos pueden actualizar sus términos de servicio.",

    benefitsTitle: "PROTOCOLO DE RECOMPENSAS",
    benefitsSub: "Tu expansión en la red es convertida en liquidez real.",
    benefit1Title: "Bono de Iniciado",
    benefit1Desc:
      "Al alcanzar tus primeros 100 miembros, desbloqueas un bono único de $100 USD.",
    benefit2Title: "Comisión de Élite",
    benefit2Desc:
      "Reduce la tasa de la plataforma al 3% cuando tu red supere los 500 miembros.",
    benefitsNote:
      "Todos los pagos son procesados tras verificar la autenticidad de los nodos (miembros activos).",

    footerTerms: "Términos y Condiciones",
    footerPrivacy: "Privacidad",
    footerSupport: "Soporte Técnico",
    footerInfrastructure: "Infraestructura de Nodos",
    legalTitleTerms: "TÉRMINOS DE SERVICIO GLOBAL",
    legalTitlePrivacy: "POLÍTICA DE PRIVACIDAD Y DATOS",
    legalUpdate: "Última actualización: 26 de Febrero, 2026",
    legalSection1: "1. NATURALEZA DEL SERVICIO",
    legalSection2: "2. INMUNIDAD FINANCIERA",
    legalSection3: "3. JURISDICCIÓN",

    liquidProtocolBtn: "Protocolo de Valor Líquido",
    liquidTitle: "Soberanía de Valor Real",
    liquidStep1:
      "Tu actividad genera Energía Líquida. Es el combustible que financia tu permanencia.",
    liquidStep2:
      "Los nodos activos participan en el flujo de créditos de la red por su aporte al ecosistema.",
    liquidStep3:
      "Usa tu energía para entrar a otros Umbrales o transferirla. Eres dueño de tu valor.",
  },
  en: {
    // --- EXPLORE ---
    explore: "Explore",
    directory: "Global Directory of Active Authorities",
    howToUse: "How to use Umbral?",
    guideStep1: "1. Choose a World",
    guideStep1Desc:
      "Each card below is a 'Threshold'. Click one to see what they are sharing.",
    guideStep2: "2. Gift Energy",
    guideStep2Desc:
      "If you like something, hit the lightning (Like). This gives points to you and the owner.",
    guideStep3: "3. Unlock",
    guideStep3Desc:
      "Use your energy points to open files for free, or pay a coin for instant access.",
    closeGuide: "Understood, close flight manual ✕",
    noResults: "No results found in the database",
    foundFirst: "+ Found first Threshold",
    details: "View Details",
    premium: "Premium",
    syncing: "Syncing Thresholds...",
    error: "⚠️ Node Disconnected:",

    // --- COMUNIDAD & TABS ---
    feed: "FEED",
    events: "EVENTS",
    resources: "RESOURCES",
    members: "MEMBERS",
    energyRequired: "Energy Required",
    unlocked: "UNLOCKED",
    accessDirect: "GET DIRECT ACCESS",

    // --- HEADER ---
    navExplore: "Explore",
    navAuthority: "Authority Code",
    navProjects: "My Projects",
    navFundGod: "⚡ Found (God Mode)",
    navFundNormal: "Found Community",
    navAdmin: "Control Panel",
    navLogout: "Logout",
    navLogin: "Login",
    navRegister: "Join",
    navYourOwn: "Your own Umbral", navFound: "FOUND", navCommandCenter: "COMMAND CENTER", navMyLevel: "MY LEVEL", navSupport: "Support", navManifesto: "MANIFESTO", navBenefits: "BENEFITS",
    quickStartGuide: "Quick start guide", closeArchitecture: "Close Architecture", decryptNetworkLaw: "Decrypt Network Law",
    lawBroadcasterDesc: "Authority to emit high-frequency signals to the entire network.", lawOracleDesc: "Neural synchrony: The Oracle learns from your private knowledge.", lawFiscalDesc: "Capital optimization: Permanent toll reduction to 3%.",
    telActiveOperators: "ACTIVE OPERATORS", telScanning: "SCANNING ALPHA FREQUENCIES", footerPricing: "PRICING", telHuntingNodes: "Hunting Nodes", telOperators: "Operators", telAlphaCluster: "⚠️ ALPHA_CLUSTER", telRadarSignal: "📡 RADAR_SIGNAL", telScanningCells: "SCANNING_CELLS...", telAlphaDetected: "Alpha Detected", telPriorityTarget: "Priority Target", telOperatorOnline: "Operator Online", initiatingProtocols: "Initiating protocols...",

    // --- FORMS ---
    formTitle: "Threshold Title",
    formDesc: "Node Description",
    formCreate: "Create New Reality",
    formSlug: "Unique Slug (url)",
    formCategory: "Category",
    formPremium: "Enable Premium Access",
    formSave: "Save Changes",
    formCancel: "Cancel Synchronization",
    communityJoin: "Join Threshold",
    communityLeave: "Leave Node",

    // --- LANDING ---
    heroTitle: "Digital Sovereignty for Authoritative Minds",
    heroSubtitle:
      "This is not a social network. It is an ecosystem of private thresholds where knowledge and energy flow without noise.",
    heroCTA: "ENTER THE VOID",
    realCommunitiesTitle: "REAL COMMUNITIES",
    realCommunitiesDesc:
      "Authority nodes where access is a privilege, not an automatic right.",
    deepConversationsTitle: "DEEP CONNECTION",
    deepConversationsDesc:
      "Communication protocols designed for the exchange of real value.",
    intentionalAccessTitle: "INTENTIONAL ACCESS",
    intentionalAccessDesc:
      "Every bit of information requires an energy charge. Junk content does not survive here.",
    notSocialTitle: "UMBRAL IS NOT SOCIAL",
    notSocialDesc:
      "There are no distraction algorithms here. Only sovereignty, privacy, and high-value archives.",

    // --- CREATION ---
    foundNodeGod: "⚡ Found Node: God Mode",
    foundNewThreshold: "Found New Threshold",
    architechtAccess: "Architect Access",
    networkStatus: "Network Status",
    nodesUsed: "Nodes used",
    expansionRequired: "Network Expansion Required",
    limitExceeded: "Limit exceeded. Expansion toll:",
    formName: "Threshold Name",
    formPurpose: "Purpose / Mission",
    formPrice: "Monthly Tribute (USD)",
    btnCreateFree: "ESTABLISH FREE AUTHORITY",
    btnSyncing: "SYNCHRONIZING...",
    paymentNote: "The node will activate automatically after payment",

    // --- AUTH ---
    loginTitle: "Sync Identity",
    loginSubtitle: "Enter your credentials to access the void.",
    emailLabel: "Email Address",
    passwordLabel: "Access Code (Password)",
    btnLogin: "LOG IN",
    noAccount: "No link yet?",
    btnGoRegister: "REGISTER",
    loginError: "Sync failure: Check your credentials.",
    registerTitle: "Choose Your Path",
    registerSubtitle: "How do you wish to manifest in the network?",
    memberTitle: "Initiate (Member)",
    memberDesc:
      "Access thresholds, consume knowledge, and charge energy in existing nodes.",
    creatorTitle: "Architect (Creator)",
    creatorDesc:
      "Found your own thresholds, distribute high-value files, and govern your own network.",

    // --- ADMIN ---
    adminPanel: "Command Center",
    adminSubtitle: "Community Infrastructure Management",
    adminVisualId: "Visual Identity",
    adminNetworkDir: "Network Address (Slug)",
    adminPurpose: "Threshold Purpose",
    adminPremiumStatus: "Premium Status",
    adminBtnCreate: "Establish New Community",
    adminSuccess: "Master community established correctly",
    adminPlaceholderTitle: "Community Title",
    adminPlaceholderDesc: "Technical description...",

    // --- CONTROL PANEL / RESOURCES ---
    cpTitle: "Resource Management",
    cpSubtitle: "Deploy new value into this Threshold.",
    cpDestLabel: "Choose Destination (Section)",
    cpDestPlaceholder: "Select where to land the resource",
    cpProdName: "Resource Name",
    cpProdDesc: "Technical description or content",
    cpEnergyReq: "Required Energy (Cost)",
    cpBtnCreate: "DEPLOY RESOURCE",
    cpNoDestinations:
      "No destinations found. Create one in the Command Center.",
    cpSelectContent: "Select Resource (Video/Folder/PDF)",
    cpNoResources: "No files uploaded to this community yet.",

    // --- LOCK SYSTEM ---
    lockTitle: "Restricted Access",
    lockSubtitle: "This resource requires an energy charge to be unlocked.",
    lockBtnPay: "UNLOCK RESOURCE",
    lockRequired: "Required Energy",
    lockBalance: "Your Current Energy",
    lockFooter: "Once unlocked, access will be permanent in your vault.",

    // --- VAULT (FINAL) ---
    finalVaultTitle: "Assets Vault",
    finalVaultSub: "Protocols and materials acquired within the network",
    finalVaultEmpty:
      "The vault is currently empty. Acquire assets at the Umbral.",
    finalVaultSync: "Synchronizing Vault...",
    finalVaultOpen: "Open Protocol",
    finalVaultGo: "Go to Explorer",
    activeMemberships: "Active Memberships",
    expiresOn: "Expires on",

    supportTitle: "Network Support",
    supportSub: "Report matrix glitches or request assistance",
    supportSubject: "Subject / Category",
    supportMessage: "Message / Technical details",
    supportBtn: "SEND REPORT",
    supportSuccess: "Report sent. The Architect will review your signal.",
    supportTelegram: "Direct Link (Telegram)",

    devHubTitle: "Expansion Protocols",
    devHubSub: "Propose technical integrations and network upgrades",
    devTitleLabel: "Proposal Title",
    devDescLabel: "Upgrade Description",
    devCodeLabel: "Code Snippet (optional)",
    devBtnSend: "SEND TO ARCHITECT",
    devStatusReview: "Under Review",

    supTitle: "THE END OF OBSOLESCENCE",
    supSub: "Why Umbral is the new standard and everyone else is just noise.",
    supReason1Title: "Sovereign Architecture",
    supReason1Desc:
      "While others depend on fragile clouds, we build on digital steel protocols.",
    supReason2Title: "No Intermediaries",
    supReason2Desc:
      "95% of energy goes to the Creator. Traditional platforms are parasites; we are the ecosystem.",
    supReason3Title: "Constant Evolution",
    supReason3Desc:
      "Our Dev Hub lets us mutate faster than they can update their terms of service.",

    benefitsTitle: "REWARDS PROTOCOL",
    benefitsSub: "Your network expansion is converted into real liquidity.",
    benefit1Title: "Initiate Bonus",
    benefit1Desc:
      "Upon reaching your first 100 members, unlock a one-time $100 USD bonus.",
    benefit2Title: "Elite Commission",
    benefit2Desc:
      "Reduce platform fees to 3% when your network exceeds 500 members.",
    benefitsNote:
      "All payouts are processed after verifying node authenticity (active members).",
    footerTerms: "Terms & Conditions",
    footerPrivacy: "Privacy Policy",
    footerSupport: "Technical Support",
    footerInfrastructure: "Node Infrastructure",
    legalTitleTerms: "GLOBAL TERMS OF SERVICE",
    legalTitlePrivacy: "PRIVACY & DATA POLICY",
    legalUpdate: "Last updated: February 26, 2026",
    legalSection1: "1. NATURE OF SERVICE",
    legalSection2: "2. FINANCIAL IMMUNITY",
    legalSection3: "3. JURISDICTION",

    liquidProtocolBtn: "Liquid Value Protocol",
    liquidTitle: "Real Value Sovereignty",
    liquidStep1:
      "Your activity generates Liquid Energy. It is the fuel that finances your stay.",
    liquidStep2:
      "Active nodes participate in the network credit flow for their contribution to the ecosystem.",
    liquidStep3:
      "Use your energy to enter other Thresholds or transfer it. You own your value.",
  },

  // ===== PORTUGUÊS =====
  pt: {
    explore: "Explorar", directory: "Diretório Global de Autoridades Ativas", howToUse: "Como usar o Umbral?",
    guideStep1: "1. Escolha um Mundo", guideStep1Desc: "Cada card abaixo é um 'Umbral'. Clique em um para ver o que estão compartilhando.",
    guideStep2: "2. Presenteie Energia", guideStep2Desc: "Se gostar de algo, toque no raio (Like). Isso dá pontos a você e ao dono para subir de nível.",
    guideStep3: "3. Desbloqueie", guideStep3Desc: "Com seus pontos de energia você abre arquivos grátis, ou paga uma moeda para entrar na hora.",
    closeGuide: "Entendido, fechar manual ✕", noResults: "Busca sem resultados no banco de dados", foundFirst: "+ Fundar primeiro Umbral",
    details: "Ver Detalhes", premium: "Premium", syncing: "Sincronizando Umbrais...", error: "⚠️ Nó Desconectado:",
    feed: "FEED", events: "EVENTOS", resources: "RECURSOS", members: "MEMBROS", energyRequired: "Energia Necessária", unlocked: "DESBLOQUEADO", accessDirect: "OBTER ACESSO DIRETO",
    navExplore: "Explorar", navAuthority: "Código de Autoridade", navProjects: "Meus Projetos", navFundGod: "⚡ Fundar (Modo Deus)", navFundNormal: "Fundar Comunidade", navAdmin: "Painel de Controle", navLogout: "Sair", navLogin: "Entrar", navRegister: "Participar",
    navYourOwn: "Seu próprio Umbral", navFound: "FUNDAR", navCommandCenter: "CENTRAL DE COMANDO", navMyLevel: "MEU NÍVEL", navSupport: "Suporte", navManifesto: "MANIFESTO", navBenefits: "BENEFÍCIOS", quickStartGuide: "Guia de início rápido", closeArchitecture: "Fechar Arquitetura", decryptNetworkLaw: "Decifrar Lei da Rede", lawBroadcasterDesc: "Autoridade para emitir sinais de alta frequência para toda a rede.", lawOracleDesc: "Sincronia neural: O Oráculo aprende com o seu conhecimento privado.", lawFiscalDesc: "Otimização de capital: Redução permanente da taxa para 3%.", telActiveOperators: "OPERADORES ATIVOS", telScanning: "ESCANEANDO FREQUÊNCIAS ALPHA", footerPricing: "PREÇOS", telHuntingNodes: "Nós de Caça", telOperators: "Operadores", telAlphaCluster: "⚠️ CLUSTER_ALPHA", telRadarSignal: "📡 SINAL_RADAR", telScanningCells: "ESCANEANDO_CÉLULAS...", telAlphaDetected: "Alpha Detectado", telPriorityTarget: "Alvo Prioritário", telOperatorOnline: "Operador Online", initiatingProtocols: "Iniciando protocolos...",
    formTitle: "Título do Umbral", formDesc: "Descrição do Nó", formCreate: "Criar Nova Realidade", formSlug: "Slug Único (url)", formCategory: "Categoria", formPremium: "Ativar Acesso Premium", formSave: "Salvar Alterações", formCancel: "Cancelar Sincronização", communityJoin: "Entrar no Umbral", communityLeave: "Sair do Nó",
    heroTitle: "Soberania Digital para Mentes de Autoridade", heroSubtitle: "Não é uma rede social. É um ecossistema de umbrais privados onde o conhecimento e a energia fluem sem ruído.", heroCTA: "ENTRAR NO VAZIO",
    realCommunitiesTitle: "COMUNIDADES REAIS", realCommunitiesDesc: "Nós de autoridade onde o acesso é um privilégio, não um direito automático.",
    deepConversationsTitle: "CONEXÃO PROFUNDA", deepConversationsDesc: "Protocolos de comunicação desenhados para a troca de valor real.",
    intentionalAccessTitle: "ACESSO INTENCIONAL", intentionalAccessDesc: "Cada bit de informação exige uma carga de energia. Conteúdo lixo não sobrevive aqui.",
    notSocialTitle: "UMBRAL NÃO É SOCIAL", notSocialDesc: "Aqui não há algoritmos de distração. Só soberania, privacidade e arquivos de alto valor.",
    foundNodeGod: "⚡ Fundar Nó: Modo Deus", foundNewThreshold: "Fundar Novo Umbral", architechtAccess: "Acesso de Arquiteto", networkStatus: "Status da Rede", nodesUsed: "Nós utilizados", expansionRequired: "Expansão de Rede Necessária", limitExceeded: "Limite excedido. Pedágio de expansão:",
    formName: "Nome do Umbral", formPurpose: "Propósito / Missão", formPrice: "Tributo Mensal (USD)", btnCreateFree: "ESTABELECER AUTORIDADE GRÁTIS", btnSyncing: "SINCRONIZANDO...", paymentNote: "O nó será ativado automaticamente após o pagamento",
    loginTitle: "Sincronizar Identidade", loginSubtitle: "Insira suas credenciais para acessar o vazio.", emailLabel: "E-mail", passwordLabel: "Código de Acesso (Senha)", btnLogin: "ENTRAR", noAccount: "Ainda não tem vínculo?", btnGoRegister: "REGISTRAR", loginError: "Falha de sincronização: Verifique seus dados.",
    registerTitle: "Escolha Seu Caminho", registerSubtitle: "Como deseja se manifestar na rede?", memberTitle: "Iniciado (Membro)", memberDesc: "Acesse umbrais, consuma conhecimento e carregue energia em nós existentes.", creatorTitle: "Arquiteto (Criador)", creatorDesc: "Funde seus próprios umbrais, distribua arquivos de valor e governe sua própria rede.",
    adminPanel: "Central de Comando", adminSubtitle: "Gestão de Infraestrutura de Comunidades", adminVisualId: "Identidade Visual", adminNetworkDir: "Endereço de Rede (Slug)", adminPurpose: "Propósito do Umbral", adminPremiumStatus: "Status Premium", adminBtnCreate: "Estabelecer Nova Comunidade", adminSuccess: "Comunidade mestra estabelecida corretamente", adminPlaceholderTitle: "Título da Comunidade", adminPlaceholderDesc: "Descrição técnica...",
    cpTitle: "Gestão de Recursos", cpSubtitle: "Implante novo valor neste Umbral.", cpDestLabel: "Escolher Destino (Seção)", cpDestPlaceholder: "Selecione onde colocar o recurso", cpProdName: "Nome do Recurso", cpProdDesc: "Descrição técnica ou conteúdo", cpEnergyReq: "Energia Necessária (Custo)", cpBtnCreate: "IMPLANTAR RECURSO", cpNoDestinations: "Nenhum destino. Crie um na Central de Comando.", cpSelectContent: "Selecionar Recurso (Vídeo/Pasta/PDF)", cpNoResources: "Nenhum arquivo enviado nesta comunidade ainda.",
    lockTitle: "Acesso Restrito", lockSubtitle: "Este recurso exige uma carga de energia para ser desbloqueado.", lockBtnPay: "DESBLOQUEAR RECURSO", lockBalance: "Sua Energia Atual", lockRequired: "Energia Necessária", lockFooter: "Uma vez desbloqueado, o acesso será permanente no seu cofre.",
    finalVaultTitle: "Cofre de Ativos", finalVaultSub: "Protocolos e materiais adquiridos na rede", finalVaultEmpty: "O cofre está vazio. Adquira ativos no Umbral.", finalVaultSync: "Sincronizando Cofre...", finalVaultOpen: "Abrir Protocolo", finalVaultGo: "Ir ao Explorador", activeMemberships: "Assinaturas Ativas", expiresOn: "Expira em",
    supportTitle: "Suporte de Rede", supportSub: "Reporte falhas na matriz ou solicite assistência", supportSubject: "Assunto / Categoria", supportMessage: "Mensagem / Detalhes técnicos", supportBtn: "ENVIAR RELATÓRIO", supportSuccess: "Relatório enviado. O Arquiteto revisará seu sinal.", supportTelegram: "Link Direto (Telegram)",
    devHubTitle: "Protocolos de Expansão", devHubSub: "Proponha integrações e melhorias técnicas para a rede", devTitleLabel: "Título da proposta", devDescLabel: "Descrição da melhoria", devCodeLabel: "Trecho de código (opcional)", devBtnSend: "ENVIAR AO ARQUITETO", devStatusReview: "Em Revisão",
    supTitle: "O FIM DA OBSOLESCÊNCIA", supSub: "Por que o Umbral é o novo padrão e os demais são só ruído.", supReason1Title: "Arquitetura Soberana", supReason1Desc: "Enquanto outros dependem de nuvens frágeis, nós construímos sobre protocolos de aço digital.", supReason2Title: "Sem Intermediários", supReason2Desc: "95% da energia vai para o Criador. Plataformas tradicionais são parasitas; nós somos o ecossistema.", supReason3Title: "Evolução Constante", supReason3Desc: "Nosso Dev Hub nos faz mutar mais rápido do que eles atualizam os termos de serviço.",
    benefitsTitle: "PROTOCOLO DE RECOMPENSAS", benefitsSub: "Sua expansão na rede é convertida em liquidez real.", benefit1Title: "Bônus de Iniciado", benefit1Desc: "Ao alcançar seus primeiros 100 membros, desbloqueie um bônus único de US$100.", benefit2Title: "Comissão de Elite", benefit2Desc: "Reduza a taxa da plataforma para 3% quando sua rede passar de 500 membros.", benefitsNote: "Todos os pagamentos são processados após verificar a autenticidade dos nós (membros ativos).",
    footerTerms: "Termos e Condições", footerPrivacy: "Privacidade", footerSupport: "Suporte Técnico", footerInfrastructure: "Infraestrutura de Nós", legalTitleTerms: "TERMOS DE SERVIÇO GLOBAL", legalTitlePrivacy: "POLÍTICA DE PRIVACIDADE E DADOS", legalUpdate: "Última atualização: 26 de Fevereiro de 2026", legalSection1: "1. NATUREZA DO SERVIÇO", legalSection2: "2. IMUNIDADE FINANCEIRA", legalSection3: "3. JURISDIÇÃO",
    liquidProtocolBtn: "Protocolo de Valor Líquido", liquidTitle: "Soberania de Valor Real", liquidStep1: "Sua atividade gera Energia Líquida. É o combustível que financia sua permanência.", liquidStep2: "Nós ativos participam do fluxo de créditos da rede pela sua contribuição ao ecossistema.", liquidStep3: "Use sua energia para entrar em outros Umbrais ou transferi-la. Você é dono do seu valor.",
  },

  // ===== DEUTSCH =====
  de: {
    explore: "Entdecken", directory: "Globales Verzeichnis aktiver Autoritäten", howToUse: "Wie benutzt man Umbral?",
    guideStep1: "1. Wähle eine Welt", guideStep1Desc: "Jede Karte unten ist ein 'Umbral'. Klicke auf eine, um zu sehen, was geteilt wird.",
    guideStep2: "2. Schenke Energie", guideStep2Desc: "Wenn dir etwas gefällt, tippe auf den Blitz (Like). Das gibt dir und dem Besitzer Punkte.",
    guideStep3: "3. Freischalten", guideStep3Desc: "Mit deinen Energiepunkten öffnest du Dateien gratis oder zahlst eine Münze für sofortigen Zugang.",
    closeGuide: "Verstanden, Handbuch schließen ✕", noResults: "Keine Ergebnisse in der Datenbank", foundFirst: "+ Erstes Umbral gründen",
    details: "Details ansehen", premium: "Premium", syncing: "Umbrale werden synchronisiert...", error: "⚠️ Knoten getrennt:",
    feed: "FEED", events: "EVENTS", resources: "RESSOURCEN", members: "MITGLIEDER", energyRequired: "Benötigte Energie", unlocked: "FREIGESCHALTET", accessDirect: "DIREKTEN ZUGANG HOLEN",
    navExplore: "Entdecken", navAuthority: "Autoritätscode", navProjects: "Meine Projekte", navFundGod: "⚡ Gründen (Gott-Modus)", navFundNormal: "Community gründen", navAdmin: "Steuerzentrale", navLogout: "Abmelden", navLogin: "Anmelden", navRegister: "Beitreten",
    navYourOwn: "Dein eigenes Umbral", navFound: "GRÜNDEN", navCommandCenter: "KOMMANDOZENTRALE", navMyLevel: "MEIN LEVEL", navSupport: "Support", navManifesto: "MANIFEST", navBenefits: "VORTEILE", quickStartGuide: "Schnellstart-Anleitung", closeArchitecture: "Architektur schließen", decryptNetworkLaw: "Netzwerkgesetz entschlüsseln", lawBroadcasterDesc: "Befugnis, Hochfrequenzsignale an das gesamte Netzwerk zu senden.", lawOracleDesc: "Neuronale Synchronität: Das Orakel lernt aus deinem privaten Wissen.", lawFiscalDesc: "Kapitaloptimierung: Dauerhafte Gebührensenkung auf 3%.", telActiveOperators: "AKTIVE OPERATOREN", telScanning: "ALPHA-FREQUENZEN WERDEN GESCANNT", footerPricing: "PREISE", telHuntingNodes: "Jagd-Knoten", telOperators: "Operatoren", telAlphaCluster: "⚠️ ALPHA_CLUSTER", telRadarSignal: "📡 RADAR_SIGNAL", telScanningCells: "ZELLEN_WERDEN_GESCANNT...", telAlphaDetected: "Alpha erkannt", telPriorityTarget: "Prioritäres Ziel", telOperatorOnline: "Operator Online", initiatingProtocols: "Protokolle werden initiiert...",
    formTitle: "Umbral-Titel", formDesc: "Knotenbeschreibung", formCreate: "Neue Realität erschaffen", formSlug: "Eindeutiger Slug (URL)", formCategory: "Kategorie", formPremium: "Premium-Zugang aktivieren", formSave: "Änderungen speichern", formCancel: "Synchronisation abbrechen", communityJoin: "Umbral beitreten", communityLeave: "Knoten verlassen",
    heroTitle: "Digitale Souveränität für Köpfe mit Autorität", heroSubtitle: "Kein soziales Netzwerk. Ein Ökosystem privater Schwellen, in dem Wissen und Energie ohne Lärm fließen.", heroCTA: "INS LEERE EINTRETEN",
    realCommunitiesTitle: "ECHTE COMMUNITIES", realCommunitiesDesc: "Autoritätsknoten, in denen Zugang ein Privileg ist, kein automatisches Recht.",
    deepConversationsTitle: "TIEFE VERBINDUNG", deepConversationsDesc: "Kommunikationsprotokolle für den Austausch von echtem Wert.",
    intentionalAccessTitle: "BEWUSSTER ZUGANG", intentionalAccessDesc: "Jedes Bit Information erfordert eine Energieladung. Müllinhalte überleben hier nicht.",
    notSocialTitle: "UMBRAL IST NICHT SOZIAL", notSocialDesc: "Hier gibt es keine Ablenkungsalgorithmen. Nur Souveränität, Privatsphäre und hochwertige Archive.",
    foundNodeGod: "⚡ Knoten gründen: Gott-Modus", foundNewThreshold: "Neues Umbral gründen", architechtAccess: "Architekten-Zugang", networkStatus: "Netzwerkstatus", nodesUsed: "Genutzte Knoten", expansionRequired: "Netzwerkerweiterung erforderlich", limitExceeded: "Limit überschritten. Erweiterungsgebühr:",
    formName: "Umbral-Name", formPurpose: "Zweck / Mission", formPrice: "Monatlicher Tribut (USD)", btnCreateFree: "AUTORITÄT KOSTENLOS ERRICHTEN", btnSyncing: "SYNCHRONISIERT...", paymentNote: "Der Knoten wird nach der Zahlung automatisch aktiviert",
    loginTitle: "Identität synchronisieren", loginSubtitle: "Gib deine Zugangsdaten ein, um das Leere zu betreten.", emailLabel: "E-Mail-Adresse", passwordLabel: "Zugangscode (Passwort)", btnLogin: "ANMELDEN", noAccount: "Noch keine Verbindung?", btnGoRegister: "REGISTRIEREN", loginError: "Synchronisation fehlgeschlagen: Prüfe deine Daten.",
    registerTitle: "Wähle deinen Weg", registerSubtitle: "Wie möchtest du dich im Netzwerk manifestieren?", memberTitle: "Eingeweihter (Mitglied)", memberDesc: "Betritt Schwellen, nimm Wissen auf und lade Energie in bestehende Knoten.", creatorTitle: "Architekt (Creator)", creatorDesc: "Gründe eigene Schwellen, verteile wertvolle Dateien und regiere dein eigenes Netzwerk.",
    adminPanel: "Kommandozentrale", adminSubtitle: "Verwaltung der Community-Infrastruktur", adminVisualId: "Visuelle Identität", adminNetworkDir: "Netzwerkadresse (Slug)", adminPurpose: "Zweck des Umbral", adminPremiumStatus: "Premium-Status", adminBtnCreate: "Neue Community errichten", adminSuccess: "Master-Community erfolgreich errichtet", adminPlaceholderTitle: "Community-Titel", adminPlaceholderDesc: "Technische Beschreibung...",
    cpTitle: "Ressourcenverwaltung", cpSubtitle: "Setze neuen Wert in diesem Umbral ein.", cpDestLabel: "Ziel wählen (Bereich)", cpDestPlaceholder: "Wähle, wo die Ressource landet", cpProdName: "Ressourcenname", cpProdDesc: "Technische Beschreibung oder Inhalt", cpEnergyReq: "Benötigte Energie (Kosten)", cpBtnCreate: "RESSOURCE EINSETZEN", cpNoDestinations: "Keine Ziele. Erstelle eines in der Kommandozentrale.", cpSelectContent: "Ressource wählen (Video/Ordner/PDF)", cpNoResources: "Noch keine Dateien in dieser Community hochgeladen.",
    lockTitle: "Eingeschränkter Zugang", lockSubtitle: "Diese Ressource benötigt eine Energieladung zum Freischalten.", lockBtnPay: "RESSOURCE FREISCHALTEN", lockBalance: "Deine aktuelle Energie", lockRequired: "Benötigte Energie", lockFooter: "Nach dem Freischalten bleibt der Zugang dauerhaft in deinem Tresor.",
    finalVaultTitle: "Vermögenstresor", finalVaultSub: "Im Netzwerk erworbene Protokolle und Materialien", finalVaultEmpty: "Der Tresor ist leer. Erwirb Vermögenswerte im Umbral.", finalVaultSync: "Tresor wird synchronisiert...", finalVaultOpen: "Protokoll öffnen", finalVaultGo: "Zum Explorer", activeMemberships: "Aktive Mitgliedschaften", expiresOn: "Läuft ab am",
    supportTitle: "Netzwerk-Support", supportSub: "Melde Matrixfehler oder fordere Unterstützung an", supportSubject: "Betreff / Kategorie", supportMessage: "Nachricht / Technische Details", supportBtn: "BERICHT SENDEN", supportSuccess: "Bericht gesendet. Der Architekt prüft dein Signal.", supportTelegram: "Direkter Link (Telegram)",
    devHubTitle: "Erweiterungsprotokolle", devHubSub: "Schlage technische Integrationen und Verbesserungen vor", devTitleLabel: "Titel des Vorschlags", devDescLabel: "Beschreibung der Verbesserung", devCodeLabel: "Code-Snippet (optional)", devBtnSend: "AN ARCHITEKTEN SENDEN", devStatusReview: "In Prüfung",
    supTitle: "DAS ENDE DER OBSOLESZENZ", supSub: "Warum Umbral der neue Standard ist und der Rest nur Lärm.", supReason1Title: "Souveräne Architektur", supReason1Desc: "Während andere auf fragile Clouds setzen, bauen wir auf Protokolle aus digitalem Stahl.", supReason2Title: "Keine Zwischenhändler", supReason2Desc: "95% der Energie geht an den Creator. Traditionelle Plattformen sind Parasiten; wir sind das Ökosystem.", supReason3Title: "Ständige Evolution", supReason3Desc: "Unser Dev Hub lässt uns schneller mutieren, als sie ihre AGB aktualisieren können.",
    benefitsTitle: "BELOHNUNGSPROTOKOLL", benefitsSub: "Deine Netzwerkerweiterung wird in echte Liquidität umgewandelt.", benefit1Title: "Einsteiger-Bonus", benefit1Desc: "Wenn du deine ersten 100 Mitglieder erreichst, schaltest du einen einmaligen Bonus von 100 USD frei.", benefit2Title: "Elite-Provision", benefit2Desc: "Senke die Plattformgebühr auf 3%, wenn dein Netzwerk 500 Mitglieder überschreitet.", benefitsNote: "Alle Auszahlungen erfolgen nach Prüfung der Echtheit der Knoten (aktive Mitglieder).",
    footerTerms: "Geschäftsbedingungen", footerPrivacy: "Datenschutz", footerSupport: "Technischer Support", footerInfrastructure: "Knoten-Infrastruktur", legalTitleTerms: "GLOBALE NUTZUNGSBEDINGUNGEN", legalTitlePrivacy: "DATENSCHUTZRICHTLINIE", legalUpdate: "Zuletzt aktualisiert: 26. Februar 2026", legalSection1: "1. ART DES DIENSTES", legalSection2: "2. FINANZIELLE IMMUNITÄT", legalSection3: "3. GERICHTSSTAND",
    liquidProtocolBtn: "Liquid-Value-Protokoll", liquidTitle: "Souveränität über echten Wert", liquidStep1: "Deine Aktivität erzeugt Liquide Energie. Sie ist der Treibstoff, der deinen Verbleib finanziert.", liquidStep2: "Aktive Knoten nehmen am Kreditfluss des Netzwerks teil, als Beitrag zum Ökosystem.", liquidStep3: "Nutze deine Energie, um andere Schwellen zu betreten oder sie zu übertragen. Dir gehört dein Wert.",
  },

  // ===== РУССКИЙ =====
  ru: {
    explore: "Обзор", directory: "Глобальный каталог активных авторитетов", howToUse: "Как пользоваться Umbral?",
    guideStep1: "1. Выбери мир", guideStep1Desc: "Каждая карточка ниже — это «Umbral». Нажми, чтобы увидеть, чем делятся.",
    guideStep2: "2. Подари энергию", guideStep2Desc: "Если что-то нравится, нажми на молнию (лайк). Это даёт очки тебе и владельцу.",
    guideStep3: "3. Разблокируй", guideStep3Desc: "Очками энергии открывай файлы бесплатно или заплати монету для мгновенного доступа.",
    closeGuide: "Понятно, закрыть руководство ✕", noResults: "В базе данных ничего не найдено", foundFirst: "+ Основать первый Umbral",
    details: "Подробнее", premium: "Премиум", syncing: "Синхронизация Umbral...", error: "⚠️ Узел отключён:",
    feed: "ЛЕНТА", events: "СОБЫТИЯ", resources: "РЕСУРСЫ", members: "УЧАСТНИКИ", energyRequired: "Требуется энергия", unlocked: "РАЗБЛОКИРОВАНО", accessDirect: "ПОЛУЧИТЬ ПРЯМОЙ ДОСТУП",
    navExplore: "Обзор", navAuthority: "Код авторитета", navProjects: "Мои проекты", navFundGod: "⚡ Основать (Режим Бога)", navFundNormal: "Основать сообщество", navAdmin: "Панель управления", navLogout: "Выйти", navLogin: "Войти", navRegister: "Присоединиться",
    navYourOwn: "Твой Umbral", navFound: "ОСНОВАТЬ", navCommandCenter: "КОМАНДНЫЙ ЦЕНТР", navMyLevel: "МОЙ УРОВЕНЬ", navSupport: "Поддержка", navManifesto: "МАНИФЕСТ", navBenefits: "БОНУСЫ", quickStartGuide: "Быстрый старт", closeArchitecture: "Закрыть архитектуру", decryptNetworkLaw: "Расшифровать закон сети", lawBroadcasterDesc: "Право транслировать высокочастотные сигналы на всю сеть.", lawOracleDesc: "Нейронная синхронизация: Оракул учится на твоих личных знаниях.", lawFiscalDesc: "Оптимизация капитала: постоянное снижение комиссии до 3%.", telActiveOperators: "АКТИВНЫЕ ОПЕРАТОРЫ", telScanning: "СКАНИРОВАНИЕ АЛЬФА-ЧАСТОТ", footerPricing: "ЦЕНЫ", telHuntingNodes: "Узлы охоты", telOperators: "Операторы", telAlphaCluster: "⚠️ АЛЬФА_КЛАСТЕР", telRadarSignal: "📡 РАДАР_СИГНАЛ", telScanningCells: "СКАНИРОВАНИЕ_ЯЧЕЕК...", telAlphaDetected: "Альфа обнаружен", telPriorityTarget: "Приоритетная цель", telOperatorOnline: "Оператор онлайн", initiatingProtocols: "Инициализация протоколов...",
    formTitle: "Название Umbral", formDesc: "Описание узла", formCreate: "Создать новую реальность", formSlug: "Уникальный slug (url)", formCategory: "Категория", formPremium: "Включить премиум-доступ", formSave: "Сохранить изменения", formCancel: "Отменить синхронизацию", communityJoin: "Войти в Umbral", communityLeave: "Покинуть узел",
    heroTitle: "Цифровой суверенитет для авторитетных умов", heroSubtitle: "Это не соцсеть. Это экосистема приватных порогов, где знание и энергия текут без шума.", heroCTA: "ВОЙТИ В ПУСТОТУ",
    realCommunitiesTitle: "НАСТОЯЩИЕ СООБЩЕСТВА", realCommunitiesDesc: "Узлы авторитета, где доступ — привилегия, а не автоматическое право.",
    deepConversationsTitle: "ГЛУБОКАЯ СВЯЗЬ", deepConversationsDesc: "Протоколы общения, созданные для обмена реальной ценностью.",
    intentionalAccessTitle: "ОСОЗНАННЫЙ ДОСТУП", intentionalAccessDesc: "Каждый бит информации требует заряда энергии. Мусорный контент здесь не выживает.",
    notSocialTitle: "UMBRAL — НЕ СОЦСЕТЬ", notSocialDesc: "Здесь нет алгоритмов отвлечения. Только суверенитет, приватность и ценные архивы.",
    foundNodeGod: "⚡ Основать узел: Режим Бога", foundNewThreshold: "Основать новый Umbral", architechtAccess: "Доступ Архитектора", networkStatus: "Статус сети", nodesUsed: "Использовано узлов", expansionRequired: "Требуется расширение сети", limitExceeded: "Лимит превышен. Плата за расширение:",
    formName: "Название Umbral", formPurpose: "Цель / Миссия", formPrice: "Ежемесячная дань (USD)", btnCreateFree: "УСТАНОВИТЬ АВТОРИТЕТ БЕСПЛАТНО", btnSyncing: "СИНХРОНИЗАЦИЯ...", paymentNote: "Узел активируется автоматически после оплаты",
    loginTitle: "Синхронизировать личность", loginSubtitle: "Введите данные для доступа в пустоту.", emailLabel: "Электронная почта", passwordLabel: "Код доступа (пароль)", btnLogin: "ВОЙТИ", noAccount: "Ещё нет связи?", btnGoRegister: "РЕГИСТРАЦИЯ", loginError: "Сбой синхронизации: проверьте данные.",
    registerTitle: "Выберите свой путь", registerSubtitle: "Как вы хотите проявиться в сети?", memberTitle: "Посвящённый (Участник)", memberDesc: "Входите в пороги, потребляйте знание и заряжайте энергию в узлах.", creatorTitle: "Архитектор (Создатель)", creatorDesc: "Основывайте свои пороги, распространяйте ценные файлы и управляйте своей сетью.",
    adminPanel: "Командный центр", adminSubtitle: "Управление инфраструктурой сообществ", adminVisualId: "Визуальная идентичность", adminNetworkDir: "Сетевой адрес (slug)", adminPurpose: "Цель Umbral", adminPremiumStatus: "Премиум-статус", adminBtnCreate: "Создать новое сообщество", adminSuccess: "Мастер-сообщество успешно создано", adminPlaceholderTitle: "Название сообщества", adminPlaceholderDesc: "Техническое описание...",
    cpTitle: "Управление ресурсами", cpSubtitle: "Разверните новую ценность в этом Umbral.", cpDestLabel: "Выбрать назначение (раздел)", cpDestPlaceholder: "Выберите, куда поместить ресурс", cpProdName: "Название ресурса", cpProdDesc: "Техническое описание или контент", cpEnergyReq: "Требуемая энергия (стоимость)", cpBtnCreate: "РАЗВЕРНУТЬ РЕСУРС", cpNoDestinations: "Нет назначений. Создайте в командном центре.", cpSelectContent: "Выбрать ресурс (видео/папка/PDF)", cpNoResources: "В этом сообществе ещё нет загруженных файлов.",
    lockTitle: "Доступ ограничен", lockSubtitle: "Для разблокировки ресурса нужен заряд энергии.", lockBtnPay: "РАЗБЛОКИРОВАТЬ РЕСУРС", lockBalance: "Ваша текущая энергия", lockRequired: "Требуемая энергия", lockFooter: "После разблокировки доступ останется навсегда в вашем хранилище.",
    finalVaultTitle: "Хранилище активов", finalVaultSub: "Протоколы и материалы, полученные в сети", finalVaultEmpty: "Хранилище пусто. Получайте активы в Umbral.", finalVaultSync: "Синхронизация хранилища...", finalVaultOpen: "Открыть протокол", finalVaultGo: "В обозреватель", activeMemberships: "Активные подписки", expiresOn: "Истекает",
    supportTitle: "Поддержка сети", supportSub: "Сообщите о сбоях матрицы или запросите помощь", supportSubject: "Тема / Категория", supportMessage: "Сообщение / Технические детали", supportBtn: "ОТПРАВИТЬ ОТЧЁТ", supportSuccess: "Отчёт отправлен. Архитектор рассмотрит ваш сигнал.", supportTelegram: "Прямая связь (Telegram)",
    devHubTitle: "Протоколы расширения", devHubSub: "Предлагайте технические интеграции и улучшения сети", devTitleLabel: "Заголовок предложения", devDescLabel: "Описание улучшения", devCodeLabel: "Фрагмент кода (необязательно)", devBtnSend: "ОТПРАВИТЬ АРХИТЕКТОРУ", devStatusReview: "На рассмотрении",
    supTitle: "КОНЕЦ УСТАРЕВАНИЯ", supSub: "Почему Umbral — новый стандарт, а остальные — лишь шум.", supReason1Title: "Суверенная архитектура", supReason1Desc: "Пока другие зависят от хрупких облаков, мы строим на протоколах из цифровой стали.", supReason2Title: "Без посредников", supReason2Desc: "95% энергии идёт Создателю. Традиционные платформы — паразиты; мы — экосистема.", supReason3Title: "Постоянная эволюция", supReason3Desc: "Наш Dev Hub позволяет нам мутировать быстрее, чем они обновляют свои условия.",
    benefitsTitle: "ПРОТОКОЛ ВОЗНАГРАЖДЕНИЙ", benefitsSub: "Ваше расширение в сети превращается в реальную ликвидность.", benefit1Title: "Бонус посвящённого", benefit1Desc: "Достигнув первых 100 участников, вы получаете разовый бонус $100.", benefit2Title: "Элитная комиссия", benefit2Desc: "Снизьте комиссию платформы до 3%, когда ваша сеть превысит 500 участников.", benefitsNote: "Все выплаты обрабатываются после проверки подлинности узлов (активных участников).",
    footerTerms: "Условия и положения", footerPrivacy: "Конфиденциальность", footerSupport: "Техническая поддержка", footerInfrastructure: "Инфраструктура узлов", legalTitleTerms: "ГЛОБАЛЬНЫЕ УСЛОВИЯ ОБСЛУЖИВАНИЯ", legalTitlePrivacy: "ПОЛИТИКА КОНФИДЕНЦИАЛЬНОСТИ И ДАННЫХ", legalUpdate: "Последнее обновление: 26 февраля 2026", legalSection1: "1. ХАРАКТЕР УСЛУГИ", legalSection2: "2. ФИНАНСОВЫЙ ИММУНИТЕТ", legalSection3: "3. ЮРИСДИКЦИЯ",
    liquidProtocolBtn: "Протокол жидкой ценности", liquidTitle: "Суверенитет реальной ценности", liquidStep1: "Ваша активность порождает Жидкую Энергию. Это топливо, финансирующее ваше пребывание.", liquidStep2: "Активные узлы участвуют в потоке кредитов сети за вклад в экосистему.", liquidStep3: "Используйте энергию, чтобы входить в другие пороги или передавать её. Ваша ценность принадлежит вам.",
  },

  // ===== FRANÇAIS =====
  fr: {
    explore: "Explorer", directory: "Répertoire mondial des autorités actives", howToUse: "Comment utiliser Umbral ?",
    guideStep1: "1. Choisis un monde", guideStep1Desc: "Chaque carte ci-dessous est un « Umbral ». Clique sur l'une d'elles pour voir ce qui est partagé.",
    guideStep2: "2. Offre de l'énergie", guideStep2Desc: "Si quelque chose te plaît, appuie sur l'éclair (J'aime). Cela te donne des points, à toi et au propriétaire.",
    guideStep3: "3. Débloque", guideStep3Desc: "Avec tes points d'énergie, ouvre des fichiers gratuitement ou paie une pièce pour un accès immédiat.",
    closeGuide: "Compris, fermer le manuel ✕", noResults: "Aucun résultat dans la base de données", foundFirst: "+ Fonder le premier Umbral",
    details: "Voir les détails", premium: "Premium", syncing: "Synchronisation des Umbral...", error: "⚠️ Nœud déconnecté :",
    feed: "FIL", events: "ÉVÉNEMENTS", resources: "RESSOURCES", members: "MEMBRES", energyRequired: "Énergie requise", unlocked: "DÉBLOQUÉ", accessDirect: "OBTENIR UN ACCÈS DIRECT",
    navExplore: "Explorer", navAuthority: "Code d'autorité", navProjects: "Mes projets", navFundGod: "⚡ Fonder (Mode Dieu)", navFundNormal: "Fonder une communauté", navAdmin: "Panneau de contrôle", navLogout: "Déconnexion", navLogin: "Connexion", navRegister: "Rejoindre",
    navYourOwn: "Ton propre Umbral", navFound: "FONDER", navCommandCenter: "CENTRE DE COMMANDE", navMyLevel: "MON NIVEAU", navSupport: "Support", navManifesto: "MANIFESTE", navBenefits: "AVANTAGES", quickStartGuide: "Guide de démarrage rapide", closeArchitecture: "Fermer l'architecture", decryptNetworkLaw: "Déchiffrer la loi du réseau", lawBroadcasterDesc: "Autorité pour émettre des signaux haute fréquence à tout le réseau.", lawOracleDesc: "Synchronie neuronale : l'Oracle apprend de ton savoir privé.", lawFiscalDesc: "Optimisation du capital : réduction permanente du péage à 3%.", telActiveOperators: "OPÉRATEURS ACTIFS", telScanning: "ANALYSE DES FRÉQUENCES ALPHA", footerPricing: "TARIFS", telHuntingNodes: "Nœuds de chasse", telOperators: "Opérateurs", telAlphaCluster: "⚠️ CLUSTER_ALPHA", telRadarSignal: "📡 SIGNAL_RADAR", telScanningCells: "ANALYSE_CELLULES...", telAlphaDetected: "Alpha détecté", telPriorityTarget: "Cible prioritaire", telOperatorOnline: "Opérateur en ligne", initiatingProtocols: "Initialisation des protocoles...",
    formTitle: "Titre de l'Umbral", formDesc: "Description du nœud", formCreate: "Créer une nouvelle réalité", formSlug: "Slug unique (url)", formCategory: "Catégorie", formPremium: "Activer l'accès Premium", formSave: "Enregistrer les modifications", formCancel: "Annuler la synchronisation", communityJoin: "Rejoindre l'Umbral", communityLeave: "Quitter le nœud",
    heroTitle: "Souveraineté numérique pour les esprits d'autorité", heroSubtitle: "Ce n'est pas un réseau social. C'est un écosystème de seuils privés où le savoir et l'énergie circulent sans bruit.", heroCTA: "ENTRER DANS LE VIDE",
    realCommunitiesTitle: "DE VRAIES COMMUNAUTÉS", realCommunitiesDesc: "Des nœuds d'autorité où l'accès est un privilège, pas un droit automatique.",
    deepConversationsTitle: "CONNEXION PROFONDE", deepConversationsDesc: "Des protocoles de communication conçus pour l'échange de valeur réelle.",
    intentionalAccessTitle: "ACCÈS INTENTIONNEL", intentionalAccessDesc: "Chaque bit d'information exige une charge d'énergie. Le contenu inutile ne survit pas ici.",
    notSocialTitle: "UMBRAL N'EST PAS SOCIAL", notSocialDesc: "Ici, pas d'algorithmes de distraction. Seulement souveraineté, confidentialité et archives de grande valeur.",
    foundNodeGod: "⚡ Fonder un nœud : Mode Dieu", foundNewThreshold: "Fonder un nouvel Umbral", architechtAccess: "Accès Architecte", networkStatus: "État du réseau", nodesUsed: "Nœuds utilisés", expansionRequired: "Expansion du réseau requise", limitExceeded: "Limite dépassée. Péage d'expansion :",
    formName: "Nom de l'Umbral", formPurpose: "Objectif / Mission", formPrice: "Tribut mensuel (USD)", btnCreateFree: "ÉTABLIR L'AUTORITÉ GRATUITEMENT", btnSyncing: "SYNCHRONISATION...", paymentNote: "Le nœud s'activera automatiquement après le paiement",
    loginTitle: "Synchroniser l'identité", loginSubtitle: "Entre tes identifiants pour accéder au vide.", emailLabel: "Adresse e-mail", passwordLabel: "Code d'accès (mot de passe)", btnLogin: "SE CONNECTER", noAccount: "Pas encore de lien ?", btnGoRegister: "S'INSCRIRE", loginError: "Échec de synchronisation : vérifie tes données.",
    registerTitle: "Choisis ta voie", registerSubtitle: "Comment souhaites-tu te manifester sur le réseau ?", memberTitle: "Initié (Membre)", memberDesc: "Accède aux seuils, absorbe le savoir et charge de l'énergie dans les nœuds existants.", creatorTitle: "Architecte (Créateur)", creatorDesc: "Fonde tes propres seuils, distribue des fichiers de valeur et gouverne ton propre réseau.",
    adminPanel: "Centre de commande", adminSubtitle: "Gestion de l'infrastructure des communautés", adminVisualId: "Identité visuelle", adminNetworkDir: "Adresse réseau (Slug)", adminPurpose: "Objectif de l'Umbral", adminPremiumStatus: "Statut Premium", adminBtnCreate: "Établir une nouvelle communauté", adminSuccess: "Communauté maîtresse établie correctement", adminPlaceholderTitle: "Titre de la communauté", adminPlaceholderDesc: "Description technique...",
    cpTitle: "Gestion des ressources", cpSubtitle: "Déploie une nouvelle valeur dans cet Umbral.", cpDestLabel: "Choisir la destination (section)", cpDestPlaceholder: "Sélectionne où placer la ressource", cpProdName: "Nom de la ressource", cpProdDesc: "Description technique ou contenu", cpEnergyReq: "Énergie requise (coût)", cpBtnCreate: "DÉPLOYER LA RESSOURCE", cpNoDestinations: "Aucune destination. Crée-en une dans le Centre de commande.", cpSelectContent: "Sélectionner une ressource (Vidéo/Dossier/PDF)", cpNoResources: "Aucun fichier téléversé dans cette communauté pour l'instant.",
    lockTitle: "Accès restreint", lockSubtitle: "Cette ressource nécessite une charge d'énergie pour être débloquée.", lockBtnPay: "DÉBLOQUER LA RESSOURCE", lockBalance: "Ton énergie actuelle", lockRequired: "Énergie requise", lockFooter: "Une fois débloqué, l'accès sera permanent dans ton coffre.",
    finalVaultTitle: "Coffre d'actifs", finalVaultSub: "Protocoles et matériaux acquis sur le réseau", finalVaultEmpty: "Le coffre est vide. Acquiers des actifs sur l'Umbral.", finalVaultSync: "Synchronisation du coffre...", finalVaultOpen: "Ouvrir le protocole", finalVaultGo: "Aller à l'explorateur", activeMemberships: "Abonnements actifs", expiresOn: "Expire le",
    supportTitle: "Support réseau", supportSub: "Signale des défaillances de la matrice ou demande de l'aide", supportSubject: "Objet / Catégorie", supportMessage: "Message / Détails techniques", supportBtn: "ENVOYER LE RAPPORT", supportSuccess: "Rapport envoyé. L'Architecte examinera ton signal.", supportTelegram: "Lien direct (Telegram)",
    devHubTitle: "Protocoles d'expansion", devHubSub: "Propose des intégrations et améliorations techniques au réseau", devTitleLabel: "Titre de la proposition", devDescLabel: "Description de l'amélioration", devCodeLabel: "Extrait de code (optionnel)", devBtnSend: "ENVOYER À L'ARCHITECTE", devStatusReview: "En cours d'examen",
    supTitle: "LA FIN DE L'OBSOLESCENCE", supSub: "Pourquoi Umbral est le nouveau standard et le reste n'est que du bruit.", supReason1Title: "Architecture souveraine", supReason1Desc: "Pendant que d'autres dépendent de nuages fragiles, nous bâtissons sur des protocoles d'acier numérique.", supReason2Title: "Sans intermédiaires", supReason2Desc: "95% de l'énergie va au Créateur. Les plateformes traditionnelles sont des parasites ; nous sommes l'écosystème.", supReason3Title: "Évolution constante", supReason3Desc: "Notre Dev Hub nous fait muter plus vite qu'ils ne mettent à jour leurs conditions.",
    benefitsTitle: "PROTOCOLE DE RÉCOMPENSES", benefitsSub: "Ton expansion sur le réseau se convertit en liquidité réelle.", benefit1Title: "Bonus d'initié", benefit1Desc: "En atteignant tes 100 premiers membres, débloque un bonus unique de 100 USD.", benefit2Title: "Commission d'élite", benefit2Desc: "Réduis les frais de la plateforme à 3% lorsque ton réseau dépasse 500 membres.", benefitsNote: "Tous les paiements sont traités après vérification de l'authenticité des nœuds (membres actifs).",
    footerTerms: "Conditions générales", footerPrivacy: "Confidentialité", footerSupport: "Support technique", footerInfrastructure: "Infrastructure de nœuds", legalTitleTerms: "CONDITIONS DE SERVICE MONDIALES", legalTitlePrivacy: "POLITIQUE DE CONFIDENTIALITÉ ET DE DONNÉES", legalUpdate: "Dernière mise à jour : 26 février 2026", legalSection1: "1. NATURE DU SERVICE", legalSection2: "2. IMMUNITÉ FINANCIÈRE", legalSection3: "3. JURIDICTION",
    liquidProtocolBtn: "Protocole de valeur liquide", liquidTitle: "Souveraineté de la valeur réelle", liquidStep1: "Ton activité génère de l'Énergie Liquide. C'est le carburant qui finance ta présence.", liquidStep2: "Les nœuds actifs participent au flux de crédits du réseau pour leur contribution à l'écosystème.", liquidStep3: "Utilise ton énergie pour entrer dans d'autres seuils ou la transférer. Tu es maître de ta valeur.",
  },
};
