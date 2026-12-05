import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Web Speech Recognition (STT) hook for hands-free tutoring dictation with graceful fallback.
 * @param {(transcript: string) => void} onTranscript
 */
export function useVoiceDictation(onTranscript) {
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');
  const recognitionRef = useRef(null);

  const hasRecognition =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const stopDictation = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop error on inactive recognition instance
      }
    }
    setListening(false);
  }, []);

  useEffect(() => () => stopDictation(), [stopDictation]);

  const toggleDictation = useCallback(() => {
    if (!hasRecognition) {
      setVoiceNote('Voice dictation is unavailable in this browser; try Voice Readout or type your steps.');
      return;
    }
    if (listening) {
      stopDictation();
      return;
    }

    try {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      const rec = new SpeechRec();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) onTranscript(transcript);
      };
      rec.onerror = () => {
        setListening(false);
        setVoiceNote('Microphone unavailable or permission denied.');
      };
      rec.onend = () => setListening(false);

      recognitionRef.current = rec;
      setVoiceNote('');
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setVoiceNote('Could not start voice dictation.');
    }
  }, [hasRecognition, listening, onTranscript, stopDictation]);

  return { listening, voiceNote, toggleDictation, stopDictation };
}
