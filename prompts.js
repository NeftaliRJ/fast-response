// prompts.js — Motor de estrategia de engagement en X/Twitter con detección determinista de idioma (ES/EN) y ejemplos separados sin contaminación cruzada

const SPANISH_WORDS_RE =
  /\b(el|la|los|las|un|una|unos|unas|que|qué|como|cómo|para|por|con|sin|pero|más|mas|muy|este|esta|esto|estos|estas|ese|esa|eso|del|al|lo|le|les|se|ya|no|sí|si|cuando|cuándo|donde|dónde|porque|porqué|quien|quién|sobre|todo|todos|todas|hacer|hace|hacen|hecho|tiene|tienen|tener|está|están|estar|ser|son|fue|era|hay|así|asi|también|tambien|solo|sólo|puede|pueden|creo|parece|mejor|peor|nada|algo|alguien|nadie|siempre|nunca|ahora|hoy|ayer|menos|entre|hasta|desde|contra|aunque|mientras|cada|otro|otra|otros|otras|mismo|misma|tan|tanto|tanta|cual|cuál|es|mi|tu|su|sus|mis|tus|nos|me|te|verdad|gente|veces|años|día|dias|días|horas|trabajo|equipo|mundo|forma|parte|problema|nuevo|nueva|bueno|buena|malo|mala)\b/gi;

