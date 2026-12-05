import React from 'react';

const KIND_BADGE_MAP = {
  clarify: { label: 'Clarifying question', cls: 'bg-amber-50 text-amber-800 border-amber-300' },
  redirect: { label: 'Redirect', cls: 'bg-rose-50 text-rose-800 border-rose-300' },
  reveal: { label: 'Solution', cls: 'bg-emerald-50 text-emerald-800 border-emerald-300' },
  summary: { label: 'Summary', cls: 'bg-emerald-50 text-emerald-800 border-emerald-300' }
};

function badgeStyleForKind(kind, hintOrdinal) {
  if (kind === 'hint') {
    return {
      label: `Hint ${hintOrdinal <= 1 ? 1 : 2}`,
      cls: 'bg-indigo-50 text-indigo-800 border-indigo-300'
    };
  }
  return KIND_BADGE_MAP[kind] || null;
}

/**
 * Scrollable Socratic dialogue feed with speech readout buttons per tutor message.
 */
export default function TutorMessageList({ messages, speechSupported, onSpeakText }) {
  let hintCount = 0;

  return (
    <div
      role="log"
      aria-live="polite"
      className="flex max-h-[300px] min-h-[180px] flex-1 flex-col gap-2.5 overflow-y-auto pr-1 lg:max-h-[430px]"
    >
      {messages.map((msg, idx) => {
        if (msg.sender === 'tutor' && msg.kind === 'hint') {
          hintCount += 1;
        }
        const badge = msg.sender === 'tutor' ? badgeStyleForKind(msg.kind, hintCount) : null;
        return (
          <article
            key={idx}
            className={`rounded-2xl border px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
              msg.sender === 'learner'
                ? 'ml-6 border-indigo-200 bg-gradient-to-br from-indigo-50 to-cyan-50 text-slate-900'
                : 'mr-4 border-slate-200 bg-white text-slate-800'
            }`}
          >
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {msg.sender === 'learner' ? 'You' : 'Cortexa Tutor'}
                </span>
                {badge && (
                  <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badge.cls}`}>
                    {badge.label}
                  </span>
                )}
              </div>
              {msg.sender === 'tutor' && speechSupported && (
                <button
                  type="button"
                  onClick={() => onSpeakText(msg.text)}
                  aria-label="Read tutor message aloud"
                  className="cursor-pointer rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-indigo-700 hover:bg-indigo-50"
                >
                  🔊 Read
                </button>
              )}
            </div>
            <p className="whitespace-pre-wrap break-words">{msg.text}</p>
          </article>
        );
      })}
    </div>
  );
}
