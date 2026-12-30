import { useEffect, useMemo, useState } from 'react';
import type { FC } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { formatWeekToCommonDate } from '../utils/date_converters';

export interface WaveInfo {
  id: string;
  label: string;
  shortLabel: string;
  start: string;
  end: string;
  color: string;
  description: string;
}

export interface UfIgnitionInfo {
  firstWeek: string;
  offsetWeeks: number;
  peakWeek: string;
  peakCases: number;
  totalCases: number;
}

export interface UfNode {
  uf: string;
  nome: string;
  regiao: string;
  capital: string;
  lat: number;
  lon: number;
  pop: number;
  totalCases: number;
  netRole: number;
  lagFromAxis: number;
  ignition: Record<string, UfIgnitionInfo>;
}

export interface PropagationRoute {
  src: string;
  dst: string;
  lag: number;
  fStat: number;
  qValue: number;
  tier: 'primary' | 'secondary';
}

export interface WeeklyPropagationFrame {
  semana: string;
  waveId: string;
  total: number;
  byUf: Record<string, number>;
}

export interface PropagationPayload {
  metadata: {
    firstWeek: string;
    latestWeek: string;
    totalWeeks: number;
    totalConfirmed: number;
    method: string;
  };
  waves: WaveInfo[];
  ufs: UfNode[];
  routes: PropagationRoute[];
  weekly: WeeklyPropagationFrame[];
}

interface UfShapesPayload {
  viewBox: string;
  ufs: Record<string, { d: string; cx: number; cy: number }>;
}

function getStateFillColor(cases: number, maxWaveCases: number): string {
  if (cases <= 0) return '#0f172a';
  const ratio = Math.log1p(cases) / Math.log1p(Math.max(5, maxWaveCases));
  if (ratio > 0.72) return '#ef4444';
  if (ratio > 0.45) return '#f59e0b';
  if (ratio > 0.22) return '#06b6d4';
  return '#0e7490';
}

