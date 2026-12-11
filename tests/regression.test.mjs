import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  epidemicTimeSeries,
  getEpidemicCurve,
  hasStateAnnouncedDoses,
  nationalAcquiredDosesSteps,
  ufAnnouncedDosesSteps,
  ufWeeklySuspeitos
} from '../src/data/time_series.ts';
import { nationalSummary, statesData } from '../src/data/epidemiology.ts';
import { vaccineMilestones } from '../src/data/vaccines.ts';
import { getDemographicBreakdown } from '../src/data/epidemiology_breakdown.ts';
import { formatDateBrasilia } from '../src/utils/date_converters.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('epidemiology nationalSummary does not hardcode unverified applied/distributed doses', () => {
  assert.equal(nationalSummary.totalDosesDistribuidas, null);
  assert.equal(nationalSummary.totalDosesAplicadas, null);
});

test('time_series exports ufWeeklySuspeitos and stepped acquired/announced doses', () => {
  assert.equal(typeof ufWeeklySuspeitos, 'object');
  const totalNational = Object.values(nationalAcquiredDosesSteps).reduce((a, b) => a + b, 0);
  assert.equal(totalNational, 85800);

  const natCurve = getEpidemicCurve(null);
  assert.equal(natCurve[natCurve.length - 1].dosesAdquiridasAcumuladas, 85800);

  assert.equal(hasStateAnnouncedDoses('RJ'), true);
  assert.equal(hasStateAnnouncedDoses('SP'), true);
  assert.equal(hasStateAnnouncedDoses('DF'), true);
  assert.equal(hasStateAnnouncedDoses('MG'), false);

  const rjCurve = getEpidemicCurve('RJ');
  assert.equal(rjCurve[rjCurve.length - 1].dosesAdquiridasAcumuladas, 3000);
  assert.equal(Object.keys(ufAnnouncedDosesSteps).length, 3);

  const mgCurve = getEpidemicCurve('MG');
  assert.equal(mgCurve[mgCurve.length - 1].dosesAdquiridasAcumuladas, undefined);
});

test('VaccinesMilestonesView has no hardcoded 17/11/2026 banner or synthetic progress chart', () => {
  const src = fs.readFileSync(path.join(rootDir, 'src/components/VaccinesMilestonesView.tsx'), 'utf-8');
  assert.equal(src.includes('LIBERAÇÃO RECENTE (17/11/2026)'), false);
  assert.equal(src.includes('vaccineProgressTimeData'), false);
  assert.equal(src.includes('Evolução Temporal: Doses Distribuídas vs. Doses Aplicadas'), false);
});

test('KPICard enforces 3-line subtext spacing and single-line pills', () => {
  const src = fs.readFileSync(path.join(rootDir, 'src/components/KPICard.tsx'), 'utf-8');
  assert.equal(src.includes('min-h-[3.375rem]'), true);
  assert.equal(src.includes('whitespace-nowrap'), true);
});

test('epidemiology_breakdown has sorted transmission routes, 18/18 deaths in immunosuppressed, and contiguous PVHIV', () => {
  const bd = getDemographicBreakdown(null);
  for (let i = 1; i < bd.transmissionRoutes.length; i++) {
    assert.ok(
      bd.transmissionRoutes[i - 1].porcentagem >= bd.transmissionRoutes[i].porcentagem,
      'transmissionRoutes must be sorted descending'
    );
  }
  const totalDeaths = bd.deathsByImmuneProfile.reduce((acc, d) => acc + d.totalCasos, 0);
  assert.equal(totalDeaths, nationalSummary.totalObitos);
  const immunocompDeaths = bd.deathsByImmuneProfile.find((d) => d.categoria.includes('Imunocompetentes'));
  assert.equal(immunocompDeaths?.totalCasos, 0);
  const bd2026 = getDemographicBreakdown(null, 2);
  assert.equal(bd2026.deathsByImmuneProfile.reduce((acc, d) => acc + d.totalCasos, 0), 2);
  const bdFuture = getDemographicBreakdown(null, 21);
  assert.equal(bdFuture.deathsByImmuneProfile.reduce((acc, d) => acc + d.totalCasos, 0), 21);

  // All PVHIV categories must be contiguous in hospitalizationByImmuneProfile
  const pvhivIndices = bd.hospitalizationByImmuneProfile
    .map((d, idx) => (d.categoria.startsWith('PVHIV') ? idx : -1))
    .filter((idx) => idx !== -1);
  assert.deepEqual(pvhivIndices, [0, 1, 2]);
});

