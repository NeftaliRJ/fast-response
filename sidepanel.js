// sidepanel.js — Bilingual (English & Español) UI controller for Fast Response

import { PROVIDERS, fetchLiveModelCatalog } from "./models.js";
import {
  generateRepliesDirect,
  regenerateSingleReplyDirect,
  auditDraftDirect
} from "./ai-client.js";
import { detectPostLanguage } from "./prompts.js";
import {
  loadKB,
  getAuthorMemoryForPrompt,
  upsertAuthorAndPost,
  recordUserInteraction,
  updateAuthorCustomNote,
  deleteAuthorFromKB,
  clearEntireKB,
  getAuthorKeyFromContext
} from "./kb-store.js";
import { detectDefaultUiLanguage, t } from "./i18n.js";

const state = {
  uiLanguage: detectDefaultUiLanguage(), // "en" | "es"
  activeTab: "replies", // "replies" | "audit" | "memory"
  kbSubView: "authors", // "authors" | "interactions"
  niche: "tech",
  language: "auto",
  length: "medium",
  allowEmoji: false,
  autoCapture: true,
  auditLanguage: "auto",
  auditReplyingTo: "",
  customCatalogs: {},
  activeAbortController: null,
  timerInterval: null,
  lastRepliesResult: null,
  lastAuditResult: null,
  discardedByAngle: {
    polemico: [],
    ironico: [],
    opinion: []
  },
  currentContext: {
    mode: "manual",
    text: "",
    author: "",
    authorName: "",
    authorHandle: "",
    isVerified: false,
    authorBio: "",
    tweetAgeText: "",
    ageMinutes: null,
    metrics: null,
    mentions: [],
    quotedTweet: "",
    mediaNotes: [],
    parentTweet: "",
    fullTweetText: "",
    repliesContext: [],
    pageTitle: "",
    url: "",
    isTwitter: false
  },
  providerConfig: {
    provider: "gemini",
    geminiKey: "",
    geminiModel: "gemini-2.5-flash",
    openaiKey: "",
    openaiModel: "gpt-4.1-mini",
    openaiBaseUrl: "https://api.openai.com/v1",
    anthropicKey: "",
    anthropicModel: "claude-sonnet-4-20250514",
    groqKey: "",
    groqModel: "llama-3.3-70b-versatile",
    ollamaUrl: "http://localhost:11434",
    ollamaModel: "llama3.1"
  }
};

const el = {
  modelPillBtn: document.getElementById("modelPillBtn"),
  statusDot: document.getElementById("statusDot"),
  activeModelLabel: document.getElementById("activeModelLabel"),
  toggleSettingsBtn: document.getElementById("toggleSettingsBtn"),
  closeSettingsBtn: document.getElementById("closeSettingsBtn"),
  settingsPanel: document.getElementById("settingsPanel"),
  uiLangGroup: document.getElementById("uiLangGroup"),

  tabRepliesBtn: document.getElementById("tabRepliesBtn"),
  tabAuditBtn: document.getElementById("tabAuditBtn"),
  tabMemoryBtn: document.getElementById("tabMemoryBtn"),
  kbCountBadge: document.getElementById("kbCountBadge"),
  repliesModeView: document.getElementById("repliesModeView"),
  auditModeView: document.getElementById("auditModeView"),
  memoryModeView: document.getElementById("memoryModeView"),

  providerSelect: document.getElementById("providerSelect"),
  apiKeyField: document.getElementById("apiKeyField"),
  apiKeyInput: document.getElementById("apiKeyInput"),
  toggleKeyVisBtn: document.getElementById("toggleKeyVisBtn"),
  baseUrlField: document.getElementById("baseUrlField"),
  baseUrlLabel: document.getElementById("baseUrlLabel"),
  baseUrlInput: document.getElementById("baseUrlInput"),
  modelSelect: document.getElementById("modelSelect"),
  refreshCatalogBtn: document.getElementById("refreshCatalogBtn"),
  providerHelpText: document.getElementById("providerHelpText"),
  saveSettingsBtn: document.getElementById("saveSettingsBtn"),

  alertBox: document.getElementById("alertBox"),
  alertTitle: document.getElementById("alertTitle"),
  alertMessage: document.getElementById("alertMessage"),
  alertActionBtn: document.getElementById("alertActionBtn"),

  // Replies Mode
  toggleExtraOptsBtn: document.getElementById("toggleExtraOptsBtn"),
  extraOptsDrawer: document.getElementById("extraOptsDrawer"),
  engagementCard: document.getElementById("engagementCard"),
  auditVerdictCard: document.getElementById("auditVerdictCard"),
  captureIndicator: document.getElementById("captureIndicator"),
  sourceBadge: document.getElementById("sourceBadge"),
  captureBtn: document.getElementById("captureBtn"),
  bottomNewPostBtn: document.getElementById("bottomNewPostBtn"),
  clearBtn: document.getElementById("clearBtn"),
  authorMetaBar: document.getElementById("authorMetaBar"),
  authorAvatar: document.getElementById("authorAvatar"),
  authorNameText: document.getElementById("authorNameText"),
  authorHandleText: document.getElementById("authorHandleText"),
  ageChip: document.getElementById("ageChip"),
  cachedAuthorBadge: document.getElementById("cachedAuthorBadge"),
  cachedProfilePreview: document.getElementById("cachedProfilePreview"),
  editAuthorNoteBtn: document.getElementById("editAuthorNoteBtn"),
  inlineAuthorNoteBox: document.getElementById("inlineAuthorNoteBox"),
  inlineAuthorNoteInput: document.getElementById("inlineAuthorNoteInput"),
  saveInlineNoteBtn: document.getElementById("saveInlineNoteBtn"),
  metricsLine: document.getElementById("metricsLine"),
  sourceText: document.getElementById("sourceText"),
  customAngle: document.getElementById("customAngle"),
  autoCaptureToggle: document.getElementById("autoCaptureToggle"),
  allowEmojiToggle: document.getElementById("allowEmojiToggle"),
  nicheGroup: document.getElementById("nicheGroup"),
  languageGroup: document.getElementById("languageGroup"),
  autoLangBtn: document.getElementById("autoLangBtn"),
  lengthGroup: document.getElementById("lengthGroup"),
  generateBtn: document.getElementById("generateBtn"),
  loadingBox: document.getElementById("loadingBox"),
  loadingStepText: document.getElementById("loadingStepText"),
  loadingTimer: document.getElementById("loadingTimer"),
  cancelBtn: document.getElementById("cancelBtn"),
  resultsSection: document.getElementById("resultsSection"),
  verdictDot: document.getElementById("verdictDot"),
  verdictBadge: document.getElementById("verdictBadge"),
  postTypeTag: document.getElementById("postTypeTag"),
  verdictScore: document.getElementById("verdictScore"),
  authorInsightText: document.getElementById("authorInsightText"),
  verdictReasonText: document.getElementById("verdictReasonText"),
  textPolemico: document.getElementById("textPolemico"),
  textIronico: document.getElementById("textIronico"),
  textConversacional: document.getElementById("textConversacional"),
  countPolemico: document.getElementById("countPolemico"),
  countIronico: document.getElementById("countIronico"),
  countConversacional: document.getElementById("countConversacional"),

  // Audit Mode
  pullDraftBtn: document.getElementById("pullDraftBtn"),
  clearAuditBtn: document.getElementById("clearAuditBtn"),
  replyingToBanner: document.getElementById("replyingToBanner"),
  replyingToLabel: document.getElementById("replyingToLabel"),
  detachContextBtn: document.getElementById("detachContextBtn"),
  draftCharCount: document.getElementById("draftCharCount"),
  auditDraftText: document.getElementById("auditDraftText"),
  auditLangGroup: document.getElementById("auditLangGroup"),
  auditAutoLangBtn: document.getElementById("auditAutoLangBtn"),
  runAuditBtn: document.getElementById("runAuditBtn"),
  auditLoadingBox: document.getElementById("auditLoadingBox"),
  auditLoadingText: document.getElementById("auditLoadingText"),
  auditLoadingTimer: document.getElementById("auditLoadingTimer"),
  cancelAuditBtn: document.getElementById("cancelAuditBtn"),
  auditResultsSection: document.getElementById("auditResultsSection"),
  auditVerdictDot: document.getElementById("auditVerdictDot"),
  auditClarityLabel: document.getElementById("auditClarityLabel"),
  auditClarityScore: document.getElementById("auditClarityScore"),
  auditUnderstandingNote: document.getElementById("auditUnderstandingNote"),
  auditFixesList: document.getElementById("auditFixesList"),
  textFaithful: document.getElementById("textFaithful"),
  textClearer: document.getElementById("textClearer"),
  countFaithful: document.getElementById("countFaithful"),
  countClearer: document.getElementById("countClearer"),

  // Memory Mode
  statAuthorsCount: document.getElementById("statAuthorsCount"),
  statPostsCount: document.getElementById("statPostsCount"),
  statInteractionsCount: document.getElementById("statInteractionsCount"),
  kbSearchInput: document.getElementById("kbSearchInput"),
  kbViewGroup: document.getElementById("kbViewGroup"),
  exportKbBtn: document.getElementById("exportKbBtn"),
  clearKbBtn: document.getElementById("clearKbBtn"),
  kbListContainer: document.getElementById("kbListContainer"),

  toast: document.getElementById("toast")
};

