import { useEffect, useState, useCallback } from 'react';
import { X, Radar, RefreshCw, Plane, Orbit, MapPin, AlertTriangle } from 'lucide-react';
import type { RadarResponse } from '../../types';

interface AirspaceRadarModalProps {
  onClose: () => void;
}

export function AirspaceRadarModal({ onClose }: AirspaceRadarModalProps) {
  const [data, setData] = useState<RadarResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lon: number }>({
    lat: 28.6139,
    lon: 77.209,
  });

  const scan = useCallback(async (lat: number, lon: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/radar?lat=${lat}&lon=${lon}`);
      const json = (await res.json()) as RadarResponse;
      if (!res.ok) throw new Error('Radar query failed.');
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach airspace radar proxy.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const next = {
            lat: Number(pos.coords.latitude.toFixed(4)),
            lon: Number(pos.coords.longitude.toFixed(4)),
          };
          setCoords(next);
          scan(next.lat, next.lon);
        },
        () => {
          scan(coords.lat, coords.lon);
        },
        { timeout: 3500 }
      );
    } else {
      scan(coords.lat, coords.lon);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const maxRangeMiles = 55;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl border border-[#00E676]/40 bg-[#061412]/95 shadow-[0_0_50px_rgba(0,230,118,0.16)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#00E676]/15 border border-[#00E676]/50 flex items-center justify-center">
              <Radar className="w-4 h-4 text-[#00E676]" />
            </div>
            <div>
              <h2 className="font-mono text-sm font-bold tracking-[0.14em] text-[#00E676]">
                OVERHEAD AIRSPACE RADAR
              </h2>
              <p className="text-[11px] text-slate-400 flex items-center gap-1">
                <MapPin className="w-3 h-3" /> {coords.lat.toFixed(3)}, {coords.lon.toFixed(3)} · Live OpenSky ADS-B & ISS
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scan(coords.lat, coords.lon)}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg border border-[#00E676]/40 text-[#00E676] font-mono text-[11px] uppercase flex items-center gap-1.5 hover:bg-[#00E676]/15 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Sweep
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

        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-5 jarvis-scrollbar">
          {/* Radar Scope SVG */}
          <div className="flex flex-col items-center justify-center">
            <div className="relative w-64 h-64 rounded-full border border-[#00E676]/45 bg-[#020A08] overflow-hidden">
              <svg viewBox="0 0 240 240" className="w-full h-full">
                {[40, 80, 118].map((r) => (
                  <circle
                    key={r}
                    cx="120"
                    cy="120"
                    r={r}
                    fill="none"
                    stroke="#00E676"
                    strokeOpacity="0.22"
                    strokeDasharray={r === 80 ? '4 4' : undefined}
                  />
                ))}
                <line x1="120" y1="0" x2="120" y2="240" stroke="#00E676" strokeOpacity="0.16" />
                <line x1="0" y1="120" x2="240" y2="120" stroke="#00E676" strokeOpacity="0.16" />
                <circle cx="120" cy="120" r="3.5" fill="#00E676" />

                {/* Sweep wedge */}
                <g className="animate-spin-slow" style={{ transformOrigin: '120px 120px' }}>
                  <path
                    d="M120,120 L120,4 A116,116 0 0,1 196,36 Z"
                    fill="#00E676"
                    fillOpacity="0.14"
                  />
                  <line x1="120" y1="120" x2="120" y2="4" stroke="#00E676" strokeOpacity="0.8" strokeWidth="1.2" />
                </g>

                {/* Aircraft blips */}
                {data?.aircraft.map((ac) => {
                  const dy = (ac.lat - data.center.lat) * 69;
                  const dx =
                    (ac.lon - data.center.lon) * 69 * Math.cos((data.center.lat * Math.PI) / 180);
                  const scale = 108 / maxRangeMiles;
                  const cx = Math.max(12, Math.min(228, 120 + dx * scale));
                  const cy = Math.max(12, Math.min(228, 120 - dy * scale));
                  return (
                    <g key={ac.callsign}>
                      <circle cx={cx} cy={cy} r="3.5" fill="#00E5FF" />
                      <text
                        x={cx + 6}
                        y={cy + 3}
                        fontSize="8"
                        fill="#A7F3D0"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {ac.callsign}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {data?.iss && (
              <div className="mt-4 w-full rounded-xl border border-cyan-500/30 bg-cyan-950/25 p-3 text-xs">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-cyan-300 mb-1">
                  <Orbit className="w-3.5 h-3.5" /> ISS Orbital Vector
                </div>
                <div className="grid grid-cols-2 gap-1 text-slate-300 font-mono text-[11px]">
                  <span>LAT {data.iss.latitude}°</span>
                  <span>LON {data.iss.longitude}°</span>
                  <span>ALT {data.iss.altitudeKm} km</span>
                  <span>DIST {data.iss.distanceFromUserKm} km</span>
                </div>
              </div>
            )}
          </div>

          {/* Flight Telemetry List */}
          <div className="flex flex-col min-h-[240px]">
            <h3 className="font-mono text-xs uppercase tracking-widest text-slate-300 mb-2.5 flex items-center gap-1.5">
              <Plane className="w-3.5 h-3.5 text-[#00E676]" />
              Contacts ({data?.aircraft.length ?? 0})
            </h3>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200 mb-2">
                {error}
              </div>
            )}

            {data?.sources.opensky === 'unavailable' && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-950/30 p-3 text-xs text-amber-200 mb-3 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  {data.message || 'OpenSky Network ADS-B feed is temporarily unavailable or rate-limited for this region.'}
                </span>
              </div>
            )}

            {!loading && data && data.aircraft.length === 0 ? (
              <div className="flex-1 flex items-center justify-center rounded-xl border border-white/10 bg-black/30 p-4 text-center text-xs text-slate-400">
                No active ADS-B contacts reported in this 55-mile sector.
              </div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto jarvis-scrollbar pr-1">
                {data?.aircraft.map((ac) => (
                  <div
                    key={`${ac.callsign}-${ac.lat}`}
                    className="rounded-xl border border-white/10 bg-black/35 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[#00E5FF]">
                        {ac.callsign}
                      </span>
                      <span className="font-mono text-[10px] text-emerald-300">
                        {ac.distanceMiles} mi · {ac.headingDegrees}°
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                      <span>{ac.originCountry}</span>
                      <span className="font-mono">
                        {ac.altitudeFeet.toLocaleString()} ft · {ac.velocityKnots} kt
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
