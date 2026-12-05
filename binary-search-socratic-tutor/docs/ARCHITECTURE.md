<!-- Requirements: R1, R2, R4, R5, R6, R9, S1, S2, S4 -->
# Architecture — Binary Search Socratic Tutor

> **Core Principle:** **AI judges and teaches; the application decides what is allowed.**

## 1. Design Philosophy

LLMs are used strictly for **semantic judgement** (assessing learner reasoning against the Concept Card checkpoints and misconceptions) and **pedagogical phrasing** (writing concise Socratic hints, neutral clarifications, and explanations). All **state transitions, turn/hint/clarification caps, reveal rules, and understanding labels** live in deterministic, side-effect-free JavaScript modules.

## 2. Module Map

- **`/src/content/`**
  - `conceptCard.js`: Deep-frozen `CONCEPT_CARD` (objective, checkpoints `C1..C5`, Hint 1/2 guidance, extension idea, 6 sample cases, 3 sample answers, 8 misconception categories) and `buildGroundingText()`.
  - `practiceProblem.js`: Deep-frozen `PRACTICE_PROBLEM` (`[3,8,12,17,23,31,38,42,56]`, target `31`, expected index `5`), pure `computeTrace(array, target)`, and `getPublicProblem()` (strips `expectedIndex` and `referenceTrace`).
- **`/src/engine/`**
  - `runState.js`: `createRun()`, `toPublicState()`, `RunCompletedError`, `MAX_TURNS = 3`, `MAX_HINTS = 2`, `MAX_CLARIFICATIONS = 1`.
  - `flow.js`: `decideAllowedActions(state, inputKind)`, `nextHintNumber(state)`, and `applyTurn(state, inputKind, aiVerdict, learnerExcerpt)`. Overrides any AI action outside `allowedActions` and logs every override in `overrideLog`.
  - `labels.js`: `deriveLabel(state)`, `stripPercentages()`, `selectNextStep()`, and `buildSummary(state, aiVerdict)` (attaches `solution` and visual array data **only** when `state.solutionRevealed === true`).
- **`/src/safety/`**
  - `inputGate.js`: Pre-AI deterministic sanitizer and classifier (`MAX_INPUT_CHARS = 1500`, control-char stripping, `empty`, `injection`, `solution_request`, `attempt`).
- **`/src/security/`**
  - `stateToken.js`: `signState()` and `verifyState()` using HMAC-SHA256 (`SESSION_SECRET`), base64url envelope with `2h` expiry, `crypto.timingSafeEqual`, and automatic rejection of completed-state tokens (`409 RUN_COMPLETED`).
- **`/src/ai/`**
  - `prompts.js`: Builds the 4-layer prompt (`L1 SYSTEM`, `L2 GROUNDING`, `L3 RUN CONTEXT`, `L4 LEARNER INPUT`).
  - `provider.js`: Injectable Gemini REST client (`responseMimeType: application/json`, `temperature: 0.3`, `12s` timeout, 1 retry on 429/5xx, `x-goog-api-key` header).
  - `schema.js`: Strict hand-written validator + HTML/Markdown stripper (`<=90` words tutorMessage, `<=40` words evidenceNote).
  - `guards.js`: Orchestrates provider call, schema check, `'correct'` sanity check (`matchesCompleteTrace`), leak detection, near-duplicate hint detection (`>0.7` overlap), 1 regeneration, and fallback transition.
  - `fallback.js`: Deterministic rule-based tutor used only on provider failure or exhausted regeneration.
- **`/src/api/` & `/api/`**
  - `api/start.js`, `api/turn.js`, `api/solution.js`: Vercel-compatible serverless handlers delegating to `src/api/pipeline.js`.
  - `src/server.js`: Zero-dependency local Node HTTP server wrapping `/api/*` and serving `/public/*` with strict CSP headers.
- **`/public/` & `/public/js/` & `/public/vendor/`**
  - `index.html`, `styles.css`: Apple-inspired `:root` token system, 8px spacing, frosted glass cards with WCAG AA scrims, CSS `preserve-3d` 9-slab array rail, 3D progress pips, horizontal mobile scroll-snap, `prefers-reduced-motion` & `forced-colors` fallbacks.
  - `app.js`: Main UI orchestrator keeping `stateToken` strictly in closure memory and rendering all text via `textContent` / `createElement`.
  - `js/capability.js`: Evaluates WebGL availability, `?lite=1`, `saveData`, low-power cores, mobile viewport, and `prefers-reduced-motion` for graceful 3-tier degradation.
  - `js/tilt.js`: rAF-throttled pointer parallax (`--px`, `--py`), `<=8°` slab tilt + glare, `<=6px` magnetic pill hover, and safe passive gyro orientation.
  - `js/motion.js`: Lazy-loaded GSAP (`public/vendor/gsap/`) depth choreography and card transitions (no scroll trapping).
  - `js/scene3d.js`: Lazy-loaded Three.js (`public/vendor/three/`) `InstancedMesh` (`<=54` slabs), DPR capped at `2` (`1.5` mobile), paused on `visibilitychange`/`IntersectionObserver`, non-leaking progress glow only.
  - `js/traceVisualizer.js`: Post-completion 3D array rail playback (`Play/Pause/Prev/Next/Reset`) with `aria-live` narration, mounted strictly from `summary.solution.steps` (falls back to static table under reduced-motion).
  - `vendor/`: Pinned `three@0.170.0` (MIT) and `gsap@3.12.5` (GreenSock Standard License) with `LICENSE` files and `vendor/README.md`.

## 3. Request Pipeline (`/api/turn`)

1. Enforce `POST`, best-effort per-IP rate limit (`40 req / 60s`), and `4KB` (`4096` byte) max request body.
2. Verify `stateToken` signature, expiry, and `status === 'active'`.
3. Classify `message` + `showSolution` in `inputGate.classifyInput()`.
4. Compute `allowedActions` via `flow.decideAllowedActions(state, inputKind)`.
5. For `attempt` inputs, call Gemini with layered prompt and run `guards.evaluateTurnWithGuards()` (falling back to `fallback.js` only on provider failure or double invalid schema).
6. Apply transition via `flow.applyTurn()`, which overrides any disallowed AI action and updates immutable counters.
7. If `status === 'completed'`, derive understanding label and single next step via `labels.buildSummary()`.
8. Re-sign updated state into a fresh `stateToken` and return safe JSON with `Cache-Control: no-store` and security headers.
