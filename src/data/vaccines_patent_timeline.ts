export type PatentTimelineCategory = 'patente' | 'evergreening' | 'estoque_br' | 'trials_assimetria' | 'caminhos_br';

export interface PatentTimelineEvent {
  id: string;
  anoNumerico: number;
  periodo: string;
  categoria: PatentTimelineCategory;
  selo: string;
  titulo: string;
  impacto: string;
  detalhes: string;
  referencia: string;
}

export interface StockTimelineStep {
  id: string;
  periodo: string;
  dataIso: string;
  deltaBruto: number;
  deltaPerda: number;
  marco: string;
  detalhe: string;
}

export interface StockTimelinePoint extends StockTimelineStep {
  estoqueBrutoAcumulado: number;
  perdasAcumuladas: number;
  estoqueEfetivoLiquido: number;
}

export interface BrazilPathStep {
  nivel: string;
  prazo: string;
  titulo: string;
  mecanismoLegal: string;
  resumo: string;
  destinatarios: string[];
  destaqueMetrica: string;
}

/**
 * Calcula a série histórica acumulada de estoque bruto vs. estoque efetivo líquido,
 * descontando eventos de perdas técnicas ou doses não aplicadas/vencidas.
 */
export function computeEffectiveStockTimeline(steps: StockTimelineStep[]): StockTimelinePoint[] {
  let bruto = 0;
  let perdas = 0;
  return steps.map((step) => {
    bruto += Math.max(0, step.deltaBruto);
    perdas += Math.max(0, step.deltaPerda);
    const liquido = Math.max(0, bruto - perdas);
    return {
      ...step,
      estoqueBrutoAcumulado: bruto,
      perdasAcumuladas: perdas,
      estoqueEfetivoLiquido: liquido
    };
  });
}

export const brazilVaccineStockSteps: StockTimelineStep[] = [
  {
    id: 'stock-2022-10',
    periodo: 'Out/2022',
    dataIso: '2022-10-04',
    deltaBruto: 9800,
    deltaPerda: 0,
    marco: '1º Lote OPAS (+9.800)',
    detalhe: 'Primeira remessa internacional recebida em Guarulhos/SP via Fundo Rotatório da OPAS para profissionais NB-3 e contatos.'
  },
  {
    id: 'stock-2023-03',
    periodo: 'Mar/2023',
    dataIso: '2023-03-13',
    deltaBruto: 38252,
    deltaPerda: 0,
    marco: 'Cohorte 2023 (48.052 dist.)',
    detalhe: 'Total consolidado distribuído às Secretarias Estaduais de Saúde na campanha iniciada em mar/2023 (9.800 + 38.252 = 48.052 doses distribuídas segundo levantamento G1/SES).'
  },
  {
    id: 'stock-2024-08',
    periodo: 'Ago/2024',
    dataIso: '2024-08-22',
    deltaBruto: 25000,
    deltaPerda: 0,
    marco: 'Reforço ESPII (+25.000)',
    detalhe: 'Nova encomenda estratégica anunciada pelo COE Mpox / SVSA diante da emergência internacional (Clado Ib).'
  },
  {
    id: 'stock-2024-09',
    periodo: 'Set/2024',
    dataIso: '2024-09-15',
    deltaBruto: 0,
    deltaPerda: 18139,
    marco: 'Ajuste −18.139 não aplicadas',
    detalhe: 'Levantamento G1/Secretarias Estaduais apontou que de 48.052 doses da cohorte 2023, 29.913 (62%) foram aplicadas e 18.139 (−37,7%) ficaram sem aplicação, com registros de perdas técnicas por validade de 28 dias pós-descongelamento (ex.: RR e PB).'
  },
  {
    id: 'stock-2026-12',
    periodo: 'Dez/2026',
    dataIso: '2026-12-10',
    deltaBruto: 25000,
    deltaPerda: 0,
    marco: 'Lote Emergencial (+25.000)',
    detalhe: 'Tope máximo disponibilizado pela Bavarian Nordic ao Brasil via Fundo Rotatório da OPAS frente aos 2.932 casos confirmados em 2026.'
  }
];

export const brazilEffectiveStockTimeline: StockTimelinePoint[] = computeEffectiveStockTimeline(brazilVaccineStockSteps);

