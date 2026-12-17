export interface ScientificReference {
  autores: string;
  ano: number;
  titulo: string;
  periodico: string;
  doi?: string;
  url: string;
  relevancia: string;
}

export interface FAQItem {
  id: string;
  categoria: 'transmissao' | 'sintomas' | 'vacina' | 'cuidados' | 'tratamento';
  pergunta: string;
  resposta: string;
  destaque?: string;
  referencias?: ScientificReference[];
}

export interface ClinicalStage {
  fase: string;
  periodoDias: string;
  descricao: string;
  sinaisPrincipais: string[];
  nivelTransmissibilidade: 'Início de Risco' | 'Risco Máximo' | 'Risco em Declínio' | 'Não Transmissível';
  alertaCuidados: string;
}

export const clinicalStages: ClinicalStage[] = [
  {
    fase: '1. Período de Incubação',
    periodoDias: '3 a 21 dias (média de 6 a 13 dias)',
    descricao: 'Tempo decorrido entre o contato com o vírus e o aparecimento dos primeiros sintomas clínicos. O vírus se multiplica nos gânglios linfáticos regionais antes de atingir a corrente sanguínea.',
    sinaisPrincipais: ['Assintomático', 'Sem lesões visíveis', 'Sem febre nesta fase'],
    nivelTransmissibilidade: 'Início de Risco',
    alertaCuidados: 'Embora a transmissão assintomática seja rara, a vigilância de sintomas é fundamental caso você tenha tido contato desprotegido com alguém diagnosticado.'
  },
  {
    fase: '2. Fase Prodrômica (Início Sistêmico)',
    periodoDias: 'Dias 1 a 3 (quando presente)',
    descricao: 'Primeiros sinais sistêmicos da infecção. Observação pós-2022: no surto de Clado IIb (OMS), 52% a 64% dos pacientes apresentam lesões cutâneas ANTES ou simultaneamente aos sintomas sistêmicos, e nem todos desenvolvem pródromo típico.',
    sinaisPrincipais: [
      'Febre súbita (> 38,5°C)',
      'Linfadenopatia acentuada (ínguas cervicais, inguinais e axilares)',
      'Cefaleia intensa (dor de cabeça frontal)',
      'Mialgia e dor lombar intensa',
      'Fadiga extrema / exaustão'
    ],
    nivelTransmissibilidade: 'Risco Máximo',
    alertaCuidados: 'O vírus já está presente na orofaringe e em mucosas. Inicie isolamento imediato e use máscara cirúrgica caso precise sair para atendimento médico.'
  },
  {
    fase: '3. Fase Eruptiva / Lesões Cutâneas',
    periodoDias: 'Dias 4 a 14 (ou manifestação inicial)',
    descricao: 'Desenvolvimento das lesões na pele e mucosas. Embora a descrição clássica pré-2022 cite progressão sincrônica (Máculas → Pápulas → Vesículas → Pústulas), desde 2022 a erupção frequentemente NÃO ocorre de forma sequencial ou sincrônica: pode iniciar como pseudopústula ou úlcera e apresentar múltiplos estágios simultâneos.',
    sinaisPrincipais: [
      'Lesões em áreas genitais, perianais e orais (frequentes na transmissão íntima)',
      'Lesões na face, palmas das mãos e solas dos pés',
      'Sensação de queimação, prurido (coceira) intensa e dor local',
      'Dor retal intensa ou proctite em casos com acometimento anorretal'
    ],
    nivelTransmissibilidade: 'Risco Máximo',
    alertaCuidados: 'O fluido das vesículas e pústulas possui carga viral altíssima. NÃO estourar, espremer ou coçar as lesões. Mantenha as lesões cobertas com curativo limpo e use roupas folgadas.'
  },
  {
    fase: '4. Formação e Descolamento de Crostas',
    periodoDias: 'Dias 14 a 28 (ou até 4 semanas)',
    descricao: 'As pústulas secam e formam crostas escuras que vão se desprendendo gradualmente. A cicatrização é completa quando todas as crostas caem espontaneamente, revelando uma nova camada de pele íntegra reepitelizada.',
    sinaisPrincipais: [
      'Crostas secas e duras',
      'Descamação cutânea',
      'Despigmentação ou hipocromia temporária no local cicatrizado'
    ],
    nivelTransmissibilidade: 'Risco em Declínio',
    alertaCuidados: 'CRÍTICO: A pessoa AINDA É TRANSMISSÍVEL enquanto houver mesmo que uma única crosta remanescente. O isolamento só deve ser encerrado após a queda total de todas as crostas.'
  },
  {
    fase: '5. Cura e Reepitelização Completa',
    periodoDias: 'Após a queda de 100% das crostas',
    descricao: 'Pele reepitelizada, sem feridas abertas e sem crostas residuais.',
    sinaisPrincipais: ['Pele nova formada', 'Resolução dos sintomas sistêmicos'],
    nivelTransmissibilidade: 'Não Transmissível',
    alertaCuidados: 'Liberação do isolamento. Recomenda-se uso de preservativo nas relações sexuais por até 12 semanas pós-cura como medida de precaução adicional para fluidos genitais.'
  }
];