test('NowcastingFindingsView removes internal refs and stabilizes d=0 nowcast', () => {
  const src = fs.readFileSync(path.join(rootDir, 'src/components/NowcastingFindingsView.tsx'), 'utf-8');
  assert.equal(src.includes('Notebook 04'), false);
  assert.equal(src.includes('nowcasting-vintages'), false);
  assert.equal(src.includes('forecast-ledger'), false);
  assert.equal(src.includes('lag === 0'), true);
});

test('formatDateBrasilia enforces America/Sao_Paulo (UTC-3) without off-by-one day shift', () => {
  assert.equal(formatDateBrasilia('2026-12-10', 'numeric'), '10/12/2026');
  // 2026-12-10T22:44:00Z is 19:44 in Brasília (still 10/12/2026)
  assert.equal(formatDateBrasilia('2026-12-10T22:44:00Z', 'numeric'), '10/12/2026');
  // 2026-12-11T01:30:00Z is 22:30 on 10/12/2026 in Brasília
  assert.equal(formatDateBrasilia('2026-12-11T01:30:00Z', 'numeric'), '10/12/2026');

  const alertsJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'public/data/alerts.json'), 'utf-8'));
  const dec10Misdated = alertsJson.filter(
    (a) =>
      (a.id === 'alert-br-recebimento-25mil-doses-2026-12-11' || a.id === 'alert-brasil-25mil-doses-2026-12-11') &&
      a.dataPublicacao !== '2026-12-10'
  );
  assert.equal(dec10Misdated.length, 0);
});

test('EpidemicCurveChart has no legacy 3s/5s trend footer annotations', () => {
  const src = fs.readFileSync(path.join(rootDir, 'src/components/EpidemicCurveChart.tsx'), 'utf-8');
  assert.equal(src.includes('regressão de mínimos quadrados'), false);
  assert.equal(src.includes('Suavização ampliada para absorver atrasos'), false);
});

test('DashboardView uses 3-week closed window for Suspeitos and epidemiology has 20 totalObitos', () => {
  const src = fs.readFileSync(path.join(rootDir, 'src/components/DashboardView.tsx'), 'utf-8');
  assert.equal(src.includes('Suspeitos em Investigação (3 Sem.)'), true);
  assert.equal(src.includes('Suspeitos em Investigação (2 Sem.)'), false);
  assert.equal(src.includes('slice(-3)'), true);
  assert.equal(nationalSummary.totalObitos, 20);
});

test('sexualBehaviorDistribution classifies women with men as Heterossexual (12.7%), separate from HSH (61.4%)', () => {
  const bd = getDemographicBreakdown(null);
  const hshSum = bd.sexualBehaviorDistribution
    .filter((d) => d.categoria.startsWith('HSH'))
    .reduce((acc, d) => acc + d.porcentagem, 0);
  const het = bd.sexualBehaviorDistribution.find((d) => d.categoria.startsWith('Heterossexual'));
  assert.equal(Math.round(hshSum * 10) / 10, 61.4);
  assert.equal(het?.porcentagem, 12.7);
});

test('VaccinesMilestonesView shares nationalAcquiredDosesSteps with main page and renders coverage pie chart', () => {
  const vacSrc = fs.readFileSync(path.join(rootDir, 'src/components/VaccinesMilestonesView.tsx'), 'utf-8');
  const dashSrc = fs.readFileSync(path.join(rootDir, 'src/components/DashboardView.tsx'), 'utf-8');
  assert.equal(vacSrc.includes('nationalAcquiredDosesSteps'), true);
  assert.equal(dashSrc.includes('nationalAcquiredDosesSteps'), true);
  assert.equal(vacSrc.includes('Cálculo de Referência: Necessidade para Grupos de Risco'), true);
});

