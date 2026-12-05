# CORTEXA — Interactive 3D Socratic AI Tutor

> **Core Principle:** *AI judges and teaches; the application code enforces rules, hint budgets, security boundaries, and mastery outcomes.*

CORTEXA is a guarded, interactive 3D CS/DSA learning assistant built for deep conceptual understanding rather than shortcut answers. Learners trace data structures, algorithms, complexity graphs, and step-by-step reasoning across **8 interactive CS tracks**, with **WebGL 3D visualization**, **SVG complexity & decision graphs**, **Web Speech API voice I/O**, and an **HMAC-signed, injection-hardened Socratic engine**.

---

## 1. Chosen Challenge Vertical

- **Vertical:** **EdTech / Socratic STEM & Computer Science AI Tutor** (`Teach, Don't Tell` — Data Structures, Algorithms, & Core CS).
- **Problem Addressed:** Standard AI chatbots immediately hand over solutions or let learners extract answers via prompt injection. CORTEXA flips that dynamic: it probes the learner's reasoning, catches specific misconceptions (e.g., linear-scan confusion, off-by-one boundaries, recursion base-case omissions), caps progressive help at **4 turns / 1 clarification / 2 hints** (`Clarifying Question -> Hint 1 -> Hint 2 -> Answer`), and computes evidence-based mastery labels strictly in application code.

---

## 2. Approach & Logical Decision-Making

1. **Application-Enforced Socratic State Machine (`binary-search-socratic-tutor/src/engine/`):**
   - `decideAllowedActions()` computes allowable transitions from verified run counters (`turn`, `hintsUsed`, `clarificationUsed`).
   - `applyTurn()` strictly overrides any illegal LLM action (such as premature `reveal` on Turn 1 or unearned `summary`), preventing solution leaks even if an adversarial response arrives.
   - `deriveLabel()` computes final feedback levels deterministically in code (`Demonstrated Understanding`, `Developing`, `Getting Started`) rather than trusting LLM self-scoring.
2. **Defense-in-Depth AI & Security Pipeline:**
   - **Signed Stateless State (`src/security/stateToken.js`):** Run counters travel inside HMAC-SHA256 tokens signed with `SESSION_SECRET` (`crypto.timingSafeEqual`, 2-hour expiry, completed-run replay rejection). Client overrides are ignored.
   - **Pre-AI Input Gate (`src/safety/inputGate.js`):** Caps inputs at `1500 chars` (4 KB HTTP body limit), strips control characters, classifies empty/whitespace submissions, and blocks 25+ prompt-injection patterns *before* calling the LLM.
   - **4-Layer Prompt & Guard Layer (`src/ai/prompts.js`, `src/ai/guards.js`):** Delimiter-neutralized `<learner_input>`, strict JSON schema validation, anti-leak checks, near-duplicate hint detection (`>0.7` token overlap), single bounded regeneration, and automatic labelled rule-based fallback (`src/ai/fallback.js`).
3. **Extensible Multi-Concept 3D Frontend (`cortexa-3d-ui/`):**
   - Built on React 18, Tailwind CSS, GSAP, React Three Fiber (`@react-three/fiber` / `three`), and `@react-three/drei`.
   - Driven by a centralized topic registry (`src/data/topics.js`) covering **8 interactive CS tracks**: **Binary Search**, **Merge Sort**, **BFS Traversal**, **Stack & Call Frames**, **Dynamic Programming**, **BST & Trees**, **Hash Maps & Sets**, and **Sliding Window**.
   - Multi-page architecture separating **Overview (`/`)**, **Capabilities Studio (`/capabilities`)**, **Visual Graphs & Voice (`/graphs`)**, and the **Light-Themed Live 3D Tutor Lab (`/tutor`)**.

---

## 3. How the Solution Works

### Repository Layout

