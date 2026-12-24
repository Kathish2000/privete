import { useState } from 'react';
import { X, Languages, ArrowLeftRight, Volume2, Loader2, Send } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../../types';
import { LANGUAGE_TO_BCP47, speakText } from '../../lib/voice';

interface PolyglotDiplomatModalProps {
  onClose: () => void;
}

interface TranslationTurn {
  id: string;
  original: string;
  translated: string;
  phonetic: string;
  nuance: string;
  from: string;
  to: string;
}

export function PolyglotDiplomatModal({ onClose }: PolyglotDiplomatModalProps) {
  const [sourceLang, setSourceLang] = useState('English');
  const [targetLang, setTargetLang] = useState('Spanish');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<TranslationTurn[]>([]);

  const handleSwap = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
  };

  const handleTranslate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmed,
          sourceLanguage: sourceLang,
          targetLanguage: targetLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Translation failed.');
      const turn: TranslationTurn = {
        id: crypto.randomUUID(),
        original: trimmed,
        translated: data.translatedText || '',
        phonetic: data.phonetic || '',
        nuance: data.nuance || '',
        from: sourceLang,
        to: targetLang,
      };
      setHistory((prev) => [turn, ...prev]);
      setInput('');
      if (turn.translated) {
        speakText(turn.translated, { lang: LANGUAGE_TO_BCP47[targetLang] });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Translation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl border border-sky-400/40 bg-[#07121E]/95 shadow-[0_0_50px_rgba(56,189,248,0.16)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-sky-500/15 border border-sky-400/50 flex items-center justify-center">
              <Languages className="w-4 h-4 text-sky-400" />
            </div>
            <div>
              <h2 className="font-mono text-sm font-bold tracking-[0.14em] text-sky-400">
                POLYGLOT DIPLOMAT
              </h2>
              <p className="text-[11px] text-slate-400">
                Idiomatic neural translation with spoken playback
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 jarvis-scrollbar">
          {/* Language Pair Selector */}
          <div className="flex items-center gap-2">
            <select
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
              className="flex-1 rounded-xl border border-slate-700 bg-black/45 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l} value={l} className="bg-slate-900">
                  {l}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleSwap}
              className="p-2 rounded-xl border border-sky-400/40 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20 cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="flex-1 rounded-xl border border-slate-700 bg-black/45 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l} value={l} className="bg-slate-900">
                  {l}
                </option>
              ))}
            </select>
          </div>

          <form onSubmit={handleTranslate} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Enter phrase in ${sourceLang}...`}
              className="flex-1 rounded-xl border border-slate-700 bg-black/45 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="px-4 rounded-xl bg-sky-500/20 border border-sky-400/60 text-sky-200 font-mono text-xs uppercase flex items-center gap-1.5 hover:bg-sky-500/30 cursor-pointer disabled:opacity-45"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            </button>
          </form>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <div className="space-y-3">
            {history.map((turn) => (
              <div
                key={turn.id}
                className="rounded-2xl border border-white/10 bg-black/35 p-4 space-y-2"
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-500">
                  <span>
                    {turn.from} → {turn.to}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      speakText(turn.translated, { lang: LANGUAGE_TO_BCP47[turn.to] })
                    }
                    className="flex items-center gap-1 text-sky-300 hover:text-sky-200 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Speak
                  </button>
                </div>
                <p className="text-xs text-slate-400">{turn.original}</p>
                <p className="text-base font-medium text-white">{turn.translated}</p>
                {turn.phonetic && (
                  <p className="text-xs font-mono text-cyan-300/85">/{turn.phonetic}/</p>
                )}
                {turn.nuance && (
                  <p className="text-[11px] text-slate-400 italic">{turn.nuance}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
