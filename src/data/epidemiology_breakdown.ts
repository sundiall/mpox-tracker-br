import { statesData, nationalSummary } from './epidemiology.ts';

export interface DemographicSlice {
  categoria: string;
  totalCasos: number;
  porcentagem: number;
}

export interface SymptomFrequency {
  sintoma: string;
  casosReportados: number;
  prevalenciaPercentual: number;
}

export interface LesionLocation {
  localizacao: string;
  frequenciaPercentual: number;
}

export interface TransmissionRoute {
  via: string;
  porcentagem: number;
  totalCasos: number;
}

export interface StateDemographicBreakdown {
  totalBaseCasos: number;
  nomeTerritorio: string;
  uf: string | null;
  sexDistribution: DemographicSlice[];
  ageDistribution: DemographicSlice[];
  genderIdentityDistribution: DemographicSlice[];
  raceDistribution: DemographicSlice[];
  sexualBehaviorDistribution: DemographicSlice[];
  symptomsPrevalence: SymptomFrequency[];
  lesionLocation: LesionLocation[];
  immuneStatus: DemographicSlice[];
  severityMetrics: DemographicSlice[];
  transmissionRoutes: TransmissionRoute[];
  deathsByImmuneProfile: DemographicSlice[];
  hospitalizationByImmuneProfile: DemographicSlice[];
}

/**
 * Obtém a decomposição epidemiológica e demográfica ajustada por estado ou Brasil consolidado.
 * Calibrada diretamente com os microdados do Painel Mpox (CNIE / SVSA / MS).
 */
