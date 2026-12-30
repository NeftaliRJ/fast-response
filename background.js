// background.js — Service Worker (Manifest V3): Coordinación de pestañas, menú contextual enriquecido y apertura de Side Panel

const MENU_ID = "fast-response-analyze-selection";

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((err) => console.warn("SidePanel behavior warning:", err));

  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ID,
      title: "Analyze with Fast Response",
      contexts: ["selection"]
    });
  });
});

chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch(() => {});

async function extractRichContextFromTab(tabId, allowFallback = true, forceFreshPost = false) {
  try {
    const res = await chrome.tabs.sendMessage(tabId, {
      type: "EXTRACT_CONTEXT",
      allowFallback,
      forceFreshPost
    });
    if (res?.ok && res.data) return res.data;
  } catch {
    // Si la pestaña ya estaba abierta antes de cargar/recargar la extensión, inyectamos content.js
  }

  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["content.js"]
  });

  const retry = await chrome.tabs.sendMessage(tabId, {
    type: "EXTRACT_CONTEXT",
    allowFallback,
    forceFreshPost
  });

  if (retry?.ok && retry.data) return retry.data;
  return null;
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID || !info.selectionText) return;

  // Abrir el Side Panel de inmediato dentro del gesto del usuario
  if (tab?.windowId) {
    chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
  }

  let richPayload = null;
  if (tab?.id && tab.url && !tab.url.startsWith("chrome://")) {
    try {
      richPayload = await extractRichContextFromTab(tab.id, false);
    } catch {
      richPayload = null;
    }
  }

  const isTwitter = Boolean(
    tab?.url && (tab.url.includes("://x.com") || tab.url.includes("://twitter.com"))
  );

  const payload = {
    ...(richPayload || {
      mode: "selection",
      text: info.selectionText.trim(),
      author: "",
      authorName: "",
      authorHandle: "",
      pageTitle: tab?.title || "",
      url: tab?.url || "",
      isTwitter
    }),
    timestamp: Date.now(),
    autoGenerate: true
  };

  await chrome.storage.local.set({
    pendingSelection: payload,
    latestLiveSelection: payload
  });

  chrome.runtime.sendMessage({
    type: "SELECTION_PUSH",
    payload
  }).catch(() => {});
});

async function captureFromActiveTab(forceFreshPost = false) {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.id) {
    throw new Error("No se encontró una pestaña activa.");
  }

  if (
    !tab.url ||
    tab.url.startsWith("chrome://") ||
    tab.url.startsWith("chrome-extension://") ||
    tab.url.startsWith("edge://")
  ) {
    throw new Error("Abre X/Twitter o cualquier página web para capturar contenido.");
  }

  const data = await extractRichContextFromTab(tab.id, true, forceFreshPost);
  if (data) return data;

  throw new Error("No se encontró texto seleccionado ni un post visible en la pestaña actual.");
}

async function insertReplyIntoActiveTab(text) {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.id) return { inserted: false, reason: "no_tab" };

  try {
    return await chrome.tabs.sendMessage(tab.id, {
      type: "INSERT_INTO_COMPOSER",
      text
    });
  } catch {
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"]
      });
      return await chrome.tabs.sendMessage(tab.id, {
        type: "INSERT_INTO_COMPOSER",
        text
      });
    } catch {
      return { inserted: false, reason: "cannot_inject" };
    }
  }
}

async function extractDraftFromActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.id || !tab.url || tab.url.startsWith("chrome://")) {
    throw new Error("Abre X/Twitter para traer tu borrador desde la caja de texto.");
  }

  try {
    const res = await chrome.tabs.sendMessage(tab.id, { type: "EXTRACT_COMPOSER_DRAFT" });
    if (res?.ok && res.data) return res.data;
  } catch {}

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["content.js"]
  });

  const retry = await chrome.tabs.sendMessage(tab.id, { type: "EXTRACT_COMPOSER_DRAFT" });
  if (retry?.ok && retry.data) return retry.data;

  throw new Error("No se encontró ningún borrador en la caja de texto activa.");
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === "LIVE_SELECTION" && msg.payload) {
    const enriched = { ...msg.payload, timestamp: Date.now() };
    chrome.storage.local.set({ latestLiveSelection: enriched }).catch(() => {});
    chrome.runtime.sendMessage({
      type: "SELECTION_PUSH",
      payload: enriched
    }).catch(() => {});
    sendResponse({ ok: true });
    return false;
  }

  if (msg?.type === "CAPTURE_ACTIVE_TAB") {
    captureFromActiveTab(Boolean(msg.forceFreshPost))
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (msg?.type === "INSERT_REPLY") {
    insertReplyIntoActiveTab(msg.text)
      .then((res) => sendResponse({ ok: true, ...res }))
      .catch((err) => sendResponse({ ok: false, inserted: false, error: err.message }));
    return true;
  }

  if (msg?.type === "CAPTURE_COMPOSER_DRAFT") {
    extractDraftFromActiveTab()
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }
});
