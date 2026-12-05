import React from 'react';

/**
 * Light-themed Node Inspector & Quick Focus Pills sitting cleanly below the 3D Stage.
 */
export default function NodeInspectorCard({
  selectedNode,
  topicName = 'Binary Search',
  problemTarget,
  arrayNodes,
  conceptNodes,
  onSelectNode,
  onClear,
  ariaGroupLabel = 'Quick node focus',
  className = ''
}) {
  return (
    <div className={`glass-tutor-light rounded-2xl p-4 text-slate-900 ${className}`}>
      {selectedNode ? (
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-indigo-700">
              {selectedNode.kind === 'concept'
                ? `${topicName} · ${selectedNode.id}`
                : `Array / Node [${selectedNode.index}]`}
            </p>
            <h3 className="mt-0.5 font-display text-sm font-bold text-slate-900">
              {selectedNode.kind === 'concept'
                ? selectedNode.title
                : `Value ${selectedNode.value} at index ${selectedNode.index}`}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {selectedNode.kind === 'concept'
                ? selectedNode.summary
                : selectedNode.matchesTargetValue
                  ? `Matches target value ${problemTarget}. Explain how ${topicName} reaches or isolates it!`
                  : `${topicName} element at index ${selectedNode.index}. Click Reset Camera to zoom back out.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClear}
            className="min-h-[36px] shrink-0 cursor-pointer rounded-full border border-indigo-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-indigo-400 hover:bg-indigo-50"
          >
            Clear
          </button>
        </div>
      ) : (
        <p className="text-xs text-slate-700">
          <strong className="font-display text-slate-900">Interactive 3D Inspector:</strong> Click any enlarged 3D block or checkpoint card (or pick below) to smoothly zoom the camera onto it.
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label={ariaGroupLabel}>
        {arrayNodes.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => onSelectNode(n)}
            aria-pressed={selectedNode?.id === n.id}
            className={`min-h-[34px] cursor-pointer rounded-lg border px-2.5 font-mono text-xs font-bold transition ${
              selectedNode?.id === n.id
                ? 'btn-gradient-primary border-transparent'
                : 'border-indigo-200 bg-white text-slate-800 hover:border-indigo-400 hover:bg-indigo-50'
            }`}
          >
            [{n.index}]:{n.value}
          </button>
        ))}
        {conceptNodes.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onSelectNode(c)}
            aria-pressed={selectedNode?.id === c.id}
            className={`min-h-[34px] cursor-pointer rounded-lg border px-2.5 font-mono text-xs font-bold transition ${
              selectedNode?.id === c.id
                ? 'btn-gradient-primary border-transparent'
                : 'border-indigo-200 bg-indigo-50/90 text-indigo-800 hover:border-indigo-400 hover:bg-indigo-100'
            }`}
          >
            {c.id}
          </button>
        ))}
      </div>
    </div>
  );
}
