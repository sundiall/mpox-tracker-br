import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  epidemicTimeSeries,
  getEpidemicCurve,
  getWeeklyByYear,
  getApplicableMilestones,
  epidemicMilestones,
  hasStateAnnouncedDoses,
  nationalAcquiredDosesSteps,
  ufAnnouncedDosesSteps,
  ufWeeklySuspeitos,
  ufWeeklyObitos,
  getStatePeriodDeaths
} from '../src/data/time_series.ts';
import { nationalSummary, statesData } from '../src/data/epidemiology.ts';
import { vaccineMilestones } from '../src/data/vaccines.ts';
import {
  computeEffectiveStockTimeline,
  vaccinePatentTimelineEvents,
  brazilStrategicPaths,
  mgVaccineDevelopment
} from '../src/data/vaccines_patent_timeline.ts';
import { mpoxClades, faqList } from '../src/data/clinical_guide.ts';
import {
  buildReportingDelaySeries,
  computeAdaptiveNowcastSeries,
  parseBayesianNowcastCsv,
  parseNationalReportingTriangleCsv
} from '../src/utils/nowcasting.ts';
import { buildAppUrl, parseAppUrlState } from '../src/utils/url_state.ts';
import { getDemographicBreakdown } from '../src/data/epidemiology_breakdown.ts';
import {
  formatDateBrasilia,
  getEpidemiologicalWeekDateRange,
  formatWeekToCommonDate
} from '../src/utils/date_converters.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('getEpidemicCurve and getWeeklyByYear compute confirmed, cumulative, 3-week MA, and range filters on synthetic data', () => {
  const synthSeries = [
    { semana: '2026-SE01', ano: 2026, semanaNum: 1, casosNovos: 10, casosConfirmados: 8, casosProvaveis: 2, casosAcumulados: 10, obitosNovos: 0, obitosAcumulados: 0, dosesNovas: 0, dosesAcumuladas: 0, mediaMovel7d: 10, tendencia3s: 9, tendencia5s: 9 },
    { semana: '2026-SE02', ano: 2026, semanaNum: 2, casosNovos: 20, casosConfirmados: 15, casosProvaveis: 5, casosAcumulados: 30, obitosNovos: 1, obitosAcumulados: 1, dosesNovas: 0, dosesAcumuladas: 0, mediaMovel7d: 15, tendencia3s: 14, tendencia5s: 14 },
    { semana: '2026-SE03', ano: 2026, semanaNum: 3, casosNovos: 30, casosConfirmados: 27, casosProvaveis: 3, casosAcumulados: 60, obitosNovos: 0, obitosAcumulados: 1, dosesNovas: 0, dosesAcumuladas: 0, mediaMovel7d: 20, tendencia3s: 19, tendencia5s: 18 },
    { semana: '2026-SE04', ano: 2026, semanaNum: 4, casosNovos: 40, casosConfirmados: 36, casosProvaveis: 4, casosAcumulados: 100, obitosNovos: 0, obitosAcumulados: 1, dosesNovas: 0, dosesAcumuladas: 0, mediaMovel7d: 30, tendencia3s: 28, tendencia5s: 27 }
  ];
  const synthUfCases = { SYNTH: { '2026-SE01': 3, '2026-SE02': 6, '2026-SE03': 9, '2026-SE04': 12 } };
  const synthUfProv = { SYNTH: { '2026-SE01': 1, '2026-SE02': 2, '2026-SE03': 0, '2026-SE04': 3 } };

  const ufCurve = getEpidemicCurve('SYNTH', '2026-SE02', '2026-SE04', synthSeries, synthUfCases, synthUfProv);
  assert.deepEqual(ufCurve.map((d) => d.semana), ['2026-SE02', '2026-SE03', '2026-SE04']);
  assert.deepEqual(ufCurve.map((d) => d.casosConfirmados), [4, 9, 9]);
  assert.deepEqual(ufCurve.map((d) => d.casosAcumulados), [9, 18, 30]);
  assert.deepEqual(ufCurve.map((d) => d.mediaMovel7d), [5, 6, 9]);

  // Proportional fallback when UF has no weekly series uses state ratio
  const fallbackCurve = getEpidemicCurve('UNKNOWN_UF', undefined, undefined, synthSeries, synthUfCases, synthUfProv);
  assert.equal(fallbackCurve.length, synthSeries.length);

  const weekly = getWeeklyByYear('SYNTH', 1, 2, synthUfCases);
  assert.deepEqual(weekly.map((w) => w.semana), [1, 2]);
  assert.equal(weekly[0][2026], 3);
  assert.equal(weekly[1][2026], 6);

  // Per-UF period deaths sum dynamically across any UF and arbitrary week window
  const synthObitos = {
    UF_A: { '2022-SE30': 2, '2026-SE36': 1, '2026-SE47': 1 },
    UF_B: { '2026-SE47': 1 }
  };
  assert.equal(getStatePeriodDeaths('UF_A', '2026-SE01', '2026-SE47', synthObitos), 2);
  assert.equal(getStatePeriodDeaths('UF_A', '2022-SE01', '2026-SE47', synthObitos), 4);
  assert.equal(getStatePeriodDeaths('UF_B', '2026-SE01', '2026-SE47', synthObitos), 1);
  assert.equal(getStatePeriodDeaths('UF_C', '2026-SE01', '2026-SE47', synthObitos), 0);
});

