import { useState, useEffect, useMemo } from 'react';
import type { FC } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Clock,
  Layers,
  TrendingUp
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  LineChart,
  Bar,
  Line,
  ErrorBar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { nationalSummary } from '../data/epidemiology';
import { epidemicTimeSeries } from '../data/time_series';
import type { EpidemiologicalWeekData } from '../data/time_series';
import { syncMetadata } from '../data/sync_status';
import { formatWeekToCommonDate } from '../utils/date_converters';
import { PropagationRoutesMap } from './PropagationRoutesMap';
import {
  buildReportingDelaySeries,
  computeAdaptiveNowcastSeries,
  DEFAULT_POSTERIOR_COMPLETENESS,
  parseBayesianNowcastCsv,
  parseNationalReportingTriangleCsv
} from '../utils/nowcasting';
import type {
  BayesianCsvRow,
  CompletenessPosterior,
  NowcastingStatusMeta,
  TriangleObservation
} from '../utils/nowcasting';

interface NowcastingFindingsViewProps {
  onNavigateToTab: (tab: string) => void;
}

const VINTAGES_RAW_BASE = 'https://raw.githubusercontent.com/sundiall/mpox-tracker-br/nowcasting-vintages';

const LAG_META = [
  { lag: 0, label: 'd = 0 (Em curso)', note: 'Semana aberta; subregistro severo por atraso de digitação (projeção ancorada na tendência recente).' },
  { lag: 1, label: 'd = 1 (1º fechamento)', note: 'Fechamento preliminar; fração expressiva de notificações ainda pendentes de digitação.' },
  { lag: 2, label: 'd = 2 (2º fechamento)', note: 'Aproximação da consolidação; parcela minoritária ainda em processamento.' },
  { lag: 3, label: 'd = 3 (3º fechamento)', note: 'Quase consolidado (~95–98%); entradas tardias residuais ainda podem ocorrer.' },
  { lag: 4, label: 'd = 4 (4º fechamento)', note: 'Estabilização quase plena (~99%); raras correções tardias.' },
  { lag: 5, label: 'd ≥ 5 (Consolidado)', note: 'Patamar de referência consolidado no SINAN (≥ 35 dias).' }
];

