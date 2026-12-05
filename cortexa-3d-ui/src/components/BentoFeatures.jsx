import React, { useEffect, useRef, useState } from 'react';
import AnimatedTitle from './AnimatedTitle';
import { TOPICS, getTopicById } from '../data/topics';

const PATH_LEVELS = [
  {
    label: 'Demonstrated Understanding',
    badgeCls: 'border-emerald-300 bg-emerald-50 text-emerald-800',
    desc: 'Explained the complete reasoning accurately with zero hints.',
    bars: [100, 100, 100, 100, 100],
    next: 'Extension: Apply the invariant to a larger or adversarial test case.'
  },
  {
    label: 'Developing',
    badgeCls: 'border-sky-300 bg-sky-50 text-sky-900',
    desc: 'Completed the reasoning trace after 1 or 2 progressive Socratic hints.',
    bars: [90, 95, 90, 75, 80],
    next: 'Targeted step: Re-trace the highlighted boundary/step transition independently.'
  },
  {
    label: 'Getting Started',
    badgeCls: 'border-amber-300 bg-amber-50 text-amber-800',
    desc: 'Reviewed the worked reference trace after Turn 3 or explicit solution reveal.',
    bars: [65, 55, 50, 35, 30],
    next: 'Targeted step: Walk through Checkpoints C1 and C2 aloud before trying Step 3.'
  }
];