test('stepped vaccine dose maps apply additions and stock losses accurately with non-negative clamping', () => {
  assert.equal(typeof ufWeeklySuspeitos, 'object');

  const natCurve = getEpidemicCurve(null);
  let expectedNat = 0;
  let sawStepDown = false;
  let prevVal = 0;
  for (const pt of natCurve) {
    if (nationalAcquiredDosesSteps[pt.semana] !== undefined) {
      expectedNat = Math.max(0, expectedNat + nationalAcquiredDosesSteps[pt.semana]);
    }
    if (pt.dosesAdquiridasAcumuladas < prevVal) {
      sawStepDown = true;
    }
    prevVal = pt.dosesAdquiridasAcumuladas ?? 0;
    assert.equal(pt.dosesAdquiridasAcumuladas, expectedNat);
    assert.ok(pt.dosesAdquiridasAcumuladas >= 0);
  }
  assert.equal(sawStepDown, true, 'National stepped vaccine curve must reflect stock loss adjustment');
  assert.equal(hasStateAnnouncedDoses(null), true);

  for (const [uf, steps] of Object.entries(ufAnnouncedDosesSteps)) {
    assert.equal(hasStateAnnouncedDoses(uf), true);
    const ufCurve = getEpidemicCurve(uf);
    let expectedUf = 0;
    for (const pt of ufCurve) {
      if (steps[pt.semana] !== undefined) {
        expectedUf = Math.max(0, expectedUf + steps[pt.semana]);
      }
      assert.equal(pt.dosesAdquiridasAcumuladas, expectedUf);
    }
  }

  const unannouncedUf = statesData.find((s) => !(s.uf in ufAnnouncedDosesSteps))?.uf;
  if (unannouncedUf) {
    assert.equal(hasStateAnnouncedDoses(unannouncedUf), false);
    const curve = getEpidemicCurve(unannouncedUf);
    assert.equal(curve[curve.length - 1].dosesAdquiridasAcumuladas, undefined);
  }
});