let toastTimer = null;
let formDisplayedProvider = "gemini";

function tr(key, ...args) {
  return t(state.uiLanguage, key, ...args);
}

function applyUiLanguage(lang) {
  state.uiLanguage = lang === "es" ? "es" : "en";
  document.documentElement.lang = state.uiLanguage;
  setSegmentedActive(el.uiLangGroup, state.uiLanguage);

  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const key = node.getAttribute("data-i18n");
    if (key) node.textContent = tr(key);
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((node) => {
    const key = node.getAttribute("data-i18n-placeholder");
    if (key) node.setAttribute("placeholder", tr(key));
  });

  document.querySelectorAll("[data-i18n-title]").forEach((node) => {
    const key = node.getAttribute("data-i18n-title");
    if (key) node.setAttribute("title", tr(key));
  });

  // Update dynamic key visibility label
  const isPass = el.apiKeyInput.type === "password";
  el.toggleKeyVisBtn.textContent = isPass ? tr("showKey") : tr("hideKey");

  // Re-render dynamic sections to match new UI language
  renderSettingsForm(formDisplayedProvider || state.providerConfig.provider);
  refreshSourceBadgeLabel();
  if (state.currentContext?.text) {
    renderAuthorMetaBar(state.currentContext);
  }
  if (state.lastRepliesResult && !el.resultsSection.classList.contains("hidden")) {
    renderRepliesResults(state.lastRepliesResult, { preserveDraftEdits: true });
  }
  if (state.lastAuditResult && !el.auditResultsSection.classList.contains("hidden")) {
    renderAuditResults(state.lastAuditResult, { preserveDraftEdits: true });
  }
  if (state.auditReplyingTo) {
    el.replyingToLabel.textContent = `${tr("replyingToPrefix")}: ${state.auditReplyingTo}`;
  }
  if (state.activeTab === "memory") {
    renderKnowledgeBaseView();
  }
}

function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.add("hidden"), 2200);
}

function showAlert(title, message, { type = "error", showSettingsBtn = false } = {}) {
  if (!message) {
    el.alertBox.classList.add("hidden");
    return;
  }
  el.alertTitle.textContent = title || "Notice";
  el.alertMessage.textContent = message;
  el.alertBox.className = `alert-box ${type === "info" ? "info" : ""}`;
  el.alertActionBtn.classList.toggle("hidden", !showSettingsBtn);
}

function hideAlert() {
  el.alertBox.classList.add("hidden");
}

function switchActiveTab(tab) {
  state.activeTab = ["replies", "audit", "memory"].includes(tab) ? tab : "replies";

  el.tabRepliesBtn.classList.toggle("active", state.activeTab === "replies");
  el.tabAuditBtn.classList.toggle("active", state.activeTab === "audit");
  el.tabMemoryBtn.classList.toggle("active", state.activeTab === "memory");

  el.repliesModeView.classList.toggle("hidden", state.activeTab !== "replies");
  el.auditModeView.classList.toggle("hidden", state.activeTab !== "audit");
  el.memoryModeView.classList.toggle("hidden", state.activeTab !== "memory");

  hideAlert();
  if (state.activeTab === "memory") {
    renderKnowledgeBaseView();
  }
  saveUiPrefs();
}

function getProviderKeyField(provider) {
  return {
    gemini: "geminiKey",
    openai: "openaiKey",
    anthropic: "anthropicKey",
    groq: "groqKey"
  }[provider] || null;
}

function getProviderModelField(provider) {
  return {
    gemini: "geminiModel",
    openai: "openaiModel",
    anthropic: "anthropicModel",
    groq: "groqModel",
    ollama: "ollamaModel"
  }[provider];
}

function hasValidCredentials(cfg = state.providerConfig) {
  const p = cfg.provider || "gemini";
  if (p === "ollama") return true;
  const keyField = getProviderKeyField(p);
  return Boolean(keyField && cfg[keyField]?.trim());
}

function getModelDisplayLabel(item) {
  if (state.uiLanguage === "es") {
    return item.labelEs || item.label || item.labelEn || item.id;
  }
  return item.labelEn || item.label || item.labelEs || item.id;
}

function getCatalogForProvider(provider) {
  const builtIn = PROVIDERS[provider]?.models || [];
  const dynamic = state.customCatalogs[provider] || [];
  if (!dynamic.length) return builtIn;

  const seen = new Set(builtIn.map((m) => m.id));
  const merged = [...builtIn];
  for (const item of dynamic) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}

function updateTopbarModelPill() {
  const p = state.providerConfig.provider || "gemini";
  const providerMeta = PROVIDERS[p] || PROVIDERS.gemini;
  const modelField = getProviderModelField(p);
  const currentModelId = state.providerConfig[modelField] || providerMeta.defaultModel;
  const shortModel = currentModelId.replace(/^gemini-/, "").replace(/^claude-/, "");

  el.activeModelLabel.textContent = `${providerMeta.shortLabel} · ${shortModel}`;
  el.statusDot.classList.toggle("warn", !hasValidCredentials(state.providerConfig));
}