export const scientificReferences: ScientificReference[] = [
  {
    autores: 'Frey SE, Newman FK, Kennedy JS, et al.',
    ano: 2015,
    titulo: 'Comparison of lyophilized versus liquid modified vaccinia Ankara (MVA-BN) formulations, and evaluation of alternative routes of administration',
    periodico: 'Vaccine (NIH / NIAID Trial)',
    doi: '10.1016/j.vaccine.2015.06.025',
    url: 'https://pubmed.ncbi.nlm.nih.gov/26143613/',
    relevancia: 'Ensaio clínico fundamental que demonstrou que a via intradérmica de 0,1 mL (1/5 da dose subcutânea padrão) induz títulos de anticorpos neutralizantes equivalentes e taxa de soroconversão não inferior a 0,5 mL subcutânea, embasando a estratégia brasileira e do Rio de Janeiro.'
  },
  {
    autores: 'Thornhill JP, Barkati S, Walmsley S, et al.',
    ano: 2022,
    titulo: 'Monkeypox Virus Infection in Humans across 16 Countries — April–June 2022',
    periodico: 'The New England Journal of Medicine (NEJM)',
    doi: '10.1056/NEJMoa2207323',
    url: 'https://www.nejm.org/doi/full/10.1056/NEJMoa2207323',
    relevancia: 'Estudo seminal sobre a dinâmica de transmissão interpessoal no surto global, documentando que 98% dos casos foram em homens cisgênero gays, bissexuais e HSH, destacando a transmissão por contato físico íntimo e a prevalência de lesões anogenitais.'
  },
  {
    autores: 'World Health Organization (WHO)',
    ano: 2024,
    titulo: 'Mpox (monkeypox) — Fact sheet and Global Strategic Preparedness and Response Plan',
    periodico: 'WHO Guidelines & Surveillance Standards',
    url: 'https://www.who.int/news-room/fact-sheets/detail/monkeypox',
    relevancia: 'Diretrizes internacionais atualizadas sobre os períodos de incubação (3 a 21 dias), critérios de fim de isolamento (queda de todas as crostas) e recomendações para vacinação dose-sparing intradérmica.'
  },
  {
    autores: 'Tarín-Vicente EJ, Alemany A, Agud-Dios M, et al.',
    ano: 2022,
    titulo: 'Clinical presentation and virological assessment of monkeypox: a prospective cohort study',
    periodico: 'The Lancet',
    doi: '10.1016/S0140-6736(22)01436-2',
    url: 'https://www.thelancet.com/journals/lancet/article/PIIS0140-6736(22)01436-2/fulltext',
    relevancia: 'Avaliou a cinética de eliminação viral em swabs de lesões, orofaringe e sêmen, correlacionando o período de incubação curto em transmissão íntima e a persistência do DNA viral em crostas.'
  },
  {
    autores: 'Ministério da Saúde do Brasil / DPNI / SVSA',
    ano: 2026,
    titulo: 'Nota Técnica Conjunta nº 403/2026-DPNI/SVSA/MS: Atualização das recomendações de vacinação contra a mpox (pré e pós-exposição)',
    periodico: 'Departamento do Programa Nacional de Imunizações (DPNI/SVSA/MS)',
    url: 'https://www.gov.br/saude/pt-br/centrais-de-conteudo/publicacoes/notas-tecnicas/2026/nota-tecnica-conjunta-no-4032026-dpni-svsa-ms.pdf',
    relevancia: 'Define a vacinação pós-exposição para contatos de 18 a 49 anos com exposição de médio ou alto risco (preferencialmente até 4 dias, podendo ir até 14 dias se assintomáticos) e contraindica a dose intradérmica de 0,1 mL em todas as PVHIV, independentemente do CD4 (todas devem receber 0,5 mL SC).'
  },
  {
    autores: 'PALM007 Writing Group (NIH / NIAID)',
    ano: 2025,
    titulo: 'Tecovirimat for Clade I MPXV Infection in the Democratic Republic of Congo',
    periodico: 'The New England Journal of Medicine (NEJM)',
    doi: '10.1056/NEJMoa2412439',
    url: 'https://www.nejm.org/doi/full/10.1056/NEJMoa2412439',
    relevancia: 'Ensaio clínico randomizado controlado por placebo (PALM 007) que demonstrou ausência de eficácia do tecovirimat na aceleração da resolução das lesões ou clareamento viral em pacientes com mpox Clado I.'
  },
  {
    autores: 'Zucker J, Fischer WA 2nd, Zheng L, et al. (STOMP / ACTG A5418)',
    ano: 2026,
    titulo: 'Tecovirimat for the Treatment of Mpox',
    periodico: 'The New England Journal of Medicine (NEJM)',
    doi: '10.1056/NEJMoa2506495',
    url: 'https://www.nejm.org/doi/full/10.1056/NEJMoa2506495',
    relevancia: 'Ensaio clínico internacional duplo-cego (STOMP) interrompido por futilidade ao comprovar que o tecovirimat não reduziu o tempo de resolução clínica, dor ou carga viral em adultos com mpox Clado II.'
  }
];

