export interface SpeechController {
  start: () => void;
  stop: () => void;
  isSupported: boolean;
}

export function createSpeechRecognition(
  onInterim: (text: string) => void,
  onFinal: (part: string) => void,
  onEnd: () => void,
): SpeechController {
  const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SpeechRecognition) return { start: () => {}, stop: () => {}, isSupported: false };

  let recognition: any = null;

  const start = () => {
    if (recognition) recognition.stop();
    recognition = new SpeechRecognition();
    recognition.lang = 'zh-CN';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const r = event.results[i];
        if (r.isFinal) onFinal(r[0].transcript.trim());
        else onInterim(r[0].transcript.trim());
      }
    };
    recognition.onend = onEnd;
    recognition.onerror = (e: any) => {
      if (e.error === 'no-speech' || e.error === 'network') recognition?.start();
      else onEnd();
    };
    recognition.start();
  };

  const stop = () => { recognition?.stop(); };

  return { start, stop, isSupported: true };
}
