// models.js — Catálogo curado de modelos por proveedor + sincronización dinámica desde API

export const PROVIDERS = {
  gemini: {
    id: "gemini",
    name: "Google Gemini",
    shortLabel: "Gemini",
    requiresKey: true,
    keyPlaceholder: "AIzaSy...",
    helpKey: "helpGemini",
    defaultModel: "gemini-2.5-flash",
    models: [
      {
        id: "gemini-2.5-flash",
        labelEn: "Gemini 2.5 Flash — Fast & natural (Recommended)",
        labelEs: "Gemini 2.5 Flash — Rápido y muy natural (Recomendado)"
      },
      {
        id: "gemini-2.5-pro",
        labelEn: "Gemini 2.5 Pro — Deepest tech & author context",
        labelEs: "Gemini 2.5 Pro — Máximo criterio técnico y contexto"
      },
      {
        id: "gemini-2.5-flash-lite",
        labelEn: "Gemini 2.5 Flash-Lite — Ultra-fast (~1.5s)",
        labelEs: "Gemini 2.5 Flash-Lite — Ultra veloz (~1.5s)"
      },
      {
        id: "gemini-2.0-flash",
        labelEn: "Gemini 2.0 Flash — Stable & direct",
        labelEs: "Gemini 2.0 Flash — Estable y directo"
      }
    ]
  },
  openai: {
    id: "openai",
    name: "OpenAI",
    shortLabel: "OpenAI",
    requiresKey: true,
    keyPlaceholder: "sk-proj-...",
    helpKey: "helpOpenai",
    defaultBaseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4.1-mini",
    models: [
      {
        id: "gpt-4.1-mini",
        labelEn: "GPT-4.1 Mini — Fast & sharp X tone (Recommended)",
        labelEs: "GPT-4.1 Mini — Rápido y excelente tono en X (Recomendado)"
      },
      {
        id: "gpt-4.1",
        labelEn: "GPT-4.1 — Maximum nuance & tech depth",
        labelEs: "GPT-4.1 — Máxima agudeza y conocimiento tech"
      },
      {
        id: "gpt-4o",
        labelEn: "GPT-4o — Natural in English & Spanish",
        labelEs: "GPT-4o — Muy natural en español e inglés"
      },
      {
        id: "gpt-4o-mini",
        labelEn: "GPT-4o Mini — Lightweight & economical",
        labelEs: "GPT-4o Mini — Ligero y económico"
      }
    ]
  },
  anthropic: {
    id: "anthropic",
    name: "Anthropic Claude",
    shortLabel: "Claude",
    requiresKey: true,
    keyPlaceholder: "sk-ant-...",
    helpKey: "helpAnthropic",
    defaultModel: "claude-sonnet-4-20250514",
    models: [
      {
        id: "claude-sonnet-4-20250514",
        labelEn: "Claude Sonnet 4 — Best human prose & dry wit",
        labelEs: "Claude Sonnet 4 — Mejor pluma humana y sarcasmo fino"
      },
      {
        id: "claude-3-7-sonnet-latest",
        labelEn: "Claude 3.7 Sonnet — Strong technical context",
        labelEs: "Claude 3.7 Sonnet — Gran contexto técnico"
      },
      {
        id: "claude-3-5-haiku-latest",
        labelEn: "Claude 3.5 Haiku — Fast response",
        labelEs: "Claude 3.5 Haiku — Respuesta rápida"
      }
    ]
  },
  groq: {
    id: "groq",
    name: "Groq",
    shortLabel: "Groq",
    requiresKey: true,
    keyPlaceholder: "gsk_...",
    helpKey: "helpGroq",
    defaultBaseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.3-70b-versatile",
    models: [
      {
        id: "llama-3.3-70b-versatile",
        labelEn: "Llama 3.3 70B Versatile — Best quality on Groq",
        labelEs: "Llama 3.3 70B Versatile — Mejor calidad en Groq"
      },
      {
        id: "qwen-qwq-32b",
        labelEn: "Qwen QwQ 32B — Technical reasoning",
        labelEs: "Qwen QwQ 32B — Razonamiento técnico"
      },
      {
        id: "llama-3.1-8b-instant",
        labelEn: "Llama 3.1 8B Instant — Sub-second speed",
        labelEs: "Llama 3.1 8B Instant — Instantáneo (<1s)"
      }
    ]
  },
  ollama: {
    id: "ollama",
    name: "Ollama (Local)",
    shortLabel: "Ollama",
    requiresKey: false,
    helpKey: "helpOllama",
    defaultBaseUrl: "http://localhost:11434",
    defaultModel: "llama3.1",
    models: [
      { id: "llama3.3", labelEn: "Llama 3.3 (Local)", labelEs: "Llama 3.3 (Local)" },
      { id: "llama3.1", labelEn: "Llama 3.1 8B (Local)", labelEs: "Llama 3.1 8B (Local)" },
      { id: "qwen2.5:14b", labelEn: "Qwen 2.5 14B (Local · Strong EN/ES)", labelEs: "Qwen 2.5 14B (Local · Muy bueno en ES/EN)" },
      { id: "qwen2.5:7b", labelEn: "Qwen 2.5 7B (Local)", labelEs: "Qwen 2.5 7B (Local)" },
      { id: "gemma3:12b", labelEn: "Gemma 3 12B (Local)", labelEs: "Gemma 3 12B (Local)" },
      { id: "mistral", labelEn: "Mistral 7B (Local)", labelEs: "Mistral 7B (Local)" }
    ]
  }
};

