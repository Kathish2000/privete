// Browser Web Speech API helpers (synthesis + speech recognition)

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

export interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(
  text: string,
  options?: {
    lang?: string;
    onStart?: () => void;
    onEnd?: () => void;
  }
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options?.onEnd?.();
    return;
  }

  const cleaned = text
    .replace(/```[\s\S]*?```/g, 'code block omitted.')
    .replace(/[#*_`>~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    options?.onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(cleaned);
  utterance.rate = 1.02;
  utterance.pitch = 0.96;

  const voices = window.speechSynthesis.getVoices();
  if (options?.lang) {
    utterance.lang = options.lang;
    const match = voices.find((v) =>
      v.lang.toLowerCase().startsWith(options.lang!.slice(0, 2).toLowerCase())
    );
    if (match) utterance.voice = match;
  } else {
    // Prefer refined British male voice to emulate en-GB-RyanNeural from the original repo
    const preferred =
      voices.find((v) => /en[-_]GB/i.test(v.lang) && /ryan|daniel|george|male|oliver/i.test(v.name)) ||
      voices.find((v) => /en[-_]GB/i.test(v.lang)) ||
      voices.find((v) => /en[-_]US/i.test(v.lang));
    if (preferred) utterance.voice = preferred;
  }

  utterance.onstart = () => options?.onStart?.();
  utterance.onend = () => options?.onEnd?.();
  utterance.onerror = () => options?.onEnd?.();

  window.speechSynthesis.speak(utterance);
}

export const LANGUAGE_TO_BCP47: Record<string, string> = {
  English: 'en-GB',
  Tamil: 'ta-IN',
  Hindi: 'hi-IN',
  Malayalam: 'ml-IN',
  Kannada: 'kn-IN',
  Spanish: 'es-ES',
  French: 'fr-FR',
  German: 'de-DE',
  Arabic: 'ar-SA',
  Japanese: 'ja-JP',
  Chinese: 'zh-CN',
  Russian: 'ru-RU',
  Portuguese: 'pt-BR',
  Italian: 'it-IT',
  Urdu: 'ur-PK',
  Turkish: 'tr-TR',
  Korean: 'ko-KR',
};