export const faqList: FAQItem[] = [
  {
    id: 'faq-1',
    categoria: 'transmissao',
    pergunta: 'Como o vírus da mpox é transmitido na prática?',
    resposta: 'A principal via de transmissão é o contato físico direto e prolongado pele a pele com lesões cutâneas, crostas ou fluidos corporais de uma pessoa infectada. Isso inclui relações sexuais (oral, vaginal ou anal), beijos, abraços e massagens. Também pode ocorrer por contato com fômites (lençóis, toalhas, roupas ou objetos contaminados) e por gotículas respiratórias expelidas em conversas face a face próximas e prolongadas.',
    destaque: 'O contato sexual e íntimo é a via predominante observada no surto atual, devido ao atrito prolongado e contato direto de mucosas.',
    referencias: [scientificReferences[1], scientificReferences[2]]
  },
  {
    id: 'faq-2',
    categoria: 'transmissao',
    pergunta: 'Qual é o período exato em que uma pessoa transmite o vírus?',
    resposta: 'A transmissão se inicia com os primeiros sintomas clínicos (inclusive no período de febre e ínguas) e CONTINUA até que todas as feridas tenham secado, todas as crostas tenham se desprendido e uma nova camada de pele íntegra e saudável tenha se formado por baixo. Esse processo dura em média de 2 a 4 semanas. Enquanto restar uma única crosta, há risco real de transmissão.',
    destaque: 'Mesmo após o desaparecimento da dor e das ínguas, a presença de crostas ainda transmite o vírus.',
    referencias: [scientificReferences[2], scientificReferences[3]]
  },
  {
    id: 'faq-3',
    categoria: 'cuidados',
    pergunta: 'O que devo fazer imediatamente se suspeitar que estou com mpox?',
    resposta: '1. Isole-se imediatamente em um quarto individual em sua casa.\n2. Não compartilhe roupas de cama, toalhas, pratos ou talheres.\n3. Cubra as lesões visíveis com roupas compridas de algodão ou gaze limpa sem apertar.\n4. Use máscara cirúrgica caso precise interagir com outras pessoas no mesmo ambiente ou sair de casa.\n5. Dirija-se a uma Unidade Básica de Saúde (UBS), UPA ou Centro de Testagem e Aconselhamento (CTA) para avaliação médica e coleta do exame de PCR em swab da lesão.\n6. Avise seus contatos íntimos e sexuais dos últimos 21 dias para que monitorem sintomas e busquem vacinação pós-exposição: o Ministério da Saúde recomenda vacinação pós-exposição para pessoas de 18 a 49 anos com exposição de médio ou alto risco a casos suspeitos, prováveis ou confirmados, preferencialmente nos primeiros 4 dias após a exposição (podendo ser realizada até 14 dias, desde que não haja sinais ou sintomas da doença).',
    destaque: 'Não tente remover ou estourar as pústulas. O exame padrão-ouro no SUS é o teste molecular RT-PCR a partir do fluido da lesão. Contatos assintomáticos elegíveis devem buscar a vacinação pós-exposição em até 4 a 14 dias.',
    referencias: [scientificReferences[4]]
  },
  {
    id: 'faq-4',
    categoria: 'vacina',
    pergunta: 'Por que no Rio de Janeiro e em outros estados é utilizada 1/5 da dose (0,1 mL intradérmica)?',
    resposta: 'Devido à escassez global do imunizante MVA-BN (JYNNEOS) produzido em lote limitado na Dinamarca, as autoridades sanitárias do Brasil (Ministério da Saúde e Anvisa), em consonância com a FDA norte-americana e a OMS, autorizaram a aplicação intradérmica de 0,1 mL (exatamente um quinto da dose subcutânea padrão de 0,5 mL). A derme humana é rica em células apresentadoras de antígenos (células de Langerhans e dendríticas), o que gera uma resposta imune de anticorpos neutralizantes robusta e estatisticamente não-inferior à aplicação subcutânea completa, ampliando em 5 vezes o alcance do estoque disponível.',
    destaque: 'A eficácia e segurança da dose de 0,1 mL foi comprovada em ensaios clínicos controlados pelo NIH/NIAID para usuários de PrEP e pessoas imunocompetentes.',
    referencias: [scientificReferences[0], scientificReferences[4]]
  },
  {
    id: 'faq-5',
    categoria: 'vacina',
    pergunta: 'Quem pode tomar a dose fracionada de 0,1 mL e quem deve tomar a dose cheia de 0,5 mL?',
    resposta: 'A dose fracionada intradérmica de 0,1 mL é indicada para usuários de PrEP (Profilaxia Pré-Exposição ao HIV) e profissionais de laboratório que manipulam o vírus, desde que não vivam com HIV nem apresentem imunodeficiências. Por outro lado, o Ministério da Saúde contraindica a dose fracionada de 0,1 mL em TODAS as pessoas vivendo com HIV (PVHIV), independentemente da contagem de linfócitos T-CD4, devido à carência de estudos nessa população. Todas as PVHIV (e demais indivíduos com imunossupressão) devem receber obrigatoriamente a dose cheia de 0,5 mL por via subcutânea (SC).',
    destaque: 'O esquema vacinal completo exige 2 doses com intervalo de 28 dias entre a primeira e a segunda dose. Todas as PVHIV recebem 0,5 mL SC, independentemente do CD4.',
    referencias: [scientificReferences[4]]
  },
  {
    id: 'faq-6',
    categoria: 'vacina',
    pergunta: 'A vacina é oferecida para a população geral em massa no SUS?',
    resposta: 'Não. Pelo protocolo do Ministério da Saúde do Brasil e das Secretarias Estaduais de Saúde, a vacinação contra a mpox não é universal nem em massa. Ela é focalizada e prioritária para os segmentos populacionais de maior risco clínico e epidemiológico: pessoas vivendo com HIV/aids com imunossupressão, usuários cadastrados de PrEP, contatos diretos (profilaxia pós-exposição em até 4 a 14 dias) e profissionais laboratoriais de biossegurança nível 3.',
    destaque: 'Consulte os Centros de Referência em IST/Aids (CTA/SAE) do seu município para checar elegibilidade e agendamento.'
  },
  {
    id: 'faq-6b',
    categoria: 'vacina',
    pergunta: 'Quando a vacina foi liberada para cada população e o que mudou na recente ampliação no Rio de Janeiro e SP?',
    resposta: 'A liberação da vacina MVA-BN no Brasil ocorreu de forma escalonada: em Out/2022 para técnicos de laboratório NB-3; em Mar/2023 pelo PNI nacional para pessoas vivendo com HIV com CD4 < 200 e profilaxia pós-exposição de contatos íntimos; em Ago/2023 autorizou-se a via intradérmica fracionada (0,1 mL) para usuários de PrEP em projetos-piloto de RJ e SP. Recentemente, a Prefeitura do Rio de Janeiro (SMS-Rio) liberou formalmente e de forma ampla as doses remanescentes para todos os usuários em uso de PrEP (com receita ou laudo de até 6 meses que nunca tenham se vacinado) e trabalhadores de saúde expostos, com aplicação nos Super Centros Cariocas (Botafogo, Shopping Nova América e ParkShopping Campo Grande), no CEVAA e na Fiocruz.',
    destaque: 'Usuários de PrEP no Rio de Janeiro podem comparecer aos Super Centros de Vacinação com documento com foto e receita médica/laudo recente de PrEP para receber a primeira dose.'
  },
  {
    id: 'faq-7',
    categoria: 'sintomas',
    pergunta: 'Como diferenciar as lesões da mpox de catapora, sífilis ou herpes?',
    resposta: 'Na apresentação clássica, a mpox costuma ter lesões no mesmo estágio em uma mesma área corporal (ao contrário da catapora, onde coexistem manchas, bolhas e crostas ao mesmo tempo) e linfadenopatia dolorosa. Contudo, desde o surto de Clado IIb em 2022, nem todos os casos seguem essa evolução típica: lesões podem surgir antes dos sintomas sistêmicos, iniciar diretamente como pseudopústulas ou úlceras (inclusive lesão única em área anogenital, confundível com sífilis ou herpes) ou coexistir em estágios diferentes. Por isso, não se deve descartar mpox apenas pela ausência do padrão clássico.',
    destaque: 'Apenas a avaliação clínica e o exame laboratorial por biologia molecular (RT-PCR) podem confirmar com precisão o diagnóstico.',
    referencias: [scientificReferences[1], scientificReferences[2]]
  },
  {
    id: 'faq-8',
    categoria: 'tratamento',
    pergunta: 'Existe remédio específico contra a mpox no Brasil?',
    resposta: 'Não há antiviral específico recomendado para uso rotineiro contra a mpox. Na grande maioria dos casos, a doença é autolimitada e o manejo clínico é sintomático e de suporte (analgésicos para dor e febre, hidratação, manejo de dor anorretal/proctite e higiene rigorosa das lesões com água e sabão neutro para evitar infecção bacteriana secundária). O antiviral Tecovirimat (TPOXX) deixou de ser administrado porque três grandes ensaios clínicos randomizados demonstraram que ele não tem eficácia clínica na redução do tempo de resolução das lesões nem no clareamento viral: PALM 007 (Clado I, publicado no NEJM), STOMP (Clado II, publicado no NEJM) e UNITY (apresentado em congresso científico, aguardando publicação).',
    destaque: 'Evite o uso de pomadas caseiras, álcool ou substâncias irritantes diretamente sobre as lesões abertas. Em casos graves ou imunossuprimidos, procure atendimento hospitalar para suporte clínico especializado.',
    referencias: [scientificReferences[5], scientificReferences[6]]
  },
  {
    id: 'faq-clados',
    categoria: 'transmissao',
    pergunta: 'O que significam Clado I, Clado Ib e Clado IIb do vírus da mpox?',
    resposta: 'Um clado é um ramo genético principal do vírus MPXV. O Clado I (antes associado à África Central/Cuenca do Congo) divide-se em Clado Ia (transmissão zoonótica/intrafamiliar clássica) e Clado Ib (subvariante identificada em 2023–2024 no leste da RDC com transmissão sustentada pessoa a persona, motivo da declaração de ESPII pela OMS em ago/2024). Já o Clado II (antes África Occidental) divide-se em Clado IIa e Clado IIb — este último responsável pelo surto global desde 2022 e pela grande maioria dos casos no Brasil.',
    destaque: 'As vacinas de plataforma MVA (JYNNEOS e a candidata nacional da UFMG) oferecem imunidade cruzada entre os clados, enquanto a vigilância genômica monitora eventual introdução do Clado Ib.',
    referencias: [scientificReferences[2], scientificReferences[5]]
  }
];