/**
 * Consulta en vivo los modelos disponibles en la cuenta/servidor del usuario
 * para poblar el catálogo dinámicamente cuando pulsa "Actualizar catálogo".
 */
export async function fetchLiveModelCatalog(provider, config) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  try {
    if (provider === "gemini") {
      const key = config.geminiKey?.trim();
      if (!key) throw new Error("Ingresa primero tu Gemini API Key.");
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
        { signal: controller.signal }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);

      const items = (data.models || [])
        .filter(
          (m) =>
            Array.isArray(m.supportedGenerationMethods) &&
            m.supportedGenerationMethods.includes("generateContent") &&
            m.name?.includes("gemini") &&
            !m.name?.includes("embedding") &&
            !m.name?.includes("imagen") &&
            !m.name?.includes("tts")
        )
        .map((m) => {
          const id = m.name.replace(/^models\//, "");
          return {
            id,
            label: `${m.displayName || id} (${id})`
          };
        });

      if (!items.length) throw new Error("No se encontraron modelos compatibles.");
      return items;
    }

    if (provider === "openai" || provider === "groq") {
      const key = provider === "groq" ? config.groqKey?.trim() : config.openaiKey?.trim();
      if (!key) throw new Error("Ingresa primero tu API Key.");
      const base = (
        provider === "groq"
          ? PROVIDERS.groq.defaultBaseUrl
          : config.openaiBaseUrl || PROVIDERS.openai.defaultBaseUrl
      ).replace(/\/+$/, "");

      const res = await fetch(`${base}/models`, {
        headers: { Authorization: `Bearer ${key}` },
        signal: controller.signal
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);

      const items = (data.data || [])
        .map((m) => m.id)
        .filter(
          (id) =>
            id &&
            !id.includes("whisper") &&
            !id.includes("tts") &&
            !id.includes("embedding") &&
            !id.includes("dall-e") &&
            !id.includes("moderation") &&
            !id.includes("audio") &&
            !id.includes("realtime")
        )
        .sort()
        .map((id) => ({ id, label: id }));

      if (!items.length) throw new Error("No se devolvieron modelos de texto.");
      return items;
    }

    if (provider === "ollama") {
      const base = (config.ollamaUrl || "http://localhost:11434").replace(/\/+$/, "");
      const res = await fetch(`${base}/api/tags`, { signal: controller.signal });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(`HTTP ${res.status} conectando a Ollama.`);

      const items = (data.models || []).map((m) => ({
        id: m.name,
        label: `${m.name} (Instalado localmente)`
      }));

      if (!items.length) {
        throw new Error("Ollama está activo pero no tienes modelos descargados (usa `ollama pull llama3.1`).");
      }
      return items;
    }

    // Anthropic no ofrece listado público simple sin parámetros extra; devolvemos el catálogo curado
    return PROVIDERS[provider]?.models || [];
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error("Tiempo de espera agotado (10s) al consultar el catálogo de modelos.");
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}
