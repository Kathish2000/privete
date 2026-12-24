import { useState } from 'react';
import { X, Brain, Loader2, CheckCircle2, Sparkles, Calculator, FileText, Bell, ListTodo, Send, Power } from 'lucide-react';
import type { BrainDumpTask, VoiceStyle, ZenVoiceName } from '../../types';
import { LANGUAGE_TO_BCP47, speakText } from '../../lib/voice';

interface BrainDumpModalProps {
  onClose: () => void;
  onTasksExecuted: (tasks: BrainDumpTask[]) => void;
  autoSpeak: boolean;
  language: string;
  useZenVoice: boolean;
  voiceName: ZenVoiceName;
  voiceStyle: VoiceStyle;
}

const TYPE_META: Record<BrainDumpTask['type'], { label: string; color: string; icon: typeof ListTodo }> = {
  todo: { label: 'To-Do', color: '#00E5FF', icon: ListTodo },
  reminder: { label: 'Reminder', color: '#FFB300', icon: Bell },
  note: { label: 'Note', color: '#38BDF8', icon: FileText },
  draft: { label: 'Message Draft', color: '#818CF8', icon: Send },
  calculation: { label: 'Calculation', color: '#00E676', icon: Calculator },
  protocol: { label: 'Protocol', color: '#BA68C8', icon: Power },
  system_action: { label: 'Device Action', color: '#F472B6', icon: Sparkles },
};

export function BrainDumpModal({
  onClose,
  onTasksExecuted,
  autoSpeak,
  language,
  useZenVoice,
  voiceName,
  voiceStyle,
}: BrainDumpModalProps) {
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [briefing, setBriefing] = useState('');
  const [tasks, setTasks] = useState<BrainDumpTask[]>([]);

  const handleDecompose = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    setIsLoading(true);
    setError(null);
    setBriefing('');
    setTasks([]);

    try {
      const res = await fetch('/api/brain-dump', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed, language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to decouple tasks.');
      const nextTasks: BrainDumpTask[] = Array.isArray(data.tasks) ? data.tasks : [];
      setTasks(nextTasks);
      setBriefing(data.briefing || 'Compound directive decomposed, sir.');
      onTasksExecuted(nextTasks);
      if (autoSpeak && data.briefing) {
        speakText(data.briefing, {
          lang: LANGUAGE_TO_BCP47[language],
          useZenVoice,
          voiceName,
          voiceStyle,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Brain dump processing failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const exampleDump =
    'Set a reminder for 5 PM to call the dentist, draft a text to Sarah that I am running 10 mins late, add eggs and oat milk to my todo, calculate 25% of 680, and activate Study Protocol.';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl border border-[#00E5FF]/40 bg-[#08121E]/95 shadow-[0_0_50px_rgba(0,229,255,0.18)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#00E5FF]/15 border border-[#00E5FF]/50 flex items-center justify-center">
              <Brain className="w-4 h-4 text-[#00E5FF]" />
            </div>
            <div>
              <h2 className="font-mono text-sm font-bold tracking-[0.14em] text-[#00E5FF]">
                MULTI-TASK DECOUPLER
              </h2>
              <p className="text-[11px] text-slate-400">
                Chaotic brain dump → parallel atomic directives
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
          <form onSubmit={handleDecompose} className="space-y-3">
            <textarea
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste or type a compound rambling request..."
              className="w-full rounded-2xl border border-slate-700/80 bg-black/45 p-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#00E5FF]/60 resize-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setText(exampleDump)}
                className="text-xs text-cyan-300/80 hover:text-cyan-200 underline underline-offset-4 cursor-pointer"
              >
                Load sample brain dump
              </button>
              <button
                type="submit"
                disabled={!text.trim() || isLoading}
                className="px-4 py-2 rounded-xl bg-[#00E5FF]/20 border border-[#00E5FF]/60 text-[#00E5FF] font-mono text-xs uppercase tracking-wider flex items-center gap-2 hover:bg-[#00E5FF]/30 transition-colors cursor-pointer disabled:opacity-45"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Decoupling
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" /> Execute Parallel
                  </>
                )}
              </button>
            </div>
          </form>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          {briefing && (
            <div className="rounded-2xl border border-emerald-500/35 bg-emerald-950/25 p-3.5 text-xs text-emerald-100 leading-relaxed flex gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-400 mb-1">
                  Executive Briefing
                </p>
                <p>{briefing}</p>
              </div>
            </div>
          )}

          {tasks.length > 0 && (
            <div className="space-y-2.5">
              {tasks.map((task, idx) => {
                const meta = TYPE_META[task.type] || TYPE_META.note;
                const Icon = meta.icon;
                return (
                  <div
                    key={`${task.title}-${idx}`}
                    className="rounded-xl border border-white/10 bg-black/35 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider" style={{ color: meta.color }}>
                        <Icon className="w-3.5 h-3.5" />
                        {meta.label}
                      </span>
                      {task.due && (
                        <span className="text-[10px] font-mono text-amber-300">{task.due}</span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-white">{task.title}</p>
                    <p className="mt-1 text-xs text-slate-300 leading-relaxed">{task.output}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
