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
  Bar,
  Line,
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
  computeAdaptiveNowcastSeries,
  DEFAULT_POSTERIOR_COMPLETENESS,
  parseBayesianNowcastCsv
} from '../utils/nowcasting';
import type {
  BayesianCsvRow,
  CompletenessPosterior,
  NowcastingStatusMeta
} from '../utils/nowcasting';

interface NowcastingFindingsViewProps {
  onNavigateToTab: (tab: string) => void;
}

const VINTAGES_RAW_BASE = 'https://raw.githubusercontent.com/sundiall/mpox-tracker-br/nowcasting-vintages';

const LAG_META = [
  { lag: 0, label: 'd = 0 (Em curso)', note: 'Semana aberta; subregistro severo por atraso de digitação (projeção amortecida pela tendência observada).' },
  { lag: 1, label: 'd = 1 (1º fechamento)', note: 'Fechamento preliminar; fração residual de notificações ainda pendentes de digitação.' },
  { lag: 2, label: 'd = 2 (2º fechamento)', note: 'Aproximação da consolidação; parcela minoritária ainda em processamento.' },
  { lag: 3, label: 'd ≥ 3 (Consolidado)', note: 'Patamar de referência consolidado no SINAN.' }
];

export const NowcastingFindingsView: FC<NowcastingFindingsViewProps> = ({
  onNavigateToTab
}) => {
  const [liveTimeSeries, setLiveTimeSeries] = useState<EpidemiologicalWeekData[]>(epidemicTimeSeries);
  const [nowcastStatus, setNowcastStatus] = useState<NowcastingStatusMeta | null>(null);
  const [bayesianRows, setBayesianRows] = useState<BayesianCsvRow[]>([]);

  useEffect(() => {
    fetch('/data/time_series.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.epidemicTimeSeries && Array.isArray(data.epidemicTimeSeries)) {
          setLiveTimeSeries(data.epidemicTimeSeries);
        }
      })
      .catch(() => {});

    fetch(`${VINTAGES_RAW_BASE}/nowcasting_status.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data === 'object') setNowcastStatus(data);
      })
      .catch(() => {});

    fetch(`${VINTAGES_RAW_BASE}/triangles/bayesian_nowcast_latest.csv`)
      .then((res) => (res.ok ? res.text() : ''))
      .then((text) => {
        if (text) setBayesianRows(parseBayesianNowcastCsv(text));
      })
      .catch(() => {});
  }, []);

  const posteriorCompleteness = useMemo<CompletenessPosterior>(() => {
    const est = nowcastStatus?.estimated_cumulative_completeness_by_lag_week;
    if (!est) return DEFAULT_POSTERIOR_COMPLETENESS;
    return {
      d0: typeof est['d=0'] === 'number' && est['d=0'] > 0 ? est['d=0'] : DEFAULT_POSTERIOR_COMPLETENESS.d0,
      d1: typeof est['d=1'] === 'number' && est['d=1'] > 0 ? est['d=1'] : DEFAULT_POSTERIOR_COMPLETENESS.d1,
      d2: typeof est['d=2'] === 'number' && est['d=2'] > 0 ? est['d=2'] : DEFAULT_POSTERIOR_COMPLETENESS.d2,
      d3: typeof est['d=3'] === 'number' && est['d=3'] > 0 ? est['d=3'] : DEFAULT_POSTERIOR_COMPLETENESS.d3
    };
  }, [nowcastStatus]);

  // Últimas 4 semanas para comparação dinâmica Observado SINAN vs Nowcast (adaptativo + Bayesiano)
  const recentNowcastData = useMemo(
    () => computeAdaptiveNowcastSeries(liveTimeSeries, posteriorCompleteness, bayesianRows),
    [liveTimeSeries, posteriorCompleteness, bayesianRows]
  );

  // Últimas 12 semanas para acompanhar Confirmados vs Prováveis & Média Móvel
  const recent12WeeksData = useMemo(() => {
    return liveTimeSeries.slice(-12).map((d) => ({
      semana: d.semana.replace('2026-', ''),
      semanaFull: d.semana,
      intervaloDatas: formatWeekToCommonDate(d.semana, 'intervalo_completo'),
      confirmados: d.casosConfirmados ?? d.casosNovos,
      provaveis: d.casosProvaveis ?? 0,
      mediaMovel: d.mediaMovel7d
    }));
  }, [liveTimeSeries]);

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
        {/* Gráfico 1: Observado SINAN vs Nowcast Estimado */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-cyan-400" />
              Nowcast das Últimas 4 Semanas (Atualização Semanal)
            </h3>
            <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/70 px-2 py-0.5 rounded border border-cyan-800/60">
              Obs. SINAN vs Estimado
            </span>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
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
                <Line type="monotone" dataKey="nowcastMediana" name="Nowcast Mediana" stroke="#34d399" strokeWidth={2} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-slate-400">
            Recalcula automaticamente toda semana conforme novas notificações entram no SINAN para <code className="text-cyan-300">d=0..3</code>.
          </p>
        </div>

        {/* Gráfico 2: Evolução das Últimas 12 Semanas */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              Últimas 12 Semanas: Confirmados vs Prováveis & Média Móvel
            </h3>
            <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/70 px-2 py-0.5 rounded border border-emerald-800/60">
              Série Viva SINAN
            </span>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={recent12WeeksData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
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
                <Bar dataKey="confirmados" stackId="s12" name="Confirmados" fill="#06b6d4" />
                <Bar dataKey="provaveis" stackId="s12" name="Prováveis" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="mediaMovel" name="Média Móvel (3 sem.)" stroke="#a855f7" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-slate-400">
            Atualizado automaticamente com o corte oficial mais recente do Ministério da Saúde.
          </p>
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
                    : posteriorCompleteness.d3 * 100;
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
