import React, { useState } from 'react';
import AnimatedTitle from './AnimatedTitle';
import VisualExplainerGraph from './VisualExplainerGraph';
import { TOPICS, getTopicById } from '../data/topics';

/**
 * Page 3 — Multi-Concept Visual Graphs & Voice Studio (Indigo & Sapphire Daylight Theme).
 */
export default function GraphsPage({
  activeTopicId,
  onSelectTopic,
  traceSteps,
  traceIdx,
  onSelectTraceIdx,
  onSpeakText,
  onStopSpeech,
  speechSupported,
  onNavigatePage,
  onLaunchTutor
}) {
  const topic = getTopicById(activeTopicId);
  const [selectedConceptIdx, setSelectedConceptIdx] = useState(0);
  const activeConcept = topic.checkpoints[selectedConceptIdx] || topic.checkpoints[0];

  const conceptSpeech = `${topic.name} Checkpoint ${activeConcept.id}, ${activeConcept.title}: ${activeConcept.detail}`;

  return (
    <section
      aria-labelledby="graphs-page-heading"
      className="theme-graphs-page min-h-[calc(100vh-66px)] w-full py-10"
    >
      <div className="mx-auto flex max-w-[1380px] flex-col gap-7 px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigatePage('capabilities')}
            className="min-h-[38px] cursor-pointer rounded-full border border-indigo-200 bg-white px-4 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-indigo-900 shadow-sm hover:border-indigo-400 hover:bg-indigo-50"
          >
            ← Capabilities
          </button>

          {/* Concept Track Selector */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-indigo-200 bg-white/95 p-1.5 shadow-sm">
            {TOPICS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  onSelectTopic(t.id);
                  setSelectedConceptIdx(0);
                }}
                aria-pressed={t.id === topic.id}
                className={`min-h-[32px] cursor-pointer rounded-full px-3 font-display text-xs font-bold transition ${
                  t.id === topic.id
                    ? 'btn-gradient-primary shadow-sm'
                    : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-900'
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onLaunchTutor(topic.id)}
            className="btn-gradient-primary min-h-[40px] cursor-pointer rounded-full px-5 py-2 font-display text-xs font-bold uppercase tracking-wider shadow-md transition"
          >
            Launch {topic.name} Lab →
          </button>
        </div>

        <div className="text-center">
          <p className="bg-gradient-to-r from-indigo-700 via-violet-700 to-cyan-700 bg-clip-text font-mono text-xs font-bold uppercase tracking-[0.24em] text-transparent">
            GRAPHS &amp; VOICE STUDIO · {topic.name.toUpperCase()}
          </p>
          <AnimatedTitle
            lines={[`VISUALIZE ${topic.name.toUpperCase()}`]}
            className="mt-2 font-display text-3xl font-black uppercase tracking-[0.02em] text-slate-900 sm:text-5xl"
          />
          <p className="mt-1 bg-gradient-to-r from-indigo-700 via-violet-600 to-cyan-600 bg-clip-text font-editorial text-3xl font-bold italic text-transparent sm:text-5xl">
            with spoken guided walkthroughs.
          </p>
          <h1 id="graphs-page-heading" className="sr-only">
            Visual Graphs and Voice Studio
          </h1>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <VisualExplainerGraph
              topicId={topic.id}
              traceSteps={traceSteps}
              traceIdx={traceIdx}
              onSelectTraceIdx={onSelectTraceIdx}
              onSpeakText={onSpeakText}
              speechSupported={speechSupported}
            />
          </div>

          <div className="glass-analytics-light flex flex-col justify-between gap-4 rounded-2xl p-5 lg:col-span-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-indigo-700">
                  Interactive Voice Concept Reader
                </span>
                <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-cyan-900">
                  {activeConcept.metric}
                </span>
              </div>
              <h2 className="mt-2 font-display text-lg font-extrabold uppercase tracking-wide text-slate-900">
                {activeConcept.id} · {activeConcept.title}
              </h2>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {topic.checkpoints.map((cp, idx) => (
                  <button
                    key={cp.id}
                    type="button"
                    onClick={() => setSelectedConceptIdx(idx)}
                    aria-pressed={selectedConceptIdx === idx}
                    className={`min-h-[36px] cursor-pointer rounded-xl border px-3 font-mono text-xs font-bold transition ${
                      selectedConceptIdx === idx
                        ? 'btn-gradient-primary border-transparent'
                        : 'border-indigo-200 bg-slate-50 text-slate-700 hover:bg-indigo-50'
                    }`}
                  >
                    {cp.id}
                  </button>
                ))}
              </div>

              <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5">
                <p className="font-mono text-xs font-bold text-indigo-900">{activeConcept.formula}</p>
                <p className="mt-2 text-xs leading-relaxed text-slate-700">{activeConcept.detail}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-indigo-100 pt-3">
              {speechSupported ? (
                <>
                  <button
                    type="button"
                    onClick={() => onSpeakText(conceptSpeech)}
                    className="btn-gradient-primary min-h-[42px] cursor-pointer rounded-full px-5 font-display text-xs font-bold uppercase tracking-wider transition"
                  >
                    🔊 Speak Concept {activeConcept.id}
                  </button>
                  <button
                    type="button"
                    onClick={onStopSpeech}
                    className="min-h-[42px] cursor-pointer rounded-full border border-slate-300 bg-white px-4 font-display text-xs font-bold uppercase tracking-wider text-slate-700 hover:bg-slate-50"
                  >
                    Stop Audio
                  </button>
                </>
              ) : (
                <p className="text-xs font-medium text-amber-800">
                  Web Speech audio playback is unavailable in this browser environment.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
