import React, { useEffect, useMemo, useState } from 'react';
import { generatePracticeProblem, checkPracticeAnswer } from '../utils/practiceProblemBank';

const DIFFICULTY_BADGE = {
  Easy: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  Medium: 'border-indigo-300 bg-indigo-50 text-indigo-800',
  Hard: 'border-amber-300 bg-amber-50 text-amber-800'
};

/**
 * Dedicated Practice Column generating fresh, verified algorithmic problems
 * dynamically for whichever CS/DSA concept the learner is currently studying.
 */
export default function PracticeProblemsColumn({ topic, onSpeakText, speechSupported }) {
  const [seed, setSeed] = useState(0);
  const [selectedInput, setSelectedInput] = useState('');
  const [result, setResult] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [solvedIds, setSolvedIds] = useState(() => new Set());

  const problem = useMemo(() => generatePracticeProblem(topic.id, seed), [topic.id, seed]);

  // Reset draft and feedback cleanly whenever topic changes
  useEffect(() => {
    setSeed(0);
    setSelectedInput('');
    setResult(null);
    setShowHint(false);
  }, [topic.id]);

  const handleNextProblem = () => {
    setSeed((s) => s + 1);
    setSelectedInput('');
    setResult(null);
    setShowHint(false);
  };

  const handleCheck = (e) => {
    e.preventDefault();
    const check = checkPracticeAnswer(problem, selectedInput);
    setResult(check);
    if (check.correct) {
      setSolvedIds((prev) => {
        if (prev.has(problem.id)) return prev;
        const next = new Set(prev);
        next.add(problem.id);
        return next;
      });
    }
  };

  return (
    <section
      id="practice-column-panel"
      aria-label={`Practice New Problems for ${topic.name}`}
      className="glass-tutor-light flex h-full flex-col justify-between gap-4 rounded-2xl p-4 text-slate-900 sm:p-5"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200/70 pb-3">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-indigo-700">
              Practice Column · {topic.name}
            </p>
            <h3 className="font-display text-base font-extrabold text-slate-900">
              Practice Fresh Problems (#{seed + 1})
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                DIFFICULTY_BADGE[problem.difficulty] || DIFFICULTY_BADGE.Easy
              }`}
            >
              {problem.difficulty}
            </span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
              Solved: {solvedIds.size}
            </span>
            <button
              type="button"
              onClick={handleNextProblem}
              className="min-h-[34px] cursor-pointer rounded-full border border-indigo-200 bg-white px-3 font-mono text-[11px] font-bold text-indigo-800 shadow-sm transition hover:border-indigo-400 hover:bg-indigo-50"
            >
              ↻ New Problem
            </button>
          </div>
        </div>

        {/* Active Generated Challenge */}
        <div className="mt-3 rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-sm font-extrabold text-slate-900">
              {problem.title}
            </span>
            {speechSupported && (
              <button
                type="button"
                onClick={() => onSpeakText?.(problem.prompt)}
                className="cursor-pointer rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-700 hover:bg-indigo-50"
              >
                🔊 Read Problem
              </button>
            )}
          </div>

          <p className="mt-2 font-mono text-[11px] font-semibold text-indigo-700">
            {problem.inputLabel}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-800">{problem.prompt}</p>
        </div>
      </div>

      <form onSubmit={handleCheck} className="flex flex-col gap-3">
        <div>
          <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Quick Pick or Type Your Answer
          </p>
          <div className="grid grid-cols-4 gap-2" role="group" aria-label="Answer choices">
            {problem.choices.map((choice) => {
              const active = selectedInput === choice;
              return (
                <button
                  key={choice}
                  type="button"
                  onClick={() => {
                    setSelectedInput(choice);
                    setResult(null);
                  }}
                  aria-pressed={active}
                  className={`min-h-[38px] cursor-pointer rounded-xl border font-mono text-xs font-bold transition ${
                    active
                      ? 'btn-gradient-primary border-transparent shadow'
                      : 'border-indigo-200 bg-white text-slate-800 hover:border-indigo-400 hover:bg-indigo-50'
                  }`}
                >
                  {choice}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={selectedInput}
            maxLength={64}
            onChange={(e) => {
              setSelectedInput(e.target.value);
              setResult(null);
            }}
            aria-label="Practice answer input"
            placeholder="Or enter numeric answer..."
            className="min-h-[40px] flex-1 rounded-full border border-indigo-200 bg-white px-4 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            className="btn-gradient-primary min-h-[40px] cursor-pointer rounded-full px-5 font-display text-xs font-bold uppercase tracking-wider shadow transition"
          >
            Check Answer
          </button>
          <button
            type="button"
            onClick={() => setShowHint((h) => !h)}
            aria-expanded={showHint}
            className="min-h-[40px] cursor-pointer rounded-full border border-amber-300 bg-amber-50 px-3.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
          >
            {showHint ? 'Hide Hint' : 'Hint'}
          </button>
        </div>

        {showHint && (
          <div
            role="note"
            className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2 text-xs leading-relaxed text-amber-950"
          >
            <strong>Hint:</strong> {problem.hint}
          </div>
        )}

        {result && (
          <div
            role="status"
            aria-live="polite"
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
              result.correct
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                : 'border-rose-300 bg-rose-50 text-rose-950'
            }`}
          >
            <span className="flex-1">{result.feedback}</span>
            {result.correct && (
              <button
                type="button"
                onClick={handleNextProblem}
                className="min-h-[32px] shrink-0 cursor-pointer rounded-full border border-emerald-400 bg-white px-3 font-mono text-[11px] font-bold text-emerald-900 hover:bg-emerald-100"
              >
                Next Challenge →
              </button>
            )}
          </div>
        )}
      </form>
    </section>
  );
}
