// content.js — Extracción profunda de contexto en X/Twitter e inserción nativa compatible con Draft.js (sin duplicados ni texto fantasma)

(() => {
  if (window.__fastResponseInjectedV4) return;
  window.__fastResponseInjectedV4 = true;

  let selectionTimer = null;
  let lastSentSignature = "";

  function isTwitterHost() {
    const h = window.location.hostname;
    return (
      h === "x.com" ||
      h.endsWith(".x.com") ||
      h === "twitter.com" ||
      h.endsWith(".twitter.com")
    );
  }

  function parseAuthorDetails(articleEl) {
    if (!articleEl) return { authorName: "", authorHandle: "", authorDisplay: "", isVerified: false };
    const userNameEl = articleEl.querySelector('[data-testid="User-Name"]');
    if (!userNameEl) return { authorName: "", authorHandle: "", authorDisplay: "", isVerified: false };

    const isVerified = Boolean(
      userNameEl.querySelector(
        '[data-testid="icon-verified"], svg[aria-label*="Verified"], svg[aria-label*="verificada"]'
      )
    );

    const lines = (userNameEl.innerText || "")
      .split("\n")
      .map((s) => s.trim())
      .filter((s) => s && s !== "·");

    let authorName = "";
    let authorHandle = "";

    for (const line of lines) {
      if (line.startsWith("@") && !authorHandle) {
        authorHandle = line.split(/\s+/)[0];
      } else if (!authorName && !/^\d+[smhd]$/i.test(line)) {
        authorName = line;
      }
    }

    if (!authorHandle) {
      const handleLink = Array.from(userNameEl.querySelectorAll('a[href^="/"]')).find((a) => {
        const href = a.getAttribute("href") || "";
        return /^\/[A-Za-z0-9_]{1,20}$/.test(href);
      });
      if (handleLink) {
        authorHandle = "@" + handleLink.getAttribute("href").slice(1);
      }
    }

    const authorDisplay = [authorName, authorHandle].filter(Boolean).join(" ");
    return { authorName, authorHandle, authorDisplay, isVerified };
  }

  function parseTweetTiming(articleEl) {
    if (!articleEl) return { tweetAgeText: "", tweetTimestampISO: "", ageMinutes: null };
    const timeEl = articleEl.querySelector("time[datetime]");
    if (!timeEl) return { tweetAgeText: "", tweetTimestampISO: "", ageMinutes: null };

    const iso = timeEl.getAttribute("datetime") || "";
    const ageText = (timeEl.innerText || "").trim();
    let ageMinutes = null;

    if (iso) {
      const diffMs = Date.now() - new Date(iso).getTime();
      if (!Number.isNaN(diffMs) && diffMs >= 0) {
        ageMinutes = Math.round(diffMs / 60000);
      }
    }

    return {
      tweetAgeText: ageText,
      tweetTimestampISO: iso,
      ageMinutes
    };
  }

  function parseTweetMetrics(articleEl) {
    if (!articleEl) return { summary: "", replies: "", reposts: "", likes: "", views: "" };

    const groupEl = articleEl.querySelector('div[role="group"]');
    const ariaSummary = groupEl?.getAttribute("aria-label") || "";

    const getCount = (selector) => {
      const el = articleEl.querySelector(selector);
      return el ? (el.innerText || "").trim() : "";
    };

    const replies = getCount('[data-testid="reply"]');
    const reposts = getCount('[data-testid="retweet"]');
    const likes = getCount('[data-testid="like"]');
    const views = getCount('a[href*="/analytics"]');

    const parts = [];
    if (replies) parts.push(`${replies} respuestas`);
    if (reposts) parts.push(`${reposts} reposts`);
    if (likes) parts.push(`${likes} likes`);
    if (views) parts.push(`${views} vistas`);

    return {
      summary: ariaSummary || parts.join(", "),
      replies,
      reposts,
      likes,
      views
    };
  }

  function parseMediaAndQuote(articleEl) {
    if (!articleEl) return { mainText: "", quotedTweet: "", mediaNotes: [], mentions: [] };

    const allTweetTexts = Array.from(articleEl.querySelectorAll('[data-testid="tweetText"]'));
    const mainTextEl = allTweetTexts[0] || null;
    const quotedTextEl = allTweetTexts.length > 1 ? allTweetTexts[1] : null;

    const mainText = mainTextEl ? mainTextEl.innerText.trim() : "";
    let quotedTweet = "";

    if (quotedTextEl) {
      const quoteContainer = quotedTextEl.closest('[role="link"]') || quotedTextEl.parentElement;
      const quoteUser =
        quoteContainer
          ?.querySelector('[data-testid="User-Name"]')
          ?.innerText?.replace(/\n+/g, " ")
          ?.trim() || "";
      quotedTweet = quoteUser
        ? `${quoteUser}: "${quotedTextEl.innerText.trim()}"`
        : quotedTextEl.innerText.trim();
    }

    const mediaNotes = [];
    const photos = articleEl.querySelectorAll('[data-testid="tweetPhoto"] img');
    if (photos.length > 0) {
      const alts = Array.from(photos)
        .map((img) => img.getAttribute("alt"))
        .filter((a) => a && a !== "Image" && a !== "Imagen");
      mediaNotes.push(
        alts.length
          ? `${photos.length} imagen(es) (alt: ${alts.join("; ").slice(0, 140)})`
          : `${photos.length} imagen(es) adjunta(s)`
      );
    }
    if (articleEl.querySelector('[data-testid="videoPlayer"]')) {
      mediaNotes.push("Contiene video");
    }
    const cardWrapper = articleEl.querySelector('[data-testid="card.wrapper"]');
    if (cardWrapper) {
      const cardText = (cardWrapper.innerText || "").replace(/\n+/g, " · ").trim().slice(0, 160);
      if (cardText) mediaNotes.push(`Tarjeta/Link: ${cardText}`);
    }

    const mentionsSet = new Set();
    const mentionMatches = mainText.match(/@[A-Za-z0-9_]{1,20}/g) || [];
    mentionMatches.forEach((m) => mentionsSet.add(m));

    return {
      mainText,
      quotedTweet,
      mediaNotes,
      mentions: Array.from(mentionsSet)
    };
  }

  function extractThreadSurroundings(targetArticle) {
    const articles = Array.from(document.querySelectorAll('article[data-testid="tweet"]'));
    const idx = articles.indexOf(targetArticle);
    let parentTweet = "";
    const repliesContext = [];

    if (idx > 0 && window.location.pathname.includes("/status/")) {
      const prev = articles[idx - 1];
      const prevAuthor = parseAuthorDetails(prev).authorDisplay;
      const prevText = prev.querySelector('[data-testid="tweetText"]')?.innerText?.trim() || "";
      if (prevText) {
        parentTweet = prevAuthor
          ? `${prevAuthor}: "${prevText.slice(0, 260)}"`
          : prevText.slice(0, 260);
      }
    }

    if (window.location.pathname.includes("/status/") && articles.length > 1) {
      const startIdx = idx >= 0 ? idx + 1 : 1;
      for (let i = startIdx; i < articles.length && repliesContext.length < 3; i++) {
        const art = articles[i];
        const repText = art.querySelector('[data-testid="tweetText"]')?.innerText?.trim();
        if (repText) {
          const repAuthor = parseAuthorDetails(art).authorHandle || "usuario";
          repliesContext.push(`${repAuthor}: "${repText.slice(0, 200)}"`);
        }
      }
    }

    const visibleBio =
      document
        .querySelector('[data-testid="HoverCard"] [data-testid="UserDescription"]')
        ?.innerText?.trim() ||
      (!window.location.pathname.includes("/status/")
        ? document.querySelector('[data-testid="UserDescription"]')?.innerText?.trim()
        : "") ||
      "";

    return { parentTweet, repliesContext, visibleBio };
  }

  function buildRichTwitterPayload(articleEl, { selectedFragment = "", mode = "tweet" } = {}) {
    const authorInfo = parseAuthorDetails(articleEl);
    const timing = parseTweetTiming(articleEl);
    const metrics = parseTweetMetrics(articleEl);
    const contentInfo = parseMediaAndQuote(articleEl);
    const threadInfo = extractThreadSurroundings(articleEl);

    let finalText = contentInfo.mainText || selectedFragment;
    let isPartialSelection = false;

    if (selectedFragment && contentInfo.mainText) {
      const normSel = selectedFragment.replace(/\s+/g, " ").trim();
      const normMain = contentInfo.mainText.replace(/\s+/g, " ").trim();
      if (normMain.includes(normSel) && normSel.length < normMain.length * 0.85) {
        finalText = selectedFragment.trim();
        isPartialSelection = true;
      } else {
        finalText = contentInfo.mainText;
      }
    }

    return {
      mode,
      text: finalText,
      author: authorInfo.authorDisplay,
      authorName: authorInfo.authorName,
      authorHandle: authorInfo.authorHandle,
      isVerified: authorInfo.isVerified,
      authorBio: threadInfo.visibleBio,
      tweetAgeText: timing.tweetAgeText,
      tweetTimestampISO: timing.tweetTimestampISO,
      ageMinutes: timing.ageMinutes,
      metrics,
      mentions: contentInfo.mentions,
      quotedTweet: contentInfo.quotedTweet,
      mediaNotes: contentInfo.mediaNotes,
      parentTweet: threadInfo.parentTweet,
      fullTweetText: isPartialSelection ? contentInfo.mainText : "",
      repliesContext: threadInfo.repliesContext,
      pageTitle: document.title,
      url: window.location.href,
      hostname: window.location.hostname,
      isTwitter: true
    };
  }

  function getSelectionElement(selection) {
    if (!selection || !selection.anchorNode) return null;
    return selection.anchorNode.nodeType === Node.ELEMENT_NODE
      ? selection.anchorNode
      : selection.anchorNode.parentElement;
  }

  function isSelectionVisibleInViewport(selection) {
    if (!selection || selection.rangeCount === 0) return false;
    try {
      const rect = selection.getRangeAt(0).getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return false;
      return rect.bottom > 40 && rect.top < window.innerHeight - 20;
    } catch {
      return true;
    }
  }

  function findTweetArticleFromSelection(selection) {
    const anchorEl = getSelectionElement(selection);
    if (anchorEl?.closest) {
      const found = anchorEl.closest('article[data-testid="tweet"]');
      if (found) return found;
    }
    if (selection?.focusNode) {
      const focusEl =
        selection.focusNode.nodeType === Node.ELEMENT_NODE
          ? selection.focusNode
          : selection.focusNode.parentElement;
      if (focusEl?.closest) {
        const found = focusEl.closest('article[data-testid="tweet"]');
        if (found) return found;
      }
    }
    return null;
  }

  function isInsideEditableComposer(el) {
    if (!el || !el.closest) return false;
    return Boolean(
      el.closest('input, textarea, [contenteditable="true"], [data-testid^="tweetTextarea"]')
    );
  }

  function extractVisibleTwitterPost() {
    const articles = Array.from(document.querySelectorAll('article[data-testid="tweet"]'));
    if (!articles.length) return null;

    const currentPath = window.location.pathname;
    let targetArticle = null;

    if (currentPath.includes("/status/")) {
      targetArticle = articles.find((art) => {
        const statusLink = art.querySelector(`a[href*="${currentPath}"]`);
        if (!statusLink) return false;
        const rect = art.getBoundingClientRect();
        return rect.bottom > 40 && rect.top < window.innerHeight;
      });
    }

    if (!targetArticle) {
      targetArticle =
        articles.find((art) => {
          const rect = art.getBoundingClientRect();
          const hasText = art.querySelector('[data-testid="tweetText"]');
          return hasText && rect.bottom > 90 && rect.top < window.innerHeight * 0.72;
        }) || articles[0];
    }

    return buildRichTwitterPayload(targetArticle, { mode: "tweet" });
  }

  function extractGenericPageFallback() {
    const root =
      document.querySelector("article") ||
      document.querySelector("main") ||
      document.body;

    const h1 = document.querySelector("h1")?.innerText?.trim() || "";
    const metaAuthor =
      document.querySelector('meta[name="author"]')?.getAttribute("content") || "";
    const paragraphs = Array.from(root.querySelectorAll("p"))
      .map((p) => p.innerText.trim())
      .filter((t) => t.length > 40)
      .slice(0, 4);

    const combined = [h1, ...paragraphs].filter(Boolean).join("\n\n").slice(0, 1400).trim();

    return {
      mode: "page",
      text: combined || document.title || "",
      author: metaAuthor,
      authorName: metaAuthor,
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
      pageTitle: document.title,
      url: window.location.href,
      hostname: window.location.hostname,
      isTwitter: false
    };
  }

  function extractContext({ allowFallback = false, forceFreshPost = false } = {}) {
    const selection = window.getSelection();
    if (forceFreshPost && selection && !isSelectionVisibleInViewport(selection)) {
      // Si el usuario pulsó "Nuevo post" tras hacer scroll y la selección vieja quedó arriba fuera de pantalla, limpiarla
      try {
        selection.removeAllRanges();
      } catch {}
    }

    const selectedText = selection ? selection.toString().trim() : "";
    const anchorEl = getSelectionElement(selection);
    const onTwitter = isTwitterHost();

    if (selectedText.length >= 3 && !isInsideEditableComposer(anchorEl)) {
      if (onTwitter) {
        const tweetArticle = findTweetArticleFromSelection(selection);
        if (tweetArticle) {
          const payload = buildRichTwitterPayload(tweetArticle, {
            selectedFragment: selectedText,
            mode: "selection"
          });
          payload.fromComposer = false;
          return payload;
        }
      }

      return {
        mode: "selection",
        text: selectedText,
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
        pageTitle: document.title,
        url: window.location.href,
        hostname: window.location.hostname,
        isTwitter: onTwitter,
        fromComposer: false
      };
    }

    if (!allowFallback) return null;

    if (onTwitter) {
      const tweetData = extractVisibleTwitterPost();
      if (tweetData && tweetData.text) return tweetData;
    }

    return extractGenericPageFallback();
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function findActiveXEditor() {
    // 1. Priorizar editor dentro de un modal abierto (ej. cuando pulsas Responder a un tweet)
    const modalEditor =
      document.querySelector('div[role="dialog"] [data-testid="tweetTextarea_0"][contenteditable="true"]') ||
      document.querySelector('div[role="dialog"] [data-testid="tweetTextarea_0"] [contenteditable="true"]') ||
      document.querySelector('div[role="dialog"] .public-DraftEditor-content[contenteditable="true"]');
    if (modalEditor) return modalEditor;

    // 2. Editor inline visible en el hilo (/status/) o feed
    const editors = Array.from(
      document.querySelectorAll(
        '[data-testid="tweetTextarea_0"][contenteditable="true"], [data-testid="tweetTextarea_0"] [contenteditable="true"], .public-DraftEditor-content[contenteditable="true"]'
      )
    );

    const visible = editors.find((ed) => {
      const r = ed.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
    });

    return visible || editors[0] || null;
  }

  function extractComposerDraft() {
    const editor = findActiveXEditor();
    let draftText = "";
    let replyingTo = "";

    if (editor) {
      const blocks = Array.from(editor.querySelectorAll('[data-block="true"]'));
      if (blocks.length > 0) {
        draftText = blocks
          .map((b) => (b.innerText || "").replace(/\u200B/g, "").replace(/\n$/g, ""))
          .join("\n")
          .trim();
      } else {
        const contentsEl = editor.querySelector('[data-contents="true"]') || editor;
        draftText = (contentsEl.innerText || "").replace(/\u200B/g, "").trim();
      }

      // Detectar si está respondiendo a un tweet específico (en modal o hilo /status/)
      const dialog = editor.closest('div[role="dialog"]');
      if (dialog) {
        const targetArt = dialog.querySelector('article[data-testid="tweet"]');
        const targetTxt =
          targetArt?.querySelector('[data-testid="tweetText"]')?.innerText?.trim() ||
          dialog.querySelector('[data-testid="tweetText"]')?.innerText?.trim() ||
          "";
        if (targetTxt) {
          const author = targetArt ? parseAuthorDetails(targetArt).authorDisplay : "";
          replyingTo = author ? `${author}: "${targetTxt.slice(0, 280)}"` : targetTxt.slice(0, 280);
        }
      } else if (isTwitterHost() && window.location.pathname.includes("/status/")) {
        const mainPost = extractVisibleTwitterPost();
        if (mainPost?.text) {
          replyingTo = mainPost.author
            ? `${mainPost.author}: "${mainPost.text.slice(0, 280)}"`
            : mainPost.text.slice(0, 280);
        }
      }
    }

    // Fallback: cualquier textarea/input enfocado o texto seleccionado
    if (!draftText) {
      const active = document.activeElement;
      if (active && (active.tagName === "TEXTAREA" || active.tagName === "INPUT")) {
        draftText = (active.value || "").trim();
      }
    }

    if (!draftText) {
      const sel = window.getSelection()?.toString()?.trim() || "";
      if (sel) draftText = sel;
    }

    return {
      draftText,
      replyingTo,
      hasEditor: Boolean(editor)
    };
  }

  function cleanupOrphanNodesInDraftEditor(editor) {
    // Si una versión previa dejó nodos de texto huérfanos fuera de div[data-contents="true"], limpiarlos sin tocar React
    const dataContents = editor.querySelector('[data-contents="true"]');
    if (!dataContents) return;
    Array.from(editor.childNodes).forEach((node) => {
      if (node !== dataContents && !node.contains(dataContents)) {
        if (node.nodeType === Node.TEXT_NODE) {
          node.remove();
        }
      }
    });
  }

  /**
   * Inserta texto en el editor Draft.js de X usando un evento sintético de Paste (DataTransfer).
   * Draft.js intercepta `onPaste`, llama a `preventDefault()` y actualiza su propio EditorState en React:
   * - NO muta nodos crudos del DOM fuera de React (cero texto fantasma al borrar y cero duplicados).
   * - Oculta automáticamente el placeholder "Post your reply / Publica tu respuesta".
   * - Activa el botón azul de Responder.
   */
  async function insertTextIntoXComposer(text) {
    const editor = findActiveXEditor();
    if (!editor) {
      return { inserted: false, reason: "no_editor" };
    }

    cleanupOrphanNodesInDraftEditor(editor);

    // Hacer clic/foco en el contenedor editable para que X expanda la caja de respuesta si estaba colapsada
    editor.focus();
    await sleep(35);

    // Comprobar si Draft.js ya tiene texto escrito para seleccionarlo y reemplazarlo limpiamente
    const contentsEl = editor.querySelector('[data-contents="true"]') || editor;
    const existingText = (contentsEl.innerText || "").replace(/\u200B|\n/g, "").trim();

    if (existingText.length > 0) {
      document.execCommand("selectAll", false, null);
      await sleep(35);
    } else {
      // Posicionar cursor dentro de la hoja interna de Draft.js (NUNCA en la raíz de `editor`)
      const leaf =
        editor.querySelector('[data-text="true"]') ||
        editor.querySelector('[data-offset-key]') ||
        contentsEl;
      try {
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(leaf);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      } catch {}
      await sleep(20);
    }

    // Disparar ClipboardEvent("paste") que Draft.js procesa nativamente vía React EditorState
    const dt = new DataTransfer();
    dt.setData("text/plain", text);
    const pasteEvent = new ClipboardEvent("paste", {
      bubbles: true,
      cancelable: true,
      clipboardData: dt
    });

    editor.dispatchEvent(pasteEvent);
    await sleep(30);

    // Si Draft.js procesó el evento, llamó a preventDefault() y el texto ya vive en React sin duplicarse
    if (pasteEvent.defaultPrevented) {
      return { inserted: true };
    }

    // Fallback solo para editores estándar que no intercepten onPaste
    const afterPasteText = (contentsEl.innerText || "").trim();
    if (!afterPasteText.includes(text.slice(0, 15).trim())) {
      document.execCommand("insertText", false, text);
    }

    return { inserted: true };
  }

  function notifyLiveSelection() {
    if (!chrome?.runtime?.id) return;
    const ctx = extractContext({ allowFallback: false });
    if (!ctx || ctx.fromComposer || !ctx.text || ctx.text.length < 4) return;

    const signature = `${ctx.authorHandle}::${ctx.text}`;
    if (signature === lastSentSignature) return;
    lastSentSignature = signature;

    try {
      chrome.runtime.sendMessage({
        type: "LIVE_SELECTION",
        payload: ctx
      }).catch(() => {});
    } catch {}
  }

  document.addEventListener("mouseup", () => {
    clearTimeout(selectionTimer);
    selectionTimer = setTimeout(notifyLiveSelection, 200);
  });

  document.addEventListener("keyup", (e) => {
    if (e.shiftKey || e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "a") {
      clearTimeout(selectionTimer);
      selectionTimer = setTimeout(notifyLiveSelection, 240);
    }
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === "EXTRACT_CONTEXT") {
      const data = extractContext({
        allowFallback: Boolean(msg.allowFallback),
        forceFreshPost: Boolean(msg.forceFreshPost)
      });
      sendResponse({ ok: true, data });
      return true;
    }

    if (msg?.type === "INSERT_INTO_COMPOSER") {
      insertTextIntoXComposer(msg.text || "")
        .then((result) => sendResponse(result))
        .catch((err) => sendResponse({ inserted: false, reason: err.message }));
      return true;
    }

    if (msg?.type === "EXTRACT_COMPOSER_DRAFT") {
      const data = extractComposerDraft();
      sendResponse({ ok: true, data });
      return true;
    }
  });
})();
