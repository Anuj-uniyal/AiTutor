import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  TOPICS,
  DEFAULT_CAMERA,
  getTopicById,
  buildTopicSceneData
} from '../data/topics';
import { evaluateLocalTopicTurn } from '../utils/socraticLocalEngine';
import { postTutorEndpoint } from '../utils/tutorApiClient';

const DEFAULT_PUBLIC_STATE = {
  turn: 0,
  maxTurns: 3,
  hintsUsed: 0,
  maxHints: 2,
  clarificationUsed: false
};

/**
 * Encapsulates multi-concept tutoring session state, 3D camera selection,
 * backend API execution (for Binary Search), and guarded local evaluation.
 */
export function useTutorSession({ autoSpeak, speakText, stopSpeech }) {
  const pulseTimerRef = useRef(null);
  const [activeTopicId, setActiveTopicId] = useState('binary-search');
  const activeTopic = useMemo(() => getTopicById(activeTopicId), [activeTopicId]);

  const [stateToken, setStateToken] = useState(null);
  const [problem, setProblem] = useState({ array: TOPICS[0].array, target: TOPICS[0].target });
  const [publicState, setPublicState] = useState(DEFAULT_PUBLIC_STATE);
  const [status, setStatus] = useState('active');
  const [loading, setLoading] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [error, setError] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [messages, setMessages] = useState([]);
  const [summary, setSummary] = useState(null);

  const [modeFilter, setModeFilter] = useState('all');
  const [selectedNode, setSelectedNode] = useState(null);
  const [focusGoal, setFocusGoal] = useState(DEFAULT_CAMERA);
  const [resetSignal, setResetSignal] = useState(0);
  const [traceIdx, setTraceIdx] = useState(0);
  const [launchedHighlight, setLaunchedHighlight] = useState(false);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    };
  }, []);

  const resetCamera = useCallback(() => {
    setSelectedNode(null);
    setFocusGoal(DEFAULT_CAMERA);
    setResetSignal((n) => n + 1);
  }, []);

  const selectNodeAndFocus = useCallback((node) => {
    setSelectedNode(node);
    const [nx, ny, nz] = node.position;
    const [ox, oy, oz] = node.cameraOffset;
    setFocusGoal({ position: [nx + ox, ny + oy, nz + oz], target: [nx, ny, nz] });
  }, []);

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
        setPublicState(DEFAULT_PUBLIC_STATE);
        setStatus('active');
        setMessages([{ sender: 'tutor', text: targetTopic.promptQuestion }]);
        return;
      }

      setLoading(true);
      try {
        const data = await postTutorEndpoint('/api/start', {});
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

  const applyTurnResponse = useCallback(
    (data) => {
      setPendingAction(null);
      if (data.stateToken) setStateToken(data.stateToken);
      setPublicState(data.publicState);
      setStatus(data.status);
      setFallback(Boolean(data.fallback));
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
    },
    [autoSpeak, speakText, resetCamera]
  );

  const sendTurn = useCallback(
    async ({ message, showSolution, appendBubble }) => {
      if (loading || status === 'completed' || !stateToken) return;
      setLoading(true);
      setError(null);
      setPendingAction(() => () => sendTurn({ message, showSolution, appendBubble: false }));

      if (appendBubble) {
        const label = showSolution ? 'Requested worked solution' : message.trim() || '(Empty submission)';
        setMessages((prev) => [...prev, { sender: 'learner', text: label }]);
      }

      try {
        const data = activeTopic.usesLiveBackendApi
          ? await postTutorEndpoint(showSolution ? '/api/solution' : '/api/turn', {
              stateToken,
              message,
              showSolution
            })
          : evaluateLocalTopicTurn({ topic: activeTopic, state: publicState, message, showSolution });
        applyTurnResponse(data);
      } catch (err) {
        setError(err?.message || 'Network error. Retry without losing a turn.');
      } finally {
        setLoading(false);
      }
    },
    [loading, status, stateToken, activeTopic, publicState, applyTurnResponse]
  );

  const triggerLaunchHighlight = useCallback(() => {
    setLaunchedHighlight(true);
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = setTimeout(() => setLaunchedHighlight(false), 2400);
  }, []);

  const { arrayNodes, conceptNodes } = useMemo(
    () => buildTopicSceneData({ ...activeTopic, array: problem.array, target: problem.target }),
    [activeTopic, problem.array, problem.target]
  );

  const traceSteps = summary?.solution?.steps || null;
  const activeTraceStep = modeFilter === 'trace' && traceSteps ? traceSteps[traceIdx] : null;

  return {
    activeTopicId,
    activeTopic,
    setActiveTopicId,
    stateToken,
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
    triggerLaunchHighlight,
    startRunForTopic,
    sendTurn,
    resetCamera,
    selectNodeAndFocus
  };
}