export const NowcastingFindingsView: FC<NowcastingFindingsViewProps> = ({
  onNavigateToTab
}) => {
  const [liveTimeSeries, setLiveTimeSeries] = useState<EpidemiologicalWeekData[]>(epidemicTimeSeries);
  const [nowcastStatus, setNowcastStatus] = useState<NowcastingStatusMeta | null>(null);
  const [bayesianRows, setBayesianRows] = useState<BayesianCsvRow[]>([]);
  const [triangleObs, setTriangleObs] = useState<TriangleObservation[]>([]);
  const [vintagesError, setVintagesError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/data/time_series.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.epidemicTimeSeries && Array.isArray(data.epidemicTimeSeries)) {
          setLiveTimeSeries(data.epidemicTimeSeries);
        }
      })
      .catch(() => {});

    const statusUrl = `${VINTAGES_RAW_BASE}/nowcasting_status.json`;
    fetch(statusUrl)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} ao carregar ${statusUrl}`);
        return res.json();
      })
      .then((data) => {
        if (data && typeof data === 'object') setNowcastStatus(data as NowcastingStatusMeta);
      })
      .catch((err) => {
        setVintagesError((prev) => prev ?? (err instanceof Error ? err.message : String(err)));
      });

    const bayesUrl = `${VINTAGES_RAW_BASE}/triangles/bayesian_nowcast_latest.csv`;
    fetch(bayesUrl)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} ao carregar ${bayesUrl}`);
        return res.text();
      })
      .then((text) => {
        if (!text.trim()) throw new Error(`Arquivo vazio em ${bayesUrl}`);
        setBayesianRows(parseBayesianNowcastCsv(text));
      })
      .catch((err) => {
        setVintagesError((prev) => prev ?? (err instanceof Error ? err.message : String(err)));
      });

    const triUrl = `${VINTAGES_RAW_BASE}/triangles/national_reporting_triangle.csv`;
    fetch(triUrl)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} ao carregar ${triUrl}`);
        return res.text();
      })
      .then((text) => {
        if (!text.trim()) throw new Error(`Arquivo vazio em ${triUrl}`);
        setTriangleObs(parseNationalReportingTriangleCsv(text));
      })
      .catch((err) => {
        setVintagesError((prev) => prev ?? (err instanceof Error ? err.message : String(err)));
      });
  }, []);

  const posteriorCompleteness = useMemo<CompletenessPosterior>(() => {
    const est = nowcastStatus?.estimated_cumulative_completeness_by_lag_week;
    if (!est) return DEFAULT_POSTERIOR_COMPLETENESS;
    return {
      d0: typeof est['d=0'] === 'number' && est['d=0'] > 0 ? est['d=0'] : DEFAULT_POSTERIOR_COMPLETENESS.d0,
      d1: typeof est['d=1'] === 'number' && est['d=1'] > 0 ? est['d=1'] : DEFAULT_POSTERIOR_COMPLETENESS.d1,
      d2: typeof est['d=2'] === 'number' && est['d=2'] > 0 ? est['d=2'] : DEFAULT_POSTERIOR_COMPLETENESS.d2,
      d3: typeof est['d=3'] === 'number' && est['d=3'] > 0 && est['d=3'] < 1 ? est['d=3'] : DEFAULT_POSTERIOR_COMPLETENESS.d3,
      d4: typeof est['d=4'] === 'number' && est['d=4'] > 0 ? est['d=4'] : DEFAULT_POSTERIOR_COMPLETENESS.d4,
      d5: typeof est['d=5'] === 'number' && est['d=5'] > 0 ? est['d=5'] : DEFAULT_POSTERIOR_COMPLETENESS.d5
    };
  }, [nowcastStatus]);

  // Últimas 6 semanas para comparação dinâmica Observado SINAN vs Nowcast (adaptativo + Bayesiano)
  const recentNowcastData = useMemo(
    () => computeAdaptiveNowcastSeries(liveTimeSeries, posteriorCompleteness, bayesianRows, 6),
    [liveTimeSeries, posteriorCompleteness, bayesianRows]
  );

  // Curvas de consolidação nacional por dias de atraso (últimas 6 semanas, encerrando após 3 pontos iguais)
  const reportingDelaySeries = useMemo(
    () => buildReportingDelaySeries(triangleObs, 6, 3),
    [triangleObs]
  );
  const delayTicks = useMemo(() => {
    const maxD = reportingDelaySeries.data.reduce((mx, row) => Math.max(mx, Number(row.delayDays) || 0), 28);
    const ticks: number[] = [];
    for (let d = 0; d <= Math.ceil(maxD / 7) * 7; d += 7) ticks.push(d);
    return ticks;
  }, [reportingDelaySeries]);
  const delayLinePalette = ['#06b6d4', '#f59e0b', '#10b981', '#f43f5e', '#a855f7', '#38bdf8', '#fb923c', '#4ade80', '#e879f9', '#facc15'];

  const latestWeekLabel = liveTimeSeries.length > 0 ? liveTimeSeries[liveTimeSeries.length - 1].semana : syncMetadata.semanaEpidemiologica;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Cabeçalho */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-cyan-950 border border-cyan-700/60 flex items-center justify-center text-cyan-400">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                Nowcasting Bayesiano, Atraso SINAN & Achados Metodológicos
              </h2>
              <p className="text-xs text-slate-400">
                Monitoramento contínuo atualizado semanalmente • Referência atual: {latestWeekLabel} ({syncMetadata.ultimaAtualizacaoFormatada})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateToTab('painel')}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
          >
            ← Voltar ao Painel Geral
          </button>
        </div>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-4xl">
          Esta seção reúne os principais achados sobre <strong>atraso de notificação no SINAN (reporte tardio)</strong>,{' '}
          <strong>casos suspeitos que permanecem em aberto sem baixa</strong> e a <strong>correção por Nowcasting Bayesiano</strong>{' '}
          aplicada para evitar interpretações falsas de queda nas semanas epidemiológicas mais recentes.
        </p>
        {vintagesError && (
          <div className="bg-rose-950/70 border border-rose-500/60 rounded-lg p-3 text-xs text-rose-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>Falha ao carregar vintages de nowcasting: {vintagesError}</span>
          </div>
        )}
      </div>

      {/* Cards de Achados Principais */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-slate-900/90 border border-amber-500/30 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
            <Clock className="w-4 h-4 shrink-0" />
            <span>1. Reporte Tardio (Atraso de Digitação e Laboratório no SINAN)</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            A modelagem Bayesiana de atraso de notificação (<em>Dirichlet–Binomial Negativa</em>) demonstra que os casos confirmados
            das últimas semanas sofrem truncamento por atraso de digitação e liberação de laudos PCR: cerca de{' '}
            <strong className="text-amber-300">{(posteriorCompleteness.d0 * 100).toFixed(1).replace('.', ',')}%</strong> constam na semana aberta (<code className="text-cyan-300">d=0</code>),{' '}
            <strong className="text-amber-300">{(posteriorCompleteness.d1 * 100).toFixed(1).replace('.', ',')}%</strong> no primeiro fechamento (<code className="text-cyan-300">d=1</code>) e{' '}
            <strong className="text-amber-300">{(posteriorCompleteness.d2 * 100).toFixed(1).replace('.', ',')}%</strong> no segundo (<code className="text-cyan-300">d=2</code>), atingindo consolidação
            plena a partir de <code className="text-cyan-300">d ≥ 3</code> semanas.
          </p>
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 text-[11px] text-slate-300 space-y-1">
            <p className="font-semibold text-cyan-300">Por que não ler a última semana como queda real:</p>
            <p>
              Leituras ingênuas sobre fechamentos preliminares (<code className="text-cyan-300">d=1</code>) subestimam sistematicamente a
              incidência recente. Por isso, o painel separa visualmente a semana preliminar e utiliza modelos ajustados para atraso.
            </p>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-rose-500/30 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-rose-300 font-bold text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>2. Casos Suspeitos que Não Recebem Baixa / Descarte no SINAN</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Na base oficial do Ministério da Saúde, notificações registradas inicialmente como <strong>suspeitas</strong> frequentemente
            permanecem em aberto sem encerramento laboratorial ou descarte oportuno no SINAN (acumulando{' '}
            <strong className="text-rose-300">{nationalSummary.totalSuspeitos.toLocaleString('pt-BR')} casos suspeitos</strong> no
            painel nacional).
          </p>
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 text-[11px] text-slate-300 space-y-1">
            <p className="font-semibold text-rose-300">Regra de leitura no painel:</p>
            <p>
              Por não receberem baixa sistemática, casos suspeitos e prováveis <strong>não são somados aos confirmados</strong> na curva
              principal nem usados diretamente como preditor de tendência, sendo exibidos apenas como indicador de demanda em investigação.
            </p>
          </div>
        </div>
      </div>

      {/* Gráficos Atualizados Semanalmente */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Gráfico 1: Observado SINAN vs Nowcast Estimado (6 Semanas) */}
        <div className="min-w-0 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-cyan-400" />
              Nowcast das Últimas 6 Semanas (Atualização Semanal)
            </h3>
            <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/70 px-2 py-0.5 rounded border border-cyan-800/60">
              Obs. SINAN vs Estimado
            </span>
          </div>
          <div className="h-[250px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <ComposedChart data={recentNowcastData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="semana" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={10} />
                <Tooltip
                  labelFormatter={(label, payload) =>
                    payload?.[0]?.payload?.intervaloDatas || formatWeekToCommonDate(String(label), 'intervalo_completo')
                  }
                  contentStyle={{ backgroundColor: '#020617', borderColor: '#334155', borderRadius: '0.5rem', fontSize: '11px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="observados" stackId="nc" name="Confirmados Observados (SINAN)" fill="#0891b2" />
                <Bar dataKey="pendentesEstimados" stackId="nc" name="Atraso Estimado (Nowcast)" fill="#f59e0b" fillOpacity={0.65} radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="nowcastMediana" name="Nowcast Mediana (PI 80%)" stroke="#34d399" strokeWidth={2} dot={{ r: 3 }}>
                  <ErrorBar dataKey="nowcastError" width={6} strokeWidth={1.6} stroke="#6ee7b7" direction="y" />
                </Line>
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 text-[11px] text-slate-300 leading-relaxed">
            <strong className="text-cyan-300">Nota metodológica:</strong> A janela ampliada de <strong>6 semanas</strong> (<code className="text-cyan-300">d=0..5</code>) contrasta o patamar consolidado (<code className="text-cyan-300">d ≥ 3</code>, 100%) com a janela ativa de atraso (<code className="text-cyan-300">d=0..2</code>), exibindo a mediana e o <strong>intervalo de incerteza de 80% (PI80: q10–q90)</strong> do modelo <em>Dirichlet–Binomial Negativa</em>.
          </div>
        </div>

        {/* Gráfico 2: Consolidação Nacional por Dias de Atraso (SINAN) - estilo Fig. 23 */}
        <div className="min-w-0 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              Consolidação Nacional por Dias de Atraso (SINAN)
            </h3>
            <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/70 px-2 py-0.5 rounded border border-emerald-800/60">
              Triângulo de Vintages
            </span>
          </div>
          <div className="h-[250px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart data={reportingDelaySeries.data} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="delayDays"
                  type="number"
                  domain={[0, delayTicks[delayTicks.length - 1] ?? 'dataMax']}
                  ticks={delayTicks}
                  stroke="#94a3b8"
                  fontSize={10}
                  tickFormatter={(v) => `${v}d`}
                />
                <YAxis stroke="#94a3b8" fontSize={10} />
                <Tooltip
                  labelFormatter={(label) => `Atraso: ${label} dias desde o início da SE`}
                  contentStyle={{ backgroundColor: '#020617', borderColor: '#334155', borderRadius: '0.5rem', fontSize: '11px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                {reportingDelaySeries.weeks.map((wk, idx) => (
                  <Line
                    key={wk}
                    type="monotone"
                    dataKey={wk}
                    name={wk}
                    stroke={delayLinePalette[idx % delayLinePalette.length]}
                    strokeWidth={2.2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 text-[11px] text-slate-300 leading-relaxed">
            <strong className="text-emerald-300">Nota metodológica:</strong> Exibe as <strong>últimas 6 semanas</strong> ao longo dos dias desde a abertura (<code className="text-emerald-300">delay_days</code>). O crescimento entre os dias 4 e 15 reflete a entrada tardia no SINAN; após mais de <strong>3 leituras consecutivas idênticas</strong>, a curva é considerada estabilizada e não recebe pontos redundantes.
          </div>
        </div>
      </div>

      {/* Tabela de Completitud por Rezago */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            Perfil Posterior de Completitud SINAN por Semana de Atraso
          </h3>
          <span className="text-[11px] font-mono text-cyan-300 bg-cyan-950/70 px-2.5 py-0.5 rounded border border-cyan-800/60">
            {nowcastStatus
              ? `${nowcastStatus.maturity_tier} (${nowcastStatus.uf_weekly_periods_collected}/${nowcastStatus.min_periods_for_pooled_nowcast} sem. UF)`
              : 'Dirichlet–Binomial Negativa'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-3 font-semibold">Rezago (d)</th>
                <th className="py-2 pr-3 font-semibold">Semana Atual</th>
                <th className="py-2 pr-3 font-semibold">Completitud Média</th>
                <th className="py-2 pr-3 font-semibold text-right">Obs. SINAN</th>
                <th className="py-2 pr-3 font-semibold text-right">Nowcast Mediana</th>
                <th className="py-2 font-semibold">Interpretação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-300">
              {LAG_META.map((row) => {
                const dyn = recentNowcastData.find((r) => r.lagLabel === `d=${row.lag}`);
                const fallbackPct =
                  row.lag === 0
                    ? posteriorCompleteness.d0 * 100
                    : row.lag === 1
                    ? posteriorCompleteness.d1 * 100
                    : row.lag === 2
                    ? posteriorCompleteness.d2 * 100
                    : row.lag === 3
                    ? posteriorCompleteness.d3 * 100
                    : row.lag === 4
                    ? (posteriorCompleteness.d4 ?? 0.99) * 100
                    : (posteriorCompleteness.d5 ?? 1.0) * 100;
                const pctText = `${(dyn ? dyn.completitudPct : fallbackPct).toFixed(1).replace('.', ',')}%`;
                return (
                  <tr key={row.lag} className="hover:bg-slate-800/30">
                    <td className="py-2.5 pr-3 font-mono text-cyan-300 whitespace-nowrap">{row.label}</td>
                    <td className="py-2.5 pr-3 font-mono text-slate-400 whitespace-nowrap">
                      {dyn ? dyn.intervaloDatas : '—'}
                    </td>
                    <td className="py-2.5 pr-3 font-bold text-amber-300">{pctText}</td>
                    <td className="py-2.5 pr-3 text-right font-mono">{dyn ? dyn.observados.toLocaleString('pt-BR') : '—'}</td>
                    <td className="py-2.5 pr-3 text-right font-mono font-bold text-emerald-300">
                      {dyn ? dyn.nowcastMediana.toLocaleString('pt-BR') : '—'}
                    </td>
                    <td className="py-2.5 text-slate-300">{row.note}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mapa Animado de Propagação e Rotas Interestaduais */}
      <PropagationRoutesMap />
    </div>
  );
};
