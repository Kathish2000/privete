import { useState, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { X, ScanEye, Upload, Loader2, Sparkles } from 'lucide-react';

interface OpticalSolverModalProps {
  onClose: () => void;
  language: string;
}

type SolverMode = 'general' | 'math' | 'code' | 'bill';

export function OpticalSolverModal({ onClose, language }: OpticalSolverModalProps) {
  const [mode, setMode] = useState<SolverMode>('general');
  const [imageData, setImageData] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [prompt, setPrompt] = useState('');
  const [solution, setSolution] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }
    setMimeType(file.type);
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImageData(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSolve = async () => {
    if (!imageData || loading) return;
    setLoading(true);
    setError(null);
    setSolution('');
    try {
      const res = await fetch('/api/optical-solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imageData,
          mimeType,
          mode,
          prompt,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Optical analysis failed.');
      setSolution(data.solution || 'No output received.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Optical analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const modes: Array<{ id: SolverMode; label: string }> = [
    { id: 'general', label: 'General' },
    { id: 'math', label: 'Math' },
    { id: 'code', label: 'Stack Trace' },
    { id: 'bill', label: 'Bill Split' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl border border-[#FFB300]/40 bg-[#141008]/95 shadow-[0_0_50px_rgba(255,179,0,0.16)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#FFB300]/15 border border-[#FFB300]/50 flex items-center justify-center">
              <ScanEye className="w-4 h-4 text-[#FFB300]" />
            </div>
            <div>
              <h2 className="font-mono text-sm font-bold tracking-[0.14em] text-[#FFB300]">
                OPTICAL HUD SOLVER
              </h2>
              <p className="text-[11px] text-slate-400">
                Upload equations, stack traces, diagrams, or receipts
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
          <div className="flex flex-wrap gap-2">
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-3 py-1.5 rounded-xl font-mono text-xs uppercase tracking-wider border transition-colors cursor-pointer ${
                  mode === m.id
                    ? 'border-[#FFB300] bg-[#FFB300]/20 text-[#FFD54F]'
                    : 'border-white/10 bg-black/30 text-slate-400 hover:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={(e) => handleFile(e.target.files?.[0])}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full rounded-2xl border border-dashed border-[#FFB300]/45 bg-black/40 hover:bg-[#FFB300]/5 transition-colors p-4 flex flex-col items-center justify-center gap-2 cursor-pointer"
          >
            {imageData ? (
              <img
                src={imageData}
                alt="Uploaded optical target"
                className="max-h-52 rounded-xl object-contain"
              />
            ) : (
              <>
                <Upload className="w-6 h-6 text-[#FFB300]" />
                <span className="text-xs text-slate-300">
                  Click to upload an image for optical analysis
                </span>
              </>
            )}
          </button>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Optional instruction (e.g., split bill evenly between 3)..."
              className="flex-1 rounded-xl border border-slate-700/80 bg-black/45 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#FFB300]/60"
            />
            <button
              type="button"
              onClick={handleSolve}
              disabled={!imageData || loading}
              className="px-4 py-2.5 rounded-xl bg-[#FFB300]/20 border border-[#FFB300]/60 text-[#FFD54F] font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#FFB300]/30 cursor-pointer disabled:opacity-45"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Analyzing
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" /> Solve
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          {solution && (
            <div className="rounded-2xl border border-[#FFB300]/30 bg-black/45 p-4 prose prose-invert prose-sm max-w-none prose-pre:bg-black/70 prose-code:text-amber-300">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{solution}</ReactMarkdown>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