test('getDemographicBreakdown enforces descending routes, coherent distributions, contiguous PVHIV, and death allocation across all regimes', () => {
  const bd = getDemographicBreakdown(null);
  for (let i = 1; i < bd.transmissionRoutes.length; i++) {
    assert.ok(
      bd.transmissionRoutes[i - 1].porcentagem >= bd.transmissionRoutes[i].porcentagem,
      'transmissionRoutes must be sorted descending'
    );
  }

  const sexualPctSum = bd.sexualBehaviorDistribution.reduce((acc, d) => acc + d.porcentagem, 0);
  assert.ok(Math.abs(sexualPctSum - 100) <= 0.5, 'sexualBehaviorDistribution must sum to ~100%');
  assert.ok(
    bd.sexualBehaviorDistribution.some((d) => d.categoria.startsWith('HSH')) &&
    bd.sexualBehaviorDistribution.some((d) => d.categoria.startsWith('Heterossexual')),
    'sexualBehaviorDistribution must keep HSH and Heterossexual distinct'
  );

  // All PVHIV categories must be grouped contiguously at the top of hospitalizationByImmuneProfile
  const pvhivIndices = bd.hospitalizationByImmuneProfile
    .map((d, idx) => (d.categoria.startsWith('PVHIV') ? idx : -1))
    .filter((idx) => idx !== -1);
  assert.ok(pvhivIndices.length > 0);
  assert.deepEqual(pvhivIndices, pvhivIndices.map((_, i) => i));

  // Verify death allocation algorithm across boundary regimes (0, <18 proportional, 18 baseline, >18 post-cutoff)
  for (const count of [0, 1, 5, 17, 18, 19, 30]) {
    const out = getDemographicBreakdown(null, count);
    const sum = out.deathsByImmuneProfile.reduce((acc, d) => acc + d.totalCasos, 0);
    assert.equal(sum, count, `deathsByImmuneProfile must dynamically sum to ${count}`);
    const immunocomp = out.deathsByImmuneProfile.find((d) => d.categoria.includes('Imunocompetentes'));
    assert.equal(immunocomp?.totalCasos, 0);
    const postCutoff = out.deathsByImmuneProfile.find((d) => d.categoria.includes('Pós-corte'));
    if (count > 18) {
      assert.equal(postCutoff?.totalCasos, count - 18);
    } else {
      assert.equal(postCutoff, undefined);
    }
  }
});

test('date_converters preserve America/Sao_Paulo civil dates, fallback safely, and align week ranges Sunday-Saturday', () => {
  assert.equal(formatDateBrasilia('2026-12-10', 'numeric'), '10/12/2026');
  assert.equal(formatDateBrasilia('2026-12-10T22:44:00Z', 'numeric'), '10/12/2026');
  assert.equal(formatDateBrasilia('2026-12-11T01:30:00Z', 'numeric'), '10/12/2026');
  assert.equal(formatDateBrasilia('', 'numeric'), '');
  assert.equal(formatDateBrasilia('2026-99-99', 'numeric'), '99/99/2026');
  assert.equal(formatDateBrasilia('unparseable', 'numeric'), 'unparseable');

  const alertsJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'public/data/alerts.json'), 'utf-8'));
  assert.ok(Array.isArray(alertsJson) && alertsJson.length > 0);
  for (const alert of alertsJson) {
    assert.match(alert.dataPublicacao, /^\d{4}-\d{2}-\d{2}$/, `Invalid dataPublicacao on ${alert.id}`);
    assert.match(formatDateBrasilia(alert.dataPublicacao, 'numeric'), /^\d{2}\/\d{2}\/\d{4}$/);
  }

  const weekRange = getEpidemiologicalWeekDateRange(2026, 10);
  assert.equal(weekRange.startDate.getDay(), 0);
  assert.equal(weekRange.endDate.getDay(), 6);
  assert.equal(formatWeekToCommonDate('invalid-key'), 'invalid-key');
  assert.ok(formatWeekToCommonDate('2026-SE10', 'intervalo_completo').includes('SE 10/2026'));
});