function BentoTiltCard({ children, className = '' }) {
  const cardRef = useRef(null);
  const [transformStyle, setTransformStyle] = useState('');
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, active: false });
  const [allowTilt, setAllowTilt] = useState(false);

  useEffect(() => {
    const isReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
    setAllowTilt(!isReduced && !isTouch);
  }, []);

  const handleMouseMove = (e) => {
    if (!allowTilt || !cardRef.current) return;
    const { left, top, width, height } = cardRef.current.getBoundingClientRect();
    const rx = (e.clientX - left) / width;
    const ry = (e.clientY - top) / height;
    const tiltX = (ry - 0.5) * -8;
    const tiltY = (rx - 0.5) * 8;
    setTransformStyle(
      `perspective(900px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) scale3d(1.012, 1.012, 1.012)`
    );
    setGlarePos({ x: rx * 100, y: ry * 100, active: true });
  };

  const handleMouseLeave = () => {
    setTransformStyle('');
    setGlarePos((prev) => ({ ...prev, active: false }));
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={allowTilt && transformStyle ? { transform: transformStyle } : undefined}
      className={`bento-card-cap relative overflow-hidden rounded-3xl p-6 transition-transform duration-300 ease-out ${className}`}
    >
      {allowTilt && glarePos.active && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-45 transition-opacity"
          style={{
            background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(16, 185, 129, 0.16), rgba(14, 165, 233, 0.14) 40%, transparent 65%)`
          }}
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/**
 * Page 2 — Multi-Concept Capabilities Page (Botanical Mint, Emerald & Cobalt Studio).
 */
export default function BentoFeatures({ activeTopicId, onSelectTopic, onLaunchTutor, onNavigatePage }) {
  const topic = getTopicById(activeTopicId);
  const [activeConceptIdx, setActiveConceptIdx] = useState(1);
  const [chatTab, setChatTab] = useState('socratic');
  const [formulaIdx, setFormulaIdx] = useState(0);
  const [pathIdx, setPathIdx] = useState(0);

  const activeConcept = topic.checkpoints[activeConceptIdx] || topic.checkpoints[0];
  const activeFormula = topic.formulaSteps[formulaIdx] || topic.formulaSteps[0];
  const activePath = PATH_LEVELS[pathIdx];

  return (
    <section
      id="features"
      className="theme-capabilities-band min-h-[calc(100vh-66px)] w-full py-10"
    >
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigatePage?.('overview')}
            className="min-h-[38px] cursor-pointer rounded-full border border-teal-300 bg-white px-4 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-teal-900 shadow-sm hover:border-teal-500 hover:bg-teal-50"
          >
            ← Overview
          </button>

          {/* Concept Switcher Strip */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-teal-200 bg-white/95 p-1.5 shadow-sm">
            {TOPICS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  onSelectTopic(t.id);
                  setFormulaIdx(0);
                  setActiveConceptIdx(0);
                }}
                aria-pressed={t.id === topic.id}
                className={`min-h-[32px] cursor-pointer rounded-full px-3 font-display text-xs font-bold transition ${
                  t.id === topic.id
                    ? 'btn-emerald-primary shadow-sm'
                    : 'text-slate-700 hover:bg-teal-50 hover:text-teal-900'
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigatePage?.('graphs')}
              className="min-h-[38px] cursor-pointer rounded-full border border-teal-300 bg-white px-4 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-teal-900 shadow-sm hover:border-teal-500 hover:bg-teal-50"
            >
              Graphs &amp; Voice →
            </button>
            <button
              type="button"
              onClick={() => onLaunchTutor(topic.id)}
              className="btn-emerald-primary min-h-[38px] cursor-pointer rounded-full px-5 py-1.5 font-display text-xs font-bold uppercase tracking-wider shadow-sm transition"
            >
              Launch {topic.name} →
            </button>
          </div>
        </div>

        <div className="mb-10 text-center">
          <p className="bg-gradient-to-r from-emerald-800 via-teal-700 to-sky-700 bg-clip-text font-mono text-xs font-bold uppercase tracking-[0.26em] text-transparent">
            CAPABILITIES STUDIO · {topic.name.toUpperCase()} ({topic.complexity})
          </p>
          <AnimatedTitle
            lines={['DISCOVER WHY IT WORKS,']}
            className="mt-3 font-display text-3xl font-black uppercase tracking-[0.02em] text-slate-900 sm:text-5xl"
          />
          <p className="mt-1 bg-gradient-to-r from-emerald-700 via-teal-600 to-sky-600 bg-clip-text font-editorial text-3xl font-bold italic text-transparent sm:text-5xl">
            not just what to type.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          {/* Card 1: Interactive 3D Concept Explainers + Complexity Comparison */}
          <BentoTiltCard className="md:col-span-7">
            <div className="flex h-full flex-col justify-between gap-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-900">
                    01 · Spatial Learning · {topic.name}
                  </span>
                  <span className="font-mono text-xs font-bold text-teal-700">
                    {activeConcept.metric}
                  </span>
                </div>
                <h2 className="mt-3 font-display text-2xl font-black uppercase tracking-tight text-slate-900">
                  Interactive 3D Concept Explainers
                </h2>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-600">
                  Click any {topic.name} checkpoint pill below to inspect how {topic.complexity} beats naive {topic.baselineComplexity}.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {topic.checkpoints.map((cp, idx) => (
                  <button
                    key={cp.id}
                    type="button"
                    onClick={() => setActiveConceptIdx(idx)}
                    aria-pressed={activeConceptIdx === idx}
                    className={`min-h-[40px] cursor-pointer rounded-xl border px-2 py-2 text-center font-mono text-[11px] font-bold transition ${
                      activeConceptIdx === idx
                        ? 'btn-emerald-primary border-transparent shadow-md'
                        : 'border-teal-200 bg-white/95 text-slate-700 hover:border-teal-400 hover:bg-emerald-50'
                    }`}
                  >
                    {cp.short}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-2xl border border-teal-200/80 bg-white/95 p-4 sm:grid-cols-12">
                <div className="sm:col-span-7">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-teal-800">
                    {activeConcept.id} · {activeConcept.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    {activeConcept.detail}
                  </p>
                </div>
                <div className="flex flex-col justify-center sm:col-span-5">
                  <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {topic.worstCaseLabel}
                  </p>
                  <div className="space-y-1.5">
                    <div>
                      <div className="flex justify-between font-mono text-[10px] font-semibold text-slate-600">
                        <span>{topic.baselineComplexity}</span>
                        <span>{topic.worstBaselineSteps}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div className="h-full w-full rounded-full bg-slate-400" />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between font-mono text-[10px] font-bold text-teal-800">
                        <span>{topic.name} ({topic.complexity})</span>
                        <span>{topic.worstFastSteps}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-sky-500 transition-all duration-300"
                          style={{ width: `${topic.worstFastPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </BentoTiltCard>

          {/* Card 2: Step-by-Step Socratic Chat + Voice Mode */}
          <BentoTiltCard className="md:col-span-5">
            <div className="flex h-full flex-col justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full border border-sky-300 bg-sky-50 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-sky-900">
                    02 · Teach, Don&apos;t Tell
                  </span>
                  <div className="flex rounded-full border border-teal-200 bg-white/95 p-0.5">
                    <button
                      type="button"
                      onClick={() => setChatTab('socratic')}
                      aria-pressed={chatTab === 'socratic'}
                      className={`min-h-[30px] cursor-pointer rounded-full px-2.5 font-mono text-[10px] font-bold transition ${
                        chatTab === 'socratic'
                          ? 'bg-teal-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Socratic
                    </button>
                    <button
                      type="button"
                      onClick={() => setChatTab('voice')}
                      aria-pressed={chatTab === 'voice'}
                      className={`min-h-[30px] cursor-pointer rounded-full px-2.5 font-mono text-[10px] font-bold transition ${
                        chatTab === 'voice'
                          ? 'bg-teal-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Voice AI
                    </button>
                  </div>
                </div>
                <h2 className="mt-3 font-display text-2xl font-black uppercase tracking-tight text-slate-900">
                  Step-by-Step Socratic &amp; Voice Tutor
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  3-turn guarded dialogue detects misconceptions on {topic.name} and responds cleanly over text or Web Speech Voice I/O.
                </p>
              </div>

              {chatTab === 'socratic' ? (
                <div className="space-y-2 rounded-2xl border border-teal-200/80 bg-white/95 p-3.5 text-xs">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 px-3 py-2 text-slate-800">
                    <span className="font-mono text-[10px] font-bold uppercase text-emerald-800">Learner:</span>{' '}
                    {topic.sampleLearner}
                  </div>
                  <div className="rounded-xl border border-sky-200 bg-sky-50/75 px-3 py-2 text-slate-800">
                    <strong className="font-mono text-[10px] uppercase text-sky-900">{topic.sampleHintTitle}</strong>{' '}
                    {topic.sampleHintBody}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-teal-200/80 bg-white/95 p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-teal-800">
                      Speech Dictation + Tutor Readout
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                      Web Speech API
                    </span>
                  </div>
                  <div className="my-3 flex h-8 items-center justify-center gap-1.5" aria-hidden="true">
                    {[35, 70, 95, 55, 85, 45, 90, 60, 75, 40, 65, 30].map((h, i) => (
                      <span
                        key={i}
                        className="w-1.5 rounded-full bg-gradient-to-t from-emerald-600 to-sky-500"
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                  <p className="text-slate-600">
                    Speak your {topic.name} reasoning aloud with the Mic button and toggle spoken hints in the Live 3D Tutor Lab.
                  </p>
                </div>
              )}
            </div>
          </BentoTiltCard>

          {/* Card 3: Live Formula & Active Window Stepper */}
          <BentoTiltCard className="md:col-span-5">
            <div className="flex h-full flex-col justify-between gap-4">
              <div>
                <span className="rounded-full border border-teal-300 bg-teal-50 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-teal-900">
                  03 · Step-by-Step Visual Window
                </span>
                <h2 className="mt-3 font-display text-2xl font-black uppercase tracking-tight text-slate-900">
                  Live Formula &amp; State Simulation
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  Step through <code className="font-mono font-semibold text-teal-800">{topic.formula}</code> across sample stages.
                </p>
              </div>

              <div className="rounded-2xl border border-teal-200/80 bg-white/95 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-teal-800">
                    Step {activeFormula.step} · {activeFormula.range}
                  </span>
                  <div className="flex gap-1.5">
                    {topic.formulaSteps.map((s, idx) => (
                      <button
                        key={s.step}
                        type="button"
                        onClick={() => setFormulaIdx(idx)}
                        className={`min-h-[32px] min-w-[32px] cursor-pointer rounded-lg border font-mono text-xs font-bold transition ${
                          formulaIdx === idx
                            ? 'btn-emerald-primary border-transparent'
                            : 'border-teal-200 bg-slate-50 text-slate-700 hover:bg-emerald-50'
                        }`}
                      >
                        {s.step}
                      </button>
                    ))}
                  </div>
                </div>

                <div
                  className="mt-3 grid gap-1"
                  style={{ gridTemplateColumns: `repeat(${topic.array.length}, minmax(0, 1fr))` }}
                  aria-hidden="true"
                >
                  {topic.array.map((val, i) => {
                    const inWin = i >= activeFormula.low && i <= activeFormula.high;
                    const isMid = i === activeFormula.mid;
                    return (
                      <div
                        key={i}
                        className={`flex h-8 items-center justify-center rounded border font-mono text-[11px] font-bold transition ${
                          isMid
                            ? 'border-emerald-700 bg-emerald-600 text-white shadow'
                            : inWin
                              ? 'border-sky-400 bg-sky-50 text-sky-900'
                              : 'border-slate-200 bg-slate-100 text-slate-400 line-through'
                        }`}
                      >
                        {val}
                      </div>
                    );
                  })}
                </div>

                <p className="mt-3 font-mono text-[11px] font-medium text-slate-700">
                  {activeFormula.note}
                </p>
              </div>
            </div>
          </BentoTiltCard>

          {/* Card 4: Personalized Learning Path + SVG Checkpoint Mastery Graph */}
          <BentoTiltCard className="md:col-span-7">
            <div className="flex h-full flex-col justify-between gap-5">
              <div>
                <span className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-900">
                  04 · Code-Derived Assessment
                </span>
                <h2 className="mt-3 font-display text-2xl font-black uppercase tracking-tight text-slate-900">
                  Personalized Learning Path &amp; Checkpoint Graph
                </h2>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-600">
                  Click any mastery tier to preview how C1–C5 checkpoints drive personalized next steps across {topic.name}.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {PATH_LEVELS.map((tier, idx) => (
                  <button
                    key={tier.label}
                    type="button"
                    onClick={() => setPathIdx(idx)}
                    aria-pressed={pathIdx === idx}
                    className={`min-h-[38px] cursor-pointer rounded-full border px-3.5 text-xs font-bold transition ${
                      pathIdx === idx
                        ? 'btn-emerald-primary border-transparent shadow'
                        : `${tier.badgeCls} hover:brightness-95`
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 items-center gap-4 rounded-2xl border border-teal-200/80 bg-white/95 p-4 sm:grid-cols-12">
                <div className="space-y-2 sm:col-span-7">
                  <p className="text-xs font-semibold text-slate-800">{activePath.desc}</p>
                  <p className="rounded-xl border border-teal-100 bg-teal-50/75 px-3 py-2 text-xs font-medium text-teal-950">
                    {activePath.next}
                  </p>
                  <button
                    type="button"
                    onClick={() => onLaunchTutor(topic.id)}
                    className="btn-emerald-primary min-h-[42px] cursor-pointer rounded-full px-5 font-display text-xs font-bold uppercase tracking-wider transition"
                  >
                    Open {topic.name} 3D Lab →
                  </button>
                </div>

                <div className="sm:col-span-5">
                  <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Checkpoint Signal (C1–C5)
                  </p>
                  <div className="flex h-24 items-end gap-2 rounded-xl border border-slate-200 bg-slate-50/85 p-2.5">
                    {activePath.bars.map((pct, i) => (
                      <div key={i} className="flex flex-1 flex-col items-center gap-1">
                        <div className="flex h-14 w-full items-end overflow-hidden rounded-md bg-emerald-100">
                          <div
                            className="w-full rounded-t-md bg-gradient-to-t from-emerald-600 to-sky-500 transition-all duration-300"
                            style={{ height: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[10px] font-bold text-slate-600">
                          C{i + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </BentoTiltCard>
        </div>
      </div>
    </section>
  );
}
