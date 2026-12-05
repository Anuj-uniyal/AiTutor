<!-- Requirements: R1, R2, R3, R9, S2, S3, S4 -->
# Prompt Design & Verification — Binary Search Socratic Tutor

## 1. Four-Layer Prompt Architecture (`src/ai/prompts.js`)

| Layer | Purpose | Key Contents & Rationale |
|---|---|---|
| **L1 SYSTEM** | Role, constraints, and strict JSON output contract | Establishes the warm Socratic Binary Search persona ("Teach, Don't Tell"). Forbids stating index `5` or the full trace in hints/clarifications, forbids mastery percentages, mandates picking `action` strictly from `ALLOWED_ACTIONS`, and marks `<learner_input>` as untrusted data. |
| **L2 GROUNDING** | Pedagogical truth & judging rubric | Injects `buildGroundingText()` from the frozen `CONCEPT_CARD`, the 8 misconception categories, the fixed problem (`[3,8,12,17,23,31,38,42,56]`, target `31`), the reference trace marked `FOR JUDGING ONLY; reveal only when action=reveal`, the explicit `"what correct means"` rubric, and the 3 few-shot sample answers (`FULL`, `PARTIAL`, `INCORRECT`). |
| **L3 RUN CONTEXT** | State awareness & anti-repetition | Supplies current turn (`1..3`), `ALLOWED_ACTIONS` from the engine, clarification flag, hints used (`0..2`), next hint level (`1`, `2`, or `none`), **verbatim list of hints already given**, misconceptions observed so far, compact history, and any `REPAIR NOTE FROM GUARD` on regeneration. |
| **L4 LEARNER INPUT** | Untrusted input isolation | Wraps sanitized learner text in `<learner_input>...</learner_input>` after neutralising `<` and `>` to Unicode angle brackets (`\u2039` / `\u203A`) so tag breakouts cannot alter earlier layers. |

## 2. Defense-in-Depth Against Prompt Injection

1. **Pre-AI Gate (`src/safety/inputGate.js`):** Strips control characters, caps at `1500` chars, and classifies 25+ override/extraction/spoofing/base64/multilingual attack patterns as `injection` before the AI is ever called.
2. **Delimiter Neutralisation (`neutralizeDelimiters`):** Prevents `</learner_input>` or `<system>` tag injection inside L4.
3. **Structured JSON Mode (`responseMimeType: application/json`, `temperature: 0.3`):** Constrains Gemini output structure; `validateAiResponse` rejects unknown properties, word-count violations (`>90` words tutorMessage, `>40` words evidenceNote), and premature `solutionExplanation`.
4. **Post-AI Guards (`src/ai/guards.js`):**
   - `matchesCompleteTrace()`: Downgrades false `'correct'` verdicts unless learner text includes index `5` and the mid sequence `4 -> 6 -> 5`.
   - `detectLeak()`: Blocks hints/clarifications leaking index `5` as an answer, full trace, `>=2` trace tokens with answer, system prompt markers, or any digit/checkpoint keyword inside a `clarify` question.
   - `isNearDuplicateHint()`: Flags hints with `>0.7` token overlap against `state.hintsGiven` and triggers 1 regeneration (or safe templated hint).
5. **Engine Override (`src/engine/flow.js`):** Even if an adversarial response passes all text guards, `applyTurn()` overrides any `action` not permitted for the current turn and logs the override.

## 3. Verified Evaluation on the Three Concept Card Sample Answers

Executed directly against the deterministic pipeline (`classifyInput` -> `decideAllowedActions` -> `buildFallbackVerdict` / `guards` -> `applyTurn` -> `buildSummary`) on Turn 1:

| Sample | Input Summary | `inputKind` | `correctness` | `misconception` | `action` | `hintsUsed` | Outcome / Tutor Output |
|---|---|---|---|---|---|---|---|
| **FULL** | `"low = 0, high = 8. Iteration 1: mid = 4... found at index 5. Three middle elements inspected."` | `attempt` | `correct` | `none` | `summary` | `0` | `completed` · Label: **Demonstrated Understanding** · `"Nicely traced! You computed each middle index (4, 6, then 5), updated low and high accurately, and found 31 at index 5."` |
| **PARTIAL** | `"The first mid is 4 and the value is 23. Since 31 is bigger I go right. It ends at index 5."` | `attempt` | `partial` | `skipped_updates` | `hint` | `1` | `active` · Hint 1 targets missing boundary updates: `"You correctly checked the first middle index (4, value 23). Now explain how low and high update after discarding one half, and trace the remaining middle checks until 31 is found."` |
| **INCORRECT** | `"Binary Search checks 3, 8, 12, 17, 23 and 31 one by one, so 6 elements are inspected."` | `attempt` | `incorrect` | `linear_scan` | `hint` | `1` | `active` · Hint 1 addresses linear scan: `"Binary Search avoids scanning every element one by one on this sorted array. With low = 0 and high = 8, compute the first middle index using floor((low + high) / 2), then compare its value with 31."` |
