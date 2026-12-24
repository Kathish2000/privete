import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Send, Volume2, Copy, Check, Trash2, ShieldCheck } from 'lucide-react';
import type { ChatMessage, VoiceStyle, ZenVoiceName } from '../types';
import { LANGUAGE_TO_BCP47, speakText } from '../lib/voice';

interface ChatViewProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  language: string;
  useZenVoice: boolean;
  voiceName: ZenVoiceName;
  voiceStyle: VoiceStyle;
  onSend: (text: string) => void;
  onClear: () => void;
}

export function ChatView({
  messages,
  isStreaming,
  language,
  useZenVoice,
  voiceName,
  voiceStyle,
  onSend,
  onClear,
}: ChatViewProps) {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput('');
    onSend(trimmed);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  const suggestions = [
    'Summarize the architecture of J.A.R.V.I.S. and who built you.',
    'Write a clean TypeScript debounce hook with cleanup.',
    'Design a deep-work 90-minute evening study sprint.',
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 max-w-4xl w-full mx-auto px-4 sm:px-6 pb-4">
      <div className="flex items-center justify-between py-2 border-b border-slate-800/80 mb-3">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-sky-400" />
          <span className="font-mono uppercase tracking-wider text-sky-300">
            Zero-Action Sandbox
          </span>
          <span className="hidden sm:inline text-slate-500">· Streaming Markdown</span>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="flex items-center gap-1 text-xs text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear
          </button>
        )}
      </div>

      {/* Transcript */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1 jarvis-scrollbar min-h-0">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-10 px-4">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight mb-2">
              Conversational Mode
            </h2>
            <p className="text-sm text-slate-400 max-w-md mb-6">
              High-speed streaming intelligence synced with your Hermes memory files. Zero unintended actions.
            </p>
            <div className="flex flex-wrap justify-center gap-2 max-w-xl">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onSend(s)}
                  className="text-left text-xs px-3.5 py-2.5 rounded-xl border border-slate-800 bg-slate-900/70 hover:border-sky-500/50 hover:bg-slate-900 text-slate-300 transition-all cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            const isError = msg.role === 'error';
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-sky-500/18 border border-sky-400/35 text-sky-50'
                      : isError
                        ? 'bg-rose-950/50 border border-rose-500/40 text-rose-200'
                        : 'bg-slate-900/85 border border-slate-800 text-slate-100'
                  }`}
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                  ) : (
                    <div className="prose prose-invert prose-sm max-w-none prose-pre:bg-black/70 prose-pre:border prose-pre:border-slate-700/80 prose-code:text-cyan-300 prose-a:text-sky-400">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {msg.text || (isStreaming ? 'Thinking...' : '')}
                      </ReactMarkdown>
                    </div>
                  )}

                  {!isUser && !isError && msg.text && (
                    <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center gap-3 text-[11px] text-slate-500">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, msg.text)}
                        className="flex items-center gap-1 hover:text-slate-200 transition-colors cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copy
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          speakText(msg.text, {
                            lang: LANGUAGE_TO_BCP47[language],
                            useZenVoice,
                            voiceName,
                            voiceStyle,
                          })
                        }
                        className="flex items-center gap-1 hover:text-amber-300 transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3" /> Speak
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="mt-3 flex items-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 focus-within:border-sky-400/60 transition-colors"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Message J.A.R.V.I.S. in Chat Mode..."
          disabled={isStreaming}
          className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none min-w-0"
        />
        <button
          type="submit"
          disabled={!input.trim() || isStreaming}
          className="h-9 px-4 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 hover:bg-sky-500/30 transition-colors cursor-pointer disabled:opacity-40"
        >
          <Send className="w-3.5 h-3.5" />
          {isStreaming ? 'Streaming' : 'Send'}
        </button>
      </form>
    </div>
  );
}
