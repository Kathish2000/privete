import { useState } from 'react';
import { X, Dna, RefreshCw, RotateCcw, CheckCircle2, Trash2 } from 'lucide-react';
import type { HermesState, MemoryFact, NoteItem, ReminderItem, TodoItem } from '../../types';

interface HermesMemoryModalProps {
  hermes: HermesState;
  facts: MemoryFact[];
  todos: TodoItem[];
  reminders: ReminderItem[];
  notes: NoteItem[];
  isEvolving: boolean;
  onUpdateFile: (key: 'soulMd' | 'userMd' | 'agentMd', value: string) => void;
  onEvolve: () => void;
  onResetHermes: () => void;
  onAddFact: (category: string, fact: string) => void;
  onDeleteFact: (id: string) => void;
  onToggleTodo: (id: string) => void;
  onDeleteTodo: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onDeleteNote: (id: string) => void;
  onClose: () => void;
}

type TabKey = 'soulMd' | 'userMd' | 'agentMd' | 'facts' | 'directives';

export function HermesMemoryModal({
  hermes,
  facts,
  todos,
  reminders,
  notes,
  isEvolving,
  onUpdateFile,
  onEvolve,
  onResetHermes,
  onAddFact,
  onDeleteFact,
  onToggleTodo,
  onDeleteTodo,
  onDeleteReminder,
  onDeleteNote,
  onClose,
}: HermesMemoryModalProps) {
  const [tab, setTab] = useState<TabKey>('soulMd');
  const [factCategory, setFactCategory] = useState('preference');
  const [factText, setFactText] = useState('');

  const handleAddFact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!factText.trim()) return;
    onAddFact(factCategory, factText.trim());
    setFactText('');
  };

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: 'soulMd', label: 'SOUL.md' },
    { key: 'userMd', label: 'USER.md' },
    { key: 'agentMd', label: 'AGENT.md' },
    { key: 'facts', label: `Memory (${facts.length})` },
    { key: 'directives', label: `Directives (${todos.length + reminders.length + notes.length})` },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-3xl border border-[#BA68C8]/45 bg-[#0D0816]/95 shadow-[0_0_50px_rgba(186,104,200,0.2)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#BA68C8]/15 border border-[#BA68C8]/50 flex items-center justify-center">
              <Dna className="w-4 h-4 text-[#BA68C8]" />
            </div>
            <div>
              <h2 className="font-mono text-sm font-bold tracking-[0.14em] text-[#E1BEE7]">
                HERMES SELF-EVOLUTION ENGINE
              </h2>
              <p className="text-[11px] text-slate-400">
                Tri-partite context files injected into J.A.R.V.I.S. prompts
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onEvolve}
              disabled={isEvolving}
              className="px-3 py-1.5 rounded-lg border border-[#BA68C8]/50 bg-[#BA68C8]/15 text-[#E1BEE7] font-mono text-[11px] uppercase flex items-center gap-1.5 hover:bg-[#BA68C8]/25 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isEvolving ? 'animate-spin' : ''}`} />
              Evolve
            </button>
            <button
              type="button"
              onClick={onResetHermes}
              title="Reset context files to defaults"
              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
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

        {/* Tabs */}
        <div className="flex items-center gap-1 px-5 pt-3 overflow-x-auto border-b border-white/10 jarvis-scrollbar">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`shrink-0 px-3 py-2 text-xs font-mono border-b-2 transition-colors cursor-pointer ${
                tab === t.key
                  ? 'border-[#BA68C8] text-[#E1BEE7]'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 p-5 overflow-y-auto jarvis-scrollbar">
          {(tab === 'soulMd' || tab === 'userMd' || tab === 'agentMd') && (
            <div className="space-y-3">
              <textarea
                rows={13}
                value={hermes[tab]}
                onChange={(e) => onUpdateFile(tab, e.target.value)}
                className="w-full rounded-2xl border border-slate-700/80 bg-black/50 p-4 font-mono text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-[#BA68C8]/60 resize-y"
              />
              {hermes.evolutionLog.length > 0 && (
                <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 mb-1.5">
                    Evolution Log
                  </p>
                  <ul className="space-y-1 text-[11px] font-mono text-slate-400">
                    {hermes.evolutionLog.slice(0, 5).map((entry, idx) => (
                      <li key={idx}>• {entry}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {tab === 'facts' && (
            <div className="space-y-4">
              <form onSubmit={handleAddFact} className="flex flex-col sm:flex-row gap-2">
                <select
                  value={factCategory}
                  onChange={(e) => setFactCategory(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-black/50 px-3 py-2 text-xs text-slate-200 focus:outline-none"
                >
                  <option value="preference" className="bg-slate-900">Preference</option>
                  <option value="habit" className="bg-slate-900">Habit</option>
                  <option value="project" className="bg-slate-900">Project</option>
                  <option value="identity" className="bg-slate-900">Identity</option>
                </select>
                <input
                  type="text"
                  value={factText}
                  onChange={(e) => setFactText(e.target.value)}
                  placeholder="Catalog a fact for J.A.R.V.I.S. to remember..."
                  className="flex-1 rounded-xl border border-slate-700 bg-black/50 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#BA68C8]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#BA68C8]/20 border border-[#BA68C8]/50 text-[#E1BEE7] font-mono text-xs uppercase cursor-pointer"
                >
                  Add
                </button>
              </form>

              {facts.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">
                  No cataloged facts yet. Run “Self Evolve” after chatting or add one manually above.
                </p>
              ) : (
                <div className="space-y-2">
                  {facts.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/35 px-3.5 py-2.5"
                    >
                      <div className="text-xs">
                        <span className="font-mono text-[10px] uppercase text-[#BA68C8] mr-2">
                          [{f.category}]
                        </span>
                        <span className="text-slate-200">{f.fact}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteFact(f.id)}
                        className="text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'directives' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-cyan-300">
                  To-Dos ({todos.length})
                </h3>
                {todos.map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/35 p-2.5 text-xs">
                    <button
                      type="button"
                      onClick={() => onToggleTodo(t.id)}
                      className={`flex items-center gap-1.5 text-left cursor-pointer ${t.done ? 'line-through text-slate-500' : 'text-slate-200'}`}
                    >
                      <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${t.done ? 'text-emerald-400' : 'text-slate-600'}`} />
                      {t.title}
                    </button>
                    <button type="button" onClick={() => onDeleteTodo(t.id)} className="text-slate-600 hover:text-rose-400 cursor-pointer">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-amber-300">
                  Reminders ({reminders.length})
                </h3>
                {reminders.map((r) => (
                  <div key={r.id} className="rounded-xl border border-white/10 bg-black/35 p-2.5 text-xs flex justify-between gap-2">
                    <div>
                      <p className="text-slate-200">{r.title}</p>
                      <p className="text-[10px] font-mono text-amber-300/80">{r.due}</p>
                    </div>
                    <button type="button" onClick={() => onDeleteReminder(r.id)} className="text-slate-600 hover:text-rose-400 cursor-pointer shrink-0">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-sky-300">
                  Notes & Drafts ({notes.length})
                </h3>
                {notes.map((n) => (
                  <div key={n.id} className="rounded-xl border border-white/10 bg-black/35 p-2.5 text-xs flex justify-between gap-2">
                    <div>
                      <p className="text-slate-200 font-medium">{n.title}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{n.body}</p>
                    </div>
                    <button type="button" onClick={() => onDeleteNote(n.id)} className="text-slate-600 hover:text-rose-400 cursor-pointer shrink-0">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
