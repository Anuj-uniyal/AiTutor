import { useCallback, useEffect } from 'react';

/**
 * Reusable Web Speech API synthesis hook with automatic unmount cleanup.
 * @returns {{ speechSupported: boolean, speakText: (text: string) => void, stopSpeech: () => void }}
 */
export function useSpeechSynthesis() {
  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function';

  const stopSpeech = useCallback(() => {
    if (!speechSupported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancellation errors across sandboxed browsers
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
        // Ignore synthesis playback failures silently
      }
    },
    [speechSupported]
  );

  useEffect(() => () => stopSpeech(), [stopSpeech]);

  return { speechSupported, speakText, stopSpeech };
}
