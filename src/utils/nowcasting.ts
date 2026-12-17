import type { EpidemiologicalWeekData } from '../data/time_series';
import { formatWeekToCommonDate } from './date_converters.ts';

export interface CompletenessPosterior {
  d0: number;
  d1: number;
  d2: number;
  d3: number;
}

export interface NowcastingStatusMeta {
  uf_weekly_periods_collected: number;
  min_periods_for_pooled_nowcast: number;
  recommended_periods_for_hierarchical_nowcast: number;
  maturity_tier: string;
  national_cohort_transitions_used: number;
  estimated_cumulative_completeness_by_lag_week?: Record<string, number>;
}

export interface BayesianCsvRow {
  uf: string;
  semana: string;
  delay_weeks_d: number;
  confirmados_observados: number;
  completitud_estimada_media: number;
  nowcast_mediana: number;
  nowcast_q25?: number;
  nowcast_q75?: number;
}

export interface NowcastPoint {
  semana: string;
  intervaloDatas: string;
  lagLabel: string;
  completitudPct: number;
  observados: number;
  pendentesEstimados: number;
  nowcastMediana: number;
  status: string;
  fonteModelo: 'Bayesiano (vintages)' | 'Adaptativo (SINAN + Posterior)';
}

export const DEFAULT_POSTERIOR_COMPLETENESS: CompletenessPosterior = {
  d0: 0.021,
  d1: 0.634,
  d2: 0.895,
  d3: 1.0
};

/**
 * Parses BR_NACIONAL rows from bayesian_nowcast_latest.csv text.
 */
export function parseBayesianNowcastCsv(csvText: string): BayesianCsvRow[] {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim());
  const idx = (name: string) => headers.indexOf(name);
  const ufIdx = idx('uf');
  const semIdx = idx('semana');
  const lagIdx = idx('delay_weeks_d');
  const obsIdx = idx('confirmados_observados');
  const compIdx = idx('completitud_estimada_media');
  const medIdx = idx('nowcast_mediana');
  const q25Idx = idx('nowcast_q25');
  const q75Idx = idx('nowcast_q75');
  if (ufIdx < 0 || semIdx < 0 || medIdx < 0) return [];

  const rows: BayesianCsvRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',');
    if (cols.length < headers.length || cols[ufIdx]?.trim() !== 'BR_NACIONAL') continue;
    rows.push({
      uf: 'BR_NACIONAL',
      semana: cols[semIdx].trim(),
      delay_weeks_d: Number(cols[lagIdx] ?? 0),
      confirmados_observados: Number(cols[obsIdx] ?? 0),
      completitud_estimada_media: Number(cols[compIdx] ?? 1),
      nowcast_mediana: Number(cols[medIdx] ?? 0),
      q25: q25Idx >= 0 ? Number(cols[q25Idx]) : undefined,
      q75: q75Idx >= 0 ? Number(cols[q75Idx]) : undefined
    } as BayesianCsvRow & { q25?: number; q75?: number });
  }
  return rows;
}

/**
 * Computes the last 4 weeks of nowcasting using live Bayesian posterior completeness
 * and observed-trend damping for d=0 (preventing artificial spikes on declining curves).
 */
export function computeAdaptiveNowcastSeries(
  timeSeries: EpidemiologicalWeekData[],
  posterior: CompletenessPosterior = DEFAULT_POSTERIOR_COMPLETENESS,
  bayesianRows: BayesianCsvRow[] = []
): NowcastPoint[] {
  const tail = timeSeries.slice(-4);
  const total = tail.length;
  const bayesianByWeek = new Map(bayesianRows.map((r) => [r.semana, r]));
  const rows: NowcastPoint[] = [];

  for (let idx = 0; idx < total; idx++) {
    const d = tail[idx];
    const lag = total - 1 - idx; // 3, 2, 1, 0
    const factor =
      lag >= 3 ? posterior.d3 : lag === 2 ? posterior.d2 : lag === 1 ? posterior.d1 : posterior.d0;
    const observados = d.casosConfirmados ?? d.casosNovos;
    const bayes = bayesianByWeek.get(d.semana);

    // Use direct Bayesian CSV estimate when it matches current observed count (or within small delta)
    if (bayes && bayes.nowcast_mediana > 0 && Math.abs(bayes.confirmados_observados - observados) <= 5) {
      const nowcastMediana = Math.max(observados, Math.round(bayes.nowcast_mediana));
      rows.push({
        semana: d.semana,
        intervaloDatas: formatWeekToCommonDate(d.semana, 'intervalo_completo'),
        lagLabel: `d=${lag}`,
        completitudPct: Math.round(bayes.completitud_estimada_media * 1000) / 10,
        observados,
        pendentesEstimados: Math.max(0, nowcastMediana - observados),
        nowcastMediana,
        status: d.statusConsolidacao === 'preliminar_em_curso' ? 'Em curso' : 'Fechado',
        fonteModelo: 'Bayesiano (vintages)'
      });
      continue;
    }

    let nowcastMediana: number;
    if (lag === 0) {
      // Anchor d=0 using observed trend (d=1 vs d=2 raw cases) and 7d moving average
      // to prevent artificial delay-factor inflation from projecting upward on a declining curve.
      const prevRow1 = rows.length >= 1 ? rows[rows.length - 1] : null;
      const prevRow2 = rows.length >= 2 ? rows[rows.length - 2] : null;
      const obs1 = prevRow1 ? prevRow1.observados : observados;
      const obs2 = prevRow2 ? prevRow2.observados : obs1;
      const obsTrendRatio = obs2 > 0 ? Math.min(1.05, Math.max(0.6, obs1 / obs2)) : 0.85;
      const prevNowcast = prevRow1 ? prevRow1.nowcastMediana : (d.mediaMovel7d || observados);
      const trendProjection = prevNowcast * obsTrendRatio;
      const maAnchor = d.mediaMovel7d && d.mediaMovel7d > 0 ? d.mediaMovel7d : trendProjection;
      nowcastMediana = Math.max(observados, Math.round(0.6 * trendProjection + 0.4 * maAnchor));
    } else {
      const safeFactor = Math.min(1.0, Math.max(0.05, factor));
      nowcastMediana = Math.round(observados / safeFactor);
    }

    rows.push({
      semana: d.semana,
      intervaloDatas: formatWeekToCommonDate(d.semana, 'intervalo_completo'),
      lagLabel: `d=${lag}`,
      completitudPct: Math.round(factor * 1000) / 10,
      observados,
      pendentesEstimados: Math.max(0, nowcastMediana - observados),
      nowcastMediana,
      status: d.statusConsolidacao === 'preliminar_em_curso' ? 'Em curso' : 'Fechado',
      fonteModelo: 'Adaptativo (SINAN + Posterior)'
    });
  }

  return rows;
}
