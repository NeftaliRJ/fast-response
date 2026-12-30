// ai-client.js — Cliente directo para Generación de Respuestas y Auditoría de Borradores (con timeout, cancelación y diagnóstico claro)

import {
  buildSystemPrompt,
  buildUserPrompt,
  buildSingleAngleSystemPrompt,
  buildSingleAngleUserPrompt,
  buildAuditSystemPrompt,
  buildAuditUserPrompt,
  resolveTargetLanguage
} from "./prompts.js";

const DEFAULT_TIMEOUT_MS = 42000;

function cleanSingleLineString(str) {
  if (typeof str !== "string") return "";
  return str
    .trim()
    .replace(/^["«“]+|["»”]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanPreservingParagraphs(str) {
  if (typeof str !== "string") return "";
  return str
    .trim()
    .replace(/^["«“]+|["»”]+$/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractJsonObject(rawContent) {
  if (!rawContent || !rawContent.trim()) {
    throw new Error("El modelo devolvió una respuesta vacía.");
  }

  let cleaned = rawContent.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch (innerErr) {
        throw new Error(
          `El modelo no devolvió un JSON válido (${innerErr.message}). Prueba con otro modelo del catálogo.`
        );
      }
    }
    throw new Error(`Formato inesperado del modelo: "${cleaned.slice(0, 120)}..."`);
  }
}

export function parseRepliesJson(rawContent) {
  const parsed = extractJsonObject(rawContent);

  const polemico = cleanSingleLineString(parsed.polemico || parsed.controversial || "");
  const ironico = cleanSingleLineString(parsed.ironico || parsed.ironic || "");
  const opinion = cleanSingleLineString(
    parsed.opinion || parsed.openOpinion || parsed.conversacional || parsed.conversational || ""
  );

  if (!polemico && !ironico && !opinion) {
    throw new Error("La respuesta JSON no incluyó las variantes esperadas (polemico, ironico, opinion).");
  }

  const rawEng = parsed.engagement || {};
  const verdict = ["high", "medium", "low"].includes(rawEng.verdict) ? rawEng.verdict : "medium";
  const numericScore = Number(rawEng.score);
  const score = Number.isFinite(numericScore) ? Math.max(1, Math.min(10, Math.round(numericScore))) : 6;

  return {
    detectedLanguage: parsed.detectedLanguage || "auto",
    authorInsight: typeof parsed.authorInsight === "string" ? parsed.authorInsight.trim() : "",
    engagement: {
      verdict,
      score,
      postType: typeof rawEng.postType === "string" ? rawEng.postType.trim() : "Análisis general",
      reason:
        typeof rawEng.reason === "string"
          ? rawEng.reason.trim()
          : "Evalúa si tu respuesta aporta un detalle técnico o perspectiva propia antes de publicar."
    },
    polemico,
    ironico,
    opinion,
    conversacional: opinion
  };
}

export function parseAuditJson(rawContent) {
  const parsed = extractJsonObject(rawContent);

  const faithful = cleanPreservingParagraphs(parsed.faithful || parsed.corrected || "");
  const clearer = cleanPreservingParagraphs(parsed.clearer || parsed.polished || faithful);

  if (!faithful && !clearer) {
    throw new Error("El modelo no devolvió las versiones auditadas esperadas (faithful, clearer).");
  }

  const status = ["clear", "needs_polish", "confusing"].includes(parsed.clarityStatus)
    ? parsed.clarityStatus
    : "clear";
  const numericScore = Number(parsed.clarityScore);
  const clarityScore = Number.isFinite(numericScore)
    ? Math.max(1, Math.min(10, Math.round(numericScore)))
    : 8;

  const fixes = Array.isArray(parsed.fixes)
    ? parsed.fixes
        .filter((f) => typeof f === "string" && f.trim())
        .map((f) => f.trim())
        .slice(0, 6)
    : [];

  return {
    detectedLanguage: parsed.detectedLanguage || "es",
    clarityStatus: status,
    clarityScore,
    understandingNote:
      typeof parsed.understandingNote === "string" && parsed.understandingNote.trim()
        ? parsed.understandingNote.trim()
        : "El mensaje conserva la intención principal del borrador.",
    fixes,
    faithful: faithful || clearer,
    clearer: clearer || faithful
  };
}

function extractGeminiText(data) {
  if (data?.promptFeedback?.blockReason) {
    throw new Error(`Gemini bloqueó la solicitud por filtro de seguridad (${data.promptFeedback.blockReason}).`);
  }

  const candidate = data?.candidates?.[0];
  if (!candidate) {
    throw new Error("Gemini no devolvió ningún candidato de respuesta.");
  }

  if (
    candidate.finishReason &&
    ["SAFETY", "RECITATION", "PROHIBITED_CONTENT", "BLOCKLIST"].includes(candidate.finishReason)
  ) {
    throw new Error(`Gemini detuvo la respuesta (motivo: ${candidate.finishReason}).`);
  }

  const parts = candidate?.content?.parts || [];
  const textParts = parts
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text);

  const joined = textParts.join("\n").trim();
  if (joined) return joined;

  const fallback = parts.map((p) => p.text || "").join("\n").trim();
  if (!fallback && candidate.finishReason === "MAX_TOKENS") {
    throw new Error(
      "El modelo agotó el límite de tokens pensando antes de responder. Usa Gemini 2.5 Flash o vuelve a intentar."
    );
  }
  return fallback;
}

async function callGeminiRaw({ apiKey, model, systemPrompt, userPrompt, temperature, signal }) {
  if (!apiKey?.trim()) {
    throw new Error("Falta tu API Key de Google Gemini. Configúrala en Ajustes.");
  }

  const modelName = (model || "gemini-2.5-flash").trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    modelName
  )}:generateContent`;

  const generationConfig = {
    temperature,
    responseMimeType: "application/json"
  };

  if (modelName.includes("gemini-2.5-flash") && !modelName.includes("lite")) {
    generationConfig.thinkingConfig = { thinkingBudget: 512 };
  } else if (modelName.includes("gemini-2.5-pro")) {
    generationConfig.thinkingConfig = { thinkingBudget: 1024 };
  }

  const makeRequest = async (genCfg) => {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey.trim()
      },
      signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: genCfg
      })
    });

    const data = await response.json().catch(() => ({}));
    return { response, data };
  };

  let { response, data } = await makeRequest(generationConfig);

  if (!response.ok && generationConfig.thinkingConfig && response.status === 400) {
    ({ response, data } = await makeRequest({
      temperature,
      responseMimeType: "application/json"
    }));
  }

  if (!response.ok) {
    const apiMsg = data?.error?.message || `Error HTTP ${response.status}`;
    throw new Error(`Gemini (${modelName}): ${apiMsg}`);
  }

  return extractGeminiText(data);
}

async function callOpenAICompatibleRaw({
  providerLabel,
  apiKey,
  baseUrl,
  model,
  systemPrompt,
  userPrompt,
  temperature,
  signal
}) {
  if (!apiKey?.trim()) {
    throw new Error(`Falta tu API Key de ${providerLabel}. Ábrela en Ajustes.`);
  }

  const cleanBase = (baseUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
  const modelName = (model || "gpt-4.1-mini").trim();

  const bodyPayload = {
    model: modelName,
    temperature,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ]
  };

  let response = await fetch(`${cleanBase}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey.trim()}`
    },
    signal,
    body: JSON.stringify(bodyPayload)
  });

  let data = await response.json().catch(() => ({}));

  if (!response.ok && response.status === 400 && bodyPayload.response_format) {
    delete bodyPayload.response_format;
    response = await fetch(`${cleanBase}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey.trim()}`
      },
      signal,
      body: JSON.stringify(bodyPayload)
    });
    data = await response.json().catch(() => ({}));
  }

  if (!response.ok) {
    const apiMsg = data?.error?.message || `Error HTTP ${response.status}`;
    throw new Error(`${providerLabel} (${modelName}): ${apiMsg}`);
  }

  return data?.choices?.[0]?.message?.content || "";
}

async function callAnthropicRaw({ apiKey, model, systemPrompt, userPrompt, temperature, signal }) {
  if (!apiKey?.trim()) {
    throw new Error("Falta tu API Key de Anthropic Claude. Configúrala en Ajustes.");
  }

  const modelName = (model || "claude-sonnet-4-20250514").trim();

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey.trim(),
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true"
    },
    signal,
    body: JSON.stringify({
      model: modelName,
      max_tokens: 1024,
      temperature,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }]
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const apiMsg = data?.error?.message || `Error HTTP ${response.status}`;
    throw new Error(`Claude (${modelName}): ${apiMsg}`);
  }

  return (data?.content || [])
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n");
}

async function callOllamaRaw({ baseUrl, model, systemPrompt, userPrompt, temperature, signal }) {
  const cleanBase = (baseUrl || "http://localhost:11434").replace(/\/+$/, "");
  const modelName = (model || "llama3.1").trim();

  let response;
  try {
    response = await fetch(`${cleanBase}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({
        model: modelName,
        stream: false,
        format: "json",
        options: { temperature },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ]
      })
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new Error(
      `No se pudo conectar con Ollama en ${cleanBase}. Verifica que esté corriendo con OLLAMA_ORIGINS="chrome-extension://*" ollama serve`
    );
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Ollama (${modelName}): ${data?.error || `Error HTTP ${response.status}`}`);
  }

  return data?.message?.content || "";
}

async function executeCompletionWithTimeout({
  systemPrompt,
  userPrompt,
  temperature = 0.82,
  providerConfig = {},
  externalSignal = null
}) {
  const timeoutController = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    timeoutController.abort();
  }, DEFAULT_TIMEOUT_MS);

  const onExternalAbort = () => timeoutController.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      throw new Error("Operación cancelada por el usuario.");
    }
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }

  try {
    const provider = providerConfig.provider || "gemini";
    const signal = timeoutController.signal;

    if (provider === "gemini") {
      return await callGeminiRaw({
        apiKey: providerConfig.geminiKey,
        model: providerConfig.geminiModel,
        systemPrompt,
        userPrompt,
        temperature,
        signal
      });
    }

    if (provider === "openai") {
      return await callOpenAICompatibleRaw({
        providerLabel: "OpenAI",
        apiKey: providerConfig.openaiKey,
        baseUrl: providerConfig.openaiBaseUrl || "https://api.openai.com/v1",
        model: providerConfig.openaiModel,
        systemPrompt,
        userPrompt,
        temperature,
        signal
      });
    }

    if (provider === "anthropic") {
      return await callAnthropicRaw({
        apiKey: providerConfig.anthropicKey,
        model: providerConfig.anthropicModel,
        systemPrompt,
        userPrompt,
        temperature,
        signal
      });
    }

    if (provider === "groq") {
      return await callOpenAICompatibleRaw({
        providerLabel: "Groq",
        apiKey: providerConfig.groqKey,
        baseUrl: "https://api.groq.com/openai/v1",
        model: providerConfig.groqModel,
        systemPrompt,
        userPrompt,
        temperature,
        signal
      });
    }

    if (provider === "ollama") {
      return await callOllamaRaw({
        baseUrl: providerConfig.ollamaUrl,
        model: providerConfig.ollamaModel,
        systemPrompt,
        userPrompt,
        temperature,
        signal
      });
    }

    throw new Error(`Proveedor no soportado: ${provider}`);
  } catch (err) {
    if (err.name === "AbortError") {
      if (timedOut) {
        throw new Error(
          "La API tardó más de 42 segundos sin responder (Timeout). Prueba con un modelo más rápido del catálogo."
        );
      }
      throw new Error("Operación cancelada.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export async function generateRepliesDirect({
  context,
  options = {},
  authorMemory = null,
  providerConfig = {},
  externalSignal = null
}) {
  if (!context?.text || context.text.trim().length < 2) {
    throw new Error("Selecciona un texto o captura un post antes de generar.");
  }

  const resolvedLang = resolveTargetLanguage(options.language || "auto", context.text);

  const systemPrompt = buildSystemPrompt({
    language: resolvedLang,
    length: options.length || "medium",
    niche: options.niche || "tech",
    allowEmoji: Boolean(options.allowEmoji),
    sourceText: context.text,
    uiLanguage: options.uiLanguage || "en"
  });

  const userPrompt = buildUserPrompt({
    ...context,
    targetLanguage: resolvedLang,
    customAngle: options.customAngle || "",
    authorMemory
  });

  const rawText = await executeCompletionWithTimeout({
    systemPrompt,
    userPrompt,
    temperature: 0.82,
    providerConfig,
    externalSignal
  });

  return parseRepliesJson(rawText);
}

export async function regenerateSingleReplyDirect({
  context,
  angle = "polemico",
  previousAttempts = [],
  options = {},
  authorMemory = null,
  providerConfig = {},
  externalSignal = null
}) {
  if (!context?.text || context.text.trim().length < 2) {
    throw new Error("No hay post activo para regenerar esta opción.");
  }

  const resolvedLang = resolveTargetLanguage(options.language || "auto", context.text);

  const systemPrompt = buildSingleAngleSystemPrompt({
    angle,
    language: resolvedLang,
    length: options.length || "medium",
    niche: options.niche || "tech",
    allowEmoji: Boolean(options.allowEmoji)
  });

  const userPrompt = buildSingleAngleUserPrompt({
    context,
    angle,
    targetLanguage: resolvedLang,
    previousAttempts,
    customAngle: options.customAngle || "",
    authorMemory
  });

  const rawText = await executeCompletionWithTimeout({
    systemPrompt,
    userPrompt,
    temperature: 0.9,
    providerConfig,
    externalSignal
  });

  const parsed = extractJsonObject(rawText);
  const reply = cleanSingleLineString(
    parsed.reply || parsed[angle] || parsed.text || ""
  );
  if (!reply) {
    throw new Error("El modelo no devolvió texto al regenerar esta opción.");
  }
  return reply;
}

export async function auditDraftDirect({
  draftText,
  replyingTo = "",
  language = "auto",
  uiLanguage = "en",
  providerConfig = {},
  externalSignal = null
}) {
  if (!draftText || draftText.trim().length < 2) {
    throw new Error("Empty draft.");
  }

  const targetLang = resolveTargetLanguage(language || "auto", draftText);
  const systemPrompt = buildAuditSystemPrompt({ targetLanguage: targetLang, uiLanguage });
  const userPrompt = buildAuditUserPrompt({
    draftText,
    targetLanguage: targetLang,
    replyingTo,
    uiLanguage
  });

  const rawText = await executeCompletionWithTimeout({
    systemPrompt,
    userPrompt,
    temperature: 0.3, // Temperatura baja para máxima fidelidad al texto original del usuario
    providerConfig,
    externalSignal
  });

  return parseAuditJson(rawText);
}
