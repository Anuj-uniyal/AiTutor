import React, { useCallback, useEffect, useRef, useState } from 'react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import BentoFeatures from './components/BentoFeatures';
import GraphsPage from './components/GraphsPage';
import TutorLabPage from './components/TutorLabPage';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { useTutorSession } from './hooks/useTutorSession';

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

/**
 * Top-level SPA router composing CORTEXA's 4 isolated thematic workspaces.
 */
export default function App() {
  const tutorInputRef = useRef(null);
  const [activePage, setActivePage] = useState(readPageFromLocation);
  const [autoSpeak, setAutoSpeak] = useState(false);

  const { speechSupported, speakText, stopSpeech } = useSpeechSynthesis();
  const session = useTutorSession({ autoSpeak, speakText, stopSpeech });

  useEffect(() => {
    const onPopState = () => {
      setActivePage(readPageFromLocation());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigatePage = useCallback((pageId) => {
    const valid = PAGE_TO_PATH[pageId] ? pageId : 'overview';
    setActivePage(valid);
    const nextPath = PAGE_TO_PATH[valid];
    if (window.location.pathname !== nextPath && window.history?.pushState) {
      window.history.pushState({ page: valid }, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleLaunchTutor = useCallback(
    async (explicitTopicId) => {
      const chosenId = typeof explicitTopicId === 'string' ? explicitTopicId : session.activeTopicId;
      if (chosenId !== session.activeTopicId) {
        session.setActiveTopicId(chosenId);
      }
      navigatePage('tutor');
      session.triggerLaunchHighlight();

      if (!session.stateToken || session.error || session.status === 'completed') {
        await session.startRunForTopic(chosenId);
      }

      setTimeout(() => {
        try {
          tutorInputRef.current?.focus({ preventScroll: true });
        } catch {
          tutorInputRef.current?.focus();
        }
      }, 120);
    },
    [session, navigatePage]
  );

  const footerClass =
    activePage === 'capabilities'
      ? 'border-t border-teal-200 bg-emerald-50/90 py-6 text-center font-mono text-xs font-medium text-teal-900'
      : activePage === 'graphs' || activePage === 'tutor'
        ? 'border-t border-indigo-200 bg-indigo-50/90 py-6 text-center font-mono text-xs font-medium text-indigo-900'
        : 'border-t border-amber-200 bg-[#fffcf7] py-6 text-center font-mono text-xs font-medium text-slate-600';

  return (
    <div className="flex min-h-screen flex-col font-sans text-slate-900">
      <Navbar
        activePage={activePage}
        activeTopic={session.activeTopic}
        onNavigatePage={navigatePage}
        onLaunchTutor={handleLaunchTutor}
      />

      <main className="flex-1">
        {activePage === 'overview' && (
          <HeroSection
            activeTopicId={session.activeTopicId}
            onSelectTopic={session.setActiveTopicId}
            onNavigatePage={navigatePage}
            onLaunchTutor={handleLaunchTutor}
          />
        )}

        {activePage === 'capabilities' && (
          <BentoFeatures
            activeTopicId={session.activeTopicId}
            onSelectTopic={session.setActiveTopicId}
            onNavigatePage={navigatePage}
            onLaunchTutor={handleLaunchTutor}
          />
        )}

        {activePage === 'graphs' && (
          <GraphsPage
            activeTopicId={session.activeTopicId}
            onSelectTopic={session.setActiveTopicId}
            traceSteps={session.traceSteps}
            traceIdx={session.traceIdx}
            onSelectTraceIdx={session.setTraceIdx}
            onSpeakText={speakText}
            onStopSpeech={stopSpeech}
            speechSupported={speechSupported}
            onNavigatePage={navigatePage}
            onLaunchTutor={handleLaunchTutor}
          />
        )}

        {activePage === 'tutor' && (
          <TutorLabPage
            session={session}
            autoSpeak={autoSpeak}
            onToggleAutoSpeak={() => setAutoSpeak((v) => !v)}
            speakText={speakText}
            stopSpeech={stopSpeech}
            speechSupported={speechSupported}
            tutorInputRef={tutorInputRef}
            onNavigatePage={navigatePage}
          />
        )}
      </main>

      <footer className={footerClass}>
        CORTEXA AI TUTOR · DSA, MATH &amp; CORE CS · {session.activeTopic.name.toUpperCase()} ({session.activeTopic.complexity})
      </footer>
    </div>
  );
}
