import React from 'react';
import { getTopicById } from '../data/topics';

/**
 * Light-themed SVG Graph & Decision-Tree Explainer working dynamically for EVERY CS/DSA concept.
 * Strictly preserves the no-leak rule prior to completion + solution reveal.
 */
export default function VisualExplainerGraph({
  topicId = 'binary-search',
  traceSteps,
  traceIdx,
  onSelectTraceIdx,
  onSpeakText,
  speechSupported
}) {
  const topic = getTopicById(topicId);
  const hasSolutionTrace = Array.isArray(traceSteps) && traceSteps.length > 0;
  const activeStep = hasSolutionTrace ? traceSteps[traceIdx] || traceSteps[0] : null;

  const visualNarration = hasSolutionTrace
    ? activeStep.note
      ? `Trace Graph Step ${activeStep.step}: ${activeStep.note}`
      : activeStep.decision === 'found'
        ? `Trace Graph Step ${activeStep.step}: range narrowed to index ${activeStep.mid}, value ${activeStep.value}, target found.`
        : activeStep.decision === 'discard_left'
          ? `Trace Graph Step ${activeStep.step}: range ${activeStep.low} to ${activeStep.high}, mid is ${activeStep.mid} with value ${activeStep.value}. Target is greater, so low updates to ${activeStep.nextLow}.`
          : `Trace Graph Step ${activeStep.step}: range ${activeStep.low} to ${activeStep.high}, mid is ${activeStep.mid} with value ${activeStep.value}. Target is smaller, so high updates to ${activeStep.nextHigh}.`
    : topic.graphNarration;

  const maxBaseline = Math.max(...topic.complexityCurve.map((p) => p.baseline), 1);

  return (
    <section
      id="visual-graph-panel"
      aria-label="Visual Concept Graph Explainer"
      className="glass-tutor-light rounded-2xl p-4 text-slate-900 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-indigo-700">
            {hasSolutionTrace
              ? `${topic.name} · Live Trace Graph`
              : `${topic.name} · Visual Concept & Complexity Graph`}
          </p>
          <h3 className="font-display text-base font-extrabold text-slate-900">
            {hasSolutionTrace
              ? `Step-by-Step Execution (${traceIdx + 1} of ${traceSteps.length})`
              : `${topic.complexity} Scaling vs ${topic.baselineComplexity}`}
          </h3>
        </div>

        {speechSupported && (
          <button
            type="button"
            onClick={() => onSpeakText(visualNarration)}
            className="min-h-[34px] cursor-pointer rounded-full border border-indigo-200 bg-white px-3 font-mono text-[11px] font-bold text-indigo-800 shadow-sm transition hover:border-indigo-400 hover:bg-indigo-50"
          >
            🔊 Explain Visually
          </button>
        )}
      </div>

      {hasSolutionTrace ? (
        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-semibold text-slate-700">
              Active bounds: [{activeStep.low}..{activeStep.high}] · mid={activeStep.mid} (val={activeStep.value})
            </span>
            <div className="flex gap-1.5">
              {traceSteps.map((s, idx) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => onSelectTraceIdx(idx)}
                  className={`min-h-[30px] cursor-pointer rounded-lg border px-2.5 font-mono text-xs font-bold transition ${
                    traceIdx === idx
                      ? 'btn-gradient-primary border-transparent'
                      : 'border-indigo-200 bg-white text-slate-700 hover:bg-indigo-50'
                  }`}
                >
                  Step {s.step}
                </button>
              ))}
            </div>
          </div>

          <svg
            viewBox="0 0 560 120"
            className="w-full rounded-xl border border-indigo-100 bg-slate-50/90 p-2"
            role="img"
            aria-label={`${topic.name} reference trace progression graph`}
          >
            <line x1="90" y1="60" x2="280" y2="60" stroke="#cbd5e1" strokeWidth="3" />
            <line x1="280" y1="60" x2="470" y2="60" stroke="#cbd5e1" strokeWidth="3" />

            {traceSteps.map((s, idx) => {
              const cx = 90 + idx * 190;
              const isCurrent = idx === traceIdx;
              const isFound = s.decision === 'found';
              const stroke = isFound ? '#059669' : isCurrent ? '#4f46e5' : '#94a3b8';
              const fill = isFound && isCurrent ? '#d1fae5' : isCurrent ? '#e0e7ff' : '#ffffff';
              const subText =
                s.badgeNote ||
                (s.decision === 'found'
                  ? 'Goal Reached'
                  : s.decision === 'discard_left'
                    ? `Next -> [${s.nextLow}..${s.high}]`
                    : `Next -> [${s.low}..${s.nextHigh}]`);

              return (
                <g key={s.step}>
                  <rect
                    x={cx - 72}
                    y="22"
                    width="144"
                    height="76"
                    rx="14"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isCurrent ? 3 : 1.5}
                  />
                  <text x={cx} y="43" textAnchor="middle" fontSize="11" fontWeight="700" fill="#312e81">
                    STEP {s.step} · [{s.low}..{s.high}]
                  </text>
                  <text x={cx} y="64" textAnchor="middle" fontSize="13" fontWeight="800" fill="#0f172a">
                    focus={s.mid} (val {s.value})
                  </text>
                  <text x={cx} y="83" textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
                    {subText}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Left SVG: Baseline vs Optimized Curve */}
          <div className="rounded-xl border border-indigo-100 bg-slate-50/90 p-3">
            <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-600">
              Operations vs Input Size ({topic.complexity})
            </p>
            <svg viewBox="0 0 260 118" className="w-full" role="img" aria-label={`${topic.name} complexity comparison graph`}>
              <line x1="28" y1="96" x2="246" y2="96" stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1="28" y1="12" x2="28" y2="96" stroke="#cbd5e1" strokeWidth="1.5" />

              <polyline
                fill="none"
                stroke="#94a3b8"
                strokeWidth="2.5"
                strokeDasharray="4 3"
                points={topic.complexityCurve
                  .map((p, idx) => `${38 + idx * 50},${92 - Math.round((p.baseline / maxBaseline) * 76)}`)
                  .join(' ')}
              />
              <polyline
                fill="none"
                stroke="#4f46e5"
                strokeWidth="3"
                points={topic.complexityCurve
                  .map((p, idx) => `${38 + idx * 50},${92 - Math.round((p.fast / maxBaseline) * 76)}`)
                  .join(' ')}
              />

              {topic.complexityCurve.map((p, idx) => {
                const x = 38 + idx * 50;
                const yBin = 92 - Math.round((p.fast / maxBaseline) * 76);
                return (
                  <g key={p.n}>
                    <circle cx={x} cy={yBin} r="3.5" fill="#0891b2" />
                    <text x={x} y="110" textAnchor="middle" fontSize="9" fontWeight="600" fill="#64748b">
                      N={p.n}
                    </text>
                  </g>
                );
              })}

              <text x="108" y="24" fontSize="9.5" fontWeight="700" fill="#475569">
                {topic.baselineComplexity}
              </text>
              <text x="242" y="72" textAnchor="end" fontSize="9.5" fontWeight="800" fill="#4f46e5">
                {topic.complexity}
              </text>
            </svg>
          </div>

          {/* Right SVG: General Decision Tree */}
          <div className="rounded-xl border border-indigo-100 bg-slate-50/90 p-3">
            <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-600">
              {topic.name} Decision Logic
            </p>
            <svg viewBox="0 0 260 118" className="w-full" role="img" aria-label={`${topic.name} decision tree`}>
              <line x1="130" y1="32" x2="52" y2="76" stroke="#818cf8" strokeWidth="2" />
              <line x1="130" y1="32" x2="130" y2="76" stroke="#10b981" strokeWidth="2" />
              <line x1="130" y1="32" x2="208" y2="76" stroke="#06b6d4" strokeWidth="2" />

              <rect x="34" y="8" width="192" height="28" rx="8" fill="#eef2ff" stroke="#4f46e5" strokeWidth="1.5" />
              <text x="130" y="25" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#312e81">
                {topic.decisionTree.root}
              </text>

              <rect x="6" y="74" width="80" height="34" rx="8" fill="#ffffff" stroke="#818cf8" strokeWidth="1.5" />
              <text x="46" y="89" textAnchor="middle" fontSize="9" fontWeight="700" fill="#312e81">
                {topic.decisionTree.leftTop}
              </text>
              <text x="46" y="101" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#475569">
                {topic.decisionTree.leftBottom}
              </text>

              <rect x="91" y="74" width="78" height="34" rx="8" fill="#ecfdf5" stroke="#10b981" strokeWidth="1.5" />
              <text x="130" y="89" textAnchor="middle" fontSize="9" fontWeight="700" fill="#065f46">
                {topic.decisionTree.midTop}
              </text>
              <text x="130" y="101" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#047857">
                {topic.decisionTree.midBottom}
              </text>

              <rect x="174" y="74" width="80" height="34" rx="8" fill="#ecfeff" stroke="#06b6d4" strokeWidth="1.5" />
              <text x="214" y="89" textAnchor="middle" fontSize="9" fontWeight="700" fill="#155e75">
                {topic.decisionTree.rightTop}
              </text>
              <text x="214" y="101" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#475569">
                {topic.decisionTree.rightBottom}
              </text>
            </svg>
          </div>
        </div>
      )}

      <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{visualNarration}</p>
    </section>
  );
}
