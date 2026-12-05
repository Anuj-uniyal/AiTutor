import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import BentoFeatures from './components/BentoFeatures';
import GraphsPage from './components/GraphsPage';
import AnimatedTitle from './components/AnimatedTitle';
import { CanvasErrorBoundary } from './components/CanvasErrorBoundary';
import Scene3D from './components/Scene3D';
import TutorHUD from './components/TutorHUD';
import NodeInspectorCard from './components/NodeInspectorCard';
import VisualExplainerGraph from './components/VisualExplainerGraph';
import {
  TOPICS,
  DEFAULT_CAMERA,
  getTopicById,
  buildTopicSceneData
} from './data/topics';
import { evaluateLocalTopicTurn } from './utils/socraticLocalEngine';

const PAGE_TO_PATH = {
  overview: '/',
  capabilities: '/capabilities',
  graphs: '/graphs',
  tutor: '/tutor'
};

function readPageFromLocation() {
  if (typeof window === 'undefined') return 'overview';
  const raw = (window.location.pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
  if (raw === '/capabilities') return 'capabilities';
  if (raw === '/graphs') return 'graphs';
  if (raw === '/tutor') return 'tutor';
  return 'overview';
}

export default function App() {
  const tutorInputRef = useRef(null);
  const pulseTimerRef = useRef(null);

  const [activePage, setActivePage] = useState(readPageFromLocation);
  const [activeTopicId, setActiveTopicId] = useState('binary-search');
  const activeTopic = useMemo(() => getTopicById(activeTopicId), [activeTopicId]);

  const [stateToken, setStateToken] = useState(null);
  const [problem, setProblem] = useState({
    array: TOPICS[0].array,
    target: TOPICS[0].target
  });
  const [publicState, setPublicState] = useState({
    turn: 0,
    maxTurns: 3,
    hintsUsed: 0,
    maxHints: 2,
    clarificationUsed: false
  });
  const [status, setStatus] = useState('active');
  const [loading, setLoading] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [error, setError] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [messages, setMessages] = useState([]);
  const [summary, setSummary] = useState(null);

  // Interactive 3D HUD & Voice state
  const [modeFilter, setModeFilter] = useState('all'); // 'all' | 'array' | 'concepts' | 'trace'
  const [selectedNode, setSelectedNode] = useState(null);
  const [focusGoal, setFocusGoal] = useState(DEFAULT_CAMERA);
  const [resetSignal, setResetSignal] = useState(0);
  const [traceIdx, setTraceIdx] = useState(0);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [launchedHighlight, setLaunchedHighlight] = useState(false);

  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function';

  const stopSpeech = useCallback(() => {
    if (!speechSupported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }, [speechSupported]);

  const speakText = useCallback(
    (text) => {
      if (!speechSupported || !text) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new window.SpeechSynthesisUtterance(text);
        utter.rate = 1.02;
        utter.pitch = 1.0;
        window.speechSynthesis.speak(utter);
      } catch {
        // ignore
      }
    },
    [speechSupported]
  );

  useEffect(() => {
    const onPopState = () => {
      setActivePage(readPageFromLocation());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      stopSpeech();
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    };
  }, [stopSpeech]);

  const navigatePage = useCallback((pageId) => {
    const valid = PAGE_TO_PATH[pageId] ? pageId : 'overview';
    setActivePage(valid);
    const nextPath = PAGE_TO_PATH[valid];
    if (window.location.pathname !== nextPath && window.history?.pushState) {
      window.history.pushState({ page: valid }, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const { arrayNodes, conceptNodes } = useMemo(
    () => buildTopicSceneData({ ...activeTopic, array: problem.array, target: problem.target }),
    [activeTopic, problem.array, problem.target]
  );

  const traceSteps = summary?.solution?.steps || null;
  const activeTraceStep = modeFilter === 'trace' && traceSteps ? traceSteps[traceIdx] : null;

  const startRunForTopic = useCallback(
    async (topicIdToStart) => {
      const targetTopic = getTopicById(topicIdToStart || activeTopicId);
      stopSpeech();
      setError(null);
      setFallback(false);
      setSummary(null);
      setTraceIdx(0);
      setSelectedNode(null);
      setFocusGoal(DEFAULT_CAMERA);
      setResetSignal((n) => n + 1);
      setModeFilter((prev) => (prev === 'trace' ? 'all' : prev));

      if (!targetTopic.usesLiveBackendApi) {
        setStateToken(`local:${targetTopic.id}`);
        setProblem({ array: targetTopic.array, target: targetTopic.target });
        setPublicState({
          turn: 0,
          maxTurns: 3,
          hintsUsed: 0,
          maxHints: 2,
          clarificationUsed: false
        });
        setStatus('active');
        setMessages([{ sender: 'tutor', text: targetTopic.promptQuestion }]);
        return;
      }

      setLoading(true);
      try {
        const res = await fetch('/api/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{}'
        });
        const rawText = await res.text();
        let data = {};
        try {
          data = rawText ? JSON.parse(rawText) : {};
        } catch {
          throw new Error(`Invalid response from tutor API (HTTP ${res.status}).`);
        }
        if (!res.ok) throw new Error(data?.error || 'Could not start tutoring session.');
        setStateToken(data.stateToken);
        setProblem(data.problem);
        setPublicState(data.publicState);
        setStatus('active');
        setMessages([{ sender: 'tutor', text: data.welcomeMessage }]);
      } catch (err) {
        setError(err?.message || 'Unable to connect to /api/start.');
        setPendingAction(() => () => startRunForTopic(targetTopic.id));
      } finally {
        setLoading(false);
      }
    },
    [activeTopicId, stopSpeech]
  );

  useEffect(() => {
    startRunForTopic(activeTopicId);
  }, [activeTopicId, startRunForTopic]);

  const handleSelectTopic = useCallback((nextTopicId) => {
    setActiveTopicId(nextTopicId);
  }, []);

  const handleLaunchTutor = useCallback(
    async (explicitTopicId) => {
      const chosenId = typeof explicitTopicId === 'string' ? explicitTopicId : activeTopicId;
      if (chosenId !== activeTopicId) {
        setActiveTopicId(chosenId);
      }
      navigatePage('tutor');
      setLaunchedHighlight(true);
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = setTimeout(() => setLaunchedHighlight(false), 2400);

      if (!stateToken || error || status === 'completed') {
        await startRunForTopic(chosenId);
      }

      setTimeout(() => {
        try {
          tutorInputRef.current?.focus({ preventScroll: true });
        } catch {
          tutorInputRef.current?.focus();
        }
      }, 120);
    },
    [activeTopicId, navigatePage, stateToken, error, status, startRunForTopic]
  );

  const selectNodeAndFocus = useCallback((node) => {
    setSelectedNode(node);
    const [nx, ny, nz] = node.position;
    const [ox, oy, oz] = node.cameraOffset;
    setFocusGoal({
      position: [nx + ox, ny + oy, nz + oz],
      target: [nx, ny, nz]
    });
  }, []);

  const resetCamera = useCallback(() => {
    setSelectedNode(null);
    setFocusGoal(DEFAULT_CAMERA);
    setResetSignal((n) => n + 1);
  }, []);

  const sendTurn = useCallback(
    async ({ message, showSolution, appendBubble }) => {
      if (loading || status === 'completed' || !stateToken) return;
      setLoading(true);
      setError(null);
      setPendingAction(() => () => sendTurn({ message, showSolution, appendBubble: false }));

      if (appendBubble) {
        setMessages((prev) => [
          ...prev,
          {
            sender: 'learner',
            text: showSolution ? 'Requested worked solution' : message.trim() || '(Empty submission)'
          }
        ]);
      }

      if (!activeTopic.usesLiveBackendApi) {
        const data = evaluateLocalTopicTurn({
          topic: activeTopic,
          state: publicState,
          message,
          showSolution
        });
        setPendingAction(null);
        setPublicState(data.publicState);
        setStatus(data.status);
        setMessages((prev) => [
          ...prev,
          { sender: 'tutor', text: data.tutorMessage, kind: data.kind }
        ]);
        if (autoSpeak && data.tutorMessage) speakText(data.tutorMessage);
        if (data.status === 'completed' && data.summary) {
          setSummary(data.summary);
          if (data.summary.solution?.steps?.length) {
            setModeFilter('trace');
            setTraceIdx(0);
            resetCamera();
          }
        }
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(showSolution ? '/api/solution' : '/api/turn', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ stateToken, message, showSolution })
        });
        const rawText = await res.text();
        let data = {};
        try {
          data = rawText ? JSON.parse(rawText) : {};
        } catch {
          throw new Error(`Invalid response from tutor API (HTTP ${res.status}).`);
        }
        if (!res.ok) throw new Error(data?.error || 'Request failed.');

        setPendingAction(null);
        setStateToken(data.stateToken);
        setPublicState(data.publicState);
        setStatus(data.status);
        setFallback(Boolean(data.fallback));
        setMessages((prev) => [
          ...prev,
          { sender: 'tutor', text: data.tutorMessage, kind: data.kind }
        ]);

        if (autoSpeak && data.tutorMessage) {
          speakText(data.tutorMessage);
        }

        if (data.status === 'completed' && data.summary) {
          setSummary(data.summary);
          if (data.summary.solution?.steps?.length) {
            setModeFilter('trace');
            setTraceIdx(0);
            resetCamera();
          }
        }
      } catch (err) {
        setError(err?.message || 'Network error. Retry without losing a turn.');
      } finally {
        setLoading(false);
      }
    },
    [loading, status, stateToken, activeTopic, publicState, resetCamera, autoSpeak, speakText]
  );

  const modes = [
    { id: 'all', label: 'All 3D' },
    { id: 'array', label: 'Data Rail' },
    { id: 'concepts', label: 'Concept Nodes' }
  ];
  if (traceSteps) {
    modes.push({ id: 'trace', label: 'Trace Playback' });
  }

  return (
    <div className="flex min-h-screen flex-col font-sans text-slate-900">
      <Navbar
        activePage={activePage}
        activeTopic={activeTopic}
        onNavigatePage={navigatePage}
        onLaunchTutor={handleLaunchTutor}
      />

      <main className="flex-1">
        {activePage === 'overview' && (
          <HeroSection
            activeTopicId={activeTopicId}
            onSelectTopic={handleSelectTopic}
            onNavigatePage={navigatePage}
            onLaunchTutor={handleLaunchTutor}
          />
        )}

        {activePage === 'capabilities' && (
          <BentoFeatures
            activeTopicId={activeTopicId}
            onSelectTopic={handleSelectTopic}
            onNavigatePage={navigatePage}
            onLaunchTutor={handleLaunchTutor}
          />
        )}

        {activePage === 'graphs' && (
          <GraphsPage
            activeTopicId={activeTopicId}
            onSelectTopic={handleSelectTopic}
            traceSteps={traceSteps}
            traceIdx={traceIdx}
            onSelectTraceIdx={setTraceIdx}
            onSpeakText={speakText}
            onStopSpeech={stopSpeech}
            speechSupported={speechSupported}
            onNavigatePage={navigatePage}
            onLaunchTutor={handleLaunchTutor}
          />
        )}

        {activePage === 'tutor' && (
          <section
            id="tutor-preview"
            aria-labelledby="tutor-preview-heading"
            className="theme-tutor-light min-h-[calc(100vh-66px)] w-full py-8 text-slate-900"
          >
            <div className="mx-auto max-w-[1380px] px-4 sm:px-6">
              {/* Top Light Lab Header & Multi-Concept Switcher */}
              <div className="mb-6 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => navigatePage('overview')}
                    className="min-h-[36px] cursor-pointer rounded-full border border-indigo-200 bg-white px-4 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-indigo-900 shadow-sm hover:border-indigo-400 hover:bg-indigo-50"
                  >
                    ← Back to Overview
                  </button>

                  {/* Live Topic Selector Tabs */}
                  <div
                    role="group"
                    aria-label="Select CS Topic for 3D Tutor Lab"
                    className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-indigo-200 bg-white/95 p-1.5 shadow-sm"
                  >
                    {TOPICS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleSelectTopic(t.id)}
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

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Left Stage: Tall Light 3D Stage with Enlarged Array Slabs, Inspector & Graph Below */}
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

                  <VisualExplainerGraph
                    topicId={activeTopic.id}
                    traceSteps={traceSteps}
                    traceIdx={traceIdx}
                    onSelectTraceIdx={setTraceIdx}
                    onSpeakText={speakText}
                    speechSupported={speechSupported}
                  />
                </div>

                {/* Right Panel: Light Socratic Tutor HUD */}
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
                    onToggleAutoSpeak={() => setAutoSpeak((v) => !v)}
                    onSpeakText={speakText}
                    onStopSpeech={stopSpeech}
                    speechSupported={speechSupported}
                    inputRef={tutorInputRef}
                    launchedHighlight={launchedHighlight}
                  />
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer
        className={
          activePage === 'capabilities'
            ? 'border-t border-teal-200 bg-emerald-50/90 py-6 text-center font-mono text-xs font-medium text-teal-900'
            : activePage === 'graphs' || activePage === 'tutor'
              ? 'border-t border-indigo-200 bg-indigo-50/90 py-6 text-center font-mono text-xs font-medium text-indigo-900'
              : 'border-t border-amber-200 bg-[#fffcf7] py-6 text-center font-mono text-xs font-medium text-slate-600'
        }
      >
        CORTEXA AI TUTOR · DSA, MATH &amp; CORE CS · {activeTopic.name.toUpperCase()} ({activeTopic.complexity})
      </footer>
    </div>
  );
}