test('milestones policy and UF filtering enforce specific source URLs without generic homepages', () => {
  const genericPages = new Set([
    'https://www.gov.br/saude',
    'https://www.gov.br/saude/',
    'https://www.gov.br/saude/pt-br',
    'https://www.gov.br/saude/pt-br/',
    'https://www.gov.br/anvisa/pt-br',
    'https://www.gov.br/anvisa/pt-br/',
    'https://prefeitura.rio/saude',
    'https://prefeitura.rio/saude/'
  ]);
  for (const m of vaccineMilestones) {
    if (m.tipo === 'estudo') {
      assert.ok(m.urlFonte && m.urlFonte.startsWith('https://'), `Study ${m.id} must cite a specific URL`);
    }
    if (m.urlFonte) {
      assert.equal(genericPages.has(m.urlFonte), false, `Generic homepage not allowed: ${m.urlFonte}`);
      assert.equal(m.urlFonte.includes('painel-mpox'), false, `Generic painel-mpox URL not allowed on ${m.id}`);
    }
  }

  assert.equal(getApplicableMilestones(null).length, epidemicMilestones.length);
  for (const st of statesData) {
    const scoped = getApplicableMilestones(st.uf);
    assert.ok(
      scoped.every((m) => m.estadosAplicaveis.includes('todos') || m.estadosAplicaveis.includes(st.uf)),
      `Invalid milestone scope for ${st.uf}`
    );
  }
});

test('generalized invariant: getDemographicBreakdown is consistent across all UFs and national summary', () => {
  const targets = [null, ...statesData.map((s) => s.uf)];
  for (const uf of targets) {
    const bd = getDemographicBreakdown(uf);
    const sexSum = bd.sexDistribution.reduce((acc, d) => acc + d.totalCasos, 0);
    assert.ok(Math.abs(sexSum - bd.totalBaseCasos) <= 1, `sexDistribution sum mismatch for ${uf ?? 'BR'}`);

    const expectedDeaths = uf ? (statesData.find((s) => s.uf === uf)?.obitos ?? 0) : nationalSummary.totalObitos;
    const deathsSum = bd.deathsByImmuneProfile.reduce((acc, d) => acc + d.totalCasos, 0);
    assert.equal(deathsSum, expectedDeaths, `deathsByImmuneProfile sum mismatch for ${uf ?? 'BR'}`);
  }
});

test('generalized invariant: epidemicTimeSeries arithmetic, chronological ordering, and nationalSummary conservation', () => {
  assert.ok(epidemicTimeSeries.length > 0);
  let runningCases = 0;
  let runningDeaths = 0;
  let prevWeek = '';
  for (const pt of epidemicTimeSeries) {
    assert.match(pt.semana, /^\d{4}-SE\d{2}$/);
    assert.ok(pt.semana > prevWeek, `Weeks must be strictly ascending (${prevWeek} -> ${pt.semana})`);
    prevWeek = pt.semana;

    assert.equal((pt.casosConfirmados ?? 0) + (pt.casosProvaveis ?? 0), pt.casosNovos, `Mismatch at ${pt.semana}`);
    runningCases += pt.casosNovos;
    runningDeaths += pt.obitosNovos;
    assert.equal(pt.casosAcumulados, runningCases, `casosAcumulados mismatch at ${pt.semana}`);
    assert.equal(pt.obitosAcumulados, runningDeaths, `obitosAcumulados mismatch at ${pt.semana}`);
  }

  // National summary deaths must conserve the sum of weekly deaths in the time series
  assert.equal(runningDeaths, nationalSummary.totalObitos);

  // Per-UF deaths conservation when weekly UF deaths are populated
  if (Object.keys(ufWeeklyObitos).length > 0) {
    const statesDeathSum = statesData.reduce((acc, st) => acc + st.obitos, 0);
    assert.equal(statesDeathSum, nationalSummary.totalObitos);
    for (const st of statesData) {
      const weeklySum = getStatePeriodDeaths(st.uf, '', '', ufWeeklyObitos);
      assert.equal(weeklySum, st.obitos, `ufWeeklyObitos sum mismatch for ${st.uf}`);
    }
  }

  // Schema & type checks without hardcoding mutable live figures
  assert.ok(
    nationalSummary.totalDosesDistribuidas === null ||
    (typeof nationalSummary.totalDosesDistribuidas === 'number' && nationalSummary.totalDosesDistribuidas >= 0)
  );
  assert.ok(
    nationalSummary.totalDosesAplicadas === null ||
    (typeof nationalSummary.totalDosesAplicadas === 'number' && nationalSummary.totalDosesAplicadas >= 0)
  );

  for (const st of statesData) {
    assert.match(st.uf, /^[A-Z]{2}$/);
    assert.ok(Number.isFinite(st.casosConfirmados) && st.casosConfirmados >= 0);
    assert.ok(Number.isFinite(st.casosAno2026) && st.casosAno2026 >= 0);
    assert.ok(Number.isFinite(st.obitos) && st.obitos >= 0);
    assert.ok(Number.isFinite(st.taxaLetalidade) && st.taxaLetalidade >= 0);
  }
});

