import type { EpidemiologicalWeekData } from '../data/time_series';
import { formatWeekToCommonDate } from './date_converters.ts';

export interface CompletenessPosterior {
  d0: number;
  d1: number;
  d2: number;
  d3: number;
  d4?: number;
  d5?: number;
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
  nowcast_q10?: number;
  nowcast_q25?: number;
  nowcast_q75?: number;
  nowcast_q90?: number;
}

export interface NowcastPoint {
  semana: string;
  intervaloDatas: string;
  lagLabel: string;
  completitudPct: number;
  observados: number;
  pendentesEstimados: number;
  nowcastMediana: number;
  nowcastQ10: number;
  nowcastQ90: number;
  nowcastError: [number, number];
  status: string;
  fonteModelo: 'Bayesiano (vintages)' | 'Adaptativo (SINAN + Posterior)';
}

export const DEFAULT_POSTERIOR_COMPLETENESS: CompletenessPosterior = {
  d0: 0.06,
  d1: 0.634,
  d2: 0.895,
  d3: 0.96,
  d4: 0.99,
  d5: 1.0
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
  const q10Idx = idx('nowcast_q10');
  const q25Idx = idx('nowcast_q25');
  const q75Idx = idx('nowcast_q75');
  const q90Idx = idx('nowcast_q90');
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
      nowcast_q10: q10Idx >= 0 ? Number(cols[q10Idx]) : undefined,
      nowcast_q25: q25Idx >= 0 ? Number(cols[q25Idx]) : undefined,
      nowcast_q75: q75Idx >= 0 ? Number(cols[q75Idx]) : undefined,
      nowcast_q90: q90Idx >= 0 ? Number(cols[q90Idx]) : undefined
    });
  }
  return rows;
}

/**
 * Computes the last N weeks (default 6) of nowcasting using live Bayesian posterior completeness
 * and observed-trend damping for d=0 (preventing artificial spikes on declining curves).
 */
export function computeAdaptiveNowcastSeries(
  timeSeries: EpidemiologicalWeekData[],
  posterior: CompletenessPosterior = DEFAULT_POSTERIOR_COMPLETENESS,
  bayesianRows: BayesianCsvRow[] = [],
  windowWeeks = 6
): NowcastPoint[] {
  const tail = timeSeries.slice(-windowWeeks);
  const total = tail.length;
  const bayesianByWeek = new Map(bayesianRows.map((r) => [r.semana, r]));
  const rows: NowcastPoint[] = [];

  for (let idx = 0; idx < total; idx++) {
    const d = tail[idx];
    const lag = total - 1 - idx; // e.g. 5, 4, 3, 2, 1, 0
    const factor =
      lag >= 5
        ? (posterior.d5 ?? 1.0)
        : lag === 4
        ? (posterior.d4 ?? 0.99)
        : lag === 3
        ? posterior.d3
        : lag === 2
        ? posterior.d2
        : lag === 1
        ? posterior.d1
        : posterior.d0;
    const observados = d.casosConfirmados ?? d.casosNovos;
    const bayes = bayesianByWeek.get(d.semana);

    // Use direct Bayesian CSV estimate when it matches current observed count (or within small delta)
    if (bayes && bayes.nowcast_mediana > 0 && Math.abs(bayes.confirmados_observados - observados) <= 5) {
      const nowcastMediana = Math.max(observados, Math.round(bayes.nowcast_mediana));
      const nowcastQ10 =
        typeof bayes.nowcast_q10 === 'number' && !Number.isNaN(bayes.nowcast_q10)
          ? Math.max(observados, Math.round(bayes.nowcast_q10))
          : nowcastMediana;
      const nowcastQ90 =
        typeof bayes.nowcast_q90 === 'number' && !Number.isNaN(bayes.nowcast_q90)
          ? Math.max(nowcastMediana, Math.round(bayes.nowcast_q90))
          : nowcastMediana;
      rows.push({
        semana: d.semana,
        intervaloDatas: formatWeekToCommonDate(d.semana, 'intervalo_completo'),
        lagLabel: `d=${lag}`,
        completitudPct: Math.round(bayes.completitud_estimada_media * 1000) / 10,
        observados,
        pendentesEstimados: Math.max(0, nowcastMediana - observados),
        nowcastMediana,
        nowcastQ10,
        nowcastQ90,
        nowcastError: [Math.max(0, nowcastMediana - nowcastQ10), Math.max(0, nowcastQ90 - nowcastMediana)],
        status: d.statusConsolidacao === 'preliminar_em_curso' ? 'Em curso' : 'Fechado',
        fonteModelo: 'Bayesiano (vintages)'
      });
      continue;
    }

    let nowcastMediana: number;
    if (lag === 0) {
      // Anchor d=0 directly to the recent nowcasted trajectory (prevRow1 / prevRow2)
      // without blending lagging 3-week moving averages that pull d=0 upward on declining curves.
      const prevRow1 = rows.length >= 1 ? rows[rows.length - 1] : null;
      const prevRow2 = rows.length >= 2 ? rows[rows.length - 2] : null;
      const prevRow3 = rows.length >= 3 ? rows[rows.length - 3] : null;
      const nc1 = prevRow1 ? prevRow1.nowcastMediana : (d.mediaMovel7d || observados);
      const nc2 = prevRow2 ? prevRow2.nowcastMediana : nc1;
      const nc3 = prevRow3 ? prevRow3.nowcastMediana : nc2;
      const step1 = nc2 > 0 ? nc1 / nc2 : 0.85;
      const step2 = nc3 > 0 ? nc2 / nc3 : step1;
      const trendRatio = Math.min(1.02, Math.max(0.45, Math.min(step1, (step1 + step2) / 2)));
      nowcastMediana = Math.max(observados, Math.round(nc1 * trendRatio));
    } else {
      const safeFactor = Math.min(1.0, Math.max(0.05, factor));
      nowcastMediana = Math.round(observados / safeFactor);
    }

    const spreadPct = lag >= 5 ? 0 : lag === 4 ? 0.015 : lag === 3 ? 0.03 : lag === 2 ? 0.06 : lag === 1 ? 0.14 : 0.45;
    const nowcastQ10 = Math.max(observados, Math.round(nowcastMediana * (1 - spreadPct)));
    const nowcastQ90 = Math.max(nowcastMediana, Math.round(nowcastMediana * (1 + spreadPct)));

    rows.push({
      semana: d.semana,
      intervaloDatas: formatWeekToCommonDate(d.semana, 'intervalo_completo'),
      lagLabel: `d=${lag}`,
      completitudPct: Math.round(factor * 1000) / 10,
      observados,
      pendentesEstimados: Math.max(0, nowcastMediana - observados),
      nowcastMediana,
      nowcastQ10,
      nowcastQ90,
      nowcastError: [Math.max(0, nowcastMediana - nowcastQ10), Math.max(0, nowcastQ90 - nowcastMediana)],
      status: d.statusConsolidacao === 'preliminar_em_curso' ? 'Em curso' : 'Fechado',
      fonteModelo: 'Adaptativo (SINAN + Posterior)'
    });
  }

  return rows;
}

