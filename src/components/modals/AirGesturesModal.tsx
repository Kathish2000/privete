import { useEffect, useRef, useState } from 'react';
import { X, Hand, Camera, CameraOff, Activity } from 'lucide-react';

export type AirGestureEvent = 'swipe_left' | 'swipe_right' | 'palm_hold';

interface AirGesturesModalProps {
  onClose: () => void;
  onGesture: (gesture: AirGestureEvent) => void;
}

/**
 * Local zero-touch optical motion detector using webcam frame differencing.
 * Runs 100% in the browser — video frames never leave the device.
 */
export function AirGesturesModal({ onClose, onGesture }: AirGesturesModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prevFrameRef = useRef<Uint8ClampedArray | null>(null);
  const lastTriggerRef = useRef(0);
  const hoverCountRef = useRef(0);
  const lastCentroidXRef = useRef<number | null>(null);

  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [energy, setEnergy] = useState(0);
  const [events, setEvents] = useState<Array<{ id: string; label: string; time: string }>>([]);

  const logEvent = (gesture: AirGestureEvent, label: string) => {
    setEvents((prev) => [
      { id: crypto.randomUUID(), label, time: new Date().toLocaleTimeString() },
      ...prev.slice(0, 7),
    ]);
    onGesture(gesture);
  };

  useEffect(() => {
    let stream: MediaStream | null = null;
    let rafId = 0;
    let stopped = false;

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Webcam access is unavailable in this browser.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 160, height: 120, facingMode: 'user' },
          audio: false,
        });
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setActive(true);
        tick();
      } catch {
        setError('Camera permission denied. Allow camera access to enable mid-air gestures.');
      }
    };

    const tick = () => {
      if (stopped) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState >= 2) {
        const w = 80;
        const h = 60;
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          // Mirror horizontally so left/right matches the user naturally
          ctx.save();
          ctx.translate(w, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(video, 0, 0, w, h);
          ctx.restore();

          const frame = ctx.getImageData(0, 0, w, h).data;
          const prev = prevFrameRef.current;

          if (prev && prev.length === frame.length) {
            let diffSum = 0;
            let weightedX = 0;
            let activePixels = 0;

            for (let i = 0; i < frame.length; i += 4) {
              const dr = Math.abs(frame[i] - prev[i]);
              const dg = Math.abs(frame[i + 1] - prev[i + 1]);
              const db = Math.abs(frame[i + 2] - prev[i + 2]);
              const d = (dr + dg + db) / 3;
              if (d > 28) {
                const px = (i / 4) % w;
                diffSum += d;
                weightedX += px;
                activePixels += 1;
              }
            }

            const normEnergy = Math.min(100, Math.round((activePixels / (w * h)) * 320));
            setEnergy(normEnergy);

            const now = Date.now();
            if (activePixels > 95 && now - lastTriggerRef.current > 1100) {
              const centroidX = weightedX / activePixels;
              const prevX = lastCentroidXRef.current;

              if (prevX !== null) {
                const dx = centroidX - prevX;
                if (dx > 16) {
                  lastTriggerRef.current = now;
                  hoverCountRef.current = 0;
                  logEvent('swipe_right', 'Wave Right → Switch HUD Core');
                } else if (dx < -16) {
                  lastTriggerRef.current = now;
                  hoverCountRef.current = 0;
                  logEvent('swipe_left', 'Wave Left → Open Executive Briefing');
                } else if (Math.abs(dx) < 5 && activePixels > 210) {
                  hoverCountRef.current += 1;
                  if (hoverCountRef.current > 14) {
                    lastTriggerRef.current = now;
                    hoverCountRef.current = 0;
                    logEvent('palm_hold', 'Palm Hold → Toggle Always-On Mic');
                  }
                }
              }
              lastCentroidXRef.current = centroidX;
            } else if (activePixels < 40) {
              lastCentroidXRef.current = null;
              hoverCountRef.current = Math.max(0, hoverCountRef.current - 1);
            }
          }
          prevFrameRef.current = new Uint8ClampedArray(frame);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    start();

    return () => {
      stopped = true;
      cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-xl rounded-3xl border border-[#00E5FF]/40 bg-[#06121E]/95 shadow-[0_0_50px_rgba(0,229,255,0.2)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#00E5FF]/15 border border-[#00E5FF]/50 flex items-center justify-center">
              <Hand className="w-4 h-4 text-[#00E5FF]" />
            </div>
            <div>
              <h2 className="font-mono text-sm font-bold tracking-[0.14em] text-[#00E5FF]">
                ZERO-TOUCH AIR GESTURES
              </h2>
              <p className="text-[11px] text-slate-400">
                100% local optical motion tracking · nothing leaves your browser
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
          <div className="relative aspect-[4/3] w-full max-h-[240px] rounded-2xl border border-[#00E5FF]/35 bg-black overflow-hidden flex items-center justify-center">
            <video ref={videoRef} playsInline muted className="hidden" />
            <canvas
              ref={canvasRef}
              className={`w-full h-full object-cover opacity-80 ${active ? 'block' : 'hidden'}`}
              style={{ filter: 'contrast(1.15) hue-rotate(155deg) saturate(1.4)' }}
            />
            {active && <div className="pointer-events-none absolute inset-0 jarvis-crt-lines opacity-40" />}
            {!active && !error && (
              <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
                <Camera className="w-4 h-4 animate-pulse" /> Initializing optical sensor...
              </div>
            )}
            {error && (
              <div className="px-6 text-center text-xs text-rose-300 flex flex-col items-center gap-2">
                <CameraOff className="w-6 h-6" />
                {error}
              </div>
            )}
          </div>

          {/* Live Motion Energy Meter */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span className="flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#00E5FF]" /> Optical Motion Energy
              </span>
              <span className="text-[#00E5FF]">{energy}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#00E5FF] transition-all duration-100"
                style={{ width: `${energy}%` }}
              />
            </div>
          </div>

          {/* Gesture Cheat-Sheet */}
          <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
            <div className="rounded-xl border border-white/10 bg-black/35 p-2.5">
              <p className="font-mono text-[#00E5FF]">← Wave Left</p>
              <p className="text-slate-400 mt-0.5">Open Briefing</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/35 p-2.5">
              <p className="font-mono text-[#00E5FF]">Wave Right →</p>
              <p className="text-slate-400 mt-0.5">Swap HUD Core</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/35 p-2.5">
              <p className="font-mono text-[#00E5FF]">Palm Hold</p>
              <p className="text-slate-400 mt-0.5">Always-On Mic</p>
            </div>
          </div>

          {/* Recent Detected Gestures */}
          {events.length > 0 && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3 space-y-1 max-h-28 overflow-y-auto jarvis-scrollbar">
              {events.map((ev) => (
                <div key={ev.id} className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-emerald-200">{ev.label}</span>
                  <span className="text-slate-500">{ev.time}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