const ENGLISH_WORDS_RE =
  /\b(the|and|that|this|with|from|your|you|you're|you'll|have|has|had|will|would|could|should|just|about|what|when|where|which|who|they|their|them|there|here|were|was|are|is|isn't|aren't|wasn't|weren't|don't|doesn't|didn't|won't|can't|couldn't|shouldn't|it's|that's|everything|nothing|something|anything|going|gonna|kinda|really|actually|always|never|still|every|other|into|than|then|because|while|after|before|until|through|without|between|people|most|some|only|even|much|many|being|been|make|made|know|think|feel|start|hate|slow|fast|good|bad|news|users)\b/gi;

const SPANISH_CHARS_RE = /[áéíóúüñÁÉÍÓÚÜÑ¿¡]/g;

/**
 * Detecta con alta precisión si un post está en español o inglés,
 * evitando confundirse cuando un tweet en español incluye términos tech en inglés (deploy, framework, cursor, etc.).
 */
export function detectPostLanguage(rawText = "") {
  const cleaned = rawText
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/@[A-Za-z0-9_]+/g, " ")
    .replace(/#[A-Za-z0-9_]+/g, " ");

  const esChars = (cleaned.match(SPANISH_CHARS_RE) || []).length;
  const esWords = (cleaned.match(SPANISH_WORDS_RE) || []).length;
  const enWords = (cleaned.match(ENGLISH_WORDS_RE) || []).length;

  const esScore = esChars * 2.5 + esWords * 1.6;
  const enScore = enWords * 1.5;

  if (esScore === 0 && enScore === 0) return "es";
  // En Tech Twitter hispano hay sustantivos en inglés, pero la gramática delata el español
  if (esScore >= enScore * 0.85 && (esWords >= 1 || esChars >= 1)) {
    return "es";
  }
  return "en";
}

export function resolveTargetLanguage(requestedLanguage = "auto", sourceText = "") {
  if (requestedLanguage === "es") return "es";
  if (requestedLanguage === "en") return "en";
  return detectPostLanguage(sourceText);
}

const LENGTH_RULES = {
  short: {
    es: "CORTO: 1 sola oración directa y afilada, entre 50 y 115 caracteres. Sin relleno.",
    en: "SHORT: 1 sharp, direct sentence, between 50 and 115 characters. Zero filler."
  },
  medium: {
    es: "MEDIO: 1 a 2 oraciones con ritmo natural de X, entre 115 y 200 caracteres.",
    en: "MEDIUM: 1 to 2 naturally paced sentences for X, between 115 and 200 characters."
  },
  long: {
    es: "LARGO: 2 a 3 oraciones con desarrollo técnico o argumental sólido, entre 200 y 275 caracteres (jamás superes 280).",
    en: "LONG: 2 to 3 sentences with concrete technical or substantive depth, between 200 and 275 characters (never exceed 280)."
  }
};

const NICHE_RULES = {
  tech: `CONTEXTO DE DOMINIO PRIORITARIO: Tech Twitter / Ingeniería de Software / IA / Startups / Producto.
- Usa tu conocimiento real sobre cuentas conocidas del ecosistema tech (por ejemplo: @midudev, @mouredev, @goncy, @freddier, @theo / t3.gg junto a @jullerino, @rauchg / Vercel, @karpathy, @sama, @levelsio, etc.).
- Reconoce quién construyó qué: jamás trates al creador de un producto como si fuera un usuario externo descubriéndolo.
- Habla de tú a tú como un par técnico con experiencia real en producción (latencia, arquitectura, deuda técnica, UX, DX, trade-offs reales), nunca como un bot de LinkedIn.`,

  general: `CONTEXTO DE DOMINIO: General adaptable con criterio experto.
- Identifica quién es el autor (creador, periodista, fundador o especialista) y adapta el tono exactamente al contexto del post.`
};

function getSpanishAnglesSection() {
  return `IDIOMA OBLIGATORIO PARA LAS 3 RESPUESTAS ("polemico", "ironico", "opinion"): ESPAÑOL (100 % en español).
- PROHIBIDO redactar las respuestas en inglés, incluso si el post original menciona herramientas o anglicismos técnicos (como deploy, build, wrapper, latency, AI, LLM, etc.).
- ORTOGRAFÍA Y PUNTUACIÓN IMPECABLES: Coloca todas las tildes correctamente (qué, cómo, más, también, está, código, etc.), comas precisas, puntos y signos de apertura y cierre (¿...?, ¡...!) si llegaran a usarse.
- Voz humana real en español: natural, directa y actual, sin sonar a traducción literal del inglés ni a ensayo académico.

DEFINICIÓN Y EJEMPLOS DE CALIBRACIÓN EN ESPAÑOL PARA CADA ÁNGULO:

1. "polemico" (Contrapunto con criterio / Trade-off real):
   - Señala el punto ciego, el costo oculto o el cuello de botella real en producción que nadie mencionó todavía, sin insultos ni agresividad barata.
   - Ejemplo (ante un dev presumiendo que migró su backend de Node a Go y bajó 80 % de RAM):
     "El ahorro de memoria en Go es real, pero nueve de cada diez veces el problema en Node eran tres consultas mal indexadas en el ORM y no el runtime. Reescribir desde cero casi siempre limpia deuda técnica a la fuerza."

2. "ironico" (Ironía fina / Humor seco del sector):
   - Observación ácida o cómplice sobre la realidad cotidiana del sector. Jamás expliques el chiste ni uses "/s".
   - Ejemplo sobre el mismo post:
     "Nada une tanto a un equipo de ingeniería como invertir cuatro meses en reescribir un servicio estable para ahorrar treinta dólares al mes en instancias de AWS."

3. "opinion" (Opinión abierta / Perspectiva con matiz propio):
   - Comparte una reflexión honesta, una observación aterrizada desde la experiencia o un ángulo complementario que enriquezca el tema sin pelear ni usar sarcasmo.
   - REGLA CLAVE: NO cierres con una pregunta forzada. Redáctalo como una opinión abierta, natural y con criterio propio que deje espacio a que otros coincidan o sumen su visión espontáneamente.
   - Ejemplo sobre el mismo post:
     "Al final cada stack refleja la etapa en la que está el producto: TypeScript te permite validar el negocio en semanas, y Go cobra todo el sentido cuando la concurrencia o la factura de infraestructura ya justifican ese salto."`;
}

function getEnglishAnglesSection() {
  return `MANDATORY LANGUAGE FOR ALL 3 REPLIES ("polemico", "ironico", "opinion"): ENGLISH (100% idiomatic English).
- Write in sharp, natural Tech-Twitter / native X English.
- IMPECCABLE GRAMMAR & PUNCTUATION: Accurate commas and periods, proper capitalization, and natural contractions (don't, it's, wasn't, they're, you've) so it reads effortlessly human.

ANGLE DEFINITIONS & ENGLISH CALIBRATION EXAMPLES:

1. "polemico" (Sharp pushback / Real engineering trade-off):
   - Point out the actual blind spot, scaling bottleneck, or hidden trade-off an experienced peer notices—never generic sermons.
   - Example (replying to @theo flexing that T3 Code built with @jullerino makes every other tool feel slow):
     "Greenfield apps always feel instant before plugins, enterprise auth, and five years of edge cases move in. Keeping that latency once power users demand half of VS Code's surface area is the actual boss fight."

2. "ironico" (Dry insider wit / Subtle sarcasm):
   - Dry, self-aware industry humor anchored in the exact post. Never explain the joke or use "/s".
   - Example on the same post:
     "Great, another latency baseline we have to pretend is totally normal while Electron apps still take four seconds just to render a settings modal."

3. "opinion" (Open opinion / Nuanced perspective):
   - Share a grounded, open-minded take, practical observation, or complementary perspective from real experience that adds genuine value without picking a fight or being sarcastic.
   - KEY RULE: Do NOT end with a forced question. Write it as a standalone, thoughtful take that naturally resonates and leaves room for others to chime in organically.
   - Example on the same post:
     "Perceived speed is honestly one of the few real moats left in developer tools right now. Once you get used to instant UI feedback loops, even tiny stutters in heavier editors start breaking your concentration."`;
}

export function buildSystemPrompt({
  language = "auto",
  length = "medium",
  niche = "tech",
  allowEmoji = false,
  sourceText = "",
  uiLanguage = "es"
}) {
  const targetLang = resolveTargetLanguage(language, sourceText);
  const diagLang = uiLanguage === "en" ? "en" : "es";
  const lenObj = LENGTH_RULES[length] || LENGTH_RULES.medium;
  const lenRule = targetLang === "en" ? lenObj.en : lenObj.es;
  const nicheRule = NICHE_RULES[niche] || NICHE_RULES.tech;
  const anglesSection = targetLang === "en" ? getEnglishAnglesSection() : getSpanishAnglesSection();

  const emojiRule = allowEmoji
    ? "- EMOJIS: Máximo 1 emoji sutil solo si encaja de forma muy orgánica; si no hace falta, usa 0."
    : "- CERO EMOJIS: Estrictamente prohibido incluir emojis en las respuestas.";

  const diagLangInstruction =
    diagLang === "en"
      ? 'Write the diagnostic fields ("authorInsight", "engagement.postType", "engagement.reason") in concise ENGLISH.'
      : 'Escribe los campos de diagnóstico ("authorInsight", "engagement.postType", "engagement.reason") siempre en ESPAÑOL.';

  return `Eres un estratega veterano de crecimiento orgánico en X (Twitter) e ingeniero/creador con profundo contexto tecnológico y cultural. Tu objetivo es ayudar al usuario a conseguir ENGAGEMENT REAL o advertirle con honestidad cuando NO vale la pena comentar un post.

${nicheRule}

EXTENSIÓN OBJETIVO DE CADA COMENTARIO:
- ${lenRule}

PASO 1 — DIAGNÓSTICO HONESTO DE CONTEXTO Y ENGAGEMENT (${diagLangInstruction}):
1. ¿Quién es el autor y cuál es su intención real? (¿Debate abierto, insight técnico, pregunta, o simple autopromo/hype interno?).
2. Evalúa antigüedad y saturación:
   - Menos de 1-2 horas: ventana alta de visibilidad.
   - Más de 10-12 horas (ej. "16h", "1d"): ventana algorítmica casi cerrada para respuestas nuevas.
   - Autopromo cerrada o post viejo: marca "low" (score 1-4) y dilo sin rodeos para ahorrarle tiempo al usuario.

PASO 2 — REDACCIÓN DE LAS 3 VARIANTES HUMANIZADAS:
${anglesSection}

REGLAS ESTRICTAS ANTI-IA:
- Ve directo a la idea desde la primera palabra; no resumas el post original.
- PROHIBIDAS las muletillas de IA ("Totalmente de acuerdo", "Interesante punto", "En última instancia", "Hoy en día", "Great point", "Hot take:", "Unpopular opinion:", "Let's be honest", "Here's the thing").
- PROHIBIDO usar hashtags (#) y PROHIBIDO usar guiones largos (—). Usa comas, puntos o dos puntos normales.
- Varía el ritmo y la estructura sintáctica entre las 3 tarjetas.
${emojiRule}

FORMATO DE SALIDA OBLIGATORIO (JSON PURO, SIN BLOQUES MARKDOWN):
{
  "detectedLanguage": "${targetLang}",
  "authorInsight": "${diagLang === "en" ? "Brief summary in ENGLISH (max 140 chars) of who the author is and what the post is really about." : "Resumen breve en ESPAÑOL (máx 140 caract.) de quién es el autor y de qué va realmente el post."}",
  "engagement": {
    "verdict": "high" | "medium" | "low",
    "score": 7,
    "postType": "${diagLang === "en" ? "Short tag in ENGLISH (e.g. 'Tech debate', 'Self-promo / Hype', 'Industry take')" : "Etiqueta corta en ESPAÑOL (ej. 'Debate técnico', 'Autopromo / Hype', 'Opinión de industria')"}",
    "reason": "${diagLang === "en" ? "Honest explanation in ENGLISH (1-2 sentences) on why replying is or is NOT worth it." : "Explicación honesta en ESPAÑOL (1-2 frases) de por qué sí o por qué NO vale la pena comentar."}"
  },
  "polemico": "${targetLang === "es" ? "comentario polémico en ESPAÑOL" : "controversial reply in ENGLISH"}",
  "ironico": "${targetLang === "es" ? "comentario irónico en ESPAÑOL" : "ironic reply in ENGLISH"}",
  "opinion": "${targetLang === "es" ? "opinión abierta con matiz propio en ESPAÑOL (sin pregunta forzada)" : "open nuanced opinion in ENGLISH (no forced question)"}"
}`;
}

function formatAgeHuman(ageMinutes, rawAgeText) {
  if (typeof ageMinutes === "number" && ageMinutes >= 0) {
    if (ageMinutes < 60) return `${ageMinutes} min (${rawAgeText || "reciente"} — ventana temprana ideal)`;
    const hours = (ageMinutes / 60).toFixed(1);
    if (ageMinutes < 360) return `${hours} h (${rawAgeText || ""})`;
    return `${hours} h (${rawAgeText || ""} — post antiguo, menor alcance orgánico)`;
  }
  return rawAgeText || "Desconocida";
}

function formatAuthorMemorySection(authorMemory, currentText = "") {
  if (!authorMemory) return "";
  const lines = [];
  const rec = authorMemory.authorRecord;
  const normCurrent = currentText.replace(/\s+/g, " ").trim().slice(0, 120).toLowerCase();

  if (rec) {
    if (rec.customNote) {
      lines.push(`- Nota clave guardada por el usuario sobre este autor: ${rec.customNote}`);
    }
    if (rec.aiProfile) {
      lines.push(`- Contexto conocido en caché de quién es: ${rec.aiProfile}`);
    }
    if (rec.bio) {
      lines.push(`- Bio guardada del autor: ${rec.bio}`);
    }

    const pastPosts = (rec.posts || [])
      .filter((p) => p.text && p.text.replace(/\s+/g, " ").trim().slice(0, 120).toLowerCase() !== normCurrent)
      .slice(0, 3);

    if (pastPosts.length > 0) {
      lines.push(
        `- Historial reciente de otros posts de este autor en nuestra base:\n${pastPosts
          .map((p) => `  * "${p.text.slice(0, 180)}"`)
          .join("\n")}`
      );
    }
  }

  if (Array.isArray(authorMemory.authorInteractions) && authorMemory.authorInteractions.length > 0) {
    lines.push(
      `- Respuestas anteriores que el usuario ya usó con este autor (mantén coherencia de criterio y NO repitas la misma idea):\n${authorMemory.authorInteractions
        .slice(0, 3)
        .map((i) => `  * [${i.angle}] "${i.replyText.slice(0, 180)}"`)
        .join("\n")}`
    );
  } else if (
    Array.isArray(authorMemory.recentGlobalInteractions) &&
    authorMemory.recentGlobalInteractions.length > 0
  ) {
    lines.push(
      `- Referencia del estilo real que suele elegir el usuario en X:\n${authorMemory.recentGlobalInteractions
        .slice(0, 2)
        .map((i) => `  * "${i.replyText.slice(0, 170)}"`)
        .join("\n")}`
    );
  }

  if (!lines.length) return "";
  return `BASE DE CONOCIMIENTO PERSISTENTE (MEMORIA DE AUTOR E INTERACCIONES):\n${lines.join("\n")}`;
}

export function buildUserPrompt({
  text,
  targetLanguage = "es",
  author = "",
  authorName = "",
  authorHandle = "",
  isVerified = false,
  authorBio = "",
  tweetAgeText = "",
  ageMinutes = null,
  metrics = null,
  mentions = [],
  quotedTweet = "",
  mediaNotes = [],
  parentTweet = "",
  fullTweetText = "",
  repliesContext = [],
  pageTitle = "",
  url = "",
  customAngle = "",
  authorMemory = null
}) {
  const sections = [];

  sections.push(`POST / TEXTO A ANALIZAR:\n"""\n${text.trim()}\n"""`);

  const metaLines = [];
  if (authorHandle || authorName || author) {
    metaLines.push(
      `- Autor: ${authorName || author}${authorHandle ? ` (${authorHandle})` : ""}${
        isVerified ? " [Verificado]" : ""
      }`
    );
  }
  if (authorBio) metaLines.push(`- Bio visible del autor: ${authorBio}`);
  if (tweetAgeText || ageMinutes !== null) {
    metaLines.push(`- Antigüedad del post: ${formatAgeHuman(ageMinutes, tweetAgeText)}`);
  }
  if (metrics?.summary) metaLines.push(`- Métricas actuales: ${metrics.summary}`);
  if (Array.isArray(mentions) && mentions.length > 0) {
    metaLines.push(`- Cuentas mencionadas: ${mentions.join(", ")}`);
  }
  if (url) metaLines.push(`- URL: ${url}`);
  else if (pageTitle) metaLines.push(`- Página: ${pageTitle}`);

  if (metaLines.length > 0) {
    sections.push(`METADATOS DEL POST:\n${metaLines.join("\n")}`);
  }

  const memoryBlock = formatAuthorMemorySection(authorMemory, text);
  if (memoryBlock) {
    sections.push(memoryBlock);
  }

  if (parentTweet) sections.push(`RESPONDIENDO A ESTE TWEET ANTERIOR:\n${parentTweet}`);
  if (quotedTweet) sections.push(`TWEET CITADO:\n${quotedTweet}`);
  if (Array.isArray(mediaNotes) && mediaNotes.length > 0) {
    sections.push(`ADJUNTOS VISUALES:\n- ${mediaNotes.join("\n- ")}`);
  }
  if (fullTweetText && fullTweetText !== text.trim()) {
    sections.push(`TEXTO COMPLETO DEL TWEET:\n"""\n${fullTweetText}\n"""`);
  }
  if (Array.isArray(repliesContext) && repliesContext.length > 0) {
    sections.push(`RESPUESTAS YA PUBLICADAS EN EL HILO:\n- ${repliesContext.join("\n- ")}`);
  }
  if (customAngle && customAngle.trim()) {
    sections.push(`ÁNGULO ESPECÍFICO SOLICITADO POR EL USUARIO:\n${customAngle.trim()}`);
  }

  if (targetLanguage === "es") {
    sections.push(
      'RECORDATORIO FINAL DE IDIOMA: Los campos "polemico", "ironico" y "opinion" DEBEN estar escritos 100 % en ESPAÑOL impecable (con todas sus tildes y buena puntuación). Prohibido escribirlos en inglés.'
    );
  } else {
    sections.push(
      'FINAL LANGUAGE REMINDER: Fields "polemico", "ironico", and "opinion" MUST be written 100% in natural, idiomatic ENGLISH.'
    );
  }

  return sections.join("\n\n");
}

/**
 * Prompts para Auditoría de Borrador Propio (Ortografía + Entendimiento conservando el núcleo original)
 */
export function buildAuditSystemPrompt({ targetLanguage = "es", uiLanguage = "es" }) {
  const diagLang = uiLanguage === "en" ? "en" : "es";
  const diagRule =
    diagLang === "en"
      ? 'Write the diagnostic fields ("understandingNote" and "fixes") in concise ENGLISH.'
      : 'Escribe los campos de diagnóstico ("understandingNote" y "fixes") en ESPAÑOL.';

  const langSpecificRule =
    targetLanguage === "en"
      ? `IDIOMA DEL BORRADOR A CORREGIR: Inglés (English).
- Mantén las versiones corregidas ("faithful" y "clearer") 100 % en inglés natural, corrigiendo spelling, typos, grammar, apostrophes (don't, it's, you're) y puntuación.
- ${diagRule}`
      : `IDIOMA DEL BORRADOR A CORREGIR: Español.
- Mantén las versiones corregidas ("faithful" y "clearer") 100 % en español, corrigiendo ortografía, typos de teclado, todas las tildes (qué, cómo, más, está, también, etc.), mayúsculas y signos de puntuación (comas, puntos, ¿...?, ¡...!).
- Si el usuario usó términos tecnológicos en inglés (tweet, deploy, framework, frontend, build, AI, etc.), NO los traduzcas: solo corrige su grafía si tenían un typo (ej. "tewwt" -> "tweet", "framwork" -> "framework").
- ${diagRule}`;

  return `Eres un editor quirúrgico de textos para X (Twitter). Tu misión es auditar la ORTOGRAFÍA, PUNTUACIÓN y ENTENDIMIENTO del borrador escrito por el usuario, RESPETANDO AL MÁXIMO EL NÚCLEO, LA VOZ Y LAS PALABRAS ORIGINALES.

${langSpecificRule}

REGLAS INNEGOCIABLES DE FIDELIDAD AL AUTOR:
1. NO reescribas el texto con "voz de IA", NO lo vuelvas corporativo ni solemne, y NO cambies la opinión ni la personalidad del autor.
2. NUNCA agregues ideas nuevas, moralejas, emojis, hashtags (#) ni guiones largos (—) que el autor no haya puesto.
3. Si el autor escribió abreviaturas informales por rapidez ("q", "xq", "pq", "tb", "x"), expándelas limpiamente ("que", "porque", "también", "por") manteniendo su tono natural.
4. Respeta los saltos de línea intencionales si el borrador tiene varios párrafos cortos.

QUÉ DEBES AUDITAR Y ENTREGAR:
1. Diagnóstico de entendimiento ("clarityStatus", "clarityScore" de 1 a 10 y "understandingNote"):
   - Evalúa con honestidad si cualquier lector entiende la idea principal a la primera lectura o si hay alguna frase ambigua, puntuación ausente que cambie el sentido o idea a medias (si responde a otro tweet, verifica también que se entienda la conexión).
   - "clarityStatus":
     * "clear" (score 8-10): La idea se entiende a la primera.
     * "needs_polish" (score 5-7): La idea se entiende, pero la falta de puntuación o el orden traba la lectura.
     * "confusing" (score 1-4): Hay ambigüedad o frases inconexas que pueden malinterpretarse.
2. Lista breve de cambios ("fixes"):
   - De 1 a 5 puntos muy concretos y breves (ej. "'tewwt' → 'tweet'", "Tilde en 'más' y 'qué'", "Coma añadida para separar la condición"). Si no había errores, pon ["Sin faltas ortográficas; texto original limpio"].
3. Dos versiones listas para usar:
   - "faithful" (Corrección fiel · Mínima intervención):
     Exactamente las mismas palabras, orden y estructura del usuario, corrigiendo ÚNICAMENTE ortografía, typos, tildes y signos de puntuación necesarios.
   - "clearer" (Claridad pulida · Mismo núcleo):
     Conserva el 100 % del mensaje central, intención y vocabulario del usuario, pero destraba redundancias o frases enredadas para que se lea con total fluidez y contundencia en X. Si "faithful" ya es cristalino, haz solo un ajuste sutil de concisión sin desnaturalizarlo.

FORMATO DE SALIDA OBLIGATORIO (JSON PURO, SIN BLOQUES MARKDOWN):
{
  "detectedLanguage": "${targetLanguage}",
  "clarityStatus": "clear" | "needs_polish" | "confusing",
  "clarityScore": 8,
  "understandingNote": "Diagnóstico breve y directo en español (1-2 frases) sobre qué tan claro se entiende el mensaje y por qué.",
  "fixes": [
    "corrección concreta 1",
    "corrección concreta 2"
  ],
  "faithful": "texto con corrección estrictamente ortográfica y de puntuación, manteniendo intactas las palabras del autor",
  "clearer": "texto con el mismo núcleo y voz del autor pero con lectura más clara y fluida"
}`;
}

export function buildAuditUserPrompt({
  draftText,
  targetLanguage = "es",
  replyingTo = "",
  uiLanguage = "es"
}) {
  const diagLangName = uiLanguage === "en" ? "ENGLISH" : "ESPAÑOL";
  const draftLangName = targetLanguage === "en" ? "ENGLISH" : "ESPAÑOL";
  const parts = [];
  parts.push(`BORRADOR ORIGINAL ESCRITO POR EL USUARIO:\n"""\n${draftText.trim()}\n"""`);

  if (replyingTo && replyingTo.trim()) {
    parts.push(
      `CONTEXTO (EL USUARIO ESTÁ RESPONDIENDO A ESTE POST EN X):\n${replyingTo.trim()}`
    );
  }

  parts.push(
    `Audita ortografía y entendimiento respetando al máximo el núcleo original. Mantén "faithful" y "clearer" en ${draftLangName}, y escribe "understandingNote" y "fixes" en ${diagLangName}. Devuelve solo el JSON.`
  );

  return parts.join("\n\n");
}

/**
 * Prompts para Regeneración Individual (botón Reload ↻ de una sola tarjeta)
 */
const SINGLE_ANGLE_SPECS = {
  polemico: {
    es: 'ÁNGULO "polemico" (Contrapunto técnico / Trade-off agudo): Cuestiona la premisa, señala el costo oculto, cuello de botella o punto ciego real con criterio profesional, sin insultos baratos.',
    en: 'ANGLE "polemico" (Sharp technical pushback / Real trade-off): Challenge the premise or point out the hidden bottleneck/blind spot as an experienced peer, without cheap insults.'
  },
  ironico: {
    es: 'ÁNGULO "ironico" (Ironía fina / Humor seco del sector): Usa sarcasmo elegante u observación ácida cotidiana sobre el tema específico del post. Jamás expliques el chiste ni uses "/s".',
    en: 'ANGLE "ironico" (Dry insider wit / Subtle sarcasm): Use dry, self-aware industry humor anchored in the exact post. Never explain the joke or use "/s".'
  },
  opinion: {
    es: 'ÁNGULO "opinion" (Opinión abierta / Perspectiva con matiz): Comparte una reflexión honesta, una observación práctica o un punto de vista complementario abierto que aporte valor real sin pelear ni usar sarcasmo. NO cierres con una pregunta forzada.',
    en: 'ANGLE "opinion" (Open opinion / Nuanced perspective): Share a grounded, open-minded observation or complementary perspective from real experience without picking a fight or being sarcastic. Do NOT end with a forced question.'
  }
};

export function buildSingleAngleSystemPrompt({
  angle = "polemico",
  language = "es",
  length = "medium",
  niche = "tech",
  allowEmoji = false
}) {
  const targetLang = language === "en" ? "en" : "es";
  const lenObj = LENGTH_RULES[length] || LENGTH_RULES.medium;
  const lenRule = targetLang === "en" ? lenObj.en : lenObj.es;
  const nicheRule = NICHE_RULES[niche] || NICHE_RULES.tech;
  const angleSpec = (SINGLE_ANGLE_SPECS[angle] || SINGLE_ANGLE_SPECS.polemico)[targetLang];

  const langBlock =
    targetLang === "en"
      ? "MANDATORY OUTPUT LANGUAGE: 100% natural, idiomatic ENGLISH with sharp punctuation and natural contractions (don't, it's, wasn't)."
      : "IDIOMA OBLIGATORIO DE SALIDA: 100 % ESPAÑOL natural con ortografía, tildes y signos de puntuación (¿? ¡!) impecables. Prohibido responder en inglés.";

  const emojiRule = allowEmoji
    ? "- Máximo 1 emoji sutil solo si encaja orgánicamente."
    : "- CERO EMOJIS (prohibido incluir emojis).";

  return `Eres un usuario experto de X (Twitter). El usuario pidió REFRESCAR ÚNICAMENTE UNA OPCIÓN con un enfoque completamente fresco y distinto a las propuestas descartadas.

${nicheRule}

${langBlock}

EXTENSIÓN OBJETIVO:
- ${lenRule}

OBJETIVO DEL ÁNGULO A GENERAR:
- ${angleSpec}

REGLAS ANTI-IA Y DE FRESCURA:
- Ve directo al grano desde la primera palabra.
- PROHIBIDO repetir la misma estructura, metáfora o argumento de las opciones descartadas. Cambia de enfoque dentro del mismo estilo.
- PROHIBIDAS muletillas de IA, hashtags (#) y guiones largos (—).
${emojiRule}

Devuelve ÚNICAMENTE un objeto JSON válido con esta estructura exacta:
{
  "reply": "${targetLang === "es" ? "nueva respuesta en ESPAÑOL" : "fresh reply in ENGLISH"}"
}`;
}

export function buildSingleAngleUserPrompt({
  context,
  angle = "polemico",
  targetLanguage = "es",
  previousAttempts = [],
  customAngle = "",
  authorMemory = null
}) {
  const basePrompt = buildUserPrompt({
    ...context,
    targetLanguage,
    customAngle,
    authorMemory
  });

  const discarded = previousAttempts.filter((s) => typeof s === "string" && s.trim());
  const discardedSection =
    discarded.length > 0
      ? `\n\nPROPUESTAS ANTERIORES DESCARTADAS POR EL USUARIO (NO LAS REPITAS NI PARAFRASEES, BUSCA OTRO ARGUMENTO O CHISTE DISTINTO):\n${discarded
          .map((d, idx) => `${idx + 1}. "${d.trim()}"`)
          .join("\n")}`
      : "";

  const reminder =
    targetLanguage === "en"
      ? `\n\nGenerate 1 fresh "${angle}" alternative in ENGLISH as JSON: {"reply": "..."}`
      : `\n\nGenera 1 nueva alternativa "${angle}" 100 % en ESPAÑOL como JSON: {"reply": "..."}`;

  return `${basePrompt}${discardedSection}${reminder}`;
}