export const vaccinePatentTimelineEvents: PatentTimelineEvent[] = [
  {
    id: 'pat-1953',
    anoNumerico: 1953,
    periodo: '1953',
    categoria: 'patente',
    selo: 'Origem Pública',
    titulo: 'Traslado da cepa Ankara da Turquia para Munique',
    impacto: 'Base biológica originada em instituições públicas de saúde.',
    detalhes: 'A cepa do vírus vaccinia que originou a atual vacina contra mpox (MVA-BN) foi transferida de Ankara (Turquia) para instituições públicas em Munique em 1953.',
    referencia: 'Google Patents / Literatura histórica MVA'
  },
  {
    id: 'pat-1954-1968',
    anoNumerico: 1968,
    periodo: '1954–1968',
    categoria: 'patente',
    selo: 'Atenuação Pública',
    titulo: 'Anton Mayr realiza >516 passagens seriadas em CEF (cepa MVA)',
    impacto: 'Invenção científica fundamental financiada por instituições públicas alemãs (aprovada nos anos 1970).',
    detalhes: 'Na Universidade de Munique e no Instituto Estatal Bávaro de Vacunas, Anton Mayr e equipe atenuaram o vírus em fibroblastos de embrião de galinha até torná-lo não replicante em humanos (Modifiziertes Vakziniavirus Ankara).',
    referencia: 'PMC - NIH · Instituto Estatal Bávaro'
  },
  {
    id: 'pat-2001-11',
    anoNumerico: 2001.9,
    periodo: 'Nov/2001',
    categoria: 'patente',
    selo: 'Patente Base',
    titulo: 'Depósito da patente base MVA-BN (WO0242480 / BRPI0115533)',
    impacto: 'Início da vigência ordinária de 20 anos sobre a subcepa clonada pela Bavarian Nordic.',
    detalhes: 'No fim dos anos 1990 e em nov/2001, a Bavarian Nordic clonou a subcepa MVA-BN e protocolou o pedido internacional WO0242480 e o pedido brasileiro BRPI0115533.',
    referencia: 'INPI Brasil (BRPI0115533) / WIPO'
  },
  {
    id: 'pat-2000-2019',
    anoNumerico: 2013,
    periodo: '2000–2019',
    categoria: 'trials_assimetria',
    selo: 'Subsídio Público EUA',
    titulo: 'Bilhões em contratos BARDA/NIH e ensaios pivotais no Norte Global',
    impacto: 'Financiamento público norte-americano viabilizou reservas estratégicas e registros comerciais.',
    detalhes: 'Ensaios clínicos de registro (como NCT01144637, >4.000 participantes) ocorreram nos EUA, Alemanha e Polônia, levando às aprovações de Imvanex (UE, 2013), Imvamune (Canadá) e Jynneos (FDA, 2019).',
    referencia: 'BARDA / NIH / Bavarian Nordic'
  },
  {
    id: 'pat-2021-2022',
    anoNumerico: 2022,
    periodo: '2021–2022',
    categoria: 'patente',
    selo: 'Patente Base Vencida',
    titulo: 'Expiração ordinária (20 anos) da patente base WO0242480 / BRPI0115533',
    impacto: 'A proteção da cepa base expirou em 2021–2022; a exclusividade atual concentra-se em patentes secundárias de processo e know-how produtivo.',
    detalhes: 'Cumprido o ciclo de 20 anos desde nov/2001, a cepa original deixou de ter proteção primária, enquanto patentes secundárias de manufatura e o sigilo sobre o processo celular seguem vigentes.',
    referencia: 'LPI (Lei nº 9.279/1996) / INPI'
  },
  {
    id: 'pat-2022-10-ufmg',
    anoNumerico: 2022.8,
    periodo: 'Out/2022',
    categoria: 'caminhos_br',
    selo: 'Início Vacina MG',
    titulo: 'Início do desenvolvimento nacional em MG (CTVacinas / UFMG)',
    impacto: 'Primeira rota tecnológica 100% nacional para reduzir dependência exclusiva da Bavarian Nordic.',
    detalhes: 'Após a emergência de 2022, o CTVacinas da UFMG (Belo Horizonte/MG), articulado à Rede Vírus/MCTI, recebeu alíquota-semente da cepa atenuada MVA doada pelo NIH (EUA) para desenvolver o Insumo Farmacêutico Ativo (IFA) nacional.',
    referencia: 'UFMG / CTVacinas / MCTI (2022)'
  },
  {
    id: 'pat-2024-12-sii',
    anoNumerico: 2024.95,
    periodo: 'Dez/2024',
    categoria: 'evergreening',
    selo: 'Precedente Índia',
    titulo: 'Licenciamento e transferência de tecnologia ao Serum Institute of India (SII)',
    impacto: 'Demonstra viabilidade técnica da transferência de MVA-BN fora da Dinamarca.',
    detalhes: 'A Bavarian Nordic firmou acordo de licença e manufatura com o SII para o mercado asiático, indicando precedente de transferência produtiva fora da sede dinamarquesa.',
    referencia: 'Fierce Pharma / Bavarian Nordic (Dez/2024)'
  },
  {
    id: 'pat-2024-2026-trials',
    anoNumerico: 2025.5,
    periodo: '2024–2026',
    categoria: 'trials_assimetria',
    selo: 'Sul Global vs. Norte',
    titulo: 'Ensaios na África e UNITY (Brasil/Argentina) vs. cobertura aplicada de ~0,009% no Brasil',
    impacto: 'Diferença de cobertura aplicada: EUA (~0,236%) e Reino Unido (~0,175%), com uso contínuo e reservas estratégicas, frente a ~0,009% no Brasil.',
    detalhes: 'Países africanos sediaram estudos pediátricos e antivirais com volumes doados inferiores à demanda estimada pelo Africa CDC (>10M de doses). O Brasil participou do ensaio UNITY Fase III e adquiriu remessas pontuais de até 25 mil doses via OPAS.',
    referencia: 'IPPS / Bavarian Nordic / Painel MS'
  },
  {
    id: 'pat-2026-01-eurofarma',
    anoNumerico: 2026.05,
    periodo: 'Jan/2026',
    categoria: 'caminhos_br',
    selo: 'Alavanca Comercial',
    titulo: 'Acordo Bavarian Nordic + Eurofarma no Brasil (Chikungunya / Vimkunya)',
    impacto: 'Indica presença comercial e regulatória ativa da fabricante no país em paralelo às tratativas de suprimento de mpox.',
    detalhes: 'A fabricante celebrou parceria comercial no Brasil com a Eurofarma para outro imunizante (Vimkunya), mantendo operação local junto ao mercado brasileiro.',
    referencia: 'Comunicado Bavarian Nordic (Jan/2026)'
  },
  {
    id: 'pat-2027-2030-ufmg',
    anoNumerico: 2028.4,
    periodo: '2027–2030 (Prev.)',
    categoria: 'caminhos_br',
    selo: 'Conclusão Esperada MG',
    titulo: 'Horizonte esperado da vacina MG (Fases 1–3 + Bio-Manguinhos)',
    impacto: 'Sem data oficial fechada: depende do aval do DDCM pela Anvisa, ensaios em humanos e transferência industrial.',
    detalhes: 'Com a fase pré-clínica concluída e o escalonamento laboratorial estruturado, o CTVacinas/UFMG prepara o DDCM para submissão à Anvisa (Fase 1). A incorporação ao SUS exige concluir Fases 1, 2 e 3 e transferir a tecnologia para Bio-Manguinhos/Fiocruz.',
    referencia: 'UFMG / CTVacinas / Anvisa / Bio-Manguinhos'
  },
  {
    id: 'pat-2028-2031',
    anoNumerico: 2029.5,
    periodo: 'Ago/2028 – Mar/2031',
    categoria: 'evergreening',
    selo: 'Evergreening Processo',
    titulo: 'Vigência de patentes secundárias de processo (US7,964,395 e US8,268,329)',
    impacto: 'Bloqueiam purificação livre de suero e validação reguladora de biossimilares (FDA/EMA).',
    detalhes: 'Patentes secundárias de manufatura e purificação estendem a exclusividade comercial bem além do vencimento da cepa base em 2021–2022.',
    referencia: 'USPTO (US7,964,395 / US8,268,329)'
  },
  {
    id: 'pat-2043-2044',
    anoNumerico: 2043.5,
    periodo: 'Dez/2026 → 2043–2044',
    categoria: 'evergreening',
    selo: 'Nova Geração Codorniz',
    titulo: 'Pedido de patente em linhagem celular de codorniz (WO2024188801A1, horizonte 2043–2044)',
    impacto: 'Resultados pivotais apresentados em dez/2026 ampliam o portfólio de proteção tecnológica por ~18 anos adicionais.',
    detalhes: 'Pedido internacional sobre uso de linhagens celulares de codorniz para escalonamento produtivo; pedidos pendentes no INPI também são alcançáveis pelo Art. 71 da Lei nº 14.200/2021.',
    referencia: 'WIPO WO2024188801A1 (Dez/2026)'
  },
  {
    id: 'pat-caminhos-br',
    anoNumerico: 2027.2,
    periodo: '2026–2028 (Caminhos)',
    categoria: 'caminhos_br',
    selo: 'Estratégia Brasil & ONU',
    titulo: 'Roteiro em 3 Níveis: OPAS/ANVISA → PDP Fiocruz/Butantan → Lei 14.200/2021',
    impacto: 'Protocolo SEI com janela de 60 dias (§ 7º) para PDP ou Licença Compulsória (royalties de 1,5%).',
    detalhes: 'Combina compra plurianual na OPAS + abertura privada via ANVISA (curto prazo), negociação de PDP no CEIS/GECEIS para Bio-Manguinhos/Fiocruz e Butantan (médio prazo) e instauração subsidiária de licença compulsória sob o Art. 71 da LPI + Art. 31 ADPIC/Doha.',
    referencia: 'Lei nº 14.200/2021 · CF Art. 196 · TRIPS Art. 31'
  }
];