test('computeEffectiveStockTimeline subtracts unapplied/lost doses and clamps at zero on synthetic steps', () => {
  const synthSteps = [
    { id: 's1', periodo: 'P1', dataIso: '2023-01-01', deltaBruto: 1000, deltaPerda: 0, marco: 'A', detalhe: 'd1' },
    { id: 's2', periodo: 'P2', dataIso: '2023-06-01', deltaBruto: 500, deltaPerda: 300, marco: 'B', detalhe: 'd2' },
    { id: 's3', periodo: 'P3', dataIso: '2024-01-01', deltaBruto: 0, deltaPerda: 2000, marco: 'C', detalhe: 'd3' }
  ];
  const out = computeEffectiveStockTimeline(synthSteps);
  assert.equal(out.length, 3);
  assert.deepEqual(out.map((p) => p.estoqueBrutoAcumulado), [1000, 1500, 1500]);
  assert.deepEqual(out.map((p) => p.perdasAcumuladas), [0, 300, 2300]);
  assert.deepEqual(out.map((p) => p.estoqueEfetivoLiquido), [1000, 1200, 0]);
});

test('patent timeline and Brazil strategic paths maintain structural invariants', () => {
  assert.ok(vaccinePatentTimelineEvents.length > 0);
  const validCategories = new Set(['patente', 'evergreening', 'estoque_br', 'trials_assimetria', 'caminhos_br']);
  for (const ev of vaccinePatentTimelineEvents) {
    assert.ok(ev.id.length > 0 && ev.titulo.length > 0 && ev.detalhes.length > 0);
    assert.ok(validCategories.has(ev.categoria), `Invalid category: ${ev.categoria}`);
  }
  assert.equal(brazilStrategicPaths.length, 3);
  assert.ok(brazilStrategicPaths.every((p) => p.destinatarios.length > 0 && p.mecanismoLegal.length > 0));

  const ids = new Set(vaccinePatentTimelineEvents.map((e) => e.id));
  assert.ok(ids.has('pat-2022-10-ufmg'), 'Missing MG vaccine development start node');
  assert.ok(ids.has('pat-2027-2030-ufmg'), 'Missing MG vaccine expected completion node');
  assert.ok(!ids.has('pat-2022-2023-br') && !ids.has('pat-2026-12-tope'), 'Brazil epidemic/stock events must not be in patent timeline');
  assert.ok(mgVaccineDevelopment.detalhesTecnicos.length >= 3 && mgVaccineDevelopment.limitantes.length >= 3);
  assert.ok(mgVaccineDevelopment.inicioDesenvolvimento.length > 0 && mgVaccineDevelopment.conclusaoEsperada.length > 0);
});

