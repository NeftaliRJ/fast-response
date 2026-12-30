// kb-store.js — Base de conocimiento local persistente: caché de autores, historial de tweets analizados e interacciones del usuario

const KB_STORAGE_KEY = "fastResponseKB_v1";
const MAX_AUTHORS = 250;
const MAX_TWEETS_PER_AUTHOR = 15;
const MAX_INTERACTIONS_TOTAL = 200;

function normalizeAuthorKey(ctx = {}) {
  const rawHandle = (ctx.authorHandle || "").trim().toLowerCase();
  if (rawHandle) {
    return rawHandle.startsWith("@") ? rawHandle : `@${rawHandle}`;
  }
  const rawName = (ctx.authorName || ctx.author || "").trim().toLowerCase();
  if (rawName) {
    return `name:${rawName.slice(0, 40)}`;
  }
  return "";
}

function hashTweetText(text = "") {
  return text.replace(/\s+/g, " ").trim().slice(0, 140).toLowerCase();
}

function createEmptyKB() {
  return {
    authors: {}, // { [authorKey]: { key, handle, name, isVerified, bio, aiProfile, customNote, posts: [], interactionsCount, updatedAt } }
    interactions: [], // [{ id, authorKey, authorDisplay, postSnippet, replyText, angle, action, createdAt }]
    updatedAt: Date.now()
  };
}

export async function loadKB() {
  const stored = await chrome.storage.local.get(KB_STORAGE_KEY);
  const kb = stored[KB_STORAGE_KEY];
  if (!kb || typeof kb !== "object") return createEmptyKB();
  return {
    authors: kb.authors || {},
    interactions: Array.isArray(kb.interactions) ? kb.interactions : [],
    updatedAt: kb.updatedAt || Date.now()
  };
}

async function saveKB(kb) {
  // Podar autores más antiguos si supera MAX_AUTHORS
  const authorEntries = Object.entries(kb.authors || {});
  if (authorEntries.length > MAX_AUTHORS) {
    authorEntries.sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0));
    kb.authors = Object.fromEntries(authorEntries.slice(0, MAX_AUTHORS));
  }

  if (kb.interactions.length > MAX_INTERACTIONS_TOTAL) {
    kb.interactions = kb.interactions.slice(0, MAX_INTERACTIONS_TOTAL);
  }

  kb.updatedAt = Date.now();
  await chrome.storage.local.set({ [KB_STORAGE_KEY]: kb });
  return kb;
}

/**
 * Obtiene la memoria conocida de un autor + últimas interacciones del usuario
 * para inyectarla como contexto al modelo antes de generar respuestas.
 */
export async function getAuthorMemoryForPrompt(ctx = {}) {
  const kb = await loadKB();
  const key = normalizeAuthorKey(ctx);
  const authorRecord = key ? kb.authors[key] || null : null;

  // Interacciones previas específicamente con este autor
  const authorInteractions = key
    ? kb.interactions.filter((item) => item.authorKey === key).slice(0, 4)
    : [];

  // Últimas interacciones globales del usuario (para calibrar su estilo real preferido)
  const recentGlobalInteractions = kb.interactions.slice(0, 4);

  return {
    authorKey: key,
    authorRecord,
    authorInteractions,
    recentGlobalInteractions
  };
}

/**
 * Guarda/actualiza en caché el perfil del autor y el tweet analizado tras recibir el análisis de la IA.
 */