export const brazilStrategicPaths: BrazilPathStep[] = [
  {
    nivel: 'Nível 1 · Curto Prazo',
    prazo: '30 a 90 dias',
    titulo: 'Acordo Plurianual via OPAS + Abertura na Rede Privada',
    mecanismoLegal: 'Fundo Rotatório OPAS/OMS & Regulação ANVISA',
    resumo: 'Substituir lotes reativos de 25 mil doses por contratos plurianuais antecipados, ampliar elegibilidade no PNI (sem exigir vínculo prévio com PrEP/HIV) e autorizar comercialização privada pela ANVISA para descomprimir o SUS.',
    destinatarios: ['MS (SVSA / DPNI)', 'ANVISA', 'OPAS Brasília'],
    destaqueMetrica: 'Eliminar teto reativo de 25 mil doses/lote'
  },
  {
    nivel: 'Nível 2 · Médio Prazo',
    prazo: '6 a 18 meses',
    titulo: 'PDP & Transferência de Tecnologia para Fiocruz / Butantan',
    mecanismoLegal: 'Estratégia Nacional do CEIS (SECTICS/MS & GECEIS)',
    resumo: 'Negociar Parceria para o Desenvolvimento Produtivo (PDP) com transferência integral de tecnologia e banco celular para Bio-Manguinhos/Fiocruz e Instituto Butantan, invocando o precedente de transferência à Índia (SII, dez/2024) e a parceria comercial com Eurofarma (Vimkunya, jan/2026).',
    destinatarios: ['SECTICS/MS', 'Casa Civil (GECEIS)', 'Bio-Manguinhos/Fiocruz', 'Instituto Butantan'],
    destaqueMetrica: 'Polo produtor para Brasil & América Latina'
  },
  {
    nivel: 'Nível 3 · Alavanca Legal',
    prazo: 'Janela de 60 dias → LC',
    titulo: 'Licença Compulsória por Interesse Público (“Quebra de Patente”)',
    mecanismoLegal: 'Lei nº 14.200/2021 (Art. 71 LPI, §§ 6º, 7º, 13; Art. 71-A) + TRIPS Art. 31',
    resumo: 'Notificar a fabricante com prazo de 60 dias (§ 7º): sem PDP ou fornecimento adequado ao SUS, declarar Interesse Público sobre patentes e pedidos no INPI (incluindo processos secundários e linhagens celulares), com royalties fixados em 1,5% (§ 13) e entrega obrigatória de know-how.',
    destinatarios: ['Protocolo SEI (MS / GECEIS)', 'Comissão de Saúde / CAS', 'PFDC/MPF', 'ONU / ONUSIDA'],
    destaqueMetrica: 'Royalties legais fixados em 1,5% sobre venda líquida'
  }
];