test('propagation_routes.json maintains 27-UF, route, wave, and weekly conservation invariants', () => {
  const raw = JSON.parse(fs.readFileSync(path.join(rootDir, 'public', 'data', 'propagation_routes.json'), 'utf8'));
  assert.equal(raw.ufs.length, 27);
  const ufSet = new Set(raw.ufs.map((u) => u.uf));
  for (const u of raw.ufs) {
    assert.ok(u.lat >= -34 && u.lat <= 6, `Invalid lat for ${u.uf}`);
    assert.ok(u.lon >= -75 && u.lon <= -32, `Invalid lon for ${u.uf}`);
  }
  assert.ok(raw.routes.length > 0);
  for (const r of raw.routes) {
    assert.ok(ufSet.has(r.src) && ufSet.has(r.dst) && r.src !== r.dst);
    assert.ok(r.lag >= 1 && r.qValue < 0.05);
  }
  assert.ok(raw.waves.length >= 3);
  for (const w of raw.waves) {
    assert.ok(w.start <= w.end, `Wave ${w.id} start > end`);
  }
  assert.ok(raw.weekly.length > 0);
  for (const frame of raw.weekly) {
    const sumByUf = Object.values(frame.byUf).reduce((acc, v) => acc + v, 0);
    assert.equal(frame.total, sumByUf, `Conservation mismatch in ${frame.semana}`);
  }

  const shapes = JSON.parse(fs.readFileSync(path.join(rootDir, 'public', 'data', 'brazil_uf_shapes.json'), 'utf8'));
  assert.equal(Object.keys(shapes.ufs).length, 27);
  for (const uf of ufSet) {
    const s = shapes.ufs[uf];
    assert.ok(s && typeof s.d === 'string' && s.d.startsWith('M') && Number.isFinite(s.cx) && Number.isFinite(s.cy), `Invalid SVG shape for ${uf}`);
  }
});

test('clinical guide includes Clado I (Ia/Ib) and Clado II (IIa/IIb) metadata and FAQ', () => {
  assert.equal(mpoxClades.length, 2);
  const subCodes = new Set(mpoxClades.flatMap((c) => c.sublinajes.map((s) => s.codigo)));
  assert.ok(subCodes.has('Clado Ia') && subCodes.has('Clado Ib'));
  assert.ok(subCodes.has('Clado IIa') && subCodes.has('Clado IIb'));
  assert.ok(faqList.some((f) => f.id === 'faq-clados'));
});

test('adaptive nowcasting covers 6 weeks, prevents upward d=0 explosion on declining curves, and parses reporting triangle', () => {
  const decliningSynthetic = [
    { semana: '2026-SE45', ano: 2026, semanaNum: 45, casosNovos: 340, casosConfirmados: 340, casosAcumulados: 500, mediaMovel7d: 320, statusConsolidacao: 'consolidado' },
    { semana: '2026-SE46', ano: 2026, semanaNum: 46, casosNovos: 440, casosConfirmados: 440, casosAcumulados: 940, mediaMovel7d: 360, statusConsolidacao: 'consolidado' },
    { semana: '2026-SE47', ano: 2026, semanaNum: 47, casosNovos: 500, casosConfirmados: 500, casosAcumulados: 1440, mediaMovel7d: 400, statusConsolidacao: 'consolidado' },
    { semana: '2026-SE48', ano: 2026, semanaNum: 48, casosNovos: 350, casosConfirmados: 350, casosAcumulados: 1790, mediaMovel7d: 420, statusConsolidacao: 'consolidado' },
    { semana: '2026-SE49', ano: 2026, semanaNum: 49, casosNovos: 280, casosConfirmados: 280, casosAcumulados: 2070, mediaMovel7d: 376, statusConsolidacao: 'consolidado' },
    { semana: '2026-SE50', ano: 2026, semanaNum: 50, casosNovos: 15, casosConfirmados: 15, casosAcumulados: 2085, mediaMovel7d: 215, statusConsolidacao: 'preliminar_em_curso' }
  ];
  const out = computeAdaptiveNowcastSeries(decliningSynthetic, { d0: 0.02, d1: 0.634, d2: 0.895, d3: 1.0 });
  assert.equal(out.length, 6);
  assert.equal(out[0].lagLabel, 'd=5');
  assert.equal(out[0].pendentesEstimados, 0);
  assert.equal(out[2].lagLabel, 'd=3');
  const se49 = out[4];
  const se50 = out[5];
  assert.ok(se50.nowcastMediana < se49.nowcastMediana, `Expected declining d=0 (${se50.nowcastMediana}) < d=1 (${se49.nowcastMediana})`);

  const csv = [
    'uf,semana,delay_weeks_d,status_consolidacao,confirmados_observados,completitud_estimada_media,nowcast_mediana,nowcast_q10,nowcast_q90',
    'BR_NACIONAL,2026-SE50,0,preliminar_em_curso,14,0.021,247,128,424'
  ].join('\n');
  const parsed = parseBayesianNowcastCsv(csv);
  assert.equal(parsed.length, 1);
  const withBayes = computeAdaptiveNowcastSeries(decliningSynthetic, { d0: 0.02, d1: 0.634, d2: 0.895, d3: 1.0 }, parsed);
  assert.equal(withBayes[5].nowcastMediana, 247);
  assert.equal(withBayes[5].nowcastQ10, 128);
  assert.equal(withBayes[5].nowcastQ90, 424);
  assert.deepEqual(withBayes[5].nowcastError, [119, 177]);
  assert.equal(withBayes[5].fonteModelo, 'Bayesiano (vintages)');

  const triCsv = [
    'semana,ano,semana_num,week_start,casos_conf_mas_prov,delay_days,delay_weeks',
    '2026-SE47,2026,47,2026-11-22,57,4,0',
    '2026-SE47,2026,47,2026-11-22,494,19,2',
    '2026-SE47,2026,47,2026-11-22,494,20,2',
    '2026-SE47,2026,47,2026-11-22,494,21,3',
    '2026-SE47,2026,47,2026-11-22,494,22,3',
    '2026-SE48,2026,48,2026-11-29,0,-3,0',
    '2026-SE48,2026,48,2026-11-29,70,4,0',
    '2026-SE48,2026,48,2026-11-29,353,16,2'
  ].join('\n');
  const triObs = parseNationalReportingTriangleCsv(triCsv);
  assert.equal(triObs.length, 7);
  const delaySeries = buildReportingDelaySeries(triObs, 6, 3);
  assert.deepEqual(delaySeries.weeks, ['2026-SE47', '2026-SE48']);
  assert.equal(delaySeries.data[0].delayDays, 4);
  assert.equal(delaySeries.data[0]['2026-SE47'], 57);
  assert.equal(delaySeries.data[0]['2026-SE48'], 70);
  // 4th consecutive equal value (494 at delayDays=22) is truncated
  assert.equal(delaySeries.data.some((r) => r.delayDays === 21 && r['2026-SE47'] === 494), true);
  assert.equal(delaySeries.data.some((r) => r.delayDays === 22), false);
});