function renderSettingsForm(selectedProvider = state.providerConfig.provider) {
  const p = PROVIDERS[selectedProvider] ? selectedProvider : "gemini";
  formDisplayedProvider = p;
  const meta = PROVIDERS[p];
  el.providerSelect.value = p;

  if (meta.requiresKey) {
    el.apiKeyField.classList.remove("hidden");
    const keyField = getProviderKeyField(p);
    el.apiKeyInput.placeholder = meta.keyPlaceholder || "API Key...";
    el.apiKeyInput.value = state.providerConfig[keyField] || "";
  } else {
    el.apiKeyField.classList.add("hidden");
  }

  if (p === "ollama") {
    el.baseUrlField.classList.remove("hidden");
    el.baseUrlLabel.textContent = tr("ollamaUrlLabel");
    el.baseUrlInput.value = state.providerConfig.ollamaUrl || meta.defaultBaseUrl;
  } else if (p === "openai") {
    el.baseUrlField.classList.remove("hidden");
    el.baseUrlLabel.textContent = tr("baseUrlLabel");
    el.baseUrlInput.value = state.providerConfig.openaiBaseUrl || meta.defaultBaseUrl;
  } else {
    el.baseUrlField.classList.add("hidden");
  }

  const catalog = getCatalogForProvider(p);
  const modelField = getProviderModelField(p);
  const savedModel = state.providerConfig[modelField] || meta.defaultModel;

  el.modelSelect.innerHTML = "";
  let foundSaved = false;

  for (const item of catalog) {
    const opt = document.createElement("option");
    opt.value = item.id;
    opt.textContent = getModelDisplayLabel(item);
    if (item.id === savedModel) {
      opt.selected = true;
      foundSaved = true;
    }
    el.modelSelect.appendChild(opt);
  }

  if (!foundSaved && savedModel) {
    const extra = document.createElement("option");
    extra.value = savedModel;
    extra.textContent = `${savedModel} (${tr("savedSuffix")})`;
    extra.selected = true;
    el.modelSelect.appendChild(extra);
  }

  el.refreshCatalogBtn.classList.toggle("hidden", p === "anthropic");
  el.providerHelpText.textContent = meta.helpKey ? tr(meta.helpKey) : "";
}

function readDraftSettingsFromForm() {
  const p = el.providerSelect.value;
  const draft = { ...state.providerConfig, provider: p };
  const keyField = getProviderKeyField(p);
  if (keyField) draft[keyField] = el.apiKeyInput.value.trim();
  if (p === "ollama") {
    draft.ollamaUrl = el.baseUrlInput.value.trim() || "http://localhost:11434";
  } else if (p === "openai") {
    draft.openaiBaseUrl = el.baseUrlInput.value.trim() || "https://api.openai.com/v1";
  }
  const modelField = getProviderModelField(p);
  if (el.modelSelect.value) draft[modelField] = el.modelSelect.value;
  return draft;
}

function setSegmentedActive(groupEl, value) {
  if (!groupEl) return;
  groupEl.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.value === value);
  });
}

function updateAutoLangBadge(btnEl, text = "") {
  if (!btnEl) return;
  const trimmed = text.trim();
  if (!trimmed) {
    btnEl.textContent = "Auto";
    return;
  }
  const detected = detectPostLanguage(trimmed);
  btnEl.textContent = `Auto·${detected.toUpperCase()}`;
}

function updateCharCounter(ta, counterEl) {
  const len = ta.value.length;
  counterEl.textContent = `${len}/280`;
  counterEl.classList.toggle("over-limit", len > 280);
}

function autoResizeEditor(ta) {
  ta.style.height = "auto";
  ta.style.height = `${Math.max(48, ta.scrollHeight)}px`;
}

async function refreshKbBadgeCounts() {
  const kb = await loadKB();
  const authorsList = Object.values(kb.authors || {});
  const totalPosts = authorsList.reduce((acc, a) => acc + (a.posts?.length || 0), 0);
  el.kbCountBadge.textContent = String(authorsList.length);
  if (el.statAuthorsCount) el.statAuthorsCount.textContent = String(authorsList.length);
  if (el.statPostsCount) el.statPostsCount.textContent = String(totalPosts);
  if (el.statInteractionsCount) el.statInteractionsCount.textContent = String(kb.interactions.length);
  return kb;
}

async function refreshAuthorMemoryIndicator(ctx) {
  const key = getAuthorKeyFromContext(ctx);
  if (!key) {
    el.cachedAuthorBadge.classList.add("hidden");
    el.cachedProfilePreview.classList.add("hidden");
    el.editAuthorNoteBtn.classList.add("hidden");
    el.inlineAuthorNoteBox.classList.add("hidden");
    return;
  }

  el.editAuthorNoteBtn.classList.remove("hidden");
  const kb = await loadKB();
  const rec = kb.authors[key];

  if (rec) {
    const postsCount = rec.posts?.length || 0;
    el.cachedAuthorBadge.textContent = tr("inMemoryBadge", postsCount);
    el.cachedAuthorBadge.classList.remove("hidden");

    const preview = rec.customNote
      ? `${tr("notePrefix")}: ${rec.customNote}`
      : rec.aiProfile
      ? rec.aiProfile
      : "";

    if (preview) {
      el.cachedProfilePreview.textContent = preview;
      el.cachedProfilePreview.classList.remove("hidden");
    } else {
      el.cachedProfilePreview.classList.add("hidden");
    }
    el.inlineAuthorNoteInput.value = rec.customNote || "";
  } else {
    el.cachedAuthorBadge.classList.add("hidden");
    el.cachedProfilePreview.classList.add("hidden");
    el.inlineAuthorNoteInput.value = "";
  }
}

