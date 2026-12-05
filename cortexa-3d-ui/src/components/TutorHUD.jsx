import React, { useEffect, useState } from 'react';
import { useVoiceDictation } from '../hooks/useVoiceDictation';
import TutorMessageList from './TutorMessageList';

/**
 * Light-themed Socratic Tutor HUD supporting multiple CS/DSA topics, Voice Readout (TTS),
 * Voice Dictation (STT), and Launch activation highlight.
 */
export default function TutorHUD({
  topic,
  publicState,
  status,
  loading,
  fallback,
  error,
  messages,
  summary,
  traceSteps,
  traceIdx,
  onSetTraceIdx,
  onSubmitTurn,
  onShowSolution,
  onRetry,
  onNewRun,
  autoSpeak,
  onToggleAutoSpeak,
  onSpeakText,
  onStopSpeech,
  speechSupported,
  inputRef,
  launchedHighlight
}) {
  const [draft, setDraft] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const locked = loading || status === 'completed';

  const { listening, voiceNote, toggleDictation, stopDictation } = useVoiceDictation((transcript) => {
    setDraft((prev) => `${prev ? `${prev} ` : ''}${transcript}`.slice(0, 1500));
  });

  useEffect(() => {
    setDraft('');
    setConfirmOpen(false);
    stopDictation();
  }, [topic?.id, stopDictation]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (locked) return;
    stopDictation();
    onSubmitTurn(draft);
    setDraft('');
  };

  return (
    <aside
      aria-label="Cortexa Socratic Tutor Panel"
      className={`glass-tutor-light flex h-full flex-col gap-3 rounded-3xl p-4 text-slate-900 transition-all duration-300 sm:p-5 ${
        launchedHighlight ? 'ring-2 ring-indigo-500 shadow-[0_0_32px_rgba(79,70,229,0.25)]' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200/70 pb-3">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-indigo-700">
            Cortexa Socratic Engine · {topic.name}
          </p>
          <p className="font-display text-sm font-bold text-slate-900">
            Turn {publicState.turn} of {publicState.maxTurns} · Hints {publicState.hintsUsed} of {publicState.maxHints} ·{' '}
            {publicState.clarificationUsed ? 'Clarification used' : 'Clarification available'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {speechSupported && (
            <button
              type="button"
              onClick={() => {
                if (autoSpeak) onStopSpeech();
                onToggleAutoSpeak();
              }}
              aria-pressed={autoSpeak}
              className={`min-h-[34px] cursor-pointer rounded-full border px-3 font-mono text-[11px] font-bold transition ${
                autoSpeak
                  ? 'btn-gradient-primary border-transparent'
                  : 'border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50'
              }`}
            >
              {autoSpeak ? '🔊 Voice: On' : '🔇 Voice: Off'}
            </button>
          )}
          <div className="flex items-center gap-1" aria-hidden="true">
            {[1, 2, 3, 4].map((t) => (
              <span
                key={t}
                className={`flex h-7 w-7 items-center justify-center rounded-full border font-mono text-xs font-bold ${
                  t <= publicState.turn
                    ? 'btn-gradient-primary border-transparent'
                    : 'border-indigo-200 bg-white text-slate-500'
                }`}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>

      {launchedHighlight && (
        <div role="status" className="rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-1.5 font-mono text-[11px] font-bold text-indigo-900">
          ⚡ Live Tutor Ready ({topic.name}) — explain your reasoning below or use Voice Input.
        </div>
      )}

      {fallback && (
        <div role="status" aria-live="polite" className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
          AI tutor temporarily unavailable: rule-based fallback
        </div>
      )}

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-900">
          <span>{error}</span>
          <button type="button" onClick={onRetry} className="min-h-[36px] cursor-pointer rounded-full border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100">
            Retry
          </button>
        </div>
      )}

      <TutorMessageList
        messages={messages}
        hintsUsed={publicState.hintsUsed}
        speechSupported={speechSupported}
        onSpeakText={onSpeakText}
      />

      {status === 'completed' && summary ? (
        <section aria-label="Run Summary" className="flex flex-col gap-2.5 rounded-2xl border border-emerald-300 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full border border-indigo-300 bg-indigo-50 px-3 py-1 font-display text-sm font-bold text-indigo-900">
              {summary.label}
            </span>
            <button type="button" onClick={onNewRun} className="btn-gradient-primary min-h-[40px] cursor-pointer rounded-full px-4 py-1.5 font-display text-xs font-bold shadow-md transition">
              Start New Run
            </button>
          </div>
          <p className="text-xs text-slate-700"><strong className="text-slate-900">Why this level:</strong> {summary.reason}</p>
          <p className="text-xs font-medium text-indigo-900"><strong className="text-slate-900">Next step:</strong> {summary.nextStep}</p>

          {traceSteps && traceSteps.length > 0 && (
            <div className="mt-1 rounded-xl border border-indigo-100 bg-indigo-50/70 p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-800">3D Trace Playback (Step {traceIdx + 1}/{traceSteps.length})</span>
                <div className="flex gap-1.5">
                  <button type="button" disabled={traceIdx === 0} onClick={() => onSetTraceIdx(Math.max(0, traceIdx - 1))} className="min-h-[34px] cursor-pointer rounded-full border border-indigo-200 bg-white px-3 text-xs font-semibold text-slate-800 disabled:opacity-40">
                    Prev
                  </button>
                  <button type="button" disabled={traceIdx >= traceSteps.length - 1} onClick={() => onSetTraceIdx(Math.min(traceSteps.length - 1, traceIdx + 1))} className="min-h-[34px] cursor-pointer rounded-full border border-indigo-200 bg-white px-3 text-xs font-semibold text-slate-800 disabled:opacity-40">
                    Next
                  </button>
                </div>
              </div>
              <p className="mt-1.5 font-mono text-xs text-slate-800">
                {traceSteps[traceIdx].note ||
                  `low=${traceSteps[traceIdx].low}, high=${traceSteps[traceIdx].high}, mid=${traceSteps[traceIdx].mid} (val=${traceSteps[traceIdx].value})`}
              </p>
            </div>
          )}
        </section>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-2 border-t border-indigo-200/70 pt-3">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="cortexa-input" className="text-xs font-semibold text-slate-800">
              {topic.name}: explain step-by-step (Ctrl+Enter to submit)
            </label>
            {listening && (
              <span className="animate-pulse rounded-full bg-rose-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-rose-800">
                🎙️ Listening…
              </span>
            )}
          </div>
          <textarea
            ref={inputRef}
            id="cortexa-input"
            rows={3}
            maxLength={1500}
            value={draft}
            disabled={locked}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder={topic.placeholder}
            className="w-full resize-none rounded-2xl border border-indigo-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 shadow-inner focus:border-indigo-500 focus:outline-none disabled:opacity-50"
          />
          {voiceNote && <p className="text-[11px] font-medium text-amber-800" role="status">{voiceNote}</p>}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={locked} className="btn-gradient-primary min-h-[44px] cursor-pointer rounded-full px-5 py-2 font-display text-xs font-bold uppercase tracking-wider shadow-md transition disabled:opacity-50">
                {loading ? 'Evaluating…' : 'Submit Explanation'}
              </button>
              <button
                type="button"
                disabled={locked}
                onClick={toggleDictation}
                aria-pressed={listening}
                className={`min-h-[44px] cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                  listening
                    ? 'border-rose-400 bg-rose-50 text-rose-800'
                    : 'border-indigo-200 bg-white text-indigo-800 hover:bg-indigo-50'
                }`}
              >
                {listening ? 'Stop Mic' : '🎙️ Voice Input'}
              </button>
              <button type="button" disabled={locked} onClick={() => setConfirmOpen(true)} className="min-h-[44px] cursor-pointer rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50">
                Show Solution
              </button>
            </div>
            <span className="font-mono text-[11px] text-slate-500">{draft.length}/1500</span>
          </div>

          {confirmOpen && (
            <div role="region" aria-label="Confirm reveal solution" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
              <span>Reveal worked solution and end run?</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmOpen(false);
                    onShowSolution();
                  }}
                  className="min-h-[36px] cursor-pointer rounded-full border border-rose-300 bg-rose-600 px-3 font-semibold text-white"
                >
                  Confirm
                </button>
                <button type="button" onClick={() => setConfirmOpen(false)} className="min-h-[36px] cursor-pointer rounded-full border border-slate-300 bg-white px-3 font-semibold text-slate-800">
                  Cancel
                </button>
              </div>
            </div>
          )}
        </form>
      )}
    </aside>
  );
}
