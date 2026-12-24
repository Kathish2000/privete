import { useState, useRef, useEffect } from 'react';
import {
  Mic,
  MicOff,
  Send,
  Sparkles,
  Radar,
  Brain,
  ScanEye,
  Languages,
  ShieldAlert,
  Cpu,
  BatteryCharging,
  Dna,
  Volume2,
  VolumeX,
  RotateCcw,
  Hand,
} from 'lucide-react';
import { RadialAudioSpectrum } from './RadialAudioSpectrum';
import {
  AURA_PALETTE,
  type AuraState,
  type ChatMessage,
  type HudVisualMode,
  type WorkflowProtocol,
} from '../types';
import jarvisCoreCyan from '../assets/images/jarvis_core_cyan.png';
import jarvisCoreGold from '../assets/images/jarvis_core_gold.png';
import jarvisHologramCyan from '../assets/images/jarvis_male_hologram.png';
import jarvisHologramPurple from '../assets/images/jarvis_male_hologram_purple.png';
import jarvisHologramGold from '../assets/images/jarvis_male_hologram_gold.png';

export type SuperpowerModal =
  | 'brain_dump'
  | 'briefing'
  | 'air_gestures'
  | 'radar'
  | 'optical'
  | 'polyglot'
  | 'network'
  | 'hermes'
  | 'telemetry'
  | 'code_black';

interface JarvisHudProps {
  visualMode: HudVisualMode;
  onToggleVisualMode: () => void;
  auraState: AuraState;
  messages: ChatMessage[];
  alwaysOn: boolean;
  onToggleAlwaysOn: () => void;
  isListening: boolean;
  interimTranscript: string;
  onManualMicToggle: () => void;
  onSendPrompt: (text: string) => void;
  onOpenModal: (modal: SuperpowerModal) => void;
  onSelfEvolve: () => void;
  isEvolving: boolean;
  autoSpeak: boolean;
  onToggleAutoSpeak: () => void;
  activeLanguage: string;
  onChangeLanguage: (lang: string) => void;
  activeWorkflows: WorkflowProtocol[];
  onClearHudMessages: () => void;
}

