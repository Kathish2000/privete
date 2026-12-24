import { useState } from 'react';
import {
  Bot,
  Play,
  RotateCcw,
  CheckCircle2,
  Zap,
  Trash2,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import type { Skill, TaskStep } from '../types';
import { buildSkill, findMatchingSkill } from '../lib/hermes';

interface AgentViewProps {
  skills: Skill[];
  onSaveSkill: (skill: Skill) => void;
  onDeleteSkill: (id: string) => void;
}

export function AgentView({ skills, onSaveSkill, onDeleteSkill }: AgentViewProps) {
  const [goal, setGoal] = useState('');
  const [isPlanning, setIsPlanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [planSummary, setPlanSummary] = useState('');
  const [steps, setSteps] = useState<TaskStep[]>([]);
  const [activeStepIdx, setActiveStepIdx] = useState(-1);
  const [replayedFrom, setReplayedFrom] = useState<string | null>(null);

  const runSimulation = (stepList: TaskStep[]) => {
    setActiveStepIdx(0);
    stepList.forEach((_, idx) => {
      setTimeout(() => {
        setActiveStepIdx(idx);
      }, (idx + 1) * 520);
    });
  };

  const handlePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = goal.trim();
    if (!trimmed || isPlanning) return;

    setError(null);
    setReplayedFrom(null);

    // Check Macro Skill Memory fast-path (Jaccard similarity >= 0.72)
    const match = findMatchingSkill(skills, trimmed);
    if (match) {
      setReplayedFrom(match.goal);
      setPlanSummary(`Replayed memorized skill macro (${match.steps.length} atomic steps) with zero LLM tokens.`);
      setSteps(match.steps);
      onSaveSkill({
        ...match,
        successCount: match.successCount + 1,
        lastUsedAt: new Date().toISOString(),
      });
      runSimulation(match.steps);
      return;
    }

    setIsPlanning(true);
    setSteps([]);
    setPlanSummary('');
    setActiveStepIdx(-1);

    try {
      const res = await fetch('/api/agent/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to synthesize execution plan.');
      }

      const nextSteps: TaskStep[] = Array.isArray(data.steps) ? data.steps : [];
      setPlanSummary(data.summary || 'Observe-Think-Act plan synthesized.');
      setSteps(nextSteps);
      if (nextSteps.length > 0) {
        onSaveSkill(buildSkill(trimmed, nextSteps));
        runSimulation(nextSteps);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Agent planning failed.');
    } finally {
      setIsPlanning(false);
    }
  };

  const sampleGoals = [
    'Open Spotify and play my focus playlist',
    'Open Settings, check battery usage, and enable dark mode',
    'Draft a quick update in Slack that the build is green',
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 max-w-5xl w-full mx-auto px-4 sm:px-6 pb-5 overflow-y-auto jarvis-scrollbar">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 border-b border-slate-800/80 mb-4">
        <div className="flex items-center gap-2">
          <Bot className="w-4 h-4 text-[#818CF8]" />
          <span className="font-mono text-xs uppercase tracking-wider text-[#818CF8]">
            Observe → Think → Act Planner
          </span>
        </div>
        <span className="text-[11px] text-slate-500">
          Browser sandbox simulation · Real Android touch injection requires native APK
        </span>
      </div>

      {/* Goal Input */}
      <form onSubmit={handlePlan} className="flex flex-col sm:flex-row gap-2 mb-4">
        <input
          type="text"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder='Describe an automation goal (e.g., "Open Maps and navigate home")'
          className="flex-1 rounded-xl border border-indigo-500/35 bg-slate-900/90 px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
        />
        <button
          type="submit"
          disabled={!goal.trim() || isPlanning}
          className="h-[46px] px-5 rounded-xl bg-indigo-500/20 border border-indigo-400/60 text-indigo-200 font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-indigo-500/30 transition-colors cursor-pointer disabled:opacity-45"
        >
          {isPlanning ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Planning
            </>
          ) : (
            <>
              <Play className="w-4 h-4" /> Execute
            </>
          )}
        </button>
      </form>

      <div className="flex flex-wrap gap-2 mb-6">
        {sampleGoals.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGoal(g)}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900/60 text-slate-400 hover:text-indigo-200 hover:border-indigo-500/40 transition-colors cursor-pointer"
          >
            {g}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1 min-h-0">
        {/* Execution Trace */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-mono text-xs uppercase tracking-widest text-slate-300">
              Action Sequence Trace
            </h3>
            {steps.length > 0 && (
              <button
                type="button"
                onClick={() => runSimulation(steps)}
                className="text-[11px] font-mono text-indigo-300 hover:text-indigo-200 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Replay
              </button>
            )}
          </div>

          {replayedFrom && (
            <div className="mb-3 flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-950/35 px-3 py-2 text-xs text-emerald-200">
              <Zap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              Macro Fast-Path hit: matched memorized skill “{replayedFrom}”.
            </div>
          )}

          {planSummary && (
            <p className="text-xs text-slate-400 mb-3 leading-relaxed">{planSummary}</p>
          )}

          {steps.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-12 text-center text-xs text-slate-500">
              Submit a goal above to inspect the synthesized Observe-Think-Act step trace.
            </div>
          ) : (
            <ol className="space-y-2.5">
              {steps.map((step, idx) => {
                const done = activeStepIdx >= idx;
                return (
                  <li
                    key={`${step.action}-${idx}`}
                    className={`rounded-xl border p-3 transition-all ${
                      done
                        ? 'border-indigo-400/45 bg-indigo-950/30'
                        : 'border-slate-800 bg-black/30 opacity-65'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] w-5 h-5 rounded-md bg-slate-800 text-slate-300 flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="font-mono text-xs font-semibold text-indigo-300 uppercase">
                          {step.action}
                        </span>
                        {step.target && (
                          <span className="text-xs text-slate-300 flex items-center gap-1">
                            <ArrowRight className="w-3 h-3 text-slate-500" />
                            {step.target}
                          </span>
                        )}
                      </div>
                      {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                    </div>
                    {step.value && (
                      <p className="mt-1 ml-7 font-mono text-[11px] text-cyan-300">
                        value: “{step.value}”
                      </p>
                    )}
                    <p className="mt-1 ml-7 text-xs text-slate-400">{step.reasoning}</p>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {/* Macro Skill Memory */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 flex flex-col">
          <h3 className="font-mono text-xs uppercase tracking-widest text-slate-300 mb-3">
            Macro Skill Memory ({skills.length})
          </h3>
          {skills.length === 0 ? (
            <p className="text-xs text-slate-500 leading-relaxed">
              Verified task plans are automatically distilled here for instant Jaccard-matched replay without extra AI calls.
            </p>
          ) : (
            <div className="space-y-2 overflow-y-auto jarvis-scrollbar">
              {skills.map((skill) => (
                <div
                  key={skill.id}
                  className="rounded-xl border border-slate-800 bg-black/35 p-3 hover:border-indigo-500/40 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setGoal(skill.goal);
                        setReplayedFrom(skill.goal);
                        setSteps(skill.steps);
                        setPlanSummary(`Loaded memorized skill (${skill.steps.length} steps).`);
                        runSimulation(skill.steps);
                      }}
                      className="text-left text-xs font-medium text-slate-200 hover:text-indigo-300 transition-colors cursor-pointer"
                    >
                      {skill.goal}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSkill(skill.id)}
                      className="text-slate-600 hover:text-rose-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono text-slate-500">
                    <span>{skill.steps.length} steps</span>
                    <span>Replayed {skill.successCount}×</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