export interface MgVaccineDevelopmentInfo {
  nome: string;
  instituicao: string;
  local: string;
  parceiros: string[];
  plataforma: string;
  inicioDesenvolvimento: string;
  estagioAtual: string;
  conclusaoEsperada: string;
  detalhesTecnicos: { titulo: string; descricao: string }[];
  limitantes: { titulo: string; descricao: string }[];
}

export const mgVaccineDevelopment: MgVaccineDevelopmentInfo = {
  nome: 'Vacina Nacional Mpox (MVA-CTVacinas)',
  instituicao: 'CTVacinas — Centro de Tecnologia de Vacinas (UFMG)',
  local: 'Belo Horizonte, Minas Gerais (MG)',
  parceiros: ['Rede Vírus / MCTI', 'Ministério da Saúde', 'Bio-Manguinhos / Fiocruz', 'Funed-MG (diagnóstico)'],
  plataforma: 'Vetor viral vivo atenuado não replicante (cepa MVA — Modified Vaccinia Ankara)',
  inicioDesenvolvimento: 'Set–Out/2022 (após doação de alíquota-semente MVA pelo NIH/EUA)',
  estagioAtual: 'Pré-clínica concluída; escalonamento do IFA e preparação do DDCM para submissão à Anvisa',
  conclusaoEsperada: 'Sem data oficial fechada (horizonte plurianual 2027–2030+, condicionado às Fases 1–3 e transferência industrial)',
  detalhesTecnicos: [
    {
      titulo: 'Plataforma MVA Não-Replicante & Segurança',
      descricao:
        'Utiliza cepa altamente atenuada do vírus vaccinia (mesmo gênero Orthopoxvirus) incapaz de se multiplicar em células humanas, oferecendo alto perfil de segurança inclusive para PVHIV, imunossuprimidos e gestantes.'
    },
    {
      titulo: 'Imunidade Cruzada & Resultados Pré-Clínicos',
      descricao:
        'Nos testes em modelos animais (camundongos), induziu anticorpos neutralizantes e forte resposta celular com proteção robusta e esterilizante contra formas graves da doença.'
    },
    {
      titulo: 'Escalonamento Industrial do IFA Nacional',
      descricao:
        'Substituiu métodos laboratoriais de ultracentrifugação por processo de cultivo e purificação escalonável e transferível para produção em larga escala de Insumo Farmacêutico Ativo (IFA).'
    },
    {
      titulo: 'Transferência Bio-Manguinhos & Ecossistema MG',
      descricao:
        'Prevê transferência de tecnologia para Bio-Manguinhos/Fiocruz para abastecer o PNI/SUS, complementada por protótipo de teste rápido (15 min) com anticorpos monoclonais avaliado junto à Funed-MG.'
    }
  ],
  limitantes: [
    {
      titulo: 'Ausência de Dados Clínicos em Humanos',
      descricao:
        'Ainda não iniciou ensaios clínicos (Fase 1); depende da aprovação formal do Dossiê de Desenvolvimento Clínico de Medicamento (DDCM) pela Anvisa antes de recrutar voluntários.'
    },
    {
      titulo: 'Exigências de Boas Práticas (BPF/GMP)',
      descricao:
        'A produção de lotes clínicos de vetor viral vivo atenuado exige infraestrutura certificada em BPF pela Anvisa e investimentos contínuos em biomanufatura.'
    },
    {
      titulo: 'Cronograma Longo & Sensível a Fomento',
      descricao:
        'Fases 1, 2 e 3 demandam anos de execução, recrutamento e acompanhamento de segurança; não há data oficial fechada e a vacina não resolve o déficit imediato do SUS.'
    },
    {
      titulo: 'Cobertura de Novas Linhagens (Clado Ib)',
      descricao:
        'Exige monitoramento contínuo de proteção cruzada frente à evolução genômica do MPXV e às variantes circulantes.'
    }
  ]
};
