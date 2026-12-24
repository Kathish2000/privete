import { Bot, MessageSquare, AudioLines } from 'lucide-react';
import type { AppMode } from '../types';

interface LiquidGlassModeSwitcherProps {
  selectedMode: AppMode;
  onModeChanged: (mode: AppMode) => void;
  isBusy?: boolean;
}

export function LiquidGlassModeSwitcher({
  selectedMode,
  onModeChanged,
  isBusy = false,
}: LiquidGlassModeSwitcherProps) {
  const isJarvis = selectedMode === 'jarvis';

  const items: Array<{
    mode: AppMode;
    label: string;
    icon: typeof Bot;
    activeColor: string;
    glowColor: string;
    mono?: boolean;
  }> = [
    {
      mode: 'agent',
      label: 'Agent',
      icon: Bot,
      activeColor: '#818CF8',
      glowColor: 'rgba(99, 102, 241, 0.32)',
    },
    {
      mode: 'chat',
      label: 'Chat',
      icon: MessageSquare,
      activeColor: '#38BDF8',
      glowColor: 'rgba(14, 165, 233, 0.32)',
    },
    {
      mode: 'jarvis',
      label: 'JARVIS',
      icon: AudioLines,
      activeColor: '#00E5FF',
      glowColor: 'rgba(0, 229, 255, 0.32)',
      mono: true,
    },
  ];

  return (
    <div
      className="flex items-center p-1 rounded-[30px] backdrop-blur-xl transition-all duration-300"
      style={{
        backgroundColor: isJarvis ? 'rgba(2, 11, 20, 0.68)' : 'rgba(15, 23, 42, 0.72)',
        border: isJarvis
          ? '1px solid rgba(0, 229, 255, 0.35)'
          : '1px solid rgba(255, 255, 255, 0.14)',
        boxShadow: isJarvis
          ? '0 8px 28px rgba(0, 0, 0, 0.45), 0 0 18px rgba(0, 229, 255, 0.12)'
          : '0 8px 24px rgba(0, 0, 0, 0.35)',
      }}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = selectedMode === item.mode;
        return (
          <button
            key={item.mode}
            type="button"
            disabled={isBusy}
            onClick={() => onModeChanged(item.mode)}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-[24px] transition-all duration-200 cursor-pointer disabled:opacity-60"
            style={{
              background: active
                ? `linear-gradient(135deg, ${item.glowColor}, rgba(255,255,255,0.06))`
                : 'transparent',
              border: active ? `1.2px solid ${item.activeColor}99` : '1.2px solid transparent',
              boxShadow: active ? `0 0 14px ${item.glowColor}` : 'none',
            }}
          >
            <Icon
              className="w-4 h-4 shrink-0 transition-colors"
              style={{ color: active ? item.activeColor : 'rgba(255,255,255,0.48)' }}
            />
            <span
              className={`text-xs sm:text-[13px] transition-colors ${
                item.mono ? 'font-mono tracking-[0.14em]' : 'tracking-wide'
              } ${active ? 'font-bold text-white' : 'font-medium text-white/55'}`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
