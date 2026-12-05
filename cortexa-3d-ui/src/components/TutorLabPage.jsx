import React, { Suspense } from 'react';
import AnimatedTitle from './AnimatedTitle';
import { CanvasErrorBoundary } from './CanvasErrorBoundary';
import Scene3D from './Scene3D';
import NodeInspectorCard from './NodeInspectorCard';
import VisualExplainerGraph from './VisualExplainerGraph';
import PracticeProblemsColumn from './PracticeProblemsColumn';
import TutorHUD from './TutorHUD';
import { TOPICS } from '../data/topics';

/**
 * Page 4 — Light-Themed Live 3D Tutor Lab combining an enlarged 3D Scene,
 * quick node inspector, complexity/trace visualizer, and Socratic voice HUD.
 */
export default function TutorLabPage({
  session,
  autoSpeak,
  onToggleAutoSpeak,
  speakText,
  stopSpeech,
  speechSupported,
  tutorInputRef,
  onNavigatePage
}) {
  const {
    activeTopic,
    setActiveTopicId,
    problem,
    publicState,
    status,
    loading,
    fallback,
    error,
    pendingAction,
    messages,
    summary,
    traceSteps,
    activeTraceStep,
    arrayNodes,
    conceptNodes,
    modeFilter,
    setModeFilter,
    selectedNode,
    setSelectedNode,
    focusGoal,
    setFocusGoal,
    resetSignal,
    traceIdx,
    setTraceIdx,
    launchedHighlight,
    startRunForTopic,
    sendTurn,
    resetCamera,
    selectNodeAndFocus
  } = session;

  const modes = [
    { id: 'all', label: 'All 3D' },
    { id: 'array', label: 'Data Rail' },
    { id: 'concepts', label: 'Concept Nodes' }
  ];
  if (traceSteps) {
    modes.push({ id: 'trace', label: 'Trace Playback' });
  }

  return (
    <section
      id="tutor-preview"
      aria-labelledby="tutor-preview-heading"
      className="theme-tutor-light min-h-[calc(100vh-66px)] w-full py-8 text-slate-900"
    >
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6">
        <div className="mb-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigatePage('overview')}
              className="min-h-[36px] cursor-pointer rounded-full border border-indigo-200 bg-white px-4 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-indigo-900 shadow-sm hover:border-indigo-400 hover:bg-indigo-50"
            >
              ← Back to Overview
            </button>

            <div
              role="group"
              aria-label="Select CS Topic for 3D Tutor Lab"
              className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-indigo-200 bg-white/95 p-1.5 shadow-sm"
            >
              {TOPICS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTopicId(t.id)}
                  aria-pressed={t.id === activeTopic.id}
                  className={`min-h-[34px] cursor-pointer rounded-full px-3.5 font-display text-xs font-bold transition ${
                    t.id === activeTopic.id
                      ? 'btn-gradient-primary shadow'
                      : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-950'
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="bg-gradient-to-r from-violet-700 via-indigo-600 to-cyan-600 bg-clip-text font-mono text-xs font-bold uppercase tracking-[0.24em] text-transparent">
                DAYLIGHT 3D INTERACTIVE LAB · {activeTopic.category.toUpperCase()} ({activeTopic.shortTag})
              </p>
              <AnimatedTitle
                lines={[`LIVE 3D ${activeTopic.name.toUpperCase()}`]}
                className="mt-1 font-display text-2xl font-black uppercase tracking-[0.02em] text-slate-900 sm:text-4xl"
              />
              <span className="block bg-gradient-to-r from-violet-700 via-indigo-600 to-cyan-600 bg-clip-text font-editorial text-3xl font-bold italic text-transparent sm:text-4xl">
                Interactive Socratic Studio
              </span>
              <h1 id="tutor-preview-heading" className="sr-only">
                Live 3D Tutor Lab
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="3D Scene Filter"
                className="flex flex-wrap rounded-full border border-indigo-200 bg-white/95 p-1 shadow-sm"
              >
                {modes.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setModeFilter(m.id);
                      if (m.id === 'concepts') {
                        setFocusGoal({ position: [0, 2.2, 6.2], target: [0, 2.1, -1.9] });
                      } else if (m.id === 'array' || m.id === 'trace') {
                        setFocusGoal({ position: [0, 1.1, 6.2], target: [0, -0.35, 0] });
                      } else {
                        resetCamera();
                      }
                    }}
                    aria-pressed={modeFilter === m.id}
                    className={`min-h-[36px] cursor-pointer rounded-full px-3.5 text-xs font-semibold transition ${
                      modeFilter === m.id
                        ? 'btn-gradient-primary shadow'
                        : 'text-slate-700 hover:text-indigo-950'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={resetCamera}
                className="min-h-[40px] cursor-pointer rounded-full border border-indigo-200 bg-white px-4 text-xs font-semibold text-slate-800 shadow-sm hover:border-indigo-400 hover:bg-indigo-50"
              >
                Reset Camera
              </button>
              <button
                type="button"
                onClick={() => startRunForTopic(activeTopic.id)}
                className="min-h-[40px] cursor-pointer rounded-full border border-cyan-300 bg-cyan-50 px-4 text-xs font-semibold text-cyan-900 shadow-sm hover:bg-cyan-100"
              >
                Start New Run
              </button>
            </div>
          </div>
        </div>

        {/* Row 1: Enlarged 3D Interactive Stage + Socratic Tutor HUD */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-7">
            <div className="relative h-[380px] overflow-hidden rounded-3xl border border-indigo-200/80 bg-[radial-gradient(circle_at_30%_20%,rgba(124,58,237,0.12),transparent_48%),radial-gradient(circle_at_75%_60%,rgba(6,182,212,0.14),rgba(255,255,255,0.97)_74%)] shadow-lg shadow-indigo-950/5 lg:h-[460px]">
              <CanvasErrorBoundary>
                <Suspense
                  fallback={
                    <div className="flex h-full w-full items-center justify-center">
                      <div className="glass-tutor-light rounded-2xl px-5 py-3 text-sm font-semibold text-indigo-800">
                        Loading 3D Interactive Stage…
                      </div>
                    </div>
                  }
                >
                  <Scene3D
                    arrayNodes={arrayNodes}
                    conceptNodes={conceptNodes}
                    selectedNode={selectedNode}
                    modeFilter={modeFilter}
                    traceStep={activeTraceStep}
                    focusGoal={focusGoal}
                    resetSignal={resetSignal}
                    onSelectNode={selectNodeAndFocus}
                    onClearSelection={() => setSelectedNode(null)}
                  />
                </Suspense>
              </CanvasErrorBoundary>
            </div>

            <NodeInspectorCard
              selectedNode={selectedNode}
              topicName={activeTopic.name}
              problemTarget={problem.target}
              arrayNodes={arrayNodes}
              conceptNodes={conceptNodes}
              onSelectNode={selectNodeAndFocus}
              onClear={resetCamera}
              ariaGroupLabel="Quick node focus"
            />
          </div>

          <div className="lg:col-span-5">
            <TutorHUD
              topic={activeTopic}
              publicState={publicState}
              status={status}
              loading={loading}
              fallback={fallback}
              error={error}
              messages={messages}
              summary={summary}
              traceSteps={traceSteps}
              traceIdx={traceIdx}
              onSetTraceIdx={setTraceIdx}
              onSubmitTurn={(msg) => sendTurn({ message: msg, showSolution: false, appendBubble: true })}
              onShowSolution={() => sendTurn({ message: '', showSolution: true, appendBubble: true })}
              onRetry={() => pendingAction && pendingAction()}
              onNewRun={() => startRunForTopic(activeTopic.id)}
              autoSpeak={autoSpeak}
              onToggleAutoSpeak={onToggleAutoSpeak}
              onSpeakText={speakText}
              onStopSpeech={stopSpeech}
              speechSupported={speechSupported}
              inputRef={tutorInputRef}
              launchedHighlight={launchedHighlight}
            />
          </div>
        </div>

        {/* Row 2: Visual Graph Explainer + Dedicated Practice New Problems Column */}
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <VisualExplainerGraph
              topicId={activeTopic.id}
              traceSteps={traceSteps}
              traceIdx={traceIdx}
              onSelectTraceIdx={setTraceIdx}
              onSpeakText={speakText}
              speechSupported={speechSupported}
            />
          </div>
          <div className="lg:col-span-6">
            <PracticeProblemsColumn
              topic={activeTopic}
              onSpeakText={speakText}
              speechSupported={speechSupported}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