function renderAuthorMetaBar(ctx) {
  const hasAuthor = Boolean(ctx.authorName || ctx.authorHandle || ctx.author);
  const hasAge = Boolean(ctx.tweetAgeText);
  const hasMetrics = Boolean(ctx.metrics?.summary);

  if (!hasAuthor && !hasAge && !hasMetrics) {
    el.authorMetaBar.classList.add("hidden");
    return;
  }

  el.authorMetaBar.classList.remove("hidden");
  const initialSource = (ctx.authorName || ctx.authorHandle || "X").replace(/^@/, "").trim();
  el.authorAvatar.textContent = (initialSource[0] || "X").toUpperCase();
  el.authorNameText.textContent = ctx.authorName || ctx.author || "Author";
  el.authorHandleText.textContent = ctx.authorHandle || "";

  if (ctx.tweetAgeText) {
    el.ageChip.textContent = ctx.tweetAgeText;
    el.ageChip.classList.remove("hidden", "old-post", "fresh-post");
    if (typeof ctx.ageMinutes === "number") {
      if (ctx.ageMinutes >= 600) el.ageChip.classList.add("old-post");
      else if (ctx.ageMinutes <= 90) el.ageChip.classList.add("fresh-post");
    }
  } else {
    el.ageChip.classList.add("hidden");
  }

  const extraPills = [];
  if (ctx.metrics?.replies) extraPills.push(`${ctx.metrics.replies} ${tr("metricsReplies")}`);
  if (ctx.metrics?.reposts) extraPills.push(`${ctx.metrics.reposts} RT`);
  if (ctx.metrics?.likes) extraPills.push(`${ctx.metrics.likes} ${tr("metricsLikes")}`);
  if (ctx.metrics?.views) extraPills.push(`${ctx.metrics.views} ${tr("metricsViews")}`);
  if (Array.isArray(ctx.mentions) && ctx.mentions.length > 0) {
    extraPills.push(`${tr("metricsMentions")} ${ctx.mentions.join(", ")}`);
  }

  const summaryLine = extraPills.join(" · ") || ctx.metrics?.summary || "";
  if (summaryLine) {
    el.metricsLine.textContent = summaryLine;
    el.metricsLine.classList.remove("hidden");
  } else {
    el.metricsLine.classList.add("hidden");
  }

  refreshAuthorMemoryIndicator(ctx);
}

function refreshSourceBadgeLabel() {
  const ctx = state.currentContext;
  if (!el.sourceText.value.trim()) {
    el.sourceBadge.textContent = tr("waitingCapture");
    return;
  }
  if (el.sourceText.value.trim() !== (ctx.text || "").trim()) {
    el.sourceBadge.textContent = tr("sourceEdited");
    return;
  }
  const map = {
    selection: ctx.isTwitter ? tr("sourceSelectionX") : tr("sourceSelectionWeb"),
    tweet: tr("sourceActiveTweet"),
    page: tr("sourceWebPage"),
    manual: tr("sourceManual")
  };
  el.sourceBadge.textContent = map[ctx.mode] || tr("sourceActiveTweet");
}

function applyCapturedContext(ctx) {
  if (!ctx || !ctx.text) return;

  const isDifferentPost = ctx.text.trim() !== state.currentContext.text?.trim();
  state.currentContext = { ...state.currentContext, ...ctx };

  el.sourceText.value = ctx.text;
  el.captureIndicator.classList.add("active");
  updateAutoLangBadge(el.autoLangBtn, ctx.text);

  if (isDifferentPost) {
    el.resultsSection.classList.add("hidden");
    el.inlineAuthorNoteBox.classList.add("hidden");
    state.lastRepliesResult = null;
    state.discardedByAngle = { polemico: [], ironico: [], opinion: [] };
  }

  refreshSourceBadgeLabel();
  renderAuthorMetaBar(ctx);
}

function renderRepliesResults(result, { preserveDraftEdits = false } = {}) {
  state.lastRepliesResult = result;
  const eng = result.engagement || { verdict: "medium", score: 6, postType: "Post", reason: "" };
  if (el.engagementCard) {
    el.engagementCard.className = `verdict-banner verdict-tone-${eng.verdict}`;
  }
  el.verdictDot.className = `verdict-dot hidden ${eng.verdict}`;

  const verdictTitles = {
    high: tr("verdictHigh"),
    medium: tr("verdictMedium"),
    low: tr("verdictLow")
  };
  el.verdictBadge.textContent = verdictTitles[eng.verdict] || tr("verdictMedium");
  el.postTypeTag.textContent = eng.postType || "Post";
  el.verdictScore.textContent = String(eng.score);
  el.verdictReasonText.textContent = eng.reason || "";

  if (result.authorInsight) {
    el.authorInsightText.textContent = result.authorInsight;
    el.authorInsightText.classList.remove("hidden");
  } else {
    el.authorInsightText.classList.add("hidden");
  }

  if (!preserveDraftEdits) {
    const opinionText = result.opinion || result.conversacional || "";
    el.textPolemico.value = result.polemico || "";
    el.textIronico.value = result.ironico || "";
    el.textConversacional.value = opinionText;

    state.discardedByAngle = {
      polemico: result.polemico ? [result.polemico] : [],
      ironico: result.ironico ? [result.ironico] : [],
      opinion: opinionText ? [opinionText] : []
    };
  }

  el.resultsSection.classList.remove("hidden");

  [
    [el.textPolemico, el.countPolemico],
    [el.textIronico, el.countIronico],
    [el.textConversacional, el.countConversacional]
  ].forEach(([ta, counter]) => {
    updateCharCounter(ta, counter);
    autoResizeEditor(ta);
  });
}

function renderAuditResults(result, { preserveDraftEdits = false } = {}) {
  state.lastAuditResult = result;
  const dotMap = { clear: "high", needs_polish: "medium", confusing: "low" };
  const labelMap = {
    clear: tr("clarityClear"),
    needs_polish: tr("clarityPolish"),
    confusing: tr("clarityConfusing")
  };
  const tone = dotMap[result.clarityStatus] || "high";
  if (el.auditVerdictCard) {
    el.auditVerdictCard.className = `verdict-banner verdict-tone-${tone}`;
  }
  el.auditVerdictDot.className = `verdict-dot hidden ${tone}`;
  el.auditClarityLabel.textContent = labelMap[result.clarityStatus] || tr("clarityClear");
  el.auditClarityScore.textContent = String(result.clarityScore);
  el.auditUnderstandingNote.textContent = result.understandingNote || "";

  el.auditFixesList.innerHTML = "";
  const fixes = result.fixes?.length ? result.fixes : [tr("noSpellingFixes")];
  for (const fix of fixes) {
    const chip = document.createElement("span");
    chip.className = "fix-chip";
    chip.textContent = fix;
    el.auditFixesList.appendChild(chip);
  }

  if (!preserveDraftEdits) {
    el.textFaithful.value = result.faithful || "";
    el.textClearer.value = result.clearer || "";
  }
  el.auditResultsSection.classList.remove("hidden");

  [
    [el.textFaithful, el.countFaithful],
    [el.textClearer, el.countClearer]
  ].forEach(([ta, counter]) => {
    updateCharCounter(ta, counter);
    autoResizeEditor(ta);
  });
}

