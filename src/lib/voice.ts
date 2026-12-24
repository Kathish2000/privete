// Browser Web Speech API helpers + Server-Side Zen Neural TTS (Gemini 3.8 Flash Lite TTS)

import type { VoiceStyle, ZenVoiceName } from '../types';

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

let currentAudio: HTMLAudioElement | null = null;
let currentAbort: AbortController | null = null;

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function stopSpeaking(): void {
  if (currentAbort) {
    currentAbort.abort();
    currentAbort = null;
  }
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = '';
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export interface SpeakOptions {
  lang?: string;
  useZenVoice?: boolean;
  voiceName?: ZenVoiceName;
  voiceStyle?: VoiceStyle;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

function speakWithBrowserFallback(text: string, options?: SpeakOptions): void {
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
  utterance.rate = 0.94;
  utterance.pitch = 0.96;

  const voices = window.speechSynthesis.getVoices();
  if (options?.lang) {
    utterance.lang = options.lang;
    const match = voices.find((v) =>
      v.lang.toLowerCase().startsWith(options.lang!.slice(0, 2).toLowerCase())
    );
    if (match) utterance.voice = match;
  } else {
    const preferred =
      voices.find(
        (v) =>
          /en[-_]GB/i.test(v.lang) && /ryan|daniel|george|male|oliver/i.test(v.name)
      ) ||
      voices.find((v) => /en[-_]GB/i.test(v.lang)) ||
      voices.find((v) => /en[-_]US/i.test(v.lang));
    if (preferred) utterance.voice = preferred;
  }

  utterance.onstart = () => options?.onStart?.();
  utterance.onend = () => options?.onEnd?.();
  utterance.onerror = () => options?.onEnd?.();

  window.speechSynthesis.speak(utterance);
}

/**
 * Speaks text using the server-side Gemini Zen Neural TTS voice (supports Tamil, Hindi,
 * Malayalam, Kannada, English, and more) when enabled; uses browser speechSynthesis
 * when Zen Neural Voice is toggled off.
 */
export async function speakText(text: string, options?: SpeakOptions): Promise<void> {
  const cleaned = text
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[#*_`>~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    options?.onEnd?.();
    return;
  }

  stopSpeaking();

  const shouldUseZen = options?.useZenVoice ?? true;
  if (!shouldUseZen) {
    speakWithBrowserFallback(cleaned, options);
    return;
  }

  const controller = new AbortController();
  currentAbort = controller;

  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        text: cleaned,
        language: options?.lang || 'en-GB',
        voice: options?.voiceName || 'Zephyr',
        style: options?.voiceStyle || 'zen',
      }),
    });

    if (controller.signal.aborted) return;

    const data = (await res.json().catch(() => ({}))) as {
      audioBase64?: string;
      mimeType?: string;
      error?: string;
    };

    if (!res.ok || !data.audioBase64) {
      throw new Error(data.error || `Zen voice request failed (${res.status})`);
    }

    const audio = new Audio(
      `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`
    );
    currentAudio = audio;

    audio.onplay = () => options?.onStart?.();
    audio.onended = () => {
      if (currentAudio === audio) currentAudio = null;
      options?.onEnd?.();
    };
    audio.onerror = () => {
      if (currentAudio === audio) currentAudio = null;
      options?.onError?.('Audio playback failed in this browser.');
      options?.onEnd?.();
    };

    await audio.play();
  } catch (err) {
    if (controller.signal.aborted) return;
    const msg = err instanceof Error ? err.message : 'Zen voice unavailable.';
    options?.onError?.(msg);
    options?.onEnd?.();
  } finally {
    if (currentAbort === controller) currentAbort = null;
  }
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

export const ZEN_VOICES: Array<{ id: ZenVoiceName; label: string; desc: string }> = [
  { id: 'Zephyr', label: 'Zephyr (Zen)', desc: 'Serene, calm & airy' },
  { id: 'Kore', label: 'Kore', desc: 'Clear, poised & gentle' },
  { id: 'Charon', label: 'Charon', desc: 'Deep, grounded & calm' },
  { id: 'Puck', label: 'Puck', desc: 'Bright & expressive' },
  { id: 'Fenrir', label: 'Fenrir', desc: 'Rich & authoritative' },
];