export interface TriangleObservation {
  semana: string;
  delayDays: number;
  casos: number;
}

export interface ReportingDelayCurveResult {
  weeks: string[];
  data: Array<Record<string, number | string>>;
}

/**
 * Parses national_reporting_triangle.csv for recent weeks (delay_days >= 0).
 */
export function parseNationalReportingTriangleCsv(csvText: string): TriangleObservation[] {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim());
  const semIdx = headers.indexOf('semana');
  const casosIdx = headers.indexOf('casos_conf_mas_prov');
  const delayIdx = headers.indexOf('delay_days');
  if (semIdx < 0 || casosIdx < 0 || delayIdx < 0) return [];

  const out: TriangleObservation[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',');
    if (cols.length < headers.length) continue;
    const semana = cols[semIdx].trim();
    const delayDays = Number(cols[delayIdx]);
    const casos = Number(cols[casosIdx]);
    if (!semana || Number.isNaN(delayDays) || Number.isNaN(casos) || delayDays < 0) continue;
    out.push({ semana, delayDays, casos });
  }
  return out;
}

/**
 * Pivots triangle observations into Recharts-ready rows indexed by delayDays.
 * Shows the last `maxWeeks` cohorts (default 6) and stops extending a curve
 * from the 4th consecutive identical value onward (`maxEqualPoints = 3`).
 */
export function buildReportingDelaySeries(
  observations: TriangleObservation[],
  maxWeeks = 6,
  maxEqualPoints = 3
): ReportingDelayCurveResult {
  if (observations.length === 0) return { weeks: [], data: [] };

  const uniqueWeeks = Array.from(new Set(observations.map((o) => o.semana))).sort();
  const countsByWeek = new Map<string, number>();
  for (const o of observations) {
    countsByWeek.set(o.semana, (countsByWeek.get(o.semana) ?? 0) + 1);
  }
  const multiPointWeeks = uniqueWeeks.filter((w) => (countsByWeek.get(w) ?? 0) >= 2);
  const selectedWeeks = (multiPointWeeks.length > 0 ? multiPointWeeks : uniqueWeeks).slice(-maxWeeks);

  const byDelay = new Map<number, Record<string, number | string>>();
  for (const wk of selectedWeeks) {
    const wkObs = observations
      .filter((o) => o.semana === wk)
      .sort((a, b) => a.delayDays - b.delayDays);

    let lastVal: number | null = null;
    let streak = 0;
    for (const o of wkObs) {
      if (lastVal !== null && o.casos === lastVal) {
        streak += 1;
        if (streak > maxEqualPoints) {
          break;
        }
      } else {
        lastVal = o.casos;
        streak = 1;
      }

      let row = byDelay.get(o.delayDays);
      if (!row) {
        row = { delayDays: o.delayDays };
        byDelay.set(o.delayDays, row);
      }
      row[wk] = o.casos;
    }
  }

  const data = Array.from(byDelay.values()).sort((a, b) => Number(a.delayDays) - Number(b.delayDays));
  return { weeks: selectedWeeks, data };
}

/**
 * Generates 7-day interval X-axis ticks (0, 7, 14, ...) covering the reporting delay curve.
 */
export function buildDelayAxisTicks(
  data: Array<Record<string, number | string>>,
  minMaxDays = 28
): number[] {
  const maxD = data.reduce((mx, row) => Math.max(mx, Number(row.delayDays) || 0), minMaxDays);
  const ticks: number[] = [];
  for (let d = 0; d <= Math.ceil(maxD / 7) * 7; d += 7) {
    ticks.push(d);
  }
  return ticks;
}
