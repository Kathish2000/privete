import { useEffect, useState, useCallback } from 'react';
import { X, Sparkles, RefreshCw, Volume2, Orbit, CheckCircle2, Loader2 } from 'lucide-react';
import type {
  PersonalityArchetype,
  ReminderItem,
  TodoItem,
  VoiceStyle,
  WorkflowProtocol,
  ZenVoiceName,
} from '../../types';
import { LANGUAGE_TO_BCP47, speakText } from '../../lib/voice';

interface ExecutiveBriefingModalProps {
  language: string;
  archetype: PersonalityArchetype;
  autoSpeak: boolean;
  useZenVoice: boolean;
  voiceName: ZenVoiceName;
  voiceStyle: VoiceStyle;
  todos: TodoItem[];
  reminders: ReminderItem[];
  workflows: WorkflowProtocol[];
  onClose: () => void;
}

interface BriefingData {
  headline: string;
  spokenBriefing: string;
  priorities: string[];
  tacticalAdvice: string;
  issSummary: string;
  generatedAt: string;
}

export function ExecutiveBriefingModal({
  language,
  archetype,
  autoSpeak,
  useZenVoice,
  voiceName,
  voiceStyle,
  todos,
  reminders,
  workflows,
  onClose,
}: ExecutiveBriefingModalProps) {
  const [data, setData] = useState<BriefingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBriefing = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          archetype,
          localTime: new Date().toLocaleString(),
          todos: todos.filter((t) => !t.done).map((t) => t.title),
          reminders: reminders.map((r) => `${r.title} (${r.due})`),
          activeProtocols: workflows.filter((w) => w.active).map((w) => w.name),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to synthesize briefing.');
      setData(json as BriefingData);
      if (autoSpeak && json.spokenBriefing) {
        speakText(json.spokenBriefing, {
          lang: LANGUAGE_TO_BCP47[language],
          useZenVoice,
          voiceName,
          voiceStyle,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach briefing engine.');
    } finally {
      setLoading(false);
    }
  }, [language, archetype, autoSpeak, useZenVoice, voiceName, voiceStyle, todos, reminders, workflows]);

  useEffect(() => {
    fetchBriefing();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-xl max-h-[88vh] flex flex-col rounded-3xl border border-[#00E5FF]/45 bg-[#05101D]/95 shadow-[0_0_55px_rgba(0,229,255,0.2)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#00E5FF]/15 border border-[#00E5FF]/50 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#00E5FF]" />
            </div>
            <div>
              <h2 className="font-mono text-sm font-bold tracking-[0.14em] text-[#00E5FF]">
                EXECUTIVE BRIEFING
              </h2>
              <p className="text-[11px] text-slate-400">
                Real-time command synthesis · {language}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchBriefing}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg border border-[#00E5FF]/40 text-[#00E5FF] font-mono text-[11px] uppercase flex items-center gap-1.5 hover:bg-[#00E5FF]/15 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 jarvis-scrollbar">
          {loading && !data && (
            <div className="py-12 flex flex-col items-center gap-3 text-xs font-mono text-cyan-300">
              <Loader2 className="w-6 h-6 animate-spin" />
              Compiling orbital telemetry & active directives...
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          {data && (
            <>
              <div className="rounded-2xl border border-[#00E5FF]/30 bg-black/40 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-white">
                    {data.headline}
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      speakText(data.spokenBriefing, {
                        lang: LANGUAGE_TO_BCP47[language],
                        useZenVoice,
                        voiceName,
                        voiceStyle,
                      })
                    }
                    className="shrink-0 flex items-center gap-1 text-[11px] font-mono text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Speak
                  </button>
                </div>
                <p className="text-sm text-cyan-100/90 leading-relaxed">
                  {data.spokenBriefing}
                </p>
              </div>

              {data.priorities.length > 0 && (
                <div className="space-y-2">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
                    Top Priorities
                  </p>
                  {data.priorities.map((p, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs text-slate-200"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{p}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-xl border border-indigo-400/30 bg-indigo-950/25 p-3.5 text-xs text-indigo-100 leading-relaxed">
                <span className="font-mono text-[10px] uppercase tracking-wider text-indigo-300 block mb-1">
                  Tactical Recommendation
                </span>
                {data.tacticalAdvice}
              </div>

              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 pt-1">
                <Orbit className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>{data.issSummary}</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
