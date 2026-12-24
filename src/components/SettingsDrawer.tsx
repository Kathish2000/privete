import { X, SlidersHorizontal, ShieldAlert, Volume2 } from 'lucide-react';
import {
  ARCHETYPE_DESCRIPTIONS,
} from '../lib/hermes';
import { LANGUAGE_TO_BCP47, ZEN_VOICES, speakText } from '../lib/voice';
import {
  SUPPORTED_LANGUAGES,
  type FormalityLevel,
  type HudVisualMode,
  type HumorLevel,
  type PersonalityArchetype,
  type PersonalitySettings,
  type VoiceStyle,
  type WorkflowProtocol,
} from '../types';

interface SettingsDrawerProps {
  personality: PersonalitySettings;
  onUpdatePersonality: (patch: Partial<PersonalitySettings>) => void;
  visualMode: HudVisualMode;
  onChangeVisualMode: (mode: HudVisualMode) => void;
  workflows: WorkflowProtocol[];
  onToggleWorkflow: (id: string) => void;
  onTriggerCodeBlack: () => void;
  onClose: () => void;
}

export function SettingsDrawer({
  personality,
  onUpdatePersonality,
  visualMode,
  onChangeVisualMode,
  workflows,
  onToggleWorkflow,
  onTriggerCodeBlack,
  onClose,
}: SettingsDrawerProps) {
  const archetypes: PersonalityArchetype[] = ['jarvis', 'companion', 'cyberpunk', 'executive'];
  const humorLevels: HumorLevel[] = ['none', 'subtle', 'high'];
  const formalityLevels: FormalityLevel[] = ['casual', 'balanced', 'formal'];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm">
      <div className="w-full max-w-md h-full bg-[#060E18] border-l border-white/10 flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-[#00E5FF]" />
            <h2 className="font-mono text-sm font-bold tracking-[0.14em] text-white">
              J.A.R.V.I.S. SETTINGS
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6 jarvis-scrollbar">
          {/* HUD Visual Mode */}
          <section className="space-y-2.5">
            <h3 className="font-mono text-[11px] uppercase tracking-widest text-slate-400">
              Hologram Screen Mode
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {(['arc_reactor', 'hologram_suit'] as HudVisualMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeVisualMode(mode)}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-mono transition-colors cursor-pointer ${
                    visualMode === mode
                      ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                      : 'border-white/10 bg-black/30 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {mode === 'arc_reactor' ? 'Arc Reactor' : 'Hologram Suit'}
                </button>
              ))}
            </div>
          </section>

          {/* Personality Archetype */}
          <section className="space-y-2.5">
            <h3 className="font-mono text-[11px] uppercase tracking-widest text-slate-400">
              Personality Archetype
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {archetypes.map((arch) => (
                <button
                  key={arch}
                  type="button"
                  onClick={() => onUpdatePersonality({ archetype: arch })}
                  className={`px-3 py-2 rounded-xl border text-xs font-mono uppercase transition-colors cursor-pointer ${
                    personality.archetype === arch
                      ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-white'
                      : 'border-white/10 bg-black/30 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {arch}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {ARCHETYPE_DESCRIPTIONS[personality.archetype]}
            </p>
          </section>

          {/* Response & Voice Language */}
          <section className="space-y-2.5">
            <h3 className="font-mono text-[11px] uppercase tracking-widest text-slate-400">
              Primary Language (Chat & Voice)
            </h3>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {['English', 'Tamil', 'Hindi', 'Malayalam', 'Kannada'].map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onUpdatePersonality({ language: lang })}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono transition-colors cursor-pointer ${
                    (personality.language || 'English') === lang
                      ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                      : 'border-white/10 bg-black/30 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
            <select
              value={personality.language || 'English'}
              onChange={(e) => onUpdatePersonality({ language: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-black/45 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-[#00E5FF]"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang} value={lang} className="bg-slate-900">
                  {lang}
                </option>
              ))}
            </select>
          </section>

          {/* Humor & Formality */}
          <section className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <h3 className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
                Wit / Humor
              </h3>
              <div className="flex flex-col gap-1.5">
                {humorLevels.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onUpdatePersonality({ humor: lvl })}
                    className={`px-3 py-1.5 rounded-lg border text-xs capitalize cursor-pointer ${
                      personality.humor === lvl
                        ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-200'
                        : 'border-white/10 bg-black/30 text-slate-400'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
                Formality
              </h3>
              <div className="flex flex-col gap-1.5">
                {formalityLevels.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onUpdatePersonality({ formality: lvl })}
                    className={`px-3 py-1.5 rounded-lg border text-xs capitalize cursor-pointer ${
                      personality.formality === lvl
                        ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-200'
                        : 'border-white/10 bg-black/30 text-slate-400'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Toggles */}
          <section className="space-y-2.5">
            <h3 className="font-mono text-[11px] uppercase tracking-widest text-slate-400">
              Voice & Zen Neural TTS
            </h3>
            {[
              { key: 'useZenVoice' as const, label: 'Zen Neural Voice (Tamil & Multilingual)' },
              { key: 'autoSpeak' as const, label: 'Auto-speak HUD responses' },
              { key: 'wakeWordEnabled' as const, label: 'Wake-word filter ("Hey Jarvis")' },
              { key: 'emotionalAwareness' as const, label: 'Emotional urgency awareness' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs text-slate-200 cursor-pointer"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={item.key === 'useZenVoice' ? (personality.useZenVoice ?? true) : personality[item.key]}
                  onChange={(e) => onUpdatePersonality({ [item.key]: e.target.checked })}
                  className="accent-[#00E5FF] w-4 h-4"
                />
              </label>
            ))}

            {(personality.useZenVoice ?? true) && (
              <div className="rounded-xl border border-cyan-500/25 bg-cyan-950/15 p-3 space-y-2.5">
                <div className="grid grid-cols-3 gap-1.5">
                  {(['zen', 'jarvis', 'warm'] as VoiceStyle[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdatePersonality({ voiceStyle: st })}
                      className={`px-2 py-1.5 rounded-lg border text-[11px] font-mono uppercase cursor-pointer ${
                        (personality.voiceStyle || 'zen') === st
                          ? 'border-[#00E5FF] bg-[#00E5FF]/20 text-[#00E5FF]'
                          : 'border-white/10 bg-black/30 text-slate-400'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <select
                  value={personality.voiceName || 'Zephyr'}
                  onChange={(e) =>
                    onUpdatePersonality({
                      voiceName: e.target.value as PersonalitySettings['voiceName'],
                    })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-black/45 px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-[#00E5FF]"
                >
                  {ZEN_VOICES.map((v) => (
                    <option key={v.id} value={v.id} className="bg-slate-900">
                      {v.label} — {v.desc}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const lang = personality.language || 'English';
                    const sample: Record<string, string> = {
                      Tamil: 'வணக்கம் ஐயா. ஜார்விஸ் ஜென் குரல் இப்போது அமைதியாகத் தயாராக உள்ளது.',
                      Hindi: 'नमस्ते सर। जार्विस ज़ेन आवाज़ अब शांत रूप से तैयार है।',
                      Malayalam: 'നമസ്കാരം സർ. ജാർവിസ് സെൻ ശബ്ദം ഇപ്പോൾ തയ്യാറാണ്.',
                      Kannada: 'ನಮಸ್ಕಾರ ಸರ್. ಜಾರ್ವಿಸ್ ಜೆನ್ ಧ್ವನಿ ಈಗ ಶಾಂತವಾಗಿ ಸಿದ್ಧವಾಗಿದೆ.',
                    };
                    speakText(
                      sample[lang] ||
                        'Good day, sir. The calm Zen neural voice is calibrated and ready.',
                      {
                        lang: LANGUAGE_TO_BCP47[lang] || 'en-GB',
                        useZenVoice: true,
                        voiceName: personality.voiceName || 'Zephyr',
                        voiceStyle: personality.voiceStyle || 'zen',
                      }
                    );
                  }}
                  className="w-full py-2 rounded-lg border border-cyan-400/50 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 font-mono text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Test Zen Voice ({personality.language || 'English'})
                </button>
              </div>
            )}
          </section>

          {/* Workflow Protocols */}
          <section className="space-y-2.5">
            <h3 className="font-mono text-[11px] uppercase tracking-widest text-slate-400">
              Operating Protocols
            </h3>
            <div className="space-y-2">
              {workflows.map((wf) => (
                <button
                  key={wf.id}
                  type="button"
                  onClick={() => onToggleWorkflow(wf.id)}
                  className={`w-full text-left rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer ${
                    wf.active
                      ? 'border-emerald-400/60 bg-emerald-950/30'
                      : 'border-white/10 bg-black/30 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white">{wf.name}</span>
                    <span
                      className={`font-mono text-[10px] uppercase ${
                        wf.active ? 'text-emerald-300' : 'text-slate-500'
                      }`}
                    >
                      {wf.active ? 'Active' : 'Standby'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">{wf.description}</p>
                </button>
              ))}
            </div>
          </section>

          {/* Code Black Override */}
          <section className="space-y-2.5 pt-2 border-t border-white/10">
            <h3 className="font-mono text-[11px] uppercase tracking-widest text-rose-400">
              Code Black Security Lockout
            </h3>
            <input
              type="text"
              value={personality.codeBlackPassphrase}
              onChange={(e) => onUpdatePersonality({ codeBlackPassphrase: e.target.value })}
              placeholder="Voice/text override passphrase"
              className="w-full rounded-xl border border-rose-500/35 bg-black/45 px-3 py-2 text-xs font-mono text-rose-100 focus:outline-none focus:border-rose-400"
            />
            <button
              type="button"
              onClick={() => {
                onClose();
                onTriggerCodeBlack();
              }}
              className="w-full py-2.5 rounded-xl border border-rose-500/60 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" /> Engage Code Black
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