test('URL deep-linking parses and builds tab, UF, and section anchors safely', () => {
  const parsed = parseAppUrlState('?tab=patentes&uf=mg', '#vacina-mg');
  assert.deepEqual(parsed, { tab: 'patentes', uf: 'MG', section: 'vacina-mg' });

  const invalid = parseAppUrlState('?tab=unknown&uf=123', '');
  assert.deepEqual(invalid, { tab: 'painel', uf: null, section: null });

  assert.equal(buildAppUrl('/', 'painel', null, null), '/');
  assert.equal(buildAppUrl('/', 'nowcasting', null, null), '/?tab=nowcasting');
  assert.equal(buildAppUrl('/', 'guia', 'RJ', 'clados'), '/?tab=guia&uf=RJ#clados');
});

test('local nowcasting fallback files exist and parse into non-empty delay and bayesian series', () => {
  const statusRaw = JSON.parse(fs.readFileSync(path.join(rootDir, 'public', 'data', 'nowcasting_status.json'), 'utf8'));
  assert.ok(statusRaw.estimated_cumulative_completeness_by_lag_week);

  const bayesianCsv = fs.readFileSync(path.join(rootDir, 'public', 'data', 'bayesian_nowcast_latest.csv'), 'utf8');
  const bayesianRows = parseBayesianNowcastCsv(bayesianCsv);
  assert.ok(bayesianRows.length > 0);

  const triCsv = fs.readFileSync(path.join(rootDir, 'public', 'data', 'national_reporting_triangle.csv'), 'utf8');
  const triObs = parseNationalReportingTriangleCsv(triCsv);
  assert.ok(triObs.length > 0);
  const series = buildReportingDelaySeries(triObs, 6, 3);
  assert.ok(series.weeks.length > 0 && series.weeks.length <= 6);
  assert.ok(series.data.length > 0);
});