export async function upsertAuthorAndPost(ctx = {}, aiResult = {}) {
  const text = (ctx.text || "").trim();
  if (!text) return null;

  const kb = await loadKB();
  const key = normalizeAuthorKey(ctx) || "unknown:general";

  const existing = kb.authors[key] || {
    key,
    handle: ctx.authorHandle || "",
    name: ctx.authorName || ctx.author || "Autor sin handle",
    isVerified: Boolean(ctx.isVerified),
    bio: "",
    aiProfile: "",
    customNote: "",
    posts: [],
    interactionsCount: 0,
    updatedAt: Date.now()
  };

  if (ctx.authorHandle) existing.handle = ctx.authorHandle;
  if (ctx.authorName || ctx.author) existing.name = ctx.authorName || ctx.author;
  if (ctx.isVerified) existing.isVerified = true;
  if (ctx.authorBio && ctx.authorBio.trim()) existing.bio = ctx.authorBio.trim();

  // Persistir el perfil/contexto aprendido por la IA sobre quién es esta persona
  if (aiResult.authorInsight && aiResult.authorInsight.trim()) {
    existing.aiProfile = aiResult.authorInsight.trim();
  }

  const sig = hashTweetText(text);
  const postEntry = {
    sig,
    text: text.slice(0, 500),
    url: ctx.url || "",
    ageText: ctx.tweetAgeText || "",
    metricsSummary: ctx.metrics?.summary || "",
    postType: aiResult.engagement?.postType || "",
    engagementScore: aiResult.engagement?.score || null,
    capturedAt: Date.now()
  };

  const filteredPosts = (existing.posts || []).filter((p) => p.sig !== sig);
  existing.posts = [postEntry, ...filteredPosts].slice(0, MAX_TWEETS_PER_AUTHOR);
  existing.updatedAt = Date.now();

  kb.authors[key] = existing;
  await saveKB(kb);
  return existing;
}

/**
 * Registra una interacción real cuando el usuario copia o inserta en X una respuesta.
 */
export async function recordUserInteraction({
  ctx = {},
  replyText = "",
  angle = "custom",
  action = "copy"
}) {
  const cleanReply = replyText.trim();
  if (!cleanReply) return null;

  const kb = await loadKB();
  const key = normalizeAuthorKey(ctx) || "unknown:general";
  const postSnippet = (ctx.text || "").trim().slice(0, 220);

  // Evitar duplicar exactamente la misma respuesta consecutiva
  if (
    kb.interactions[0] &&
    kb.interactions[0].replyText === cleanReply &&
    kb.interactions[0].authorKey === key
  ) {
    kb.interactions[0].action = action;
    kb.interactions[0].createdAt = Date.now();
    await saveKB(kb);
    return kb.interactions[0];
  }

  const entry = {
    id: `int_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    authorKey: key,
    authorDisplay:
      [ctx.authorName || ctx.author, ctx.authorHandle].filter(Boolean).join(" ") || "Post en X",
    postSnippet,
    replyText: cleanReply,
    angle, // "polemico" | "ironico" | "conversacional" | "audit"
    action, // "copy" | "insert"
    createdAt: Date.now()
  };

  kb.interactions.unshift(entry);

  if (kb.authors[key]) {
    kb.authors[key].interactionsCount = (kb.authors[key].interactionsCount || 0) + 1;
    kb.authors[key].updatedAt = Date.now();
  }

  await saveKB(kb);
  return entry;
}

/**
 * Permite al usuario guardar una nota manual persistente sobre un autor (ej. su stack, relación, tono).
 */
export async function updateAuthorCustomNote(authorKey, customNote = "") {
  if (!authorKey) return null;
  const kb = await loadKB();
  if (!kb.authors[authorKey]) return null;

  kb.authors[authorKey].customNote = customNote.trim();
  kb.authors[authorKey].updatedAt = Date.now();
  await saveKB(kb);
  return kb.authors[authorKey];
}

export async function deleteAuthorFromKB(authorKey) {
  const kb = await loadKB();
  delete kb.authors[authorKey];
  kb.interactions = kb.interactions.filter((i) => i.authorKey !== authorKey);
  await saveKB(kb);
  return kb;
}

export async function clearEntireKB() {
  const empty = createEmptyKB();
  await chrome.storage.local.set({ [KB_STORAGE_KEY]: empty });
  return empty;
}

export function getAuthorKeyFromContext(ctx = {}) {
  return normalizeAuthorKey(ctx);
}