async function renderKnowledgeBaseView() {
  const kb = await refreshKbBadgeCounts();
  const query = (el.kbSearchInput.value || "").trim().toLowerCase();
  el.kbListContainer.innerHTML = "";

  if (state.kbSubView === "authors") {
    const authors = Object.values(kb.authors || {})
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .filter((a) => {
        if (!query) return true;
        return [
          a.name,
          a.handle,
          a.aiProfile,
          a.customNote,
          ...(a.posts || []).map((p) => p.text)
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);
      });

    if (!authors.length) {
      const empty = document.createElement("div");
      empty.className = "kb-empty";
      empty.textContent = query ? tr("kbEmptySearchAuthors") : tr("kbEmptyAuthors");
      el.kbListContainer.appendChild(empty);
      return;
    }

    for (const author of authors) {
      const card = document.createElement("article");
      card.className = "kb-card";

      const top = document.createElement("div");
      top.className = "kb-card-top";

      const titleDiv = document.createElement("div");
      const nameSpan = document.createElement("span");
      nameSpan.className = "kb-author-title";
      nameSpan.textContent = author.name || author.handle || "Author";
      titleDiv.appendChild(nameSpan);

      if (author.handle) {
        const handleSpan = document.createElement("span");
        handleSpan.className = "kb-author-handle";
        handleSpan.textContent = author.handle;
        titleDiv.appendChild(handleSpan);
      }

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "text-link";
      delBtn.textContent = tr("deleteBtn");
      delBtn.addEventListener("click", async () => {
        await deleteAuthorFromKB(author.key);
        renderKnowledgeBaseView();
        refreshAuthorMemoryIndicator(state.currentContext);
      });

      top.appendChild(titleDiv);
      top.appendChild(delBtn);
      card.appendChild(top);

      if (author.aiProfile) {
        const prof = document.createElement("p");
        prof.className = "kb-profile-text";
        prof.textContent = author.aiProfile;
        card.appendChild(prof);
      }

      const noteRow = document.createElement("div");
      noteRow.className = "input-row";
      const noteInput = document.createElement("input");
      noteInput.type = "text";
      noteInput.className = "subtle-input";
      noteInput.placeholder = tr("kbNotePlaceholder");
      noteInput.value = author.customNote || "";

      const saveNoteBtn = document.createElement("button");
      saveNoteBtn.type = "button";
      saveNoteBtn.className = "btn-ghost btn-xs";
      saveNoteBtn.textContent = tr("saveSmallBtn");
      saveNoteBtn.addEventListener("click", async () => {
        await updateAuthorCustomNote(author.key, noteInput.value);
        showToast(tr("toastNoteSaved"));
        refreshAuthorMemoryIndicator(state.currentContext);
      });

      noteRow.appendChild(noteInput);
      noteRow.appendChild(saveNoteBtn);
      card.appendChild(noteRow);

      if (Array.isArray(author.posts) && author.posts.length > 0) {
        const postsBox = document.createElement("div");
        postsBox.className = "kb-posts-list";
        for (const post of author.posts.slice(0, 3)) {
          const pItem = document.createElement("div");
          pItem.className = "kb-post-item";
          pItem.textContent = post.text;
          postsBox.appendChild(pItem);
        }
        card.appendChild(postsBox);
      }

      el.kbListContainer.appendChild(card);
    }
    return;
  }

  const interactions = (kb.interactions || []).filter((item) => {
    if (!query) return true;
    return [item.authorDisplay, item.postSnippet, item.replyText, item.angle]
      .join(" ")
      .toLowerCase()
      .includes(query);
  });

  if (!interactions.length) {
    const empty = document.createElement("div");
    empty.className = "kb-empty";
    empty.textContent = query ? tr("kbEmptySearchInteractions") : tr("kbEmptyInteractions");
    el.kbListContainer.appendChild(empty);
    return;
  }

  for (const item of interactions.slice(0, 40)) {
    const card = document.createElement("article");
    card.className = "kb-card";

    const top = document.createElement("div");
    top.className = "kb-card-top";

    const who = document.createElement("span");
    who.className = "kb-author-title";
    who.textContent = `${item.authorDisplay} · ${item.angle}`;

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn-ghost btn-xs";
    copyBtn.textContent = tr("copyBtn");
    copyBtn.addEventListener("click", async () => {
      await navigator.clipboard.writeText(item.replyText);
      showToast(tr("toastReplyCopied"));
    });

    top.appendChild(who);
    top.appendChild(copyBtn);
    card.appendChild(top);

    if (item.postSnippet) {
      const postDiv = document.createElement("div");
      postDiv.className = "kb-post-item";
      postDiv.textContent = `"${item.postSnippet}"`;
      card.appendChild(postDiv);
    }

    const rep = document.createElement("p");
    rep.className = "kb-profile-text";
    rep.textContent = item.replyText;
    card.appendChild(rep);

    el.kbListContainer.appendChild(card);
  }
}

function startLoading({ btn, box, stepEl, timerEl, initialMsg, midMsg }) {
  btn.disabled = true;
  box.classList.remove("hidden");
  const startTs = performance.now();
  timerEl.textContent = "0.0s";
  stepEl.textContent = initialMsg;

  clearInterval(state.timerInterval);
  state.timerInterval = setInterval(() => {
    const secs = (performance.now() - startTs) / 1000;
    timerEl.textContent = `${secs.toFixed(1)}s`;
    if (secs > 10) stepEl.textContent = tr("loadingApiWait");
    else if (secs > 3) stepEl.textContent = midMsg;
  }, 100);
}

function stopLoading({ btn, box }) {
  clearInterval(state.timerInterval);
  state.timerInterval = null;
  btn.disabled = false;
  box.classList.add("hidden");
}

async function ensureCredentialsOrPrompt() {
  if (!el.settingsPanel.classList.contains("hidden")) {
    state.providerConfig = readDraftSettingsFromForm();
    await chrome.storage.local.set({ providerConfig: state.providerConfig });
    updateTopbarModelPill();
  }

  if (!hasValidCredentials(state.providerConfig)) {
    el.settingsPanel.classList.remove("hidden");
    showAlert(tr("alertSetupKeyTitle"), tr("alertSetupKeyMsg"), { type: "info" });
    el.apiKeyInput.focus();
    return false;
  }
  return true;
}

async function saveUiPrefs() {
  await chrome.storage.local.set({
    uiPrefs: {
      uiLanguage: state.uiLanguage,
      activeTab: state.activeTab,
      niche: state.niche,
      language: state.language,
      length: state.length,
      allowEmoji: state.allowEmoji,
      autoCapture: state.autoCapture,
      auditLanguage: state.auditLanguage
    }
  });
}

async function handleCapture({ silent = false, forceFreshPost = false } = {}) {
  try {
    const res = await chrome.runtime.sendMessage({
      type: "CAPTURE_ACTIVE_TAB",
      forceFreshPost
    });
    if (!res?.ok) {
      if (!silent) showAlert(tr("alertCaptureFailTitle"), res?.error || "", { type: "info" });
      return false;
    }
    if (res.data?.text) {
      applyCapturedContext(res.data);
      hideAlert();
      if (!silent) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        showToast(tr("toastNewPostCaptured"));
      }
      return true;
    }
    if (!silent) {
      showAlert(tr("alertNoContentTitle"), tr("alertNoContentMsg"), { type: "info" });
    }
    return false;
  } catch (err) {
    if (!silent) showAlert(tr("alertCaptureFailTitle"), err.message, { type: "error" });
    return false;
  }
}