export function getDemographicBreakdown(uf?: string | null, totalDeathsOverride?: number): StateDemographicBreakdown {
  const state = uf ? statesData.find((s) => s.uf === uf) : null;
  const totalBaseCasos = state ? state.casosConfirmados : nationalSummary.totalConfirmados;
  const effectiveDeaths = totalDeathsOverride !== undefined
    ? totalDeathsOverride
    : (state ? state.obitos : nationalSummary.totalObitos);
  const nomeTerritorio = state ? `${state.nome} (${state.uf})` : 'Brasil (Consolidado Nacional)';

  // 1. Sexo Biológico ao Nascimento (Oficial: 93% Masculino, 7% Feminino)
  const sexDistribution: DemographicSlice[] = [
    {
      categoria: 'Sexo Masculino atribuído ao nascer',
      porcentagem: 93.0,
      totalCasos: Math.round(totalBaseCasos * 0.93)
    },
    {
      categoria: 'Sexo Feminino atribuído ao nascer',
      porcentagem: 7.0,
      totalCasos: Math.max(0, totalBaseCasos - Math.round(totalBaseCasos * 0.93))
    }
  ];

  // 2. Faixa Etária (Idade média: 33 anos, Idade mediana: 32 anos)
  const ageDistribution: DemographicSlice[] = [
    { categoria: '< 18 anos', porcentagem: 1.2, totalCasos: Math.round(totalBaseCasos * 0.012) },
    { categoria: '18 a 29 anos', porcentagem: 37.8, totalCasos: Math.round(totalBaseCasos * 0.378) },
    { categoria: '30 a 39 anos (Faixa Predominante)', porcentagem: 43.5, totalCasos: Math.round(totalBaseCasos * 0.435) },
    { categoria: '40 a 49 anos', porcentagem: 13.2, totalCasos: Math.round(totalBaseCasos * 0.132) },
    { categoria: '50 a 59 anos', porcentagem: 3.2, totalCasos: Math.round(totalBaseCasos * 0.032) },
    { categoria: '60+ anos', porcentagem: 1.1, totalCasos: Math.round(totalBaseCasos * 0.011) }
  ];

  // 3. Identidade de Gênero (Painel Oficial CNIE/MS: Homem cis 74%, Mulher cis 7%, Trans/NB 3%, Ignorado 16%)
  const genderIdentityDistribution: DemographicSlice[] = [
    { categoria: 'Homem cisgênero', porcentagem: 74.0, totalCasos: Math.round(totalBaseCasos * 0.74) },
    { categoria: 'Mulher cisgênero', porcentagem: 7.0, totalCasos: Math.round(totalBaseCasos * 0.07) },
    { categoria: 'Mulheres e Homens Trans / Travesti', porcentagem: 2.2, totalCasos: Math.round(totalBaseCasos * 0.022) },
    { categoria: 'Pessoas Não Binárias', porcentagem: 0.8, totalCasos: Math.round(totalBaseCasos * 0.008) },
    { categoria: 'Ignorado / Sem Informação', porcentagem: 16.0, totalCasos: Math.round(totalBaseCasos * 0.16) }
  ];

  // 4. Raça / Cor (Painel Oficial: Branca 42%, Parda 32%, Preta 10%, Amarela 3%, Indígena <1%, Ignorado 12%)
  const raceDistribution: DemographicSlice[] = [
    { categoria: 'Branca', porcentagem: 42.0, totalCasos: Math.round(totalBaseCasos * 0.42) },
    { categoria: 'Parda', porcentagem: 32.0, totalCasos: Math.round(totalBaseCasos * 0.32) },
    { categoria: 'Preta', porcentagem: 10.0, totalCasos: Math.round(totalBaseCasos * 0.10) },
    { categoria: 'Amarela', porcentagem: 3.0, totalCasos: Math.round(totalBaseCasos * 0.03) },
    { categoria: 'Indígena', porcentagem: 0.2, totalCasos: Math.round(totalBaseCasos * 0.002) },
    { categoria: 'Ignorado / Sem informação', porcentagem: 12.8, totalCasos: Math.round(totalBaseCasos * 0.128) }
  ];

  // 5. Comportamento Sexual (HSH estritamente masculino: 54,4% só homens + 7,0% ambos = 61,4%; Heterossexual incl. mulheres c/ homens: 12,7%; Ignorado: 25,9%)
  const sexualBehaviorDistribution: DemographicSlice[] = [
    { categoria: 'HSH — Homens que fazem sexo só com homens', porcentagem: 54.4, totalCasos: Math.round(totalBaseCasos * 0.544) },
    { categoria: 'HSH — Homens que fazem sexo com homens e mulheres', porcentagem: 7.0, totalCasos: Math.round(totalBaseCasos * 0.07) },
    { categoria: 'Heterossexual (homens c/ mulheres + mulheres c/ homens)', porcentagem: 12.7, totalCasos: Math.round(totalBaseCasos * 0.127) },
    { categoria: 'Ignorado / Outros / Não informado na ficha Sinan', porcentagem: 25.9, totalCasos: Math.round(totalBaseCasos * 0.259) }
  ];

  // 6. Prevalência dos Principais Sinais e Sintomas Clínicos
  const symptomsPrevalence: SymptomFrequency[] = [
    { sintoma: 'Erupção / Lesões cutâneas ativas', prevalenciaPercentual: 89.5, casosReportados: Math.round(totalBaseCasos * 0.895) },
    { sintoma: 'Febre de início súbito', prevalenciaPercentual: 58.2, casosReportados: Math.round(totalBaseCasos * 0.582) },
    { sintoma: 'Linfadenopatia (ínguas dolorosas)', prevalenciaPercentual: 42.6, casosReportados: Math.round(totalBaseCasos * 0.426) },
    { sintoma: 'Cefaleia (dor de cabeça)', prevalenciaPercentual: 39.8, casosReportados: Math.round(totalBaseCasos * 0.398) },
    { sintoma: 'Mialgia / Dores corporais', prevalenciaPercentual: 31.4, casosReportados: Math.round(totalBaseCasos * 0.314) },
    { sintoma: 'Astenia / Fadiga intensa', prevalenciaPercentual: 28.6, casosReportados: Math.round(totalBaseCasos * 0.286) },
    { sintoma: 'Dor anorretal / Proctite', prevalenciaPercentual: 19.6, casosReportados: Math.round(totalBaseCasos * 0.196) },
    { sintoma: 'Dor de garganta / Orofaringite', prevalenciaPercentual: 23.0, casosReportados: Math.round(totalBaseCasos * 0.230) }
  ];

  // 7. Topografia Anatômica das Lesões
  const lesionLocation: LesionLocation[] = [
    { localizacao: 'Região Genital (pênis, escroto, vulva)', frequenciaPercentual: 62.4 },
    { localizacao: 'Região Perianal e Retal', frequenciaPercentual: 44.1 },
    { localizacao: 'Face e Pescoço', frequenciaPercentual: 38.7 },
    { localizacao: 'Membros e Tronco', frequenciaPercentual: 35.2 },
    { localizacao: 'Palmas das Mãos e Plantas dos Pés', frequenciaPercentual: 22.8 },
    { localizacao: 'Cavidade Oral e Lábios', frequenciaPercentual: 16.5 }
  ];

  // 8. Condição Imunológica e Coinfecção HIV (Oficial: 35.5% PVHIV, 41.5% Negativo, 23.1% Ignorado)
  const immuneStatus: DemographicSlice[] = [
    { categoria: 'Pessoas Vivendo com HIV (PVHIV)', porcentagem: 35.5, totalCasos: Math.round(totalBaseCasos * 0.355) },
    { categoria: 'Sem HIV (Soronegativo)', porcentagem: 41.5, totalCasos: Math.round(totalBaseCasos * 0.415) },
    { categoria: 'Status Sorológico Ignorado / Em Branco', porcentagem: 23.0, totalCasos: Math.round(totalBaseCasos * 0.230) }
  ];

  // 9. Hospitalização e Gravidade (Oficial: 82.3% domiciliar, 3.3% clínica, 1.9% isolamento, 1.2% UTI)
  const severityMetrics: DemographicSlice[] = [
    { categoria: 'Tratamento Domiciliar / Ambulatorial', porcentagem: 82.3, totalCasos: Math.round(totalBaseCasos * 0.823) },
    { categoria: 'Internação Clínica (Manejo de Dor/Lesões)', porcentagem: 3.3, totalCasos: Math.round(totalBaseCasos * 0.033) },
    { categoria: 'Isolamento Hospitalar / Motivo Social', porcentagem: 1.9, totalCasos: Math.round(totalBaseCasos * 0.019) },
    { categoria: 'Admissão em UTI (Imunossupressão Severa)', porcentagem: 1.2, totalCasos: Math.round(totalBaseCasos * 0.012) }
  ];

  // 10. Vias de Transmissão Notificadas (Microdados OpenDataSUS 2022–31/08/2026 entre vias conhecidas, n=6.313)
  const transmissionRoutes: TransmissionRoute[] = [
    { via: 'Transmissão sexual', porcentagem: 89.86, totalCasos: 5673 },
    { via: 'Outra via informada', porcentagem: 6.23, totalCasos: 393 },
    { via: 'Contato com material contaminado', porcentagem: 2.33, totalCasos: 147 },
    { via: 'Associado ao cuidado de saúde', porcentagem: 1.28, totalCasos: 81 },
    { via: 'Animal para o homem', porcentagem: 0.13, totalCasos: 8 },
    { via: 'Exposição em laboratório', porcentagem: 0.10, totalCasos: 6 },
    { via: 'Drogas IV / Transfusão', porcentagem: 0.06, totalCasos: 4 },
    { via: 'Transmissão vertical', porcentagem: 0.02, totalCasos: 1 }
  ];

  // 11. Óbitos por Mpox segundo Perfil Imunológico (Microdados OpenDataSUS n=18 + óbitos pós-corte ajustados dinamicamente)
  const roundPct = (val: number, total: number) =>
    total > 0 ? Math.round((val / total) * 1000) / 10 : 0;

  let deathsByImmuneProfile: DemographicSlice[];
  if (effectiveDeaths <= 0) {
    deathsByImmuneProfile = [
      { categoria: 'PVHIV (<200 / Imunossuprimido)', porcentagem: 0, totalCasos: 0 },
      { categoria: 'Não PVHIV (Imunossuprimido)', porcentagem: 0, totalCasos: 0 },
      { categoria: 'PVHIV (≥200) & Imunocompetentes', porcentagem: 0, totalCasos: 0 }
    ];
  } else if (effectiveDeaths >= 18) {
    const postCutoff = effectiveDeaths - 18;
    deathsByImmuneProfile = [
      { categoria: 'PVHIV (<200 / Imunossuprimido)', porcentagem: roundPct(17, effectiveDeaths), totalCasos: 17 },
      { categoria: 'Não PVHIV (Imunossuprimido)', porcentagem: roundPct(1, effectiveDeaths), totalCasos: 1 },
      ...(postCutoff > 0
        ? [{ categoria: 'Pós-corte OpenDataSUS (perfil pendente)', porcentagem: roundPct(postCutoff, effectiveDeaths), totalCasos: postCutoff }]
        : []),
      { categoria: 'PVHIV (≥200) & Imunocompetentes', porcentagem: 0.0, totalCasos: 0 }
    ];
  } else {
    const pvhivLow = Math.round((effectiveDeaths * 17) / 18);
    const nonPvhivImuno = Math.max(0, effectiveDeaths - pvhivLow);
    deathsByImmuneProfile = [
      { categoria: 'PVHIV (<200 / Imunossuprimido)', porcentagem: roundPct(pvhivLow, effectiveDeaths), totalCasos: pvhivLow },
      { categoria: 'Não PVHIV (Imunossuprimido)', porcentagem: roundPct(nonPvhivImuno, effectiveDeaths), totalCasos: nonPvhivImuno },
      { categoria: 'PVHIV (≥200) & Imunocompetentes', porcentagem: 0.0, totalCasos: 0 }
    ];
  }

  // 12. Hospitalizações por Perfil PVHIV/Imunossupressão (OpenDataSUS 2022–31/08/2026, n=824 internações)
  const hospitalizationByImmuneProfile: DemographicSlice[] = [
    { categoria: 'PVHIV (<200 / Imunossuprimido) • Taxa 7,66%', porcentagem: 27.4, totalCasos: 226 },
    { categoria: 'PVHIV (≥200) • Taxa 6,58%', porcentagem: 12.3, totalCasos: 101 },
    { categoria: 'PVHIV (CD4 Desconhecido) • Taxa 4,76%', porcentagem: 5.0, totalCasos: 41 },
    { categoria: 'Não PVHIV (Imunossuprimido) • Taxa 17,00%', porcentagem: 2.1, totalCasos: 17 },
    { categoria: 'Não PVHIV (Imunocompetente) • Taxa 4,74%', porcentagem: 34.1, totalCasos: 281 },
    { categoria: 'HIV Desconhecido • Taxa 4,54%', porcentagem: 19.2, totalCasos: 158 }
  ];

  return {
    totalBaseCasos,
    nomeTerritorio,
    uf: uf || null,
    sexDistribution,
    ageDistribution,
    genderIdentityDistribution,
    raceDistribution,
    sexualBehaviorDistribution,
    symptomsPrevalence,
    lesionLocation,
    immuneStatus,
    severityMetrics,
    transmissionRoutes,
    deathsByImmuneProfile,
    hospitalizationByImmuneProfile
  };
}

// Fallback de dados nacionais pré-computados
const nationalBreakdown = getDemographicBreakdown(null);
export const sexDistributionData = nationalBreakdown.sexDistribution;
export const ageDistributionData = nationalBreakdown.ageDistribution;
export const raceDistributionData = nationalBreakdown.raceDistribution;
export const symptomsPrevalenceData = nationalBreakdown.symptomsPrevalence;
export const lesionLocationData = nationalBreakdown.lesionLocation;
export const immuneStatusChartData = nationalBreakdown.immuneStatus;
export const severityMetricsData = nationalBreakdown.severityMetrics;