test('time_series has 2 deaths in 2026 and 20 total deaths, and DashboardView sums confirmados/provaveis directly', () => {
  const deaths2026 = epidemicTimeSeries
    .filter((d) => d.ano === 2026)
    .reduce((acc, d) => acc + d.obitosNovos, 0);
  const deathsTotal = epidemicTimeSeries.reduce((acc, d) => acc + d.obitosNovos, 0);
  assert.equal(deaths2026, 2);
  assert.equal(deathsTotal, 20);

  const dashSrc = fs.readFileSync(path.join(rootDir, 'src/components/DashboardView.tsx'), 'utf-8');
  assert.equal(dashSrc.includes('458 / 15488'), false);
  assert.equal(dashSrc.includes('d.casosConfirmados'), true);
  assert.equal(dashSrc.includes('d.casosProvaveis'), true);
});

test('vaccineMilestones uses specific news URLs (not generic painel-mpox) and VaccinesMilestonesView sorts newest-first with 4-item limit', () => {
  const m9 = vaccineMilestones.find((m) => m.id === 'milestone-9');
  const m8 = vaccineMilestones.find((m) => m.id === 'milestone-8');
  assert.ok(m9?.urlFonte && !m9.urlFonte.includes('painel-mpox'));
  assert.ok(m8?.urlFonte && m8.urlFonte.includes('prefeitura.rio'));

  const vacSrc = fs.readFileSync(path.join(rootDir, 'src/components/VaccinesMilestonesView.tsx'), 'utf-8');
  assert.equal(vacSrc.includes('b.data.localeCompare(a.data)'), true);
  assert.equal(vacSrc.includes('.slice(0, 4)'), true);
  assert.equal(vacSrc.includes('showAllMilestones'), true);
});

test('generalized invariant: getDemographicBreakdown is consistent across all UFs and arbitrary death counts', () => {
  const targets = [null, ...statesData.map((s) => s.uf)];
  for (const uf of targets) {
    const bd = getDemographicBreakdown(uf);
    const sexSum = bd.sexDistribution.reduce((acc, d) => acc + d.totalCasos, 0);
    assert.ok(Math.abs(sexSum - bd.totalBaseCasos) <= 1, `sexDistribution sum mismatch for ${uf ?? 'BR'}`);

    const expectedDeaths = uf ? (statesData.find((s) => s.uf === uf)?.obitos ?? 0) : nationalSummary.totalObitos;
    const deathsSum = bd.deathsByImmuneProfile.reduce((acc, d) => acc + d.totalCasos, 0);
    assert.equal(deathsSum, expectedDeaths, `deathsByImmuneProfile sum mismatch for ${uf ?? 'BR'}`);
  }

  for (const count of [0, 1, 2, 10, 18, 20, 25]) {
    const bd = getDemographicBreakdown(null, count);
    const sum = bd.deathsByImmuneProfile.reduce((acc, d) => acc + d.totalCasos, 0);
    assert.equal(sum, count, `deathsByImmuneProfile must dynamically sum to ${count}`);
  }
});

test('generalized invariant: epidemicTimeSeries arithmetic & DemographicBreakdownChart scaling/tab layout', () => {
  let runningDeaths = 0;
  for (const pt of epidemicTimeSeries) {
    assert.equal((pt.casosConfirmados ?? 0) + (pt.casosProvaveis ?? 0), pt.casosNovos, `Mismatch at ${pt.semana}`);
    runningDeaths += pt.obitosNovos;
    assert.equal(pt.obitosAcumulados, runningDeaths, `obitosAcumulados mismatch at ${pt.semana}`);
  }

  const demoSrc = fs.readFileSync(path.join(rootDir, 'src/components/DemographicBreakdownChart.tsx'), 'utf-8');
  assert.equal(demoSrc.includes('/ 15488'), false);
  assert.equal(demoSrc.includes("useState<'imunidade' | 'sintomas_lesoes' | 'sociodemo'>('imunidade')"), true);
  assert.equal(demoSrc.includes('flex-col gap-1'), true);
  const idxImu = demoSrc.indexOf('Gravidade &amp; Condição Imunológica');
  const idxSin = demoSrc.indexOf('Sintomas &amp; Topografia das Lesões');
  const idxSoc = demoSrc.indexOf('Perfil Sociodemográfico');
  assert.ok(idxImu !== -1 && idxSin !== -1 && idxSoc !== -1 && idxImu < idxSin && idxSin < idxSoc);

  const dashSrc = fs.readFileSync(path.join(rootDir, 'src/components/DashboardView.tsx'), 'utf-8');
  assert.equal(dashSrc.includes("'2026-SE36'") && dashSrc.includes("'2026-SE46'"), true);
});