async function handlePullComposerDraft() {
  try {
    const res = await chrome.runtime.sendMessage({ type: "CAPTURE_COMPOSER_DRAFT" });
    if (!res?.ok) {
      showAlert(tr("alertPullFailTitle"), res?.error || "", { type: "info" });
      return;
    }

    const { draftText, replyingTo } = res.data || {};
    if (replyingTo) {
      state.auditReplyingTo = replyingTo;
      el.replyingToLabel.textContent = `${tr("replyingToPrefix")}: ${replyingTo}`;
      el.replyingToBanner.classList.remove("hidden");
    } else {
      state.auditReplyingTo = "";
      el.replyingToBanner.classList.add("hidden");
    }

    if (draftText) {
      el.auditDraftText.value = draftText;
      updateCharCounter(el.auditDraftText, el.draftCharCount);
      updateAutoLangBadge(el.auditAutoLangBtn, draftText);
      el.auditResultsSection.classList.add("hidden");
      hideAlert();
      showToast(tr("toastDraftPulled"));
    } else {
      showAlert(tr("alertEmptyComposerTitle"), tr("alertEmptyComposerMsg"), { type: "info" });
      el.auditDraftText.focus();
    }
  } catch (err) {
    showAlert(tr("alertPullFailTitle"), err.message, { type: "error" });
  }
}

async function handleGenerateReplies() {
  if (state.activeAbortController) return;

  if (!el.sourceText.value.trim()) {
    const ok = await handleCapture({ silent: true });
    if (!ok || !el.sourceText.value.trim()) {
      showAlert(tr("alertMissingPostTitle"), tr("alertMissingPostMsg"), { type: "info" });
      el.sourceText.focus();
      return;
    }
  }

  if (!(await ensureCredentialsOrPrompt())) return;

  hideAlert();
  const controller = new AbortController();
  state.activeAbortController = controller;

  const activeContext = {
    ...state.currentContext,
    text: el.sourceText.value.trim()
  };

  startLoading({
    btn: el.generateBtn,
    box: el.loadingBox,
    stepEl: el.loadingStepText,
    timerEl: el.loadingTimer,
    initialMsg: tr("loadingRepliesInit"),
    midMsg: tr("loadingRepliesMid")
  });

  try {
    const authorMemory = await getAuthorMemoryForPrompt(activeContext);

    const result = await generateRepliesDirect({
      context: activeContext,
      options: {
        niche: state.niche,
        language: state.language,
        length: state.length,
        allowEmoji: state.allowEmoji,
        customAngle: el.customAngle.value.trim(),
        uiLanguage: state.uiLanguage
      },
      authorMemory,
      providerConfig: state.providerConfig,
      externalSignal: controller.signal
    });

    renderRepliesResults(result);
    await upsertAuthorAndPost(activeContext, result);
    await refreshKbBadgeCounts();
    await refreshAuthorMemoryIndicator(activeContext);
  } catch (err) {
    const msg = err?.message || "Unexpected error.";
    showAlert(tr("alertGenErrorTitle"), msg, {
      type: "error",
      showSettingsBtn: /key|401|403|404|model|quota|429/i.test(msg)
    });
  } finally {
    state.activeAbortController = null;
    stopLoading({ btn: el.generateBtn, box: el.loadingBox });
  }
}

async function handleReloadSingleCard(btn) {
  const angle = btn.dataset.angle;
  const targetTa = document.getElementById(btn.dataset.target);
  const counterEl = document.getElementById(btn.dataset.counter);
  if (!angle || !targetTa) return;

  const postText = el.sourceText.value.trim();
  if (!postText) {
    showToast(tr("toastNoActivePost"));
    return;
  }

  if (!(await ensureCredentialsOrPrompt())) return;

  if (!state.discardedByAngle[angle]) {
    state.discardedByAngle[angle] = [];
  }
  const currentVal = targetTa.value.trim();
  if (currentVal && !state.discardedByAngle[angle].includes(currentVal)) {
    state.discardedByAngle[angle].push(currentVal);
  }

  const labelSpan = btn.querySelector("span");
  btn.disabled = true;
  btn.classList.add("loading");
  if (labelSpan) labelSpan.textContent = "...";
  targetTa.classList.add("reloading");

  const activeContext = {
    ...state.currentContext,
    text: postText
  };

  try {
    const authorMemory = await getAuthorMemoryForPrompt(activeContext);
    const freshReply = await regenerateSingleReplyDirect({
      context: activeContext,
      angle,
      previousAttempts: state.discardedByAngle[angle],
      options: {
        niche: state.niche,
        language: state.language,
        length: state.length,
        allowEmoji: state.allowEmoji,
        customAngle: el.customAngle.value.trim()
      },
      authorMemory,
      providerConfig: state.providerConfig
    });

    targetTa.value = freshReply;
    state.discardedByAngle[angle].push(freshReply);
    updateCharCounter(targetTa, counterEl);
    autoResizeEditor(targetTa);
    showToast(tr("toastOptionRefreshed"));
  } catch (err) {
    showAlert(tr("alertRefreshErrorTitle"), err.message, { type: "error" });
  } finally {
    btn.disabled = false;
    btn.classList.remove("loading");
    if (labelSpan) labelSpan.textContent = tr("retryBtn");
    targetTa.classList.remove("reloading");
  }
}

async function handleRunAudit() {
  if (state.activeAbortController) return;

  const draftText = el.auditDraftText.value.trim();
  if (!draftText) {
    showAlert(tr("alertEmptyDraftTitle"), tr("alertEmptyDraftMsg"), { type: "info" });
    el.auditDraftText.focus();
    return;
  }

  if (!(await ensureCredentialsOrPrompt())) return;

  hideAlert();
  const controller = new AbortController();
  state.activeAbortController = controller;

  startLoading({
    btn: el.runAuditBtn,
    box: el.auditLoadingBox,
    stepEl: el.auditLoadingText,
    timerEl: el.auditLoadingTimer,
    initialMsg: tr("loadingAuditInit"),
    midMsg: tr("loadingAuditMid")
  });

  try {
    const result = await auditDraftDirect({
      draftText,
      replyingTo: state.auditReplyingTo,
      language: state.auditLanguage,
      uiLanguage: state.uiLanguage,
      providerConfig: state.providerConfig,
      externalSignal: controller.signal
    });

    renderAuditResults(result);
  } catch (err) {
    const msg = err?.message || "Unexpected error.";
    showAlert(tr("alertAuditErrorTitle"), msg, {
      type: "error",
      showSettingsBtn: /key|401|403|404|model|quota|429/i.test(msg)
    });
  } finally {
    state.activeAbortController = null;
    stopLoading({ btn: el.runAuditBtn, box: el.auditLoadingBox });
  }
}

// Navigation & Settings Events
el.tabRepliesBtn.addEventListener("click", () => switchActiveTab("replies"));
el.tabAuditBtn.addEventListener("click", () => switchActiveTab("audit"));
el.tabMemoryBtn.addEventListener("click", () => switchActiveTab("memory"));

el.uiLangGroup.addEventListener("click", (e) => {
  const btn = e.target.closest(".seg-btn");
  if (!btn) return;
  applyUiLanguage(btn.dataset.value);
  saveUiPrefs();
});

function toggleSettingsDrawer() {
  const willOpen = el.settingsPanel.classList.contains("hidden");
  if (willOpen) renderSettingsForm(state.providerConfig.provider);
  el.settingsPanel.classList.toggle("hidden");
}

