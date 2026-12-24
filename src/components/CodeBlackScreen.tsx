import { useState, useRef } from 'react';
import { ShieldAlert, Terminal } from 'lucide-react';

interface CodeBlackScreenProps {
  passphrase: string;
  onUnlock: () => void;
}

const FAKE_LOGS = [
  'CRITICAL KERNEL INTEGRITY FAILURE: mem_core_isolate() returned 0xDEADBEEF',
  'SECURITY FAULT: Cryptographic enclave checksum mismatch at 0x7FFF0049',
  'DEFENSE PROTOCOL: Enclave isolation active. External bridges severed.',
  'WARNING: Unauthorized tactile inputs detected. Session logged.',
  'ENCRYPTION LAYER: 4096-bit AES lockdown engaged. Volatile cache scrubbed.',
  'TRANSMITTING TELEMETRY TO ABUZAR DEFENSE COMMAND...',
];

export function CodeBlackScreen({ passphrase, onUnlock }: CodeBlackScreenProps) {
  const [tamperCount, setTamperCount] = useState(0);
  const [overrideInput, setOverrideInput] = useState('');
  const secretTapsRef = useRef(0);
  const lastTapRef = useRef(0);

  const handleScreenClick = () => {
    setTamperCount((c) => c + 1);
  };

  const handleSecretCornerTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    const now = Date.now();
    if (now - lastTapRef.current > 1800) {
      secretTapsRef.current = 0;
    }
    lastTapRef.current = now;
    secretTapsRef.current += 1;
    if (secretTapsRef.current >= 4) {
      onUnlock();
    }
  };

  const handleOverride = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (overrideInput.trim().toLowerCase() === passphrase.trim().toLowerCase()) {
      onUnlock();
    } else {
      setTamperCount((c) => c + 1);
      setOverrideInput('');
    }
  };

  return (
    <div
      onClick={handleScreenClick}
      className="fixed inset-0 z-[100] bg-black text-rose-500 font-mono flex flex-col justify-between p-6 overflow-hidden select-none"
    >
      {/* CRT scanlines & subtle sweep */}
      <div className="pointer-events-none fixed inset-0 jarvis-crt-lines opacity-60" />
      <div className="pointer-events-none fixed inset-x-0 h-24 bg-rose-600/10 blur-xl animate-scanline" />

      {/* Secret 4-tap unlock corner (top-right) */}
      <button
        type="button"
        aria-label="Emergency corner"
        onClick={handleSecretCornerTap}
        className="absolute top-0 right-0 w-24 h-24 opacity-0 cursor-default z-20"
      />

      <div className="relative z-10 flex items-center justify-between border-b border-rose-500/40 pb-4">
        <div className="flex items-center gap-3 animate-flicker">
          <ShieldAlert className="w-7 h-7 text-rose-500" />
          <div>
            <h1 className="text-lg sm:text-xl font-bold tracking-[0.2em]">
              CODE BLACK // KERNEL PANIC
            </h1>
            <p className="text-xs text-rose-400/80">
              SIGSEGV AT 0xDEADBEEF — SYSTEM ENCLAVE LOCKED
            </p>
          </div>
        </div>
        <span className="text-xs border border-rose-500/60 px-2.5 py-1 rounded bg-rose-950/60">
          TAMPER: {tamperCount}
        </span>
      </div>

      <div className="relative z-10 my-auto max-w-2xl space-y-2 text-xs sm:text-sm text-rose-300/90">
        {FAKE_LOGS.map((line, i) => (
          <p key={i} className="flex items-start gap-2">
            <Terminal className="w-3.5 h-3.5 mt-0.5 shrink-0 text-rose-500" />
            <span>{line}</span>
          </p>
        ))}
        {tamperCount > 0 && (
          <p className="mt-4 text-rose-400 font-bold animate-pulse">
            [ALERT] {tamperCount} UNAUTHORIZED ACCESS ATTEMPT{tamperCount > 1 ? 'S' : ''} RECORDED.
          </p>
        )}
      </div>

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-rose-500/30 pt-4">
        <form onSubmit={handleOverride} onClick={(e) => e.stopPropagation()} className="flex gap-2">
          <input
            type="password"
            value={overrideInput}
            onChange={(e) => setOverrideInput(e.target.value)}
            placeholder="Override passphrase..."
            className="rounded-lg border border-rose-500/40 bg-black/80 px-3 py-1.5 text-xs text-rose-100 placeholder:text-rose-800 focus:outline-none focus:border-rose-400"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg border border-rose-500/60 bg-rose-950/60 text-xs text-rose-200 hover:bg-rose-900/60 cursor-pointer"
          >
            Disarm
          </button>
        </form>
        <p className="text-[10px] text-rose-500/60">
          Hint: Tap top-right corner 4× rapidly or enter passphrase (“{passphrase}”).
        </p>
      </div>
    </div>
  );
}