export const PropagationRoutesMap: FC = () => {
  const [data, setData] = useState<PropagationPayload | null>(null);
  const [shapes, setShapes] = useState<UfShapesPayload | null>(null);
  const [selectedWaveId, setSelectedWaveId] = useState<string>('rebrote_2026');
  const [frameIdx, setFrameIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speedMs, setSpeedMs] = useState<number>(440);
  const [hoveredUf, setHoveredUf] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/data/propagation_routes.json').then((r) => (r.ok ? r.json() : null)),
      fetch('/data/brazil_uf_shapes.json').then((r) => (r.ok ? r.json() : null))
    ])
      .then(([routesJson, shapesJson]) => {
        if (!active) return;
        if (routesJson) setData(routesJson);
        if (shapesJson) setShapes(shapesJson);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const activeWave = useMemo(
    () => data?.waves.find((w) => w.id === selectedWaveId) ?? data?.waves[0] ?? null,
    [data, selectedWaveId]
  );

  const waveFrames = useMemo(() => {
    if (!data || !activeWave) return [];
    return data.weekly.filter((f) => f.semana >= activeWave.start && f.semana <= activeWave.end);
  }, [data, activeWave]);

  const maxWaveUfCases = useMemo(() => {
    let m = 5;
    for (const f of waveFrames) {
      for (const v of Object.values(f.byUf)) {
        if (v > m) m = v;
      }
    }
    return m;
  }, [waveFrames]);

  const maxWaveTotal = useMemo(() => {
    if (waveFrames.length === 0) return 1;
    return Math.max(1, ...waveFrames.map((f) => f.total));
  }, [waveFrames]);

  useEffect(() => {
    if (!isPlaying || waveFrames.length === 0) return;
    const timer = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1 >= waveFrames.length ? 0 : prev + 1));
    }, speedMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, speedMs, waveFrames.length]);

  const ufMap = useMemo(() => {
    const map = new Map<string, UfNode>();
    data?.ufs.forEach((u) => map.set(u.uf, u));
    return map;
  }, [data]);

  const currentFrame = waveFrames[frameIdx] ?? waveFrames[0];

  if (!data || !shapes || !currentFrame || !activeWave) {
    return (
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 text-xs text-slate-400">
        Carregando mapas animados dos surtos...
      </div>
    );
  }

  const inspectedUf = hoveredUf ? ufMap.get(hoveredUf) : null;
  const inspectedCases = inspectedUf ? (currentFrame.byUf[inspectedUf.uf] ?? 0) : 0;
  const inspectedIgn = inspectedUf?.ignition[activeWave.id];

  return (
    <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-3">
      {/* Minimal Header + Surto Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
          Propagação por Estado e Rotas
        </h3>

        <div className="inline-flex p-1 rounded-xl bg-slate-950/90 border border-slate-800/80 gap-1 self-start sm:self-auto">
          {data.waves.map((w) => {
            const active = w.id === activeWave.id;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => {
                  setSelectedWaveId(w.id);
                  setFrameIdx(0);
                  setIsPlaying(true);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  active
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full mr-1.5 align-middle"
                  style={{ backgroundColor: w.color }}
                />
                {w.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Maximized Full-Width Map Container */}
      <div className="relative w-full bg-slate-950/90 border border-slate-800/70 rounded-xl overflow-hidden">
        <style>{`
          @keyframes mpoxRoutePulse {
            to { stroke-dashoffset: -20; }
          }
          .mpox-arc-flow {
            stroke-dasharray: 5 5;
            animation: mpoxRoutePulse 0.85s linear infinite;
          }
        `}</style>

        {/* Top-Left Floating Week HUD */}
        <div className="absolute top-3 left-3 z-10 pointer-events-none bg-slate-900/80 backdrop-blur-md border border-slate-800/80 rounded-xl px-3.5 py-2">
          <div className="flex items-baseline gap-2">
            <span className="text-base sm:text-lg font-mono font-bold text-white">
              {currentFrame.semana}
            </span>
            <span className="text-xs font-mono font-semibold text-cyan-400">
              {currentFrame.total.toLocaleString('pt-BR')} casos
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            {formatWeekToCommonDate(currentFrame.semana)}
          </p>
          <p className="text-[10px] text-slate-400/90 mt-1 max-w-[230px] leading-tight">
            Rotas Granger (1–4 sem): ciano de SP/RJ, âmbar hubs regionais.
          </p>
        </div>

        {/* Top-Right Floating State Inspector (only when hovering/selecting a UF) */}
        {inspectedUf && (
          <div className="absolute top-3 right-3 z-10 pointer-events-none bg-slate-900/85 backdrop-blur-md border border-slate-700/80 rounded-xl px-3.5 py-2 text-right">
            <div className="text-xs font-bold text-white">
              {inspectedUf.uf} · {inspectedUf.capital}
            </div>
            <div className="text-xs font-mono text-cyan-300">
              {inspectedCases.toLocaleString('pt-BR')} na semana
            </div>
            {inspectedIgn && (
              <div className="text-[10px] text-slate-400 font-mono">
                1º caso: {inspectedIgn.firstWeek} · Pico: {inspectedIgn.peakCases}
              </div>
            )}
          </div>
        )}

        {/* Full-Width Brazil Polygon Map */}
        <svg
          viewBox={shapes.viewBox}
          className="w-full h-[430px] sm:h-[540px] lg:h-[600px] select-none"
          role="img"
          aria-label={`Mapa animado de propagação — ${activeWave.shortLabel}`}
        >
          <defs>
            <marker id="uf-arrow-p" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
            </marker>
            <marker id="uf-arrow-s" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="3.5" markerHeight="3.5" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
            </marker>
          </defs>

          {/* 27 Full State Polygons */}
          {data.ufs.map((node) => {
            const shape = shapes.ufs[node.uf];
            if (!shape) return null;
            const wCases = currentFrame.byUf[node.uf] ?? 0;
            const fill = getStateFillColor(wCases, maxWaveUfCases);
            const isHovered = hoveredUf === node.uf;

            return (
              <path
                key={node.uf}
                d={shape.d}
                fill={fill}
                fillOpacity={wCases > 0 ? 0.9 : 0.85}
                stroke={isHovered ? '#ffffff' : '#1e293b'}
                strokeWidth={isHovered ? 1.8 : 0.75}
                className="transition-colors duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredUf(node.uf)}
                onMouseLeave={() => setHoveredUf((prev) => (prev === node.uf ? null : prev))}
                onClick={() => setHoveredUf((prev) => (prev === node.uf ? null : node.uf))}
              />
            );
          })}

          {/* Directed Route Arcs */}
          {data.routes.slice(0, 14).map((route) => {
            const sShape = shapes.ufs[route.src];
            const dShape = shapes.ufs[route.dst];
            if (!sShape || !dShape) return null;

            const srcCases = currentFrame.byUf[route.src] ?? 0;
            const dstCases = currentFrame.byUf[route.dst] ?? 0;
            const isActive = srcCases >= 3 || (srcCases >= 1 && dstCases >= 1);
            if (!isActive) return null;

            const x1 = sShape.cx;
            const y1 = sShape.cy;
            const x2 = dShape.cx;
            const y2 = dShape.cy;
            const dx = x2 - x1;
            const dy = y2 - y1;
            const norm = Math.hypot(dx, dy) || 1;
            const offset = Math.min(44, norm * 0.2);
            const cx = (x1 + x2) / 2 - (dy / norm) * offset;
            const cy = (y1 + y2) / 2 + (dx / norm) * offset;

            return (
              <path
                key={`${route.src}-${route.dst}`}
                d={`M ${x1} ${y1} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2} ${y2}`}
                fill="none"
                stroke={route.tier === 'primary' ? '#22d3ee' : '#f59e0b'}
                strokeWidth={1.6}
                strokeOpacity={0.85}
                className="mpox-arc-flow pointer-events-none"
                markerEnd={route.tier === 'primary' ? 'url(#uf-arrow-p)' : 'url(#uf-arrow-s)'}
              />
            );
          })}

          {/* Crisp State Labels (all 27 UFs always visible) */}
          {data.ufs.map((node) => {
            const shape = shapes.ufs[node.uf];
            if (!shape) return null;
            const wCases = currentFrame.byUf[node.uf] ?? 0;
            const isActive = wCases > 0 || hoveredUf === node.uf;

            return (
              <text
                key={`lbl-${node.uf}`}
                x={shape.cx}
                y={shape.cy + 3}
                textAnchor="middle"
                className={`text-[9px] font-mono pointer-events-none transition-colors ${
                  isActive ? 'font-bold fill-white' : 'font-medium fill-slate-500'
                }`}
                style={{ textShadow: '0 1px 3px rgba(2,6,23,0.95)' }}
              >
                {node.uf}
              </text>
            );
          })}
        </svg>

        {/* Minimalist Bottom Playback & Scrubber Bar */}
        <div className="px-3.5 pb-3 pt-2 border-t border-slate-800/70 bg-slate-950/95 flex items-center gap-3">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
              className="w-8 h-8 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 flex items-center justify-center transition-colors"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setFrameIdx(0);
                setIsPlaying(true);
              }}
              aria-label="Reiniciar"
              className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 flex items-center justify-center transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSpeedMs((s) => (s === 440 ? 220 : s === 220 ? 800 : 440))}
              className="h-8 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs font-mono transition-colors"
            >
              {speedMs === 220 ? '2x' : speedMs === 800 ? '0.5x' : '1x'}
            </button>
          </div>

          {/* Interactive Sparkline Scrubber */}
          <div className="flex-1 h-7 flex items-end gap-[2px]">
            {waveFrames.map((f, idx) => {
              const hPct = Math.max(10, Math.round((f.total / maxWaveTotal) * 100));
              const isCurr = idx === frameIdx;
              return (
                <button
                  key={f.semana}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setFrameIdx(idx);
                  }}
                  title={`${f.semana}: ${f.total} casos`}
                  className={`flex-1 rounded-t-xs transition-colors ${
                    isCurr ? 'bg-cyan-400' : idx < frameIdx ? 'bg-cyan-700/70' : 'bg-slate-800'
                  }`}
                  style={{ height: `${hPct}%` }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Concise Legend & Findings Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] text-slate-300 bg-slate-950/60 border border-slate-800/70 rounded-xl p-3.5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-slate-200">Intensidade estadual:</span>
            <span className="inline-flex items-center gap-1 text-slate-400">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0f172a] border border-slate-700 inline-block" /> 0
            </span>
            <span className="inline-flex items-center gap-1 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0e7490] inline-block" /> Baixa
            </span>
            <span className="inline-flex items-center gap-1 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#06b6d4] inline-block" /> Moderada
            </span>
            <span className="inline-flex items-center gap-1 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#f59e0b] inline-block" /> Alta
            </span>
            <span className="inline-flex items-center gap-1 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#ef4444] inline-block" /> Pico
            </span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            <span className="font-semibold text-slate-200">Linhas animadas:</span> precedência estatística de Granger (FDR q &lt; 0,05, 1–4 sem.).{' '}
            <span className="text-cyan-300">Ciano</span> parte do eixo SP–RJ; <span className="text-amber-300">âmbar</span> conecta hubs regionais (CE, DF, PE).
          </p>
        </div>

        <div className="space-y-1 md:border-l md:border-slate-800/80 md:pl-3.5">
          <p className="font-semibold text-slate-200">Principais achados ({activeWave.shortLabel}):</p>
          <p className="text-slate-400 leading-relaxed">
            A difusão ocorre por saltos aéreos/metropolitanos, não por contiguidade territorial.{' '}
            {activeWave.id === 'ola_2022' && 'Em 2022, SP/RS iniciaram na SE23 e atingiram as 27 UFs em 6–8 semanas.'}
            {activeWave.id === 'onda_2024' && 'Em 2024–25, a recirculação manteve-se concentrada em SP e RJ com pico nacional na SE36.'}
            {activeWave.id === 'rebrote_2026' && 'Em 2026, o eixo SP–RJ disparou a partir da SE38 até o pico da SE47, com forte polo secundário no CE e DF.'}
          </p>
        </div>
      </div>
    </div>
  );
};