el.toggleSettingsBtn.addEventListener("click", toggleSettingsDrawer);
el.modelPillBtn.addEventListener("click", toggleSettingsDrawer);
el.closeSettingsBtn.addEventListener("click", () => el.settingsPanel.classList.add("hidden"));
el.alertActionBtn.addEventListener("click", () => {
  renderSettingsForm(state.providerConfig.provider);
  el.settingsPanel.classList.remove("hidden");
});

el.providerSelect.addEventListener("change", () => {
  const prevKeyField = getProviderKeyField(formDisplayedProvider);
  if (prevKeyField) state.providerConfig[prevKeyField] = el.apiKeyInput.value.trim();
  const prevModelField = getProviderModelField(formDisplayedProvider);
  if (prevModelField && el.modelSelect.value) state.providerConfig[prevModelField] = el.modelSelect.value;

  const newProvider = el.providerSelect.value;
  renderSettingsForm(newProvider);

  if (newProvider === "ollama" && !state.customCatalogs.ollama) {
    fetchLiveModelCatalog("ollama", state.providerConfig)
      .then((items) => {
        state.customCatalogs.ollama = items;
        chrome.storage.local.set({ customCatalogs: state.customCatalogs });
        if (el.providerSelect.value === "ollama") renderSettingsForm("ollama");
      })
      .catch(() => {});
  }
});

el.toggleKeyVisBtn.addEventListener("click", () => {
  const isPass = el.apiKeyInput.type === "password";
  el.apiKeyInput.type = isPass ? "text" : "password";
  el.toggleKeyVisBtn.textContent = isPass ? tr("hideKey") : tr("showKey");
});

el.refreshCatalogBtn.addEventListener("click", async () => {
  const draft = readDraftSettingsFromForm();
  const p = draft.provider;
  el.refreshCatalogBtn.disabled = true;
  el.refreshCatalogBtn.textContent = tr("syncingBtn");

  try {
    const liveModels = await fetchLiveModelCatalog(p, draft);
    state.customCatalogs[p] = liveModels;
    state.providerConfig = draft;
    await chrome.storage.local.set({
      customCatalogs: state.customCatalogs,
      providerConfig: state.providerConfig
    });
    renderSettingsForm(p);
    showToast(tr("toastCatalogSynced", liveModels.length));
  } catch (err) {
    showAlert(tr("alertSyncErrorTitle"), err.message, { type: "error" });
  } finally {
    el.refreshCatalogBtn.disabled = false;
    el.refreshCatalogBtn.textContent = tr("syncApiBtn");
  }
});

el.saveSettingsBtn.addEventListener("click", async () => {
  state.providerConfig = readDraftSettingsFromForm();
  await chrome.storage.local.set({ providerConfig: state.providerConfig });
  updateTopbarModelPill();
  el.settingsPanel.classList.add("hidden");
  hideAlert();
  showToast(tr("toastSettingsSaved"));
});

// Inline Author Note
el.editAuthorNoteBtn.addEventListener("click", () => {
  el.inlineAuthorNoteBox.classList.toggle("hidden");
  if (!el.inlineAuthorNoteBox.classList.contains("hidden")) {
    el.inlineAuthorNoteInput.focus();
  }
});

el.saveInlineNoteBtn.addEventListener("click", async () => {
  const key = getAuthorKeyFromContext(state.currentContext);
  if (!key) return;
  await upsertAuthorAndPost(state.currentContext, {});
  await updateAuthorCustomNote(key, el.inlineAuthorNoteInput.value);
  el.inlineAuthorNoteBox.classList.add("hidden");
  await refreshKbBadgeCounts();
  await refreshAuthorMemoryIndicator(state.currentContext);
  showToast(tr("toastNoteSaved"));
});

// Replies Mode Events
el.toggleExtraOptsBtn?.addEventListener("click", () => {
  const isHidden = el.extraOptsDrawer.classList.toggle("hidden");
  el.toggleExtraOptsBtn.classList.toggle("open", !isHidden);
});

el.captureBtn.addEventListener("click", () => handleCapture({ silent: false, forceFreshPost: true }));
el.bottomNewPostBtn.addEventListener("click", () => handleCapture({ silent: false, forceFreshPost: true }));

el.clearBtn.addEventListener("click", () => {
  el.sourceText.value = "";
  updateAutoLangBadge(el.autoLangBtn, "");
  el.resultsSection.classList.add("hidden");
  state.currentContext = { mode: "manual", text: "", isTwitter: false };
  state.lastRepliesResult = null;
  state.discardedByAngle = { polemico: [], ironico: [], opinion: [] };
  el.captureIndicator.classList.remove("active");
  el.sourceBadge.textContent = tr("sourceManual");
  el.authorMetaBar.classList.add("hidden");
  el.sourceText.focus();
});

el.sourceText.addEventListener("input", () => {
  updateAutoLangBadge(el.autoLangBtn, el.sourceText.value);
  refreshSourceBadgeLabel();
});

el.autoCaptureToggle.addEventListener("change", () => {
  state.autoCapture = el.autoCaptureToggle.checked;
  saveUiPrefs();
});

el.allowEmojiToggle.addEventListener("change", () => {
  state.allowEmoji = el.allowEmojiToggle.checked;
  saveUiPrefs();
});

el.nicheGroup.addEventListener("click", (e) => {
  const btn = e.target.closest(".seg-btn");
  if (!btn) return;
  state.niche = btn.dataset.value;
  setSegmentedActive(el.nicheGroup, state.niche);
  saveUiPrefs();
});

el.languageGroup.addEventListener("click", (e) => {
  const btn = e.target.closest(".seg-btn");
  if (!btn) return;
  state.language = btn.dataset.value;
  setSegmentedActive(el.languageGroup, state.language);
  saveUiPrefs();
});

el.lengthGroup.addEventListener("click", (e) => {
  const btn = e.target.closest(".seg-btn");
  if (!btn) return;
  state.length = btn.dataset.value;
  setSegmentedActive(el.lengthGroup, state.length);
  saveUiPrefs();
});

el.generateBtn.addEventListener("click", handleGenerateReplies);

document.querySelectorAll(".reload-single-btn").forEach((btn) => {
  btn.addEventListener("click", () => handleReloadSingleCard(btn));
});

// Audit Mode Events
el.pullDraftBtn.addEventListener("click", handlePullComposerDraft);

el.clearAuditBtn.addEventListener("click", () => {
  el.auditDraftText.value = "";
  state.auditReplyingTo = "";
  state.lastAuditResult = null;
  el.replyingToBanner.classList.add("hidden");
  el.auditResultsSection.classList.add("hidden");
  updateCharCounter(el.auditDraftText, el.draftCharCount);
  updateAutoLangBadge(el.auditAutoLangBtn, "");
  el.auditDraftText.focus();
});

el.detachContextBtn.addEventListener("click", () => {
  state.auditReplyingTo = "";
  el.replyingToBanner.classList.add("hidden");
});

el.auditDraftText.addEventListener("input", () => {
  updateCharCounter(el.auditDraftText, el.draftCharCount);
  updateAutoLangBadge(el.auditAutoLangBtn, el.auditDraftText.value);
});

