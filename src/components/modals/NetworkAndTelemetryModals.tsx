import { useEffect, useState } from 'react';
import { X, Shield, BatteryCharging, Cpu, Wifi, Lock, CheckCircle2 } from 'lucide-react';
import jarvisCoreCyan from '../../assets/images/jarvis_core_cyan.png';

interface BatteryManagerLike {
  charging: boolean;
  level: number;
  chargingTime: number;
  dischargingTime: number;
}

export function NetworkAuditModal({ onClose }: { onClose: () => void }) {
  const conn = (navigator as unknown as {
    connection?: { effectiveType?: string; rtt?: number; downlink?: number; saveData?: boolean };
  }).connection;

  const isHttps = window.location.protocol === 'https:';
  const cores = navigator.hardwareConcurrency || 0;
  const deviceMemory = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  const isSecureContext = window.isSecureContext;
  const hasSpeech =
    'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
  const hasGeo = 'geolocation' in navigator;

  const checks = [
    { label: 'Transport Encryption (HTTPS)', ok: isHttps, detail: window.location.protocol.replace(':', '').toUpperCase() },
    { label: 'Browser Secure Context', ok: isSecureContext, detail: isSecureContext ? 'Verified' : 'Unsecured' },
    { label: 'Speech Recognition API', ok: hasSpeech, detail: hasSpeech ? 'Available' : 'Unavailable' },
    { label: 'Geolocation Sensor', ok: hasGeo, detail: hasGeo ? 'Supported' : 'Unsupported' },
    { label: 'Online Network Link', ok: navigator.onLine, detail: navigator.onLine ? 'Connected' : 'Offline' },
  ];

  const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-xl rounded-3xl border border-[#BA68C8]/40 bg-[#100A1A]/95 shadow-[0_0_50px_rgba(186,104,200,0.18)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#BA68C8]/15 border border-[#BA68C8]/50 flex items-center justify-center">
              <Shield className="w-4 h-4 text-[#BA68C8]" />
            </div>
            <div>
              <h2 className="font-mono text-sm font-bold tracking-[0.14em] text-[#E1BEE7]">
                ENVIRONMENT & SECURITY AUDIT
              </h2>
              <p className="text-[11px] text-slate-400">
                Real browser runtime telemetry (LAN ARP sweeping requires native APK)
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

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-[#BA68C8]/30 bg-black/40 p-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Posture Score
              </p>
              <p className="font-display text-3xl font-bold text-[#E1BEE7]">{score} / 100</p>
            </div>
            <div className="text-right text-xs font-mono text-slate-300 space-y-1">
              <p className="flex items-center justify-end gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                {cores ? `${cores} logical cores` : 'CPU info hidden'}
              </p>
              {deviceMemory && <p>{deviceMemory} GB approx RAM</p>}
              {conn && (
                <p className="flex items-center justify-end gap-1.5">
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  {conn.effectiveType?.toUpperCase() || 'NET'} · {conn.rtt ?? '?'}ms RTT
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {checks.map((c) => (
              <div
                key={c.label}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs"
              >
                <span className="text-slate-200 flex items-center gap-2">
                  {c.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Lock className="w-4 h-4 text-amber-400" />
                  )}
                  {c.label}
                </span>
                <span className={`font-mono ${c.ok ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {c.detail}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ArcReactorTelemetryModal({ onClose }: { onClose: () => void }) {
  const [battery, setBattery] = useState<BatteryManagerLike | null>(null);
  const [supported, setSupported] = useState<boolean>(true);

  useEffect(() => {
    const nav = navigator as unknown as { getBattery?: () => Promise<BatteryManagerLike> };
    if (!nav.getBattery) {
      setSupported(false);
      return;
    }
    nav
      .getBattery()
      .then((bm) => {
        setBattery({
          charging: bm.charging,
          level: bm.level,
          chargingTime: bm.chargingTime,
          dischargingTime: bm.dischargingTime,
        });
      })
      .catch(() => setSupported(false));
  }, []);

  const percent = battery ? Math.round(battery.level * 100) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-md rounded-3xl border border-[#00E5FF]/40 bg-[#05111D]/95 shadow-[0_0_50px_rgba(0,229,255,0.2)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <BatteryCharging className="w-4 h-4 text-[#00E5FF]" />
            <h2 className="font-mono text-sm font-bold tracking-[0.14em] text-[#00E5FF]">
              ARC REACTOR TELEMETRY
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

        <div className="p-6 flex flex-col items-center text-center space-y-4">
          <div className="relative w-40 h-40 flex items-center justify-center">
            <img
              src={jarvisCoreCyan}
              alt="Arc Reactor Core"
              className="w-full h-full object-contain animate-spin-slow select-none"
              style={{ filter: 'drop-shadow(0 0 24px rgba(0, 229, 255, 0.45))' }}
            />
            {percent !== null && (
              <span className="absolute font-mono text-2xl font-bold text-white drop-shadow-[0_0_10px_#000]">
                {percent}%
              </span>
            )}
          </div>

          {supported && battery ? (
            <div className="w-full grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="rounded-xl border border-cyan-500/25 bg-black/40 p-3">
                <p className="text-[10px] text-slate-400 uppercase">Status</p>
                <p className={battery.charging ? 'text-emerald-300 mt-1' : 'text-cyan-200 mt-1'}>
                  {battery.charging ? 'AC COUPLED' : 'DISCHARGING'}
                </p>
              </div>
              <div className="rounded-xl border border-cyan-500/25 bg-black/40 p-3">
                <p className="text-[10px] text-slate-400 uppercase">Charge Level</p>
                <p className="text-white mt-1">{percent}%</p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
              This browser does not expose the Battery Status API. Power cell wattage and thermal telemetry require a Chromium device or native Android build.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
