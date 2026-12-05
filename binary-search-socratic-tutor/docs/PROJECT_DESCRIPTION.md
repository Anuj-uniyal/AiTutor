<!-- Requirements: R1-R10, S1-S7 -->
# Binary Search Socratic Tutor — Project Description

Binary Search Socratic Tutor (Teach, Don't Tell) guides learners to explain Binary Search on a fixed sorted array (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`) without revealing answers prematurely. Built on the core principle **"AI judges and teaches; the application decides what is allowed,"** the Node.js 20+ ESM backend enforces a strict 3-turn, 2-hint, 1-clarification flow using HMAC-SHA256 signed stateless tokens (`SESSION_SECRET`) and zero databases. Google Gemini provides Concept-Card-grounded JSON evaluations protected by a deterministic pre-AI injection gate, strict schema validation, answer-leak and duplicate-hint guards, and a labelled rule-based fallback on provider failure. Understanding levels (`Demonstrated Understanding`, `Developing`, `Getting Started`) and a single next step are derived strictly in code. The vanilla HTML/CSS/JS frontend offers an accessible, CSP-hardened interface, post-completion SVG trace visualiser, and 62 automated `node:test` checks.

*(Word count: 132 words)*