| Directory | Purpose | Stack |
|---|---|---|
| [`binary-search-socratic-tutor/`](./binary-search-socratic-tutor) | Socratic Tutor backend API, security guards, rule engine, 68-test suite, and CSP-safe standalone vanilla 3D app | Zero-dependency Node.js (`>=18`), Gemini REST API, HMAC-SHA256 |
| [`cortexa-3d-ui/`](./cortexa-3d-ui) | Interactive multi-concept 3D frontend wired to the tutor API middleware in `vite.config.js` | React 18, Vite 5, Tailwind CSS, GSAP, Three.js / R3F, Web Speech API |

### Running Locally

```bash
# 1. Run backend & UI tests (74 tests total, zero API keys required — uses deterministic mocks/fallbacks)
npm test

# 2. Start the standalone Tutor API / vanilla server on http://localhost:3000
cd binary-search-socratic-tutor
cp .env.example .env   # Optional: add GEMINI_API_KEY & SESSION_SECRET (works cleanly offline via fallback too)
npm start

# 3. Start the CORTEXA 3D React Workspace on http://localhost:5173
cd ../cortexa-3d-ui
npm install
npm run dev
```

Open **http://localhost:5173/** to explore:
- **Overview (`/`):** 3D crystalline centerpiece + filterable 8-concept catalog + workflow cards.
- **Capabilities (`/capabilities`):** Topic-aware concept explorer, `Socratic` / `Voice AI` toggle, step simulator, and checkpoint bars (`C1–C5`).
- **Graphs & Voice (`/graphs`):** Complexity scaling charts (`O(1)`, `O(log n)`, `O(V+E)`, `O(n log n)`), general branching trees (non-leaking prior to completion), and Speech Synthesis walkthroughs.
- **Live 3D Tutor Lab (`/tutor`):** Enlarged interactive 3D slabs & floating concept nodes, node zoom inspector, Web Speech mic dictation & readout, live Socratic dialogue, step-by-step **3D Trace Playback**, and a **Practice New Problems** column generating verified fresh exercises per topic (`Easy`/`Medium`/`Hard` + instant checker).

---

## 4. Assumptions Made

1. **AI Provider Availability:** When `GEMINI_API_KEY` is omitted or the Gemini free-tier endpoint times out / rate-limits (`429`/`5xx`), `/api/turn` cleanly transitions to the deterministic misconception-aware fallback (`fallback: true`) while preserving all Socratic rules and turn/hint caps.
2. **Backend vs Client Concept Evaluators:** `Binary Search` executes end-to-end against the live `/api/start`, `/api/turn`, and `/api/solution` serverless handlers in `binary-search-socratic-tutor`; the 7 additional extensible tracks (`Merge Sort`, `BFS`, `Stack Frames`, `Dynamic Programming`, `BST & Trees`, `Hash Maps`, `Sliding Window`) execute via the mirrored 4-turn evaluator (`cortexa-3d-ui/src/utils/socraticLocalEngine.js`).
3. **Browser Capabilities:** Interactive 3D rendering gracefully degrades via `CanvasErrorBoundary` if WebGL is unavailable, `prefers-reduced-motion` disables heavy transforms, and Speech Dictation (`SpeechRecognition`) / Narration (`speechSynthesis`) show non-blocking status feedback in unsupported browsers.
4. **In-Process Vite API Middleware:** `cortexa-3d-ui/vite.config.js` invokes `../binary-search-socratic-tutor/api/*.js` handlers directly in dev middleware alongside HTTP proxy fallback so API endpoints work reliably across restricted environments.

---

## 5. Verification & Test Coverage

- **Backend / Security / Static Checks (`binary-search-socratic-tutor`):** `npm test` -> **68 passed / 0 failed across 18 suites** (`node --test tests/*.test.js`), covering schema validation, prompt-injection defense (`>=25` vectors + hostile mock LLM), HMAC state tokens, timeout/retry fallbacks, and pre-completion leak prevention.
- **UI Concept Registry & Evaluator (`cortexa-3d-ui`):** `npm test` -> **6 passed / 0 failed across 4 suites**, validating all 8 topic datasets, 4-turn evaluator state rules (`Clarify -> Hint 1 -> Hint 2 -> Answer`), and verified practice problem bank.