el.auditLangGroup.addEventListener("click", (e) => {
  const btn = e.target.closest(".seg-btn");
  if (!btn) return;
  state.auditLanguage = btn.dataset.value;
  setSegmentedActive(el.auditLangGroup, state.auditLanguage);
  saveUiPrefs();
});

el.runAuditBtn.addEventListener("click", handleRunAudit);

// Memory Mode Events
el.kbSearchInput.addEventListener("input", () => renderKnowledgeBaseView());

el.kbViewGroup.addEventListener("click", (e) => {
  const btn = e.target.closest(".seg-btn");
  if (!btn) return;
  state.kbSubView = btn.dataset.value;
  setSegmentedActive(el.kbViewGroup, state.kbSubView);
  renderKnowledgeBaseView();
});

el.exportKbBtn.addEventListener("click", async () => {
  const kb = await loadKB();
  const blob = new Blob([JSON.stringify(kb, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `fast-response-memory-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast(tr("toastKbExported"));
});

el.clearKbBtn.addEventListener("click", async () => {
  if (!confirm(tr("confirmWipeKb"))) return;
  await clearEntireKB();
  await renderKnowledgeBaseView();
  await refreshAuthorMemoryIndicator(state.currentContext);
  showToast(tr("toastKbCleared"));
});

// Cancel Active Request
const cancelActiveRequest = () => {
  if (state.activeAbortController) state.activeAbortController.abort();
};
el.cancelBtn.addEventListener("click", cancelActiveRequest);
el.cancelAuditBtn.addEventListener("click", cancelActiveRequest);

document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
    e.preventDefault();
    if (state.activeTab === "audit") handleRunAudit();
    else if (state.activeTab === "replies") handleGenerateReplies();
  }
});

[
  [el.textPolemico, el.countPolemico],
  [el.textIronico, el.countIronico],
  [el.textConversacional, el.countConversacional],
  [el.textFaithful, el.countFaithful],
  [el.textClearer, el.countClearer]
].forEach(([ta, counter]) => {
  ta.addEventListener("input", () => {
    updateCharCounter(ta, counter);
    autoResizeEditor(ta);
  });
});

// Copy & Insert in X
document.querySelectorAll(".copy-btn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const targetEl = document.getElementById(btn.dataset.target);
    const text = targetEl?.value?.trim();
    if (!text) return;

    await navigator.clipboard.writeText(text);

    const angle = btn.dataset.angle || "custom";
    const ctxForLog =
      angle === "audit"
        ? { text: state.auditReplyingTo || el.auditDraftText.value, author: "Audited Draft" }
        : { ...state.currentContext, text: el.sourceText.value };

    await recordUserInteraction({
      ctx: ctxForLog,
      replyText: text,
      angle,
      action: "copy"
    });
    refreshKbBadgeCounts();

    const span = btn.querySelector("span");
    span.textContent = tr("copiedBtn");
    btn.classList.add("copied");
    setTimeout(() => {
      span.textContent = tr("copyBtn");
      btn.classList.remove("copied");
    }, 1400);
  });
});

document.querySelectorAll(".insert-btn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const targetEl = document.getElementById(btn.dataset.target);
    const text = targetEl?.value?.trim();
    if (!text) return;

    const res = await chrome.runtime.sendMessage({
      type: "INSERT_REPLY",
      text
    });

    const angle = btn.dataset.angle || "custom";
    const ctxForLog =
      angle === "audit"
        ? { text: state.auditReplyingTo || el.auditDraftText.value, author: "Audited Draft" }
        : { ...state.currentContext, text: el.sourceText.value };

    await recordUserInteraction({
      ctx: ctxForLog,
      replyText: text,
      angle,
      action: res?.inserted ? "insert" : "copy"
    });
    refreshKbBadgeCounts();

    if (res?.inserted) {
      showToast(tr("toastAppliedInX"));
    } else {
      await navigator.clipboard.writeText(text);
      showToast(tr("toastCopiedSaved"));
    }
  });
});

// Live Selection & Context Menu Push
chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === "SELECTION_PUSH" && msg.payload?.text) {
    if (msg.payload.autoGenerate) {
      switchActiveTab("replies");
      applyCapturedContext(msg.payload);
      chrome.storage.local.remove("pendingSelection").catch(() => {});
      if (hasValidCredentials(state.providerConfig)) {
        handleGenerateReplies();
      }
      return;
    }

    if (state.autoCapture && state.activeTab === "replies") {
      applyCapturedContext(msg.payload);
    }
  }
});

// Initialization
async function init() {
  const stored = await chrome.storage.local.get([
    "providerConfig",
    "customCatalogs",
    "uiPrefs",
    "pendingSelection",
    "latestLiveSelection"
  ]);

  if (stored.customCatalogs) state.customCatalogs = stored.customCatalogs;
  if (stored.providerConfig) {
    state.providerConfig = { ...state.providerConfig, ...stored.providerConfig };
  }

  if (stored.uiPrefs) {
    state.uiLanguage = ["en", "es"].includes(stored.uiPrefs.uiLanguage)
      ? stored.uiPrefs.uiLanguage
      : detectDefaultUiLanguage();
    state.activeTab = ["replies", "audit", "memory"].includes(stored.uiPrefs.activeTab)
      ? stored.uiPrefs.activeTab
      : "replies";
    state.niche = stored.uiPrefs.niche || "tech";
    state.language = stored.uiPrefs.language || "auto";
    state.length = stored.uiPrefs.length || "medium";
    state.allowEmoji = Boolean(stored.uiPrefs.allowEmoji);
    state.autoCapture = stored.uiPrefs.autoCapture !== false;
    state.auditLanguage = stored.uiPrefs.auditLanguage || "auto";
  }

  applyUiLanguage(state.uiLanguage);
  updateTopbarModelPill();
  await refreshKbBadgeCounts();

  setSegmentedActive(el.nicheGroup, state.niche);
  setSegmentedActive(el.languageGroup, state.language);
  setSegmentedActive(el.lengthGroup, state.length);
  setSegmentedActive(el.auditLangGroup, state.auditLanguage);
  el.allowEmojiToggle.checked = state.allowEmoji;
  el.autoCaptureToggle.checked = state.autoCapture;

  switchActiveTab(state.activeTab);

  if (!hasValidCredentials(state.providerConfig)) {
    el.settingsPanel.classList.remove("hidden");
  }

  if (
    stored.pendingSelection?.text &&
    Date.now() - (stored.pendingSelection.timestamp || 0) < 30000
  ) {
    switchActiveTab("replies");
    applyCapturedContext(stored.pendingSelection);
    await chrome.storage.local.remove("pendingSelection");
    if (hasValidCredentials(state.providerConfig)) {
      handleGenerateReplies();
    }
    return;
  }

  const captured = await handleCapture({ silent: true });
  if (!captured && stored.latestLiveSelection?.text) {
    if (Date.now() - (stored.latestLiveSelection.timestamp || 0) < 5 * 60 * 1000) {
      applyCapturedContext(stored.latestLiveSelection);
    }
  }
}

init();
