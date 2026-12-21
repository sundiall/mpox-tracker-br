export interface VaccineMilestone {
  id: string;
  data: string; // ISO date YYYY-MM-DD
  titulo: string;
  tipo: 'aquisicao' | 'distribuicao' | 'normativa' | 'estudo';
  quantidadeDoses?: number;
  publicoAlvo: string;
  estadosEnvolvidos: string[];
  detalhes: string;
  fonteOficial: string;
  urlFonte?: string;
  status: 'concluido' | 'em_andamento' | 'previsto';
}

export const vaccineMilestones: VaccineMilestone[] = [
  {
    id: 'milestone-1',
    data: '2022-08-25',
    titulo: 'Aprovação Emergencial da Vacina MVA-BN pela ANVISA',
    tipo: 'normativa',
    publicoAlvo: 'Pessoas com alto risco de exposição e contatos diretos de casos confirmados',
    estadosEnvolvidos: ['Nacional'],
    detalhes: 'A Diretoria Colegiada da Anvisa aprovou a dispensa de registro para importação excepcional da vacina JYNNEOS/Imvanex (Bavarian Nordic), vírus vivo atenuado não replicante.',
    fonteOficial: 'Resolução da Diretoria Colegiada (RDC) / Dicol Anvisa',
    urlFonte: 'https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2023/anvisa-prorroga-liberacao-de-vacina-contra-monkeypox-para-uso-pelo-ministerio-da-saude',
    status: 'concluido'
  },
  {
    id: 'milestone-2',
    data: '2022-10-04',
    titulo: 'Chegada do Primeiro Lote ao Brasil via Fundo Rotatório da OPAS',
    tipo: 'aquisicao',
    quantidadeDoses: 9800,
    publicoAlvo: 'Profissionais de saúde de laboratórios de referência (NB-3) e contatos imediatos',
    estadosEnvolvidos: ['Nacional'],
    detalhes: 'Primeira remessa internacional de 9.800 doses desembarcou no Aeroporto de Guarulhos/SP, adquirida pelo Ministério da Saúde em articulação com a Organização Pan-Americana da Saúde.',
    fonteOficial: 'Ministério da Saúde - SVSA / Apresentação CIT (Nov/2022)',
    urlFonte: 'https://www.gov.br/saude/pt-br/acesso-a-informacao/gestao-do-sus/articulacao-interfederativa/cit/pautas-de-reunioes-e-resumos/2022/novembro/apresentacao-painel-epidemiologico-e-plano-nacional-de-operacionalizacao-da-vacinacao-covid-19-e-monkeypox-e-perspectivas-sobre-medicamentos-e-vacinas/@@download/file/2.%20a%20e%20b)%20APRESENTA%C3%87%C3%83O%20CIT%20-NOV_22.pdf',
    status: 'concluido'
  },
  {
    id: 'milestone-3',
    data: '2023-03-13',
    titulo: 'Início da Campanha Nacional de Vacinação Pré-Exposição e Pós-Exposição',
    tipo: 'distribuicao',
    quantidadeDoses: 26000,
    publicoAlvo: 'Pessoas vivendo com HIV/aids com CD4 < 200 céls/mm³ e comunicantes de casos graves',
    estadosEnvolvidos: ['SP', 'RJ', 'MG', 'BA', 'DF', 'CE', 'PR', 'RS'],
    detalhes: 'Distribuição prioritária para as Unidades da Federação com mais de 80% dos casos registrados no país. Esquema original de 2 doses (0,5 mL via subcutânea) com intervalo de 28 dias.',
    fonteOficial: 'Ministério da Saúde (Março/2023)',
    urlFonte: 'https://www.gov.br/saude/pt-br/assuntos/noticias/2023/marco/ministerio-da-saude-distribui-vacinas-contra-mpox-saiba-quem-faz-parte-do-publico-prioritario',
    status: 'concluido'
  },
  {
    id: 'milestone-4',
    data: '2023-08-18',
    titulo: 'Adoção da Estratégia de Dose Fracionada Intradérmica (0,1 mL - 1/5 da dose)',
    tipo: 'normativa',
    publicoAlvo: 'Usuários de PrEP (Profilaxia Pré-Exposição) e profissionais de laboratório',
    estadosEnvolvidos: ['RJ', 'SP', 'DF', 'MG', 'BA'],
    detalhes: 'Frente à escassez global do imunizante, o Ministério da Saúde orientou a administração intradérmica de 0,1 mL (1/5 da dose subcutânea padrão) para usuários de PrEP e profissionais de laboratório sem HIV. Todas as pessoas vivendo com HIV (PVHIV), independentemente do CD4, devem receber 0,5 mL subcutâneo.',
    fonteOficial: 'Ministério da Saúde - Nota Técnica Conjunta nº 403/2026-DPNI/SVSA/MS',
    urlFonte: 'https://www.gov.br/saude/pt-br/centrais-de-conteudo/publicacoes/notas-tecnicas/2026/nota-tecnica-conjunta-no-4032026-dpni-svsa-ms.pdf',
    status: 'concluido'
  },
  {
    id: 'milestone-5',
    data: '2024-08-22',
    titulo: 'Criação do Centro de Operações de Emergência (COE Mpox) e Reforço de Estoques',
    tipo: 'distribuicao',
    quantidadeDoses: 25000,
    publicoAlvo: 'Grupos prioritários nas capitais com maior incidência e controle de fronteiras',
    estadosEnvolvidos: ['RJ', 'SP', 'CE', 'DF', 'MG', 'BA', 'RS', 'PR', 'GO'],
    detalhes: 'Em resposta à declaração de Emergência em Saúde Pública de Importância Internacional (ESPII) pela OMS devido à circulação do Clado Ib, o Ministério da Saúde encomendou novo lote de 25 mil doses e enviou remessas imediatas de 3.650 doses fracionadas para 9 estados prioritários, com destaque para Rio de Janeiro e São Paulo.',
    fonteOficial: 'Ministério da Saúde - COE Mpox / SVSA',
    urlFonte: 'https://www.gov.br/saude/pt-br/composicao/svsa/coes/mpox',
    status: 'concluido'
  },
  {
    id: 'milestone-stock-unapplied-2024',
    data: '2024-09-15',
    titulo: 'Balanço Cohorte 2023: 18.139 Doses Não Aplicadas e Perdas Pós-Descongelamento',
    tipo: 'distribuicao',
    quantidadeDoses: -18139,
    publicoAlvo: 'Auditoria de uso nos estados (48.052 distribuídas vs. 29.913 aplicadas — 62% de aproveitamento)',
    estadosEnvolvidos: ['Nacional'],
    detalhes: 'Levantamento consolidado junto às Secretarias Estaduais de Saúde apontou que, de 48.052 doses distribuídas desde 2023, apenas 29.913 haviam sido aplicadas. Apenas 4 estados (PA, PE, SE, TO) aplicaram 100%, enquanto estados como RR e PB registraram perdas técnicas por validade curta após descongelamento (28 dias entre +2°C e +8°C), queda de casos em 2023 e critérios iniciais restritos.',
    fonteOficial: 'Levantamento G1 / Secretarias Estaduais (Set/2024) e Anvisa / MS',
    status: 'concluido'
  },
  {
    id: 'milestone-study-frey',
    data: '2015-07-03',
    titulo: 'Ensaio Clínico NIH/NIAID: Equivalência da Dose Intradérmica (0,1 mL vs 0,5 mL SC)',
    tipo: 'estudo',
    publicoAlvo: 'Indivíduos adultos imunocompetentes',
    estadosEnvolvidos: ['Nacional'],
    detalhes: 'Estudo clínico de Frey et al. (Vaccine, 2015) que demonstrou que a administração intradérmica de 0,1 mL da vacina MVA-BN induz resposta imune e títulos de anticorpos neutralizantes não inferiores à dose subcutânea padrão de 0,5 mL.',
    fonteOficial: 'Frey et al., Vaccine (PubMed / NIH)',
    urlFonte: 'https://pubmed.ncbi.nlm.nih.gov/26143613/',
    status: 'concluido'
  },
  {
    id: 'milestone-study-palm007',
    data: '2025-04-17',
    titulo: 'Estudo PALM 007 (NEJM): Tecovirimat sem Eficácia Clínica no Clado I',
    tipo: 'estudo',
    publicoAlvo: 'Pacientes com infecção por MPXV Clado I',
    estadosEnvolvidos: ['Nacional'],
    detalhes: 'Ensaio clínico randomizado controlado por placebo (NIH/NIAID) publicado no New England Journal of Medicine, demonstrando que o tecovirimat não reduziu o tempo de resolução das lesões nem acelerou o clareamento viral.',
    fonteOficial: 'PALM007 Writing Group, NEJM (2025)',
    urlFonte: 'https://www.nejm.org/doi/full/10.1056/NEJMoa2412439',
    status: 'concluido'
  },
  {
    id: 'milestone-study-stomp',
    data: '2026-02-26',
    titulo: 'Estudo STOMP (NEJM): Tecovirimat sem Eficácia Clínica no Clado II',
    tipo: 'estudo',
    publicoAlvo: 'Adultos ambulatoriais com mpox Clado II',
    estadosEnvolvidos: ['Nacional'],
    detalhes: 'Ensaio clínico internacional duplo-cego (ACTG A5418 / STOMP), interrompido por futilidade após confirmar que o tecovirimat não encurtou a resolução clínica nem reduziu dor ou carga viral. Junto aos estudos PALM 007 e UNITY, embasou a suspensão do uso de tecovirimat.',
    fonteOficial: 'Zucker et al., NEJM (2026)',
    urlFonte: 'https://www.nejm.org/doi/full/10.1056/NEJMoa2506495',
    status: 'concluido'
  },
  {
    id: 'milestone-nt-403-2026',
    data: '2026-11-05',
    titulo: 'Nota Técnica Conjunta nº 403/2026: Vias 0,1 mL ID / 0,5 mL SC, Imunossupressão e Escalonamento',
    tipo: 'normativa',
    publicoAlvo: 'PVHIV e imunossuprimidos (0,5 mL SC), PrEP/Lab sem imunodeficiência (0,1 mL ID), PEP (18–49 anos)',
    estadosEnvolvidos: ['Nacional'],
    detalhes: 'Itens 2.6–2.9: mantém 0,5 mL SC sem diluição para todas as PVHIV (qualquer CD4) e pessoas com imunodeficiências congênitas/adquiridas ou em uso de imunossupressores (item 2.7). Usuários de PrEP e técnicos de laboratório sem HIV/imunodeficiência recebem 0,1 mL ID sem diluição (2.8). Escalonamento pós-descongelamento (2.9): prioridade CD4 < 100; após 10 dias amplia para CD4 < 200, PrEP e lab; após 20 dias para todas as PVHA.',
    fonteOficial: 'Ministério da Saúde - DPNI / SVSA (Nota Técnica nº 403/2026)',
    urlFonte: 'https://www.gov.br/saude/pt-br/centrais-de-conteudo/publicacoes/notas-tecnicas/2026/nota-tecnica-conjunta-no-4032026-dpni-svsa-ms.pdf',
    status: 'concluido'
  },
  {
    id: 'milestone-7',
    data: '2026-03-15',
    titulo: 'Manutenção de Estoque Estratégico e Vigilância Ativa de Novas Cepas',
    tipo: 'distribuicao',
    quantidadeDoses: 15000,
    publicoAlvo: 'Manutenção de estoque regulador nos Centros de Referência (SAE/CTA)',
    estadosEnvolvidos: ['Nacional'],
    detalhes: 'Doses mantidas a -20°C nos centros de distribuição nacional para despacho sob demanda em caso de novos clusters ou surtos localizados.',
    fonteOficial: 'Coordenação Geral de Vigilância em Saúde - SVSA/MS',
    status: 'em_andamento'
  },
  {
    id: 'milestone-8',
    data: '2026-11-17',
    titulo: 'Liberação Ampla para Usuários de PrEP e Trabalhadores Expostos (RJ e SP)',
    tipo: 'distribuicao',
    quantidadeDoses: 5000,
    publicoAlvo: 'Usuários de PrEP (com laudo/receita até 6 meses), PVHA com CD4 < 200 e profissionais expostos',
    estadosEnvolvidos: ['RJ', 'SP'],
    detalhes: 'A Prefeitura do Rio de Janeiro (SMS-Rio) liberou a vacinação contra Mpox para usuários em uso de PrEP. Em 18/11/2026, as doses disponibilizadas nos Super Centros Cariocas e postos do Rio esgotaram-se rapidamente devido à intensa procura, aguardando novo lote de reposição do Ministério da Saúde.',
    fonteOficial: 'Prefeitura do Rio de Janeiro (SMS-Rio)',
    urlFonte: 'https://prefeitura.rio/saude/rio-amplia-vacinacao-contra-mpox/',
    status: 'concluido'
  },
  {
    id: 'milestone-9',
    data: '2026-11-19',
    titulo: 'Reabastecimento Emergencial no RJ (1.000 frascos) e Expansão de Campanha em BH e SP',
    tipo: 'distribuicao',
    quantidadeDoses: 6000,
    publicoAlvo: 'Usuários de PrEP, PVHA com imunocomprometimento grave e expansão anunciada para todas as PVHA (BH)',
    estadosEnvolvidos: ['RJ', 'MG', 'SP'],
    detalhes: 'O Ministério da Saúde enviou 1.000 frascos adicionais ao município do Rio de Janeiro (retomando a imunização nos 3 Super Centros Cariocas) e 1.000 doses a São Paulo. Em Belo Horizonte, a Prefeitura anunciou a vacinação imediata em 5 unidades de referência e a expansão geral para todas as pessoas vivendo com HIV a partir de 30/11.',
    fonteOficial: 'Correio Braziliense / Ministério da Saúde, SMS-Rio e PBH',
    urlFonte: 'https://www.correiobraziliense.com.br/brasil/2026/11/7540667-governo-envia-mil-frascos-de-vacina-contra-mpox-ao-rio-de-janeiro.html',
    status: 'concluido'
  },
  {
    id: 'milestone-10',
    data: '2026-12-19',
    titulo: 'Nova Remessa Nacional de 25 Mil Frascos: Reforço no RJ (3 mil), SP (3 mil) e CE (1,5 mil)',
    tipo: 'distribuicao',
    quantidadeDoses: 25000,
    publicoAlvo: 'PVHA (prioridade CD4 < 100 e < 200 céls/mm³), usuários de PrEP (0,1 mL ID) e profissionais de laboratório',
    estadosEnvolvidos: ['RJ', 'SP', 'CE', 'Nacional'],
    detalhes: 'Em 19/12/2026, o Ministério da Saúde entregou novos lotes do pacote de 25 mil frascos disponibilizados pelo fabricante internacional: 3.000 frascos ao Rio de Janeiro (rendimento de até 15 mil doses pela via intradérmica), 3.000 frascos a São Paulo e 1.500 ao Ceará, com novas remessas via Fundo Rotatório da OPAS previstas a partir de janeiro.',
    fonteOficial: 'Ministério da Saúde / Agência Brasil (Dez/2026)',
    urlFonte: 'https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/m/mpox',
    status: 'em_andamento'
  }
];

