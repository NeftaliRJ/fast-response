// i18n.js — Complete English & Spanish UI internationalization dictionary

export const UI_STRINGS = {
  en: {
    // Header & Tabs
    tabReplies: "Replies",
    tabAudit: "Audit Draft",
    tabMemory: "Memory",
    settingsTooltip: "AI Engine & Interface Settings",
    modelPillTooltip: "Switch AI provider or model",

    // Settings Drawer
    settingsTitle: "Settings & Model Catalog",
    settingsSub: "Keys are stored locally in your browser only.",
    uiLangLabel: "Interface Language",
    providerLabel: "AI Provider",
    apiKeyLabel: "API Key",
    showKey: "Show",
    hideKey: "Hide",
    serverUrlLabel: "Server URL",
    baseUrlLabel: "Base URL",
    ollamaUrlLabel: "Ollama URL",
    modelCatalogLabel: "Model from catalog",
    syncApiBtn: "↻ Sync API",
    syncingBtn: "Syncing...",
    saveSettingsBtn: "Save settings",
    savedSuffix: "Saved",

    // Provider Help Texts
    helpGemini: "Get a free API key at aistudio.google.com",
    helpOpenai: "Use your API key from platform.openai.com",
    helpAnthropic: "Key from console.anthropic.com (great natural prose)",
    helpGroq: "Free high-speed API key at console.groq.com",
    helpOllama: 'Run locally with: OLLAMA_ORIGINS="chrome-extension://*" ollama serve',

    // Replies Mode — Intake & Stage
    captureNewPost: "Capture new post",
    captureNextPost: "Capture next post",
    clearBtn: "Clear",
    targetPostEyebrow: "Target post",
    waitingCapture: "Waiting for selection or capture",
    sourceSelectionX: "Selection on X",
    sourceSelectionWeb: "Selected text",
    sourceActiveTweet: "Active post on X",
    sourceWebPage: "Page content",
    sourceManual: "Manual input",
    sourceEdited: "Edited text",
    nuanceToggle: "+ Nuance",
    inMemoryBadge: (n) => `In memory · ${n} ${n === 1 ? "post" : "posts"}`,
    notePrefix: "Note",
    addNoteBtn: "+ Note",
    authorNotePlaceholder: "Persistent author note (e.g. 'T3 founder, TypeScript, hates latency')",
    saveSmallBtn: "Save",
    postPlaceholder: "Highlight a post on X with your mouse or click 'Capture new post'...",
    customAnglePlaceholder: "Optional angle for this post (e.g. 'focus on architecture', 'skeptical')",
    autoCaptureLabel: "Auto-capture on highlight",
    allowEmojiLabel: "Allow 1 emoji",

    // Toolbar Controls
    nicheTech: "Tech",
    nicheGeneral: "General",
    lenShort: "Short",
    lenMedium: "Medium",
    lenLong: "Long",
    generateCta: "Analyze & generate replies",
    cancelBtn: "Cancel",

    // Loading Steps
    loadingRepliesInit: "Checking author memory & post context...",
    loadingRepliesMid: "Drafting 3 humanized angles...",
    loadingApiWait: "Waiting for model response...",
    loadingAuditInit: "Checking spelling, grammar & punctuation...",
    loadingAuditMid: "Verifying clarity while preserving your voice...",

    // Results & Verdict
    opportunityDivider: "Opportunity diagnosis",
    deliverablesDivider: "Ready-to-use replies",
    verdictHigh: "Worth replying",
    verdictMedium: "Selective opportunity",
    verdictLow: "Low engagement return",

    tone01Pill: "01 · Controversial",
    tone01Sub: "Technical pushback",
    tone02Pill: "02 · Ironic",
    tone02Sub: "Dry insider wit",
    tone03Pill: "03 · Open Take",
    tone03Sub: "Nuanced perspective",

    retryBtn: "Retry",
    copyBtn: "Copy",
    copiedBtn: "Copied",
    insertXBtn: "Insert in X",
    replaceXBtn: "Replace in X",

    // Audit Mode
    pullDraftBtn: "Pull draft from X",
    originalDraftEyebrow: "Your original draft",
    replyingToPrefix: "Replying to",
    auditPlaceholder:
      "Write your tweet or reply here, or click 'Pull draft from X'. Audits spelling & clarity while keeping your core idea and voice...",
    outputLangEyebrow: "Draft language",
    runAuditCta: "Audit spelling & clarity",
    auditResultDivider: "Audit diagnosis",
    auditVersionsDivider: "Corrected versions",
    clarityClear: "Clear on first read",
    clarityPolish: "Clear idea · Punctuation improvable",
    clarityConfusing: "Ambiguous or hard to follow",
    noSpellingFixes: "No spelling changes needed",
    audit01Pill: "01 · Faithful to original",
    audit01Sub: "Spelling & punctuation only",
    audit02Pill: "02 · Polished clarity",
    audit02Sub: "Same core · Smoother flow",

    // Memory / Knowledge Base Mode
    statAuthors: "Authors",
    statPosts: "Posts",
    statUsed: "Used",
    kbSearchPlaceholder: "Filter @handle, author, note, or saved post...",
    kbTabAuthors: "Authors",
    kbTabInteractions: "My replies",
    exportBtn: "Export",
    wipeBtn: "Wipe",
    deleteBtn: "Delete",
    kbNotePlaceholder: "Add persistent note about this author...",
    kbEmptySearchAuthors: "No authors match your search.",
    kbEmptyAuthors: "No cached authors yet. Profiles and posts are saved automatically as you analyze tweets.",
    kbEmptySearchInteractions: "No saved replies match your search.",
    kbEmptyInteractions: "Replies you copy or insert in X are saved here to calibrate your personal style.",
    confirmWipeKb: "Clear the entire saved knowledge base (authors, posts, and interactions)?",

    // Alerts & Toasts
    settingsBtnShort: "Settings",
    toastSettingsSaved: "Settings saved",
    toastCatalogSynced: (n) => `Catalog synced (${n} models)`,
    toastNoteSaved: "Author note saved to Memory",
    toastNewPostCaptured: "New post captured",
    toastDraftPulled: "Draft pulled from X",
    toastOptionRefreshed: "Option refreshed",
    toastAppliedInX: "Inserted in X & saved to Memory",
    toastCopiedSaved: "Copied & saved to Memory",
    toastReplyCopied: "Reply copied",
    toastKbExported: "Memory exported as JSON",
    toastKbCleared: "Memory cleared",
    toastNoActivePost: "No active post to refresh",

    alertCaptureFailTitle: "Could not capture",
    alertNoContentTitle: "No content detected",
    alertNoContentMsg: "Highlight a post or open a thread on X and click Capture new post.",
    alertMissingPostTitle: "Missing post",
    alertMissingPostMsg: "Highlight text or click Capture new post first.",
    alertSetupKeyTitle: "Configure your API Key",
    alertSetupKeyMsg: "Enter your API key above or switch to Ollama (Local).",
    alertGenErrorTitle: "Could not generate replies",
    alertRefreshErrorTitle: "Could not refresh option",
    alertPullFailTitle: "Could not read X composer",
    alertEmptyComposerTitle: "X composer is empty",
    alertEmptyComposerMsg: "Type a draft in X's reply box first, or write it directly below.",
    alertEmptyDraftTitle: "Write your draft first",
    alertEmptyDraftMsg: "Type your tweet/reply below or click 'Pull draft from X'.",
    alertAuditErrorTitle: "Could not audit draft",
    alertSyncErrorTitle: "Catalog sync failed",

    metricsReplies: "replies",
    metricsLikes: "likes",
    metricsViews: "views",
    metricsMentions: "Mentions"
  },

  es: {
    // Header & Tabs
    tabReplies: "Respuestas",
    tabAudit: "Auditar texto",
    tabMemory: "Memoria",
    settingsTooltip: "Configuración de IA e idioma",
    modelPillTooltip: "Cambiar proveedor o modelo",

    // Settings Drawer
    settingsTitle: "Ajustes y Catálogo de Modelos",
    settingsSub: "Tus claves se guardan únicamente en local en tu navegador.",
    uiLangLabel: "Idioma de la herramienta",
    providerLabel: "Proveedor de IA",
    apiKeyLabel: "API Key",
    showKey: "Ver",
    hideKey: "Ocultar",
    serverUrlLabel: "Servidor",
    baseUrlLabel: "Base URL",
    ollamaUrlLabel: "URL de Ollama",
    modelCatalogLabel: "Modelo del catálogo",
    syncApiBtn: "↻ Sincronizar API",
    syncingBtn: "Consultando...",
    saveSettingsBtn: "Guardar cambios",
    savedSuffix: "Guardado",

    // Provider Help Texts
    helpGemini: "Obtén una API Key gratis en aistudio.google.com",
    helpOpenai: "Usa tu clave de platform.openai.com",
    helpAnthropic: "Clave de console.anthropic.com (gran naturalidad)",
    helpGroq: "Clave gratuita de alta velocidad en console.groq.com",
    helpOllama: 'Ejecuta en terminal: OLLAMA_ORIGINS="chrome-extension://*" ollama serve',

    // Replies Mode — Intake & Stage
    captureNewPost: "Capturar nuevo post",
    captureNextPost: "Capturar siguiente post",
    clearBtn: "Limpiar",
    targetPostEyebrow: "Post objetivo",
    waitingCapture: "Esperando captura",
    sourceSelectionX: "Selección en X",
    sourceSelectionWeb: "Texto seleccionado",
    sourceActiveTweet: "Post activo en X",
    sourceWebPage: "Contenido de página",
    sourceManual: "Entrada manual",
    sourceEdited: "Texto editado",
    nuanceToggle: "+ Matiz",
    inMemoryBadge: (n) => `En memoria · ${n} ${n === 1 ? "post" : "posts"}`,
    notePrefix: "Nota",
    addNoteBtn: "+ Nota",
    authorNotePlaceholder: "Nota persistente del autor (ej. «Fundador T3, TypeScript»)",
    saveSmallBtn: "Guardar",
    postPlaceholder: "Subraya un post en X con el ratón o pulsa «Capturar nuevo post»...",
    customAnglePlaceholder: "Orientar ángulo puntual (ej. «arquitectura», «escéptico»)",
    autoCaptureLabel: "Auto-capturar al subrayar",
    allowEmojiLabel: "Permitir 1 emoji",

    // Toolbar Controls
    nicheTech: "Tech",
    nicheGeneral: "General",
    lenShort: "Corto",
    lenMedium: "Medio",
    lenLong: "Largo",
    generateCta: "Analizar y generar propuestas",
    cancelBtn: "Cancelar",

    // Loading Steps
    loadingRepliesInit: "Consultando memoria del autor y contexto...",
    loadingRepliesMid: "Redactando 3 propuestas humanizadas...",
    loadingApiWait: "Esperando respuesta del modelo...",
    loadingAuditInit: "Revisando ortografía, tildes y puntuación...",
    loadingAuditMid: "Verificando claridad sin alterar tu voz...",

    // Results & Verdict
    opportunityDivider: "Diagnóstico de oportunidad",
    deliverablesDivider: "Propuestas listas para usar",
    verdictHigh: "Vale la pena comentar",
    verdictMedium: "Oportunidad selectiva",
    verdictLow: "Bajo retorno de engagement",

    tone01Pill: "01 · Polémico",
    tone01Sub: "Contrapunto técnico",
    tone02Pill: "02 · Irónico",
    tone02Sub: "Humor seco",
    tone03Pill: "03 · Opinión abierta",
    tone03Sub: "Perspectiva y matiz",

    retryBtn: "Otra",
    copyBtn: "Copiar",
    copiedBtn: "Copiado",
    insertXBtn: "Insertar en X",
    replaceXBtn: "Reemplazar en X",

    // Audit Mode
    pullDraftBtn: "Traer borrador de X",
    originalDraftEyebrow: "Tu borrador original",
    replyingToPrefix: "Respondiendo a",
    auditPlaceholder:
      "Escribe tu tweet o respuesta, o pulsa «Traer borrador de X». Se auditará ortografía y claridad manteniendo tu voz e idea...",
    outputLangEyebrow: "Idioma",
    runAuditCta: "Auditar ortografía y entendimiento",
    auditResultDivider: "Resultado de auditoría",
    auditVersionsDivider: "Versiones corregidas",
    clarityClear: "Se entiende a la primera",
    clarityPolish: "Idea clara · Puntuación mejorable",
    clarityConfusing: "Redacción ambigua o confusa",
    noSpellingFixes: "Sin cambios ortográficos requeridos",
    audit01Pill: "01 · Fiel al original",
    audit01Sub: "Solo ortografía y puntuación",
    audit02Pill: "02 · Claridad pulida",
    audit02Sub: "Mismo núcleo · Mejor ritmo",

    // Memory / Knowledge Base Mode
    statAuthors: "Autores",
    statPosts: "Posts",
    statUsed: "Usadas",
    kbSearchPlaceholder: "Filtrar @handle, autor, nota o tweet guardado...",
    kbTabAuthors: "Autores",
    kbTabInteractions: "Mis respuestas",
    exportBtn: "Exportar",
    wipeBtn: "Vaciar",
    deleteBtn: "Eliminar",
    kbNotePlaceholder: "Añadir nota persistente sobre este autor...",
    kbEmptySearchAuthors: "No hay autores que coincidan con la búsqueda.",
    kbEmptyAuthors: "Aún no hay autores en caché. Se guardan automáticamente al analizar posts.",
    kbEmptySearchInteractions: "No hay respuestas que coincidan.",
    kbEmptyInteractions: "Las respuestas que copies o insertes en X se guardarán aquí como referencia de tu estilo.",
    confirmWipeKb: "¿Vaciar toda la base de conocimiento guardada (autores, posts e interacciones)?",

    // Alerts & Toasts
    settingsBtnShort: "Ajustes",
    toastSettingsSaved: "Configuración guardada",
    toastCatalogSynced: (n) => `Catálogo actualizado (${n} modelos)`,
    toastNoteSaved: "Nota guardada en Memoria",
    toastNewPostCaptured: "Nuevo post capturado",
    toastDraftPulled: "Borrador traído desde X",
    toastOptionRefreshed: "Opción actualizada",
    toastAppliedInX: "Insertado en X y guardado en Memoria",
    toastCopiedSaved: "Copiado y guardado en Memoria",
    toastReplyCopied: "Respuesta copiada",
    toastKbExported: "Memoria exportada en JSON",
    toastKbCleared: "Memoria vaciada",
    toastNoActivePost: "No hay post activo para refrescar",

    alertCaptureFailTitle: "No se pudo capturar",
    alertNoContentTitle: "Sin contenido detectado",
    alertNoContentMsg: "Subraya un post o abre un hilo en X y pulsa Capturar nuevo post.",
    alertMissingPostTitle: "Falta el post",
    alertMissingPostMsg: "Subraya un texto o pulsa Capturar nuevo post primero.",
    alertSetupKeyTitle: "Configura tu API Key",
    alertSetupKeyMsg: "Ingresa tu clave arriba o selecciona Ollama (Local).",
    alertGenErrorTitle: "No se pudieron generar las respuestas",
    alertRefreshErrorTitle: "No se pudo refrescar esta opción",
    alertPullFailTitle: "No se pudo leer la caja de X",
    alertEmptyComposerTitle: "Caja de X vacía",
    alertEmptyComposerMsg: "Escribe primero tu borrador en X o redáctalo directamente abajo.",
    alertEmptyDraftTitle: "Escribe tu borrador primero",
    alertEmptyDraftMsg: "Escribe tu tweet o respuesta abajo o pulsa «Traer borrador de X».",
    alertAuditErrorTitle: "No se pudo auditar el texto",
    alertSyncErrorTitle: "Error al sincronizar catálogo",

    metricsReplies: "resp.",
    metricsLikes: "likes",
    metricsViews: "vistas",
    metricsMentions: "Menciona"
  }
};

export function detectDefaultUiLanguage() {
  const nav = (navigator.language || "en").toLowerCase();
  return nav.startsWith("es") ? "es" : "en";
}

export function t(uiLang, key, ...args) {
  const dict = UI_STRINGS[uiLang] || UI_STRINGS.en;
  const val = dict[key] ?? UI_STRINGS.en[key] ?? key;
  return typeof val === "function" ? val(...args) : val;
}
