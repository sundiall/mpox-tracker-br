import { useState } from 'react';
import type { FC } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from 'recharts';
import {
  Scale,
  AlertTriangle,
  TrendingDown,
  Clock,
  ShieldAlert,
  Building2,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import {
  brazilEffectiveStockTimeline,
  vaccinePatentTimelineEvents,
  brazilStrategicPaths
} from '../../data/vaccines_patent_timeline';
import type { PatentTimelineCategory } from '../../data/vaccines_patent_timeline';

const CATEGORY_META: Record<PatentTimelineCategory, { label: string; badgeClass: string }> = {
  patente: {
    label: 'Patente Base',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
  },
  evergreening: {
    label: 'Evergreening',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30'
  },
  estoque_br: {
    label: 'Estoque Brasil (−18.139)',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
  },
  trials_assimetria: {
    label: 'Trials & Assimetria',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30'
  },
  caminhos_br: {
    label: 'Caminhos Brasil',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
  }
};

export const PatentAndStockTimelineSection: FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<'todos' | PatentTimelineCategory>('todos');
  const [selectedEventId, setSelectedEventId] = useState<string>('pat-2024-09-perda');

  const filteredEvents =
    selectedCategory === 'todos'
      ? vaccinePatentTimelineEvents
      : vaccinePatentTimelineEvents.filter((ev) => ev.categoria === selectedCategory);

  const activeEvent =
    filteredEvents.find((ev) => ev.id === selectedEventId) ||
    filteredEvents[0] ||
    vaccinePatentTimelineEvents[0];

  return (
    <div className="space-y-6" data-testid="patent-stock-timeline-section">
      {/* Cabeçalho Estratégico: Patente, Estoque e Caminhos no Brasil */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-950/80 text-amber-300 border border-amber-700/60 flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5" />
                Propriedade Intelectual &amp; Soberania Vacinal (MVA-BN)
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Lei nº 14.200/2021 • Art. 71 LPI • TRIPS Art. 31
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white">
              Evolução da Patente, Ajuste de Estoque (−18.139 doses) e Caminhos para o Brasil
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 max-w-4xl">
              Linha do tempo desde a atenuação pública da cepa Ankara (1953–1968) e o vencimento da patente base (2021–2022)
              até o bloqueio por <em>evergreening</em> (2028–2044), com desconto das 18.139 doses não aplicadas da cohorte 2023.
            </p>
          </div>
        </div>

        {/* 4 KPIs resumidos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-slate-400">Patente Base (BRPI0115533)</span>
            <div className="text-sm font-bold text-emerald-400">Vencida em 2021–2022</div>
            <p className="text-[11px] text-slate-400">Depósito nov/2001 (20 anos) • Cepa MVA original pública (1954–1968)</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-slate-400">Evergreening Vigente</span>
            <div className="text-sm font-bold text-amber-300">2028–2031 / 2043–2044</div>
            <p className="text-[11px] text-slate-400">Processo (US7,964,395 / US8,268,329) + codorniz WO2024188801A1</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-rose-900/50 space-y-1">
            <span className="text-slate-400">Ajuste Cohorte 2023 (G1/SES)</span>
            <div className="text-sm font-bold text-rose-400">−18.139 doses (−37,7%)</div>
            <p className="text-[11px] text-slate-400">48.052 distribuidas • 29.913 aplicadas • Perdas pós-degelo (28d)</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-900/50 space-y-1">
            <span className="text-slate-400">Brecha Brasil (Dez/2026)</span>
            <div className="text-sm font-bold text-cyan-300">2.932 casos • 0,009% cob.</div>
            <p className="text-[11px] text-slate-400">Teto 25.000 doses/lote vs. EUA (0,236%) e Reino Unido (0,175%)</p>
          </div>
        </div>
      </div>

      {/* Gráfico Linha do Tempo: Estoque Bruto vs Estoque Efetivo Líquido (-18.139 doses) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h4 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-rose-400" />
              Linha do Tempo de Estoque no Brasil: Bruto Anunciado vs. Efetivo Líquido (−18.139 doses)
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Subtração histórica das 18.139 doses não aplicadas/perdidas da cohorte 2023 (apurado em set/2024) sobre a curva acumulada de suprimento nacional.
            </p>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded bg-rose-950/70 text-rose-300 border border-rose-800/60">
            Bruto 98.052 → Líquido 79.913
          </span>
        </div>

        <div className="h-64 w-full bg-slate-950/70 rounded-xl border border-slate-800/80 p-3">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={brazilEffectiveStockTimeline} margin={{ top: 12, right: 18, left: 6, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="periodo" stroke="#94a3b8" fontSize={11} />
              <YAxis
                stroke="#94a3b8"
                fontSize={11}
                tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
              />
              <Tooltip
                formatter={(value: any, name: any) => [
                  `${Number(value).toLocaleString('pt-BR')} doses`,
                  String(name)
                ]}
                contentStyle={{
                  backgroundColor: '#020617',
                  borderColor: '#334155',
                  borderRadius: '0.5rem',
                  fontSize: '11px'
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              <ReferenceLine
                x="Set/2024"
                stroke="#f43f5e"
                strokeDasharray="4 4"
                label={{ value: '−18.139 não aplicadas', position: 'top', fill: '#fda4af', fontSize: 10 }}
              />
              <Area
                type="monotone"
                dataKey="estoqueBrutoAcumulado"
                name="Estoque Bruto Acumulado"
                stroke="#38bdf8"
                fill="#0284c7"
                fillOpacity={0.18}
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="estoqueEfetivoLiquido"
                name="Estoque Efetivo Líquido (após −18.139)"
                stroke="#f43f5e"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#f43f5e' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Auditoria da notícia e causas raiz */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-slate-950 rounded-lg border border-amber-800/50 space-y-1">
            <span className="font-semibold text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              Verificação da Notícia
            </span>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              <strong>Parcialmente verdadeira (fato de 2023–2024, não de 2026):</strong> não houve descarte em massa recente em 2026, mas sim subutilização da cohorte de 2023 (48.052 distribuidas; 29.913 aplicadas = 62%; <strong>18.139 não aplicadas</strong>), com perdas técnicas locais registradas em estados como RR e PB.
            </p>
          </div>
          <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
            <span className="font-semibold text-rose-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              Causa Raiz #1: Validade pós-degelo (28d)
            </span>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Embora dure até 60 meses ultracongelada (-60°C a -40°C, prorrogação Anvisa), após descongelada (+2°C a +8°C) a MVA-BN vence em apenas <strong>28 dias</strong> (e poucas horas após perfurar o frasco).
            </p>
          </div>
          <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
            <span className="font-semibold text-cyan-300 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              Causa Raiz #2: Critérios &amp; Baixa Adesão (2023)
            </span>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              A chegada em mar/2023 coincidiu com a queda da onda inicial e critérios rígidos (PVHIV CD4 &lt; 200 e NB-3). Apenas 4 estados (PA, PE, SE, TO) aplicaram 100%, sem redistribuição ágil dos excedentes.
            </p>
          </div>
        </div>
      </div>

      {/* Linha do Tempo Interativa da Evolução da Patente (1953 -> 2044) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div>
            <h4 className="text-sm sm:text-base font-bold text-white">
              Linha do Tempo Interativa: Evolução da Patente MVA-BN (1953 → 2044)
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Filtre por eixo ou selecione um marco para visualizar detalhes jurídicos, clínicos e estratégicos.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => setSelectedCategory('todos')}
              className={`px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                selectedCategory === 'todos'
                  ? 'bg-cyan-600 text-white border-cyan-500 font-semibold'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
              }`}
            >
              Todos ({vaccinePatentTimelineEvents.length})
            </button>
            {(Object.keys(CATEGORY_META) as PatentTimelineCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-cyan-600 text-white border-cyan-500 font-semibold'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
              >
                {CATEGORY_META[cat].label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Lista Cronológica */}
          <div className="lg:col-span-7 space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {filteredEvents.map((ev) => {
              const meta = CATEGORY_META[ev.categoria];
              const isSelected = ev.id === activeEvent.id;
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setSelectedEventId(ev.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-950 border-cyan-500/70'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-mono font-bold text-cyan-300">{ev.periodo}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${meta.badgeClass}`}>
                      {ev.selo}
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-white leading-snug">{ev.titulo}</div>
                  <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{ev.impacto}</p>
                </button>
              );
            })}
          </div>

          {/* Painel de Detalhe */}
          <div className="lg:col-span-5 bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300">
                {activeEvent.periodo}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                  CATEGORY_META[activeEvent.categoria].badgeClass
                }`}
              >
                {activeEvent.selo}
              </span>
            </div>
            <h5 className="text-sm sm:text-base font-bold text-white leading-snug">{activeEvent.titulo}</h5>
            <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs">
              <div className="font-semibold text-cyan-300 mb-0.5">Impacto Estratégico</div>
              <div className="text-slate-200 leading-relaxed">{activeEvent.impacto}</div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{activeEvent.detalhes}</p>
            <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400">
              <strong>Fonte / Referência:</strong> {activeEvent.referencia}
            </div>
          </div>
        </div>
      </div>

      {/* Os 3 Caminhos Estratégicos para o Brasil */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="border-b border-slate-800/80 pb-3">
          <h4 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-400" />
            Possíveis Caminhos à Frente no Brasil (Escalada Institucional &amp; Jurídica)
          </h4>
          <p className="text-xs text-slate-400 mt-0.5">
            Roteiro em 3 níveis para superar o racionamento de lotes de 25 mil doses via Lei nº 14.200/2021 e CEIS.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          {brazilStrategicPaths.map((path, idx) => (
            <div
              key={path.nivel}
              className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      idx === 0
                        ? 'bg-cyan-950 text-cyan-300 border-cyan-800'
                        : idx === 1
                        ? 'bg-amber-950 text-amber-300 border-amber-800'
                        : 'bg-rose-950 text-rose-300 border-rose-800'
                    }`}
                  >
                    {path.nivel}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">{path.prazo}</span>
                </div>
                <h5 className="text-sm font-bold text-white leading-snug">{path.titulo}</h5>
                <div className="text-[11px] font-medium text-emerald-300 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{path.mecanismoLegal}</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">{path.resumo}</p>
              </div>

              <div className="pt-2.5 border-t border-slate-800 space-y-1.5">
                <div className="text-[11px] font-mono text-cyan-300 flex items-center gap-1">
                  <ArrowRight className="w-3 h-3 shrink-0" />
                  <span>{path.destaqueMetrica}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {path.destinatarios.map((dest) => (
                    <span
                      key={dest}
                      className="px-1.5 py-0.5 rounded text-[10px] bg-slate-900 border border-slate-800 text-slate-300"
                    >
                      {dest}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