export interface MpoxCladeInfo {
  id: string;
  nome: string;
  nomeAnterior: string;
  sublinajes: { codigo: string; resumo: string }[];
  gravidade: string;
  relevanciaBrasil: string;
}

export const mpoxClades: MpoxCladeInfo[] = [
  {
    id: 'clado-1',
    nome: 'Clado I (Ia e Ib)',
    nomeAnterior: 'Antigo clado da África Central / Cuenca do Congo',
    sublinajes: [
      {
        codigo: 'Clado Ia',
        resumo: 'Linhagem clássica na República Democrática do Congo (RDC) e países vizinhos, ligada sobretudo a contato zoonótico e surtos intrafamiliares.'
      },
      {
        codigo: 'Clado Ib',
        resumo: 'Subvariante detectada em 2023–2024 no leste da RDC com mutações associadas à transmissão sustentada pessoa a pessoa (contato íntimo e sexual), motivando a ESPII da OMS em ago/2024.'
      }
    ],
    gravidade: 'Historicamente associado a quadros clínicos mais severos em contextos com menor acesso a suporte hospitalar.',
    relevanciaBrasil: 'Alvo prioritário da vigilância genômica no Brasil e de avaliações específicas de eficácia (como o ensaio PALM 007 para tecovirimat).'
  },
  {
    id: 'clado-2',
    nome: 'Clado II (IIa e IIb)',
    nomeAnterior: 'Antigo clado da África Ocidental',
    sublinajes: [
      {
        codigo: 'Clado IIa',
        resumo: 'Linhagem tradicional endêmica na África Ocidental.'
      },
      {
        codigo: 'Clado IIb',
        resumo: 'Linhagem responsável pelo surto global iniciado em 2022 e pela ampla maioria dos casos notificados no Brasil e nas Américas.'
      }
    ],
    gravidade: 'Associado em geral a menor letalidade comparado ao Clado I, embora possa causar dor intensa, proctite e complicações em imunossuprimidos.',
    relevanciaBrasil: 'Circulação predominante no país; vacinas de plataforma MVA (MVA-BN / UFMG) induzem proteção cruzada contra ambos os clados.'
  }
];

