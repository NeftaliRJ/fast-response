<div align="center">
  <img src="assets/logo.png" alt="Fast Response Logo" width="88" height="88" style="border-radius: 18px;" />

  # Fast Response

  **Context-aware X (Twitter) engagement strategist, humanized reply generator, and surgical draft auditor.**

  [![Manifest V3](https://img.shields.io/badge/Chrome-Manifest_V3-111111?style=flat-square&logo=googlechrome&logoColor=white)](#installation)
  [![Local-First](https://img.shields.io/badge/Architecture-Local--First_·_Zero_Backend-111111?style=flat-square)](#privacy--security)
  [![Providers](https://img.shields.io/badge/LLM-Gemini_·_OpenAI_·_Claude_·_Groq_·_Ollama-111111?style=flat-square)](#supported-ai-providers)
  [![UI Languages](https://img.shields.io/badge/UI-English_&_Español-111111?style=flat-square)](#bilingual-interface--language-detection)
  [![License: MIT](https://img.shields.io/badge/License-MIT-111111?style=flat-square)](LICENSE)
</div>

<br />

![Fast Response running side-by-side on X (4K UHD)](assets/demo-4k.png)

---

## Why Fast Response?

Most "AI social reply" extensions produce obvious AI slop: generic praise (*"Great point!"*), em-dash clichés, hashtags, misread author context, and robotic interview questions appended to every post—often on 16-hour-old promotional threads where replying yields zero visibility.

**Fast Response** takes a local-first, editorial approach built around Chrome's native **Side Panel**:

1. **It tells you when *not* to reply:** Before you spend time commenting, it evaluates post recency, thread saturation, and author intent to give you an honest **1–10 Opportunity Score**.
2. **It understands *who* wrote the post:** It extracts live DOM metadata (`@handle`, display name, bio, timestamp, engagement counts, `@mentions`, quoted posts, and thread replies) and builds a **persistent local Knowledge Base** of authors and your own past replies.
3. **It audits your own writing without rewriting your personality:** When you write your own tweet or reply, **Audit Draft** fixes spelling, accents, and clarity at low temperature (`0.3`) while keeping your exact voice and core idea intact.

---

## Key Features

### 1. Opportunity Diagnosis (`1–10` Engagement Triage)
- Inspects post age (flagging stale threads vs. fresh `< 90m` windows), reply saturation, and post structure (open technical debate vs. closed self-promotion or viral noise).
- Outputs a frank verdict (**Worth replying**, **Selective opportunity**, or **Low engagement return**) so you focus only on high-signal conversations.

### 2. Three Humanized Angles + Per-Card Retry (`↻`)
Strict anti-LLM prompt engineering eliminates hashtags, em-dashes (`—`), filler openers, and forced emojis (0 emojis by default):
- **`01 · Controversial`** — Sharp technical pushback pointing out real-world trade-offs, scaling bottlenecks, or overlooked blind spots without cheap insults.
- **`02 · Ironic`** — Dry insider wit anchored in the post's specific dynamic (never explains the joke).
- **`03 · Open Take`** — Grounded, nuanced perspective from practical experience—no forced survey questions at the end.
- **Single-Card `↻ Retry`** — Refresh any individual card without losing the other two; prior discarded drafts are passed as negative constraints to guarantee a genuinely fresh angle.

### 3. Surgical Draft Auditor (`Audit Draft` Tab)
- **Pull directly from X:** Click **Pull draft from X** to read whatever you are currently typing inside X's reply or post composer (automatically attaching the parent post you are replying to for context).
- **Comprehension & Spelling Diagnosis:** Scores first-read clarity (`1–10`) and lists exact grammar, typo, accent, and punctuation fixes as scannable chips.
- **Two Fidelity Levels:**
  - **`01 · Faithful to original`** — Keeps 95–100% of your exact words and phrasing, fixing *only* typos, accents, and punctuation.
  - **`02 · Polished clarity`** — Preserves 100% of your core thesis and voice while untangling awkward syntax for smoother reading.

### 4. Persistent Local Knowledge Base (`Memory` Tab)
- **Automatic Author Cache:** Remembers every analyzed `@handle`, their AI-learned profile, visible bio, and recent posts so future suggestions connect recurring themes.
- **Custom Author Notes:** Attach persistent personal notes to any account (e.g., *"T3 founder, TypeScript/React, cares deeply about sub-50ms UI latency"*).
- **Personal Voice Calibration:** Whenever you click **Copy** or **Insert in X**, your chosen reply is logged locally so future generations adapt to your preferred tone and avoid repeating arguments to the same author.
- **Full Ownership:** Search, edit, delete entries, or export your entire Knowledge Base as a `.json` backup anytime.

### 5. Native Draft.js Composer Integration
- Injects or replaces drafts inside X's React/Draft.js editor (`[data-testid="tweetTextarea_0"]`) via synthetic `ClipboardEvent("paste")` transfers—preventing duplicate DOM nodes or ghost placeholder bugs, and **never** auto-submitting posts behind your back.

### 6. Bilingual Interface & Smart Language Lock
- **Interface Language (`English` / `Español`):** Switch the entire UI and diagnostic language instantly inside **Settings**.
- **Output Language (`Auto` / `ES` / `EN`):** Grammar-aware pre-detection (`Auto·EN` / `Auto·ES`) accurately distinguishes Spanish posts containing English developer jargon (*deploy, build, wrapper, framework*) from English posts, keeping prompts free of cross-language contamination.

---

## Supported AI Providers

Choose from a built-in curated **Model Catalog** or click **`↻ Sync API`** in Settings to fetch live models enabled on your account:

| Provider | Default Recommended Models | Notes |
| :--- | :--- | :--- |
| **Google Gemini** | `gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-2.5-flash-lite` | Free tier available via [Google AI Studio](https://aistudio.google.com/) |
| **OpenAI** | `gpt-4.1-mini`, `gpt-4.1`, `gpt-4o` | Supports custom OpenAI-compatible Base URLs |
| **Anthropic Claude** | `claude-sonnet-4-20250514`, `claude-3-7-sonnet-latest` | Direct browser access from extension context |
| **Groq** | `llama-3.3-70b-versatile`, `qwen-qwq-32b` | Ultra-low latency inference |
| **Ollama (Local)** | `llama3.3`, `llama3.1`, `qwen2.5:14b`, `gemma3:12b` | 100% offline/local — no API key required |

> **Using Ollama locally:** Start Ollama allowing Chrome Extension origins so the Side Panel can connect to `localhost:11434`:
> ```bash
> OLLAMA_ORIGINS="chrome-extension://*" ollama serve
> ```

---

## Installation

1. Clone or download this repository:
   ```bash
   git clone https://github.com/NeftaliRJ/fast-response.git
   ```
2. Open Google Chrome (or any Chromium browser: Arc, Brave, Edge) and navigate to:
   ```text
   chrome://extensions
   ```
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `fast-response` folder.
5. Click the **Fast Response** icon in your browser toolbar to open the **Side Panel**, configure your preferred AI provider & interface language (`English` or `Español`), and click **Save settings**.

---

## Usage Workflow

- **Auto-Capture on Highlight:** With the Side Panel open, simply highlight any tweet or webpage text with your mouse—it populates automatically.
- **One-Click Active Post Capture:** Click **Capture new post** on any X thread or feed to extract the primary visible post and all author/engagement metadata without highlighting.
- **Right-Click Context Menu:** Highlight text anywhere → Right-click → **Analyze with Fast Response**.
- **Keyboard Shortcut:** Press `Cmd + Enter` (macOS) or `Ctrl + Enter` (Windows/Linux) inside the Side Panel to run analysis or draft auditing immediately.

---

## Project Structure

```text
fast-response/
├── manifest.json     # Chrome Extension Manifest V3 configuration
├── background.js     # Service worker: tab coordination, context menu & script injection
├── content.js        # X/Twitter DOM context scraper & native Draft.js composer bridge
├── sidepanel.html    # Minimalist 3-tier Side Panel markup (Replies, Audit, Memory)
├── sidepanel.css     # Dark editorial design system & 3-tier elevation hierarchy
├── sidepanel.js      # Reactive UI state, live timers, cancellation & i18n bindings
├── ai-client.js      # Direct multi-provider LLM client with 42s timeout & JSON parser
├── prompts.js        # Anti-AI prompt engineering, engagement rubric & language detector
├── models.js         # Curated model catalog + live /models API synchronization
├── kb-store.js       # Persistent local Knowledge Base (authors, posts & interactions)
├── i18n.js           # Full English & Spanish UI dictionary
├── icons/            # Toolbar & extension icons (16, 32, 48, 128 px)
└── assets/           # Brand logo & README live demo screenshot
```

---

## Privacy & Security

- **Zero Backend / Zero Telemetry:** Fast Response has no intermediate servers, analytics, or tracking scripts.
- **Local Storage Only:** Your API keys, preferences, and Knowledge Base live exclusively in your browser's local extension storage (`chrome.storage.local`) and are only used to make direct HTTPS requests from your browser to the AI provider you select (or `localhost` with Ollama).
- **Human-in-the-Loop:** The extension never clicks "Post/Reply" automatically; **Insert in X** only populates the composer so you always review and publish on your own terms.

---

## Contributing

Contributions, issue reports, and prompt refinements are welcome!

1. Fork the repository.
2. Create a feature branch (`git checkout -b feat/your-improvement`).
3. Test your changes locally via `chrome://extensions` → **Reload (`↻`)**.
4. Open a Pull Request describing your changes.

---

## License

Released under the [MIT License](LICENSE).
