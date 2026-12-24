import { useEffect, useRef } from 'react';
import type { AuraState } from '../types';

interface RadialAudioSpectrumProps {
  color: string;
  auraState: AuraState;
  isListening: boolean;
}

/**
 * 360° radial audio spectrum ring rendered on Canvas.
 * Uses real Web Audio API microphone FFT bars when listening;
 * falls back smoothly to harmonic orbital pulses in idle/thinking/speaking states.
 */
export function RadialAudioSpectrum({
  color,
  auraState,
  isListening,
}: RadialAudioSpectrumProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let audioCtx: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let stream: MediaStream | null = null;
    let dataArray: Uint8Array<ArrayBuffer> | null = null;
    let cancelled = false;

    const setupMic = async () => {
      if (!isListening || !navigator.mediaDevices?.getUserMedia) return;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        audioCtx = new AudioCtx();
        const source = audioCtx.createMediaStreamSource(stream);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.78;
        source.connect(analyser);
        dataArray = new Uint8Array(
          new ArrayBuffer(analyser.frequencyBinCount)
        );
      } catch {
        // Gracefully stay on ambient pulse if mic permission denied or busy
      }
    };

    setupMic();

    const barCount = 64;
    let phase = 0;

    const render = () => {
      if (cancelled) return;
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const size = Math.max(120, Math.round(rect.width));
      if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
        canvas.width = size * dpr;
        canvas.height = size * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const baseRadius = size * 0.4;
      const maxBarLen = size * 0.088;

      if (analyser && dataArray) {
        analyser.getByteFrequencyData(dataArray);
      }

      phase += auraState === 'thinking' ? 0.075 : auraState === 'speaking' ? 0.095 : 0.025;

      for (let i = 0; i < barCount; i += 1) {
        const angle = (i / barCount) * Math.PI * 2 - Math.PI / 2;
        let magnitude = 0.14;

        if (analyser && dataArray && isListening) {
          const bin = Math.floor((i % (barCount / 2)) * (dataArray.length / (barCount / 2)));
          magnitude = Math.max(0.12, dataArray[bin] / 255);
        } else if (auraState === 'speaking') {
          magnitude =
            0.22 +
            Math.abs(Math.sin(phase * 1.4 + i * 0.42)) * 0.48 +
            Math.abs(Math.cos(phase * 2.1 - i * 0.25)) * 0.22;
        } else if (auraState === 'thinking') {
          magnitude =
            0.16 +
            Math.pow((Math.sin(phase + i * 0.28) + 1) / 2, 2.2) * 0.52;
        } else if (auraState === 'alert') {
          magnitude = 0.25 + Math.abs(Math.sin(phase * 3 + i * 0.6)) * 0.55;
        } else {
          magnitude = 0.09 + (Math.sin(phase + i * 0.35) + 1) * 0.065;
        }

        const len = Math.max(3, magnitude * maxBarLen);
        const x1 = cx + Math.cos(angle) * baseRadius;
        const y1 = cy + Math.sin(angle) * baseRadius;
        const x2 = cx + Math.cos(angle) * (baseRadius + len);
        const y2 = cy + Math.sin(angle) * (baseRadius + len);

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.25 + magnitude * 0.68;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelled = true;
      cancelAnimationFrame(animId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
    };
  }, [color, auraState, isListening]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 w-full h-full z-[5]"
    />
  );
}