export function JarvisHud({
  visualMode,
  onToggleVisualMode,
  auraState,
  messages,
  alwaysOn,
  onToggleAlwaysOn,
  isListening,
  interimTranscript,
  onManualMicToggle,
  onSendPrompt,
  onOpenModal,
  onSelfEvolve,
  isEvolving,
  autoSpeak,
  onToggleAutoSpeak,
  activeLanguage,
  onChangeLanguage,
  activeWorkflows,
  onClearHudMessages,
}: JarvisHudProps) {
  const [input, setInput] = useState('');
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const aura = AURA_PALETTE[auraState];

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, interimTranscript]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput('');
    onSendPrompt(trimmed);
  };

  const activeCoreImg =
    auraState === 'speaking' ? jarvisCoreGold : jarvisCoreCyan;

  const activeHologramImg =
    auraState === 'speaking'
      ? jarvisHologramGold
      : auraState === 'thinking'
        ? jarvisHologramPurple
        : jarvisHologramCyan;

  const recentMessages = messages.slice(-6);
  const enabledProtocols = activeWorkflows.filter((w) => w.active);

  const quickActions: Array<{
    id: SuperpowerModal;
    label: string;
    icon: typeof Brain;
    accent: string;
  }> = [
    { id: 'briefing', label: 'Briefing', icon: Sparkles, accent: '#00E5FF' },
    { id: 'air_gestures', label: 'Air Gestures', icon: Hand, accent: '#00E676' },
    { id: 'brain_dump', label: 'Brain Dump', icon: Brain, accent: '#38BDF8' },
    { id: 'radar', label: 'Airspace', icon: Radar, accent: '#00E676' },
    { id: 'optical', label: 'Optical', icon: ScanEye, accent: '#FFB300' },
    { id: 'polyglot', label: 'Polyglot', icon: Languages, accent: '#38BDF8' },
    { id: 'network', label: 'Audit', icon: Cpu, accent: '#BA68C8' },
    { id: 'telemetry', label: 'Power', icon: BatteryCharging, accent: '#00E5FF' },
    { id: 'code_black', label: 'Code Black', icon: ShieldAlert, accent: '#FF1744' },
  ];

  return (
    <div className="relative flex-1 flex flex-col justify-between min-h-0 overflow-hidden px-4 sm:px-6 pb-4 pt-2">
      {/* Subtle ambient cyber background */}
      <div className="pointer-events-none absolute inset-0 jarvis-cyber-grid opacity-70" />
      <div
        className="pointer-events-none absolute inset-x-0 top-1/4 h-[380px] blur-[120px] opacity-25 transition-colors duration-700"
        style={{
          background: `radial-gradient(circle at center, ${aura.hex}, transparent 68%)`,
        }}
      />

      {/* Top HUD Bar: Visual Mode Toggle & Active State */}
      <div className="relative z-10 flex items-center justify-between gap-2 max-w-5xl w-full mx-auto">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleVisualMode}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono uppercase tracking-[0.14em] border transition-all cursor-pointer hover:bg-white/5"
            style={{
              borderColor: `${aura.hex}55`,
              color: aura.hex,
              backgroundColor: 'rgba(2, 11, 20, 0.6)',
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {visualMode === 'arc_reactor' ? 'Core: Arc Reactor' : 'Core: Hologram Suit'}
          </button>

          <select
            aria-label="Primary language"
            value={activeLanguage}
            onChange={(e) => onChangeLanguage(e.target.value)}
            className="px-2.5 py-1.5 rounded-full text-[10px] font-mono uppercase tracking-[0.12em] border border-white/15 bg-[#020B14]/80 text-slate-200 focus:outline-none focus:border-cyan-400/60 cursor-pointer"
          >
            {['English', 'Tamil', 'Hindi', 'Malayalam', 'Kannada'].map((lang) => (
              <option key={lang} value={lang} className="bg-slate-950 text-slate-100">
                {lang}
              </option>
            ))}
          </select>

          {enabledProtocols.length > 0 && (
            <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-emerald-300/90 border border-emerald-500/35 bg-emerald-950/30 px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {enabledProtocols.map((p) => p.name.replace(' Protocol', '')).join(' · ')}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.16em] border transition-colors"
            style={{
              borderColor: `${aura.hex}66`,
              color: aura.hex,
              backgroundColor: `${aura.hex}14`,
            }}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                auraState !== 'idle' ? 'animate-pulse' : ''
              }`}
              style={{ backgroundColor: aura.hex }}
            />
            {aura.label}
          </span>

          <button
            type="button"
            onClick={onSelfEvolve}
            disabled={isEvolving}
            title="Run Hermes Self-Evolution synthesis"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-mono uppercase tracking-[0.14em] border border-[#BA68C8]/50 bg-[#BA68C8]/15 text-[#E1BEE7] hover:bg-[#BA68C8]/25 transition-all cursor-pointer disabled:opacity-50"
          >
            <Dna className={`w-3.5 h-3.5 ${isEvolving ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{isEvolving ? 'Evolving' : 'Self Evolve'}</span>
          </button>
        </div>
      </div>

      {/* Center Dual 3D Hologram Canvas */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center min-h-[240px] my-1">
        <div className="relative flex items-center justify-center w-[240px] h-[240px] sm:w-[300px] sm:h-[300px] md:w-[330px] md:h-[330px]">
          {/* 360° Live Radial Audio Spectrum */}
          <RadialAudioSpectrum
            color={aura.hex}
            auraState={auraState}
            isListening={isListening}
          />

          {/* Outer gyroscopic ring */}
          <svg
            viewBox="0 0 320 320"
            className="absolute inset-0 w-full h-full animate-spin-slow pointer-events-none"
          >
            <circle
              cx="160"
              cy="160"
              r="150"
              fill="none"
              stroke={aura.hex}
              strokeOpacity="0.28"
              strokeWidth="1.2"
              strokeDasharray="10 8 2 8"
            />
            <circle
              cx="160"
              cy="160"
              r="138"
              fill="none"
              stroke={aura.hex}
              strokeOpacity="0.16"
              strokeWidth="0.8"
            />
          </svg>

          {/* Counter-rotating inner orbital ring */}
          <svg
            viewBox="0 0 320 320"
            className="absolute inset-0 w-full h-full animate-spin-reverse-slower pointer-events-none"
          >
            <circle
              cx="160"
              cy="160"
              r="122"
              fill="none"
              stroke={aura.hex}
              strokeOpacity="0.4"
              strokeWidth="1.5"
              strokeDasharray="48 18 12 18"
            />
            <circle cx="160" cy="38" r="3" fill={aura.hex} />
            <circle cx="160" cy="282" r="2.5" fill={aura.hex} fillOpacity="0.7" />
          </svg>

          {/* Soft aura halo */}
          <div
            className="absolute inset-8 rounded-full blur-3xl animate-pulse-aura transition-colors duration-700"
            style={{ backgroundColor: aura.glow }}
          />

          {/* Original Repo High-Resolution Hologram Asset */}
          <button
            type="button"
            onClick={onManualMicToggle}
            title="Tap core to talk to J.A.R.V.I.S."
            className="relative z-10 w-[76%] h-[76%] rounded-full flex items-center justify-center cursor-pointer group focus:outline-none"
          >
            {visualMode === 'arc_reactor' ? (
              <img
                src={activeCoreImg}
                alt="J.A.R.V.I.S. Arc Reactor Core"
                className="w-full h-full object-contain rounded-full transition-all duration-500 group-hover:scale-105 select-none"
                style={{
                  filter: `drop-shadow(0 0 28px ${aura.glow}) ${
                    auraState === 'thinking'
                      ? 'hue-rotate(65deg) saturate(1.35)'
                      : auraState === 'listening'
                        ? 'hue-rotate(-45deg) saturate(1.3)'
                        : auraState === 'alert'
                          ? 'hue-rotate(155deg) saturate(1.5)'
                          : ''
                  }`,
                }}
              />
            ) : (
              <div className="relative w-full h-full flex items-center justify-center overflow-hidden rounded-full">
                <img
                  src={activeHologramImg}
                  alt="J.A.R.V.I.S. Hologram Suit Bust"
                  className="w-full h-full object-contain transition-all duration-500 group-hover:scale-105 select-none"
                  style={{
                    filter: `drop-shadow(0 0 24px ${aura.glow}) ${
                      auraState === 'listening'
                        ? 'hue-rotate(-45deg) saturate(1.25)'
                        : auraState === 'alert'
                          ? 'hue-rotate(155deg) saturate(1.5)'
                          : ''
                    }`,
                  }}
                />
                {/* Subtle raster scanline overlay for Hologram Suit mode */}
                <div className="pointer-events-none absolute inset-0 jarvis-crt-lines opacity-35" />
              </div>
            )}
          </button>
        </div>

        {/* Live transcript subtitle / interim speech preview */}
        <div className="mt-2 min-h-[24px] max-w-xl text-center px-3">
          {interimTranscript ? (
            <p className="font-mono text-xs sm:text-sm text-emerald-300 tracking-wide">
              “{interimTranscript}”
            </p>
          ) : (
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
              {alwaysOn
                ? 'Always-On · Say “Hey Jarvis, briefing” or “air gestures”'
                : 'Tap Core · Try “Briefing” or “Air Gestures”'}
            </p>
          )}
        </div>
      </div>

      {/* Bottom Dock: Compact Live Transcript + Superpowers + Command Bar */}
      <div className="relative z-10 w-full max-w-4xl mx-auto flex flex-col gap-2.5">
        {/* Compact transcript strip */}
        {recentMessages.length > 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#050C14]/80 backdrop-blur-md px-3.5 py-2.5 max-h-[145px] overflow-y-auto jarvis-scrollbar">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-slate-500">
                Live Transcript
              </span>
              <button
                type="button"
                onClick={onClearHudMessages}
                className="text-[10px] font-mono text-slate-500 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Clear
              </button>
            </div>
            <div className="space-y-1.5">
              {recentMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`text-xs sm:text-[13px] leading-relaxed flex gap-2 ${
                    msg.role === 'user'
                      ? 'text-slate-300'
                      : msg.role === 'error'
                        ? 'text-rose-400'
                        : 'text-cyan-100'
                  }`}
                >
                  <span
                    className={`shrink-0 font-mono text-[10px] uppercase tracking-wider mt-0.5 ${
                      msg.role === 'user'
                        ? 'text-slate-500'
                        : msg.role === 'error'
                          ? 'text-rose-500'
                          : 'text-[#00E5FF]'
                    }`}
                  >
                    {msg.role === 'user' ? 'YOU' : msg.role === 'error' ? 'ERR' : 'JRV'}
                  </span>
                  <span className="whitespace-pre-wrap break-words">{msg.text}</span>
                </div>
              ))}
              <div ref={transcriptEndRef} />
            </div>
          </div>
        )}

        {/* Stark Superpowers Action Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 jarvis-scrollbar">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => onOpenModal(act.id)}
                className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/10 bg-[#07111D]/80 hover:bg-white/[0.08] text-[11px] font-mono uppercase tracking-wider text-slate-200 transition-all cursor-pointer"
              >
                <Icon className="w-3.5 h-3.5" style={{ color: act.accent }} />
                {act.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onOpenModal('hermes')}
            className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#BA68C8]/35 bg-[#BA68C8]/10 hover:bg-[#BA68C8]/20 text-[11px] font-mono uppercase tracking-wider text-[#E1BEE7] transition-all cursor-pointer"
          >
            <Dna className="w-3.5 h-3.5 text-[#BA68C8]" />
            Hermes
          </button>
        </div>

        {/* Command Input & Voice Receptor Bar */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 rounded-2xl border bg-[#060E18]/90 backdrop-blur-xl px-2.5 py-2 transition-colors"
          style={{ borderColor: `${aura.hex}44` }}
        >
          <button
            type="button"
            onClick={onManualMicToggle}
            title={isListening ? 'Stop listening' : 'Speak a command'}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer shrink-0 ${
              isListening
                ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/60 shadow-[0_0_16px_rgba(0,230,118,0.35)]'
                : 'bg-white/5 text-slate-300 hover:text-cyan-300 border border-white/10'
            }`}
          >
            {isListening ? <Mic className="w-4 h-4 animate-pulse" /> : <Mic className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleAlwaysOn}
            title={alwaysOn ? 'Disable Always-On wake word' : 'Enable Always-On wake word'}
            className={`hidden sm:flex items-center gap-1 px-2.5 h-10 rounded-xl text-[10px] font-mono uppercase tracking-wider border transition-all cursor-pointer shrink-0 ${
              alwaysOn
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                : 'border-white/10 bg-white/5 text-slate-400 hover:text-slate-200'
            }`}
          >
            {alwaysOn ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
            Always On
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Command J.A.R.V.I.S. (e.g. "Activate Study Protocol", "Brain dump...")'
            className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none px-1 min-w-0"
          />

          <button
            type="button"
            onClick={onToggleAutoSpeak}
            title={autoSpeak ? 'Mute vocal output' : 'Enable vocal output'}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-amber-300 hover:bg-white/5 transition-colors cursor-pointer shrink-0"
          >
            {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="submit"
            disabled={!input.trim()}
            className="h-10 px-4 rounded-xl font-mono text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
            style={{
              backgroundColor: `${aura.hex}22`,
              border: `1px solid ${aura.hex}88`,
              color: aura.hex,
            }}
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