export interface PopulationReleaseCriteria {
  id: string;
  populacao: string;
  categoria: 'pre_exposicao' | 'pos_exposicao' | 'ocupacional';
  dataLiberacao: string;
  marcoTemporal: string;
  criteriosElegibilidade: string;
  documentosExigidos: string[];
  estadosComDisponibilidade: string[];
  esquemaVacinal: string;
  locaisAtendimento: string;
  statusLiberacao: 'liberado_ativo' | 'estoque_limitado' | 'sob_demanda';
  detalhesAdicionais?: string;
}

export const vaccinePopulationsRelease: PopulationReleaseCriteria[] = [
  {
    id: 'pop-prep',
    populacao: 'Usuários de Profilaxia Pré-Exposição ao HIV (PrEP)',
    categoria: 'pre_exposicao',
    dataLiberacao: '2023-08-18 (Pioneiro RJ/SP) • 2026-11-17 (Ampliação Ampla RJ/SP)',
    marcoTemporal: 'Liberado com ampliação ampla no Rio de Janeiro e São Paulo',
    criteriosElegibilidade: 'Pessoas de 18 a 49 anos em uso regular de PrEP que nunca receberam nenhuma dose da vacina de Mpox (MVA-BN / Jynneos).',
    documentosExigidos: [
      'Documento de identificação oficial com foto e CPF',
      'Receita médica válida ou laudo comprobatório de uso de PrEP emitido nos últimos 6 meses',
      'Cartão do SUS e caderneta de vacinação (se houver)'
    ],
    estadosComDisponibilidade: ['RJ', 'SP', 'DF', 'CE'],
    esquemaVacinal: '2 doses de 0,1 mL via intradérmica (ID), sem diluição, com intervalo de 28 dias (NT 403/2026, item 2.8a: apenas sem HIV nem imunodeficiências congênitas/adquiridas ou uso de imunossupressores; caso contrário, 0,5 mL SC).',
    locaisAtendimento: 'RJ: Super Centros Cariocas, CEVAA e CRIE/INI/Fiocruz — em dez/2026 apenas 2ª dose para quem já tomou a 1ª dose; novas diretrizes previstas para janeiro com o próximo lote. SP: SAEs e CRIEs. DF: UBS de referência.',
    statusLiberacao: 'estoque_limitado',
    detalhesAdicionais: 'ATUALIZAÇÃO RJ (Dez/2026): No município do Rio de Janeiro, as doses em aplicação em dezembro destinam-se exclusivamente à 2ª dose (D2) de quem já recebeu a 1ª dose (intervalo ≥ 28 dias, mesma unidade). As novas diretrizes para novos públicos/1ª dose entram em vigor apenas em janeiro, com a chegada do próximo lote.'
  },
  {
    id: 'pop-pvha',
    populacao: 'Pessoas Vivendo com HIV/Aids (PVHA / PVHIV)',
    categoria: 'pre_exposicao',
    dataLiberacao: '2023-03-13 (Campanha Nacional PNI) • NT 403/2026',
    marcoTemporal: 'Grupo prioritário permanente — dose cheia 0,5 mL SC obrigatória',
    criteriosElegibilidade: 'Pessoas vivendo com HIV (≥ 18 anos) ou com imunodeficiências congênitas/adquiridas, incluindo uso de medicamentos imunossupressores (NT 403/2026, itens 2.6–2.9). Escalonamento pós-descongelamento: prioridade inicial CD4 < 100 céls/mm³; após 10 dias CD4 < 200; a partir de 20 dias todas as PVHA.',
    documentosExigidos: [
      'Documento de identificação oficial com foto e CPF',
      'Comprovante de acompanhamento no SAE/CTA ou relatório médico (e exame de CD4 quando exigido na etapa local)',
      'Caderneta de vacinação (se houver)'
    ],
    estadosComDisponibilidade: ['Nacional', 'SP', 'RJ', 'MG', 'BA', 'DF', 'CE', 'PR', 'RS'],
    esquemaVacinal: '2 doses de 0,5 mL via subcutânea (SC), sem diluição, com intervalo de 28 dias para TODAS as PVHIV (qualquer CD4) e imunossuprimidos (itens 2.6–2.8b; 0,1 mL ID é contraindicado).',
    locaisAtendimento: 'Centros de Referência para Imunobiológicos Especiais (CRIE) e Serviços de Atendimento Especializado (SAE) de todo o país.',
    statusLiberacao: 'liberado_ativo'
  },
  {
    id: 'pop-pos-exposicao',
    populacao: 'Contatos Íntimos / Comunicantes de Casos (Profilaxia Pós-Exposição)',
    categoria: 'pos_exposicao',
    dataLiberacao: '2023-03-13 (Campanha Nacional PNI)',
    marcoTemporal: 'Vigilância ativa pós-contato',
    criteriosElegibilidade: 'Pessoas de 18 a 49 anos que tiveram contato físico íntimo, contato sexual direto ou exposição a fluidos corporais de pessoa com caso confirmado ou provável de Mpox nos últimos 14 dias.',
    documentosExigidos: [
      'Encaminhamento da vigilância epidemiológica municipal ou relatório de investigação de contato',
      'Documento de identificação com foto'
    ],
    estadosComDisponibilidade: ['Nacional'],
    esquemaVacinal: '2 doses com intervalo de 28 dias. A 1ª dose deve ser administrada idealmente em até 4 dias após o contato para prevenir a infecção, ou em até 14 dias para reduzir a gravidade.',
    locaisAtendimento: 'Unidades de vigilância municipal e CRIEs indicados pelo Centro de Informações Estratégicas em Vigilância em Saúde (CIEVS).',
    statusLiberacao: 'liberado_ativo'
  },
  {
    id: 'pop-laboratorio',
    populacao: 'Profissionais de Laboratórios de Referência (Ortopoxvírus)',
    categoria: 'ocupacional',
    dataLiberacao: '2022-10-04 (1º Lote OPAS)',
    marcoTemporal: 'Primeiro grupo liberado no Brasil',
    criteriosElegibilidade: 'Técnicos e pesquisadores de laboratórios de biossegurança (NB-3 ou equivalente) que manipulam diretamente culturas ativas de vírus ou espécimes clínicos de Mpox.',
    documentosExigidos: [
      'Declaração de vínculo institucional e declaração de atividade com o patógeno emitida pela chefia do laboratório',
      'Documento de identificação'
    ],
    estadosComDisponibilidade: ['Nacional'],
    esquemaVacinal: '2 doses de 0,5 mL (ou 0,1 mL ID) com intervalo de 28 dias.',
    locaisAtendimento: 'CRIEs regionais e laboratórios centrais (LACENs, Fiocruz, Instituto Adolfo Lutz, Instituto Evandro Chagas).',
    statusLiberacao: 'liberado_ativo'
  },
  {
    id: 'pop-trabalhadores-saude',
    populacao: 'Trabalhadores de Saúde e Serviços Especializados Expostos',
    categoria: 'ocupacional',
    dataLiberacao: '2026-11-17 (Remessa Estratégica RJ/SP)',
    marcoTemporal: 'Liberação ampliada recente',
    criteriosElegibilidade: 'Profissionais de saúde atuando na linha de frente de atendimento, coleta de swab de lesões suspeitas ou serviços de isolamento em áreas de alta transmissão.',
    documentosExigidos: [
      'Comprovante de vínculo empregatício em serviço de saúde de referência (SAE/CTA/CRIE/Hospital de Doenças Infecciosas)',
      'Documento profissional com foto'
    ],
    estadosComDisponibilidade: ['RJ', 'SP'],
    esquemaVacinal: '2 doses com intervalo de 28 dias.',
    locaisAtendimento: 'Super Centros de Vacinação (RJ) e Serviços Especializados (SP).',
    statusLiberacao: 'liberado_ativo'
  }
];


