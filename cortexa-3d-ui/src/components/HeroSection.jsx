import React, { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import HeroFocal3D from './HeroFocal3D';
import { TOPICS } from '../data/topics';

gsap.registerPlugin(useGSAP);

const WORKFLOW_CARDS = [
  {
    code: '01 · 3D STAGE',
    title: 'Interactive Enlarged 3D Blocks',
    desc: 'Rotate, zoom, and inspect array elements, recursion frames, and checkpoint nodes in bright daylight WebGL.',
    actionLabel: 'Open 3D Tutor Lab →',
    targetPage: 'tutor'
  },
  {
    code: '02 · SOCRATIC ENGINE',
    title: 'Guarded 3-Turn Reasoning',
    desc: 'Receive misconception-aware hints and worked reference traces without premature spoiler leaks.',
    actionLabel: 'Explore Capabilities →',
    targetPage: 'capabilities'
  },
  {
    code: '03 · VISUAL GRAPHS',
    title: 'Complexity & Decision Trees',
    desc: 'Compare O(1), O(log n), O(n), and O(n log n) scaling curves alongside branching flow logic.',
    actionLabel: 'Open Graphs Page →',
    targetPage: 'graphs'
  },
  {
    code: '04 · VOICE AI',
    title: 'Speak & Listen Live',
    desc: 'Dictate your algorithm walkthrough over microphone input and play spoken concept explanations.',
    actionLabel: 'Try Voice Studio →',
    targetPage: 'graphs'
  }
];

/**
 * Page 1 — Minimalist Scrollable Overview Landing Page:
 * Clean editorial Hero with Three.js backdrop, followed by filterable 8-Concept Curriculum Cards
 * and 4 minimal Platform Workflow Cards (all cards fully interactive end-to-end).
 */
export default function HeroSection({ activeTopicId, onSelectTopic, onNavigatePage, onLaunchTutor }) {
  const sectionRef = useRef(null);
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = useMemo(() => ['All', ...new Set(TOPICS.map((t) => t.category))], []);
  const visibleTopics = useMemo(
    () => (selectedCategory === 'All' ? TOPICS : TOPICS.filter((t) => t.category === selectedCategory)),
    [selectedCategory]
  );

  useGSAP(
    () => {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        return;
      }

      gsap.fromTo(
        '.hero-stagger',
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity'
        }
      );
    },
    { scope: sectionRef }
  );

  return (
    <div ref={sectionRef} className="w-full">
      {/* Band 1: Minimalist Editorial Hero + Full-Bleed Three.js Backdrop */}
      <section
        aria-labelledby="overview-heading"
        className="theme-hero-page relative flex min-h-[78vh] w-full items-center overflow-hidden border-b border-slate-200/80 py-14 sm:py-20"
      >
        <div className="pointer-events-none absolute inset-0 z-0 opacity-95">
          <HeroFocal3D />
        </div>

        <div className="relative z-10 mx-auto grid w-full max-w-[1380px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="flex flex-col items-start gap-6 lg:col-span-6">
            <span className="hero-stagger inline-flex items-center rounded-full border border-slate-300/80 bg-white px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-slate-800 shadow-sm">
              CORTEXA · 8 INTERACTIVE CS TRACKS
            </span>

            <h1
              id="overview-heading"
              className="hero-stagger font-display text-4xl font-black uppercase leading-[1.02] tracking-[0.02em] text-slate-900 sm:text-6xl"
            >
              Master DSA &amp; CS{' '}
              <span className="mt-1 block bg-gradient-to-r from-violet-700 via-indigo-600 to-cyan-600 bg-clip-text font-editorial text-4xl font-bold italic normal-case tracking-tight text-transparent sm:text-6xl">
                Through Reasoning.
              </span>
            </h1>

            <p className="hero-stagger max-w-xl font-sans text-base leading-relaxed text-slate-600 sm:text-lg">
              A minimal, high-clarity 3D AI learning workspace. Pick any algorithm or core data structure below to open its interactive 3D lab, Socratic coach, graphs, and voice walkthrough.
            </p>

            <div className="hero-stagger flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onLaunchTutor(activeTopicId)}
                className="btn-gradient-primary min-h-[46px] cursor-pointer rounded-full px-6 py-3 font-display text-xs font-bold uppercase tracking-[0.14em] transition"
              >
                Launch Live 3D Tutor →
              </button>
              <button
                type="button"
                onClick={() => onNavigatePage('capabilities')}
                className="min-h-[46px] cursor-pointer rounded-full border border-slate-300 bg-white px-6 py-3 font-display text-xs font-bold uppercase tracking-[0.12em] text-slate-800 shadow-sm transition hover:border-indigo-400 hover:bg-slate-50"
              >
                Capabilities →
              </button>
              <button
                type="button"
                onClick={() => onNavigatePage('graphs')}
                className="min-h-[46px] cursor-pointer rounded-full border border-slate-300 bg-white px-5 py-3 font-display text-xs font-bold uppercase tracking-[0.12em] text-indigo-800 shadow-sm transition hover:border-indigo-400 hover:bg-indigo-50"
              >
                Graphs &amp; Voice →
              </button>
            </div>
          </div>

          <div aria-hidden="true" className="hidden min-h-[340px] lg:col-span-6 lg:block" />
        </div>
      </section>

      {/* Band 2: Minimal Scrollable Concept Catalog (8 Interactive CS/DSA Cards) */}
      <section
        aria-labelledby="catalog-heading"
        className="w-full bg-[#fafaf9] py-16"
      >
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-indigo-700">
                Extensible Curriculum · {TOPICS.length} Active Concepts
              </p>
              <h2
                id="catalog-heading"
                className="mt-1.5 font-display text-2xl font-black uppercase tracking-tight text-slate-900 sm:text-4xl"
              >
                Choose a Concept{' '}
                <span className="bg-gradient-to-r from-indigo-700 to-cyan-600 bg-clip-text font-editorial font-bold italic normal-case text-transparent">
                  Workspace
                </span>
              </h2>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter concepts by category">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  aria-pressed={selectedCategory === cat}
                  className={`min-h-[34px] cursor-pointer rounded-full border px-3.5 font-mono text-[11px] font-bold transition ${
                    selectedCategory === cat
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {visibleTopics.map((topic, idx) => {
              const isSelected = topic.id === activeTopicId;
              return (
                <article
                  key={topic.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md ${
                    isSelected
                      ? 'border-indigo-500 ring-1 ring-indigo-500/30'
                      : 'border-slate-200/90 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">
                        0{idx + 1} · {topic.category}
                      </span>
                      <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-indigo-800">
                        {topic.complexity}
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-lg font-extrabold tracking-wide text-slate-900">
                      {topic.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {topic.overviewSummary}
                    </p>

                    {/* Minimal Data Preview Strip */}
                    <div className="mt-3 flex flex-wrap gap-1" aria-hidden="true">
                      {topic.array.slice(0, 6).map((v, i) => (
                        <span
                          key={i}
                          className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700"
                        >
                          {v}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Direct Functional Workspace Buttons */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTopic(topic.id);
                        onLaunchTutor(topic.id);
                      }}
                      className="cursor-pointer font-display text-xs font-bold uppercase tracking-wider text-indigo-700 hover:text-indigo-950"
                    >
                      Open 3D Lab →
                    </button>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectTopic(topic.id);
                          onNavigatePage('capabilities');
                        }}
                        className="cursor-pointer rounded-full border border-slate-200 px-2.5 py-1 font-mono text-[10px] font-bold text-slate-600 hover:border-slate-400 hover:text-slate-900"
                      >
                        Guide
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectTopic(topic.id);
                          onNavigatePage('graphs');
                        }}
                        className="cursor-pointer rounded-full border border-slate-200 px-2.5 py-1 font-mono text-[10px] font-bold text-slate-600 hover:border-slate-400 hover:text-slate-900"
                      >
                        Graph
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Band 3: Minimal Interactive Feature Directory (4 Cards) */}
      <section
        aria-labelledby="workflow-heading"
        className="w-full border-t border-slate-200/80 bg-white py-14"
      >
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">
                Minimal Learning Suite
              </p>
              <h2
                id="workflow-heading"
                className="mt-1 font-display text-2xl font-black uppercase tracking-tight text-slate-900 sm:text-3xl"
              >
                Inside Every Concept Track
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_CARDS.map((card) => (
              <button
                key={card.code}
                type="button"
                onClick={() =>
                  card.targetPage === 'tutor'
                    ? onLaunchTutor(activeTopicId)
                    : onNavigatePage(card.targetPage)
                }
                className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/60 p-5 text-left transition hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-white hover:shadow-md"
              >
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-indigo-700">
                    {card.code}
                  </span>
                  <h3 className="mt-2 font-display text-base font-extrabold text-slate-900">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{card.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center font-display text-xs font-bold uppercase tracking-wider text-slate-800 group-hover:text-indigo-700">
                  {card.actionLabel}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
