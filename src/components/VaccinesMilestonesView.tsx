import { useState, useEffect } from 'react';
import type { FC } from 'react';
import { 
  Syringe, 
  Calendar, 
  Building2, 
  AlertCircle, 
  ExternalLink,
  Filter,
  CheckCircle2,
  Users,
  FileText,
  Clock,
  MapPin,
  Sparkles
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip 
} from 'recharts';
import { vaccineMilestones, vaccinePopulationsRelease } from '../data/vaccines';
import type { VaccineMilestone } from '../data/vaccines';
import { officialAlerts } from '../data/alerts';
import type { OfficialAlert } from '../data/alerts';
import { vaccinationSites } from '../data/vaccination_sites';
import type { VaccinationSite } from '../data/vaccination_sites';
import { nationalAcquiredDosesSteps } from '../data/time_series';
import { syncMetadata } from '../data/sync_status';
import { formatDateBrasilia } from '../utils/date_converters';

interface VaccinesMilestonesViewProps {
  selectedUF: string | null;
}

export const VaccinesMilestonesView: FC<VaccinesMilestonesViewProps> = ({
  selectedUF
}) => {
  const [filterTipo, setFilterTipo] = useState<string>('todos');
  const [showAllMilestones, setShowAllMilestones] = useState<boolean>(false);
  const [liveAlerts, setLiveAlerts] = useState<OfficialAlert[]>(officialAlerts);
  const [liveSites, setLiveSites] = useState<VaccinationSite[]>(vaccinationSites);

  useEffect(() => {
    fetch('/data/alerts.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setLiveAlerts(data);
      })
      .catch(() => {});

    fetch('/data/vaccination_sites.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setLiveSites(data);
      })
      .catch(() => {});
  }, []);

  const latestImmunizationAlert = (() => {
    const immAlerts = liveAlerts.filter(
      (a) =>
        a.categoria === 'Imunização' ||
        a.tipo === 'disponibilidade_vacina' ||
        (a.tipo === 'alerta_urgente' && /vacin|dose|estoque|prep|2ª dose|segunda dose/i.test(`${a.titulo} ${a.resumo}`))
    );
    const scoped = selectedUF
      ? immAlerts.filter((a) => a.ufRelacionada === selectedUF || a.ufRelacionada === 'Nacional')
      : immAlerts;
    return scoped[0] || immAlerts[0] || null;
  })();

  const stockSummary = (() => {
    const scopedSites = selectedUF ? liveSites.filter((s) => s.uf === selectedUF) : liveSites;
    return {
      disponivel: scopedSites.filter((s) => s.statusEstoque === 'disponivel').length,
      esgotado: scopedSites.filter((s) => s.statusEstoque === 'esgotado').length,
      emAbastecimento: scopedSites.filter((s) => s.statusEstoque === 'em_abastecimento' || s.statusEstoque === 'previsto').length,
      total: scopedSites.length
    };
  })();

  // Fonte única compartilhada com o painel principal (nationalAcquiredDosesSteps)
  const stepValues = Object.values(nationalAcquiredDosesSteps);
  const totalBrutoAdquirido = stepValues.filter((v) => v > 0).reduce((acc, val) => acc + val, 0);
  const totalBaixasEstoque = Math.abs(stepValues.filter((v) => v < 0).reduce((acc, val) => acc + val, 0));
  const totalAdquiridas = Math.max(0, totalBrutoAdquirido - totalBaixasEstoque);
  const demandaPvhivTarvFrascos = 827000 * 2; // 827 mil PVHIV em TARV * 2 doses (0,5 mL SC obrigatório pela NT 403/2026)
  const demandaPrepFrascosMin = Math.ceil((166159 * 2) / 5); // 166.159 usuários PrEP * 2 doses / 5 (0,1 mL ID teórico)
  const demandaMinimaFrascos = demandaPvhivTarvFrascos + demandaPrepFrascosMin; // 1.720.464 frascos
  const deficitFrascos = Math.max(0, demandaMinimaFrascos - totalAdquiridas);
  const deficitLiquidoSemPerdas = Math.max(0, demandaMinimaFrascos - totalBrutoAdquirido);
  const coberturaPct = demandaMinimaFrascos > 0 ? (totalAdquiridas / demandaMinimaFrascos) * 100 : 0;

  const coveragePieData = [
    { name: 'Disponíveis Líquidas (MS/OPAS)', value: totalAdquiridas, color: '#10b981' },
    ...(totalBaixasEstoque > 0
      ? [{ name: 'Não Aplicadas / Perdas (Cohorte 2023)', value: totalBaixasEstoque, color: '#f43f5e' }]
      : []),
    { name: 'Déficit Estimado (PVHIV TARV + PrEP)', value: deficitLiquidoSemPerdas, color: '#334155' }
  ];

  const filteredMilestones = vaccineMilestones
    .filter((m) => {
      const matchesTipo = filterTipo === 'todos' || m.tipo === filterTipo;
      const matchesUF = !selectedUF || m.estadosEnvolvidos.includes('Nacional') || m.estadosEnvolvidos.includes(selectedUF);
      return matchesTipo && matchesUF;
    })
    .sort((a, b) => b.data.localeCompare(a.data));

  const visibleMilestones = showAllMilestones ? filteredMilestones : filteredMilestones.slice(0, 4);

  const getTipoBadge = (tipo: VaccineMilestone['tipo']) => {
    switch (tipo) {
      case 'aquisicao':
        return { label: 'Aquisição / Chegada', color: 'bg-blue-500/15 text-blue-300 border-blue-500/30' };
      case 'distribuicao':
        return { label: 'Distribuição aos Estados', color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' };
      case 'normativa':
        return { label: 'Diretriz / Nota Técnica', color: 'bg-purple-500/15 text-purple-300 border-purple-500/30' };
      case 'estudo':
        return { label: 'Estudo / Efetividade', color: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' };
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Institucional */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-950 text-emerald-400 border border-emerald-800/60 flex items-center gap-1.5">
            <Syringe className="w-3.5 h-3.5" />
            Vacina MVA-BN (JYNNEOS / Imvanex)
          </span>
          <span className="text-xs text-slate-400">Fabricante: Bavarian Nordic (Dinamarca)</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
          Cronograma de Liberação, Marcos & Estratégia Vacinal
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-4xl">
          Acompanhamento histórico das remessas adquiridas pelo Ministério da Saúde via Fundo Rotatório da OPAS,
          regras de priorização clínica e critérios de aplicação de 1/5 da dose (intradérmica) para usuários de PrEP.
        </p>
      </div>

      {/* Alerta de Destaque Dinâmico: Última Atualização Vacinal Capturada pelo Agente */}
      {latestImmunizationAlert && (
        <div
          className={`rounded-xl p-4.5 space-y-2 border ${
            latestImmunizationAlert.tipo === 'alerta_urgente'
              ? 'bg-gradient-to-r from-rose-950/70 via-slate-900 to-amber-950/60 border-rose-500/40'
              : 'bg-gradient-to-r from-emerald-950/80 via-slate-900 to-cyan-950/80 border-emerald-500/40'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                  latestImmunizationAlert.tipo === 'alerta_urgente'
                    ? 'bg-rose-500 text-slate-950'
                    : 'bg-emerald-500 text-slate-950'
                }`}
              >
                {latestImmunizationAlert.tipo === 'alerta_urgente' ? 'ALERTA DE ESTOQUE' : 'ATUALIZAÇÃO VACINAL'} (
                {formatDateBrasilia(latestImmunizationAlert.dataPublicacao, 'numeric')})
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-950/80 text-slate-300 border border-slate-700">
                {latestImmunizationAlert.ufRelacionada} • {latestImmunizationAlert.orgaoEmissor}
              </span>
              <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                {latestImmunizationAlert.titulo}
              </span>
            </div>
            {stockSummary.total > 0 && (
              <div className="flex items-center gap-2 text-[10px] font-mono text-slate-300 bg-slate-950/70 px-2.5 py-1 rounded border border-slate-800">
                <span className="text-emerald-400">{stockSummary.disponivel} disp.</span>
                <span>•</span>
                <span className="text-rose-400">{stockSummary.esgotado} esgot.</span>
                <span>•</span>
                <span className="text-amber-300">{stockSummary.emAbastecimento} abast.</span>
              </div>
            )}
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">
            {latestImmunizationAlert.resumo}
          </p>
          {latestImmunizationAlert.linkOficial && (
            <a
              href={latestImmunizationAlert.linkOficial}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-300 transition-colors"
            >
              Ver comunicado original <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}

      {/* Seção Estruturada: Cronograma de Liberação por População & Critérios de Elegibilidade */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="border-b border-slate-800/80 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-cyan-400" />
              Cronograma de Liberação por População & Critérios no SUS
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Datas oficiais em que cada público-alvo foi contemplado, documentação necessária e via de administração
            </p>
          </div>
          <span className="text-[11px] font-mono text-cyan-400 bg-cyan-950/80 px-2.5 py-1 rounded border border-cyan-800/60 self-start sm:self-auto">
            {vaccinePopulationsRelease.length} Populações Contempladas
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {vaccinePopulationsRelease.map((pop) => (
            <div 
              key={pop.id} 
              className={`p-4 rounded-xl border transition-all flex flex-col justify-between space-y-3 ${
                pop.id === 'pop-prep' 
                  ? 'bg-slate-950/90 border-cyan-500/50 shadow-lg shadow-cyan-950/30' 
                  : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                    pop.categoria === 'pre_exposicao' ? 'bg-cyan-950 text-cyan-300 border border-cyan-800' :
                    pop.categoria === 'pos_exposicao' ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                    'bg-purple-950 text-purple-300 border border-purple-800'
                  }`}>
                    {pop.categoria === 'pre_exposicao' ? 'Pré-Exposição' :
                     pop.categoria === 'pos_exposicao' ? 'Pós-Exposição (14d)' : 'Ocupacional'}
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/60">
                    {pop.statusLiberacao === 'liberado_ativo' ? 'Liberado / Ativo' : 'Sob Demanda'}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-white leading-snug">
                  {pop.populacao}
                </h4>

                <div className="p-2 rounded bg-slate-900 border border-slate-800/80 space-y-1 text-xs">
                  <div className="flex items-center gap-1.5 text-cyan-300 font-medium">
                    <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>Liberada em: <strong>{pop.dataLiberacao}</strong></span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {pop.marcoTemporal}
                  </p>
                </div>

                <div className="space-y-1 text-xs">
                  <span className="text-slate-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    Critérios de Elegibilidade:
                  </span>
                  <p className="text-[11px] text-slate-300 leading-relaxed pl-4">
                    {pop.criteriosElegibilidade}
                  </p>
                </div>

                <div className="space-y-1 text-xs">
                  <span className="text-slate-400 font-semibold flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    Documentos Obrigatórios:
                  </span>
                  <ul className="list-disc list-inside text-[11px] text-slate-300 space-y-0.5 pl-1">
                    {pop.documentosExigidos.map((doc, dIdx) => (
                      <li key={dIdx} className="leading-snug">{doc}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-800/80 space-y-1.5 text-[11px]">
                <div className="flex items-start gap-1 text-slate-400">
                  <Syringe className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>Esquema:</strong> {pop.esquemaVacinal}</span>
                </div>
                <div className="flex items-start gap-1 text-slate-400">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                  <span><strong>Locais:</strong> {pop.locaisAtendimento}</span>
                </div>
                {pop.detalhesAdicionais && (
                  <p className="text-[10px] text-amber-300/90 italic pt-0.5">
                    * {pop.detalhesAdicionais}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Cálculo de Referência: Demanda dos Grupos Prioritários vs. Vacinas Adquiridas */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="border-b border-slate-800/80 pb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Syringe className="w-4 h-4 text-emerald-400" />
              Cálculo de Referência: Necessidade para Grupos de Risco vs. Vacinas Adquiridas
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Estimativa em frascos padrão (0,5 mL · esquema 2 doses) considerando as regras da Nota Técnica Conjunta nº 403/2026
            </p>
          </div>
          <span className="text-[11px] font-mono text-emerald-300 bg-emerald-950/70 px-2.5 py-1 rounded border border-emerald-800/60">
            Cobertura Líquida Disponível: {coberturaPct.toFixed(1)}%
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Pie Chart sincronizado com nationalAcquiredDosesSteps */}
          <div className="lg:col-span-5 p-4 bg-slate-950 rounded-xl border border-slate-800 flex flex-col items-center">
            <span className="text-xs font-semibold text-slate-200 mb-1 text-center">
              Disponíveis Líquidas ({totalAdquiridas.toLocaleString('pt-BR')} frascos) vs. Demanda Mínima
            </span>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip
                    formatter={(val: any) => `${Number(val).toLocaleString('pt-BR')} frascos`}
                    contentStyle={{ backgroundColor: '#020617', borderColor: '#334155', borderRadius: '0.5rem', fontSize: '11px' }}
                  />
                  <Pie
                    data={coveragePieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={74}
                    paddingAngle={2}
                  >
                    {coveragePieData.map((entry, idx) => (
                      <Cell key={`cov-${idx}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-mono pt-1">
              <span className="flex items-center gap-1.5 text-emerald-300 font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                Disponíveis: {totalAdquiridas.toLocaleString('pt-BR')} ({coberturaPct.toFixed(1)}%)
              </span>
              {totalBaixasEstoque > 0 && (
                <span className="flex items-center gap-1.5 text-rose-300 font-bold">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                  Não aplicadas: −{totalBaixasEstoque.toLocaleString('pt-BR')}
                </span>
              )}
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-700"></span>
                Déficit: {deficitFrascos.toLocaleString('pt-BR')} ({(100 - coberturaPct).toFixed(1)}%)
              </span>
            </div>
          </div>

          {/* Tabela de Referência e Fontes Oficiais */}
          <div className="lg:col-span-7 space-y-3 text-xs">
            <div className="overflow-x-auto bg-slate-950 rounded-xl border border-slate-800 p-3">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3 font-semibold">Grupo Prioritário</th>
                    <th className="py-2 pr-3 font-semibold text-right">População Ref.</th>
                    <th className="py-2 pr-3 font-semibold">Via (NT 403/2026)</th>
                    <th className="py-2 font-semibold text-right">Frascos (2 doses)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-slate-300">
                  <tr>
                    <td className="py-2 pr-3 font-medium text-white">PVHIV em TARV (SUS)</td>
                    <td className="py-2 pr-3 text-right font-mono">827.000</td>
                    <td className="py-2 pr-3 text-amber-300">0,5 mL SC (1:1 obrigatório)</td>
                    <td className="py-2 text-right font-mono font-bold">1.654.000</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 text-slate-400 italic">PVHIV total estimado (Brasil)</td>
                    <td className="py-2 pr-3 text-right font-mono text-slate-400">1.100.000</td>
                    <td className="py-2 pr-3 text-slate-400">0,5 mL SC (1:1)</td>
                    <td className="py-2 text-right font-mono text-slate-400">2.200.000</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 font-medium text-white">Usuários ativos PrEP (out/2026)</td>
                    <td className="py-2 pr-3 text-right font-mono">166.159</td>
                    <td className="py-2 pr-3 text-emerald-300">0,1 mL ID (até 5:1)</td>
                    <td className="py-2 text-right font-mono font-bold">66.464 – 83.080</td>
                  </tr>
                  <tr className="bg-slate-900/60 font-bold text-white">
                    <td className="py-2 pr-3">Demanda mínima (PVHIV TARV + PrEP)</td>
                    <td className="py-2 pr-3 text-right font-mono">993.159</td>
                    <td className="py-2 pr-3 text-cyan-300">Mista (SC + ID)</td>
                    <td className="py-2 text-right font-mono text-cyan-300">1.720.464 – 1.737.080</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
              <strong className="text-slate-300">Fontes oficiais:</strong>
              <a
                href="https://www.gov.br/aids/pt-br"
                target="_blank"
                rel="noreferrer"
                className="text-cyan-400 hover:underline inline-flex items-center gap-1"
              >
                DATHI / Ministério da Saúde (PVHIV, TARV & Painel PrEP) <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href="https://www.gov.br/saude/pt-br/centrais-de-conteudo/publicacoes/notas-tecnicas/2026/nota-tecnica-conjunta-no-4032026-dpni-svsa-ms.pdf"
                target="_blank"
                rel="noreferrer"
                className="text-cyan-400 hover:underline inline-flex items-center gap-1"
              >
                Nota Técnica nº 403/2026-DPNI/SVSA/MS <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Card Explicativo: Por que -18.139 doses da cohorte 2023 não foram aplicadas */}
      <div
        className="bg-slate-900 border border-rose-800/50 rounded-xl p-5 space-y-3"
        data-testid="unapplied-doses-explanation-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            Por que 18.139 doses (−37,7%) da cohorte 2023 não foram aplicadas?
          </h3>
          <span className="text-[11px] font-mono px-2.5 py-0.5 rounded bg-rose-950/70 text-rose-300 border border-rose-800/60">
            48.052 distribuídas • 29.913 aplicadas (62%)
          </span>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          Embora não haja descarte em massa recente em 2026 (cenário atual de escassez), o balanço da primeira campanha nacional (iniciada em março de 2023) apontou que apenas <strong>4 estados</strong> (PA, PE, SE e TO) aplicaram 100% das doses recebidas, enquanto diversos estados aplicaram menos da metade e outros registraram perdas técnicas locais (como RR e PB).
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
            <span className="font-semibold text-rose-300">1. Validade curta pós-descongelamento</span>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Ultracongelada (−60 °C a −40 °C), a vacina MVA-BN dura até 60 meses; porém, após descongelada para sala de vacina (+2 °C a +8 °C), vence em apenas <strong>28 dias</strong> (e em poucas horas após perfurar o frasco).
            </p>
          </div>
          <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
            <span className="font-semibold text-amber-300">2. Queda de casos &amp; critérios rígidos</span>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              A entrega em mar/2023 ocorreu após o recuo da 1ª onda, sob elegibilidade inicial restrita a PVHIV com CD4 &lt; 200 e laboratórios NB-3, tardando a abertura ampla para usuários de PrEP.
            </p>
          </div>
          <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
            <span className="font-semibold text-cyan-300">3. Assimetria &amp; baixa redistribuição</span>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Sem busca ativa suficiente e sem remanejamento interestadual ágil antes do descongelamento, estoques ociosos perderam prazo enquanto polos como RJ e SP enfrentavam alta demanda.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
          <strong className="text-slate-300">Fontes apuradas:</strong>
          <span>Levantamento G1 / Secretarias Estaduais de Saúde (Set/2024: 48.052 dist. vs. 29.913 apl.)</span>
          <a
            href="https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2023/anvisa-prorroga-liberacao-de-vacina-contra-monkeypox-para-uso-pelo-ministerio-da-saude"
            target="_blank"
            rel="noreferrer"
            className="text-cyan-400 hover:underline inline-flex items-center gap-1"
          >
            Anvisa — Prorrogação de validade MVA-BN <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href="https://www.gov.br/saude/pt-br/centrais-de-conteudo/publicacoes/notas-tecnicas/2026/nota-tecnica-conjunta-no-4032026-dpni-svsa-ms.pdf"
            target="_blank"
            rel="noreferrer"
            className="text-cyan-400 hover:underline inline-flex items-center gap-1"
          >
            Ministério da Saúde (DPNI / SVSA — Critérios &amp; Cadeia de Frio) <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Destaque Científico Especial: Estratégia de 1/5 da Dose no Rio de Janeiro e Brasil */}
      <div className="bg-slate-900 border border-cyan-800/60 rounded-xl p-5 space-y-3">
        <div className="flex items-start gap-4">
          <div className="p-2.5 bg-slate-950 border border-cyan-800/80 rounded-lg text-cyan-300 shrink-0 hidden sm:block">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="space-y-3 w-full">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-cyan-950 text-cyan-300 border border-cyan-800/80">
                Estratégia Rio de Janeiro & Nacional
              </span>
              <span className="text-xs text-slate-400">
                Nota Técnica Conjunta nº 403/2026-DPNI/SVSA/MS & Resolução Anvisa
              </span>
            </div>

            <h3 className="text-base font-bold text-white">
              Por que a aplicação de 1/5 da dose (0,1 mL Intradérmica) é igualmente eficaz?
            </h3>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Frente à escassez mundial de doses decorrente da capacidade produtiva limitada internacionalmente, o Ministério da Saúde
              e a Secretaria Municipal de Saúde do Rio de Janeiro (SMS-Rio) adotaram a aplicação por <strong>via intradérmica</strong> no
              volume de <strong>0,1 mL</strong> para usuários de PrEP e profissionais de laboratório sem HIV nem outras imunodeficiências.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                <span className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5 mb-1">
                  <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                  Mecanismo Imunológico
                </span>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  A derme cutânea contém concentração altíssima de células dendríticas e de Langerhans, gerando forte apresentação
                  de antígenos com menor volume de injeção.
                </p>
              </div>

              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5 mb-1">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                    Evidência Clínica (Frey et al.)
                  </span>
                  <p className="text-[11px] text-slate-300 leading-relaxed mb-2">
                    Ensaio clínico do NIH/NIAID (Vaccine 2015) comprovou títulos de anticorpos neutralizantes e soroconversão equivalentes
                    entre 0,1 mL ID e 0,5 mL SC.
                  </p>
                </div>
                <a
                  href="https://pubmed.ncbi.nlm.nih.gov/26143613/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300 hover:underline font-medium pt-1"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span>Fonte: PubMed (NIH / Vaccine 2015)</span>
                </a>
              </div>

              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                <span className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5 mb-1">
                  <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                  Multiplicação de Vidas
                </span>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Cada frasco atende até 5 pessoas em vez de 1 só, expandindo a proteção coletiva e blindando redes
                  sexuais e de convívio íntimo contra a disseminação.
                </p>
              </div>
            </div>

            <div className="p-3 bg-amber-950/20 border border-amber-800/40 rounded-lg text-xs text-amber-200/90 leading-relaxed flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong>Atenção ao esquema integral (0,5 mL SC):</strong> O Ministério da Saúde contraindica a dose fracionada de 0,1 mL em{' '}
                <strong>todas as pessoas vivendo com HIV (PVHIV), independentemente da contagem de CD4</strong>, devido à carência de estudos.
                Todas as PVHIV e pessoas com outras imunodeficiências devem receber <strong>0,5 mL por via subcutânea</strong> em 2 doses, com intervalo de 28 dias.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Controles de Filtro para Milestones */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 p-3 rounded-lg border border-slate-800">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Filter className="w-4 h-4 text-cyan-400" />
          <span>Filtrar por tipo de marco:</span>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            { id: 'todos', label: 'Todos os Marcos' },
            { id: 'distribuicao', label: 'Distribuições' },
            { id: 'aquisicao', label: 'Aquisições' },
            { id: 'normativa', label: 'Normativas Técnicas' },
            { id: 'estudo', label: 'Estudos Científicos' }
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setFilterTipo(btn.id)}
              className={`px-3 py-1.5 rounded-md border transition-colors ${
                filterTipo === btn.id
                  ? 'bg-cyan-600 text-white border-cyan-500 font-medium'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Linha do Tempo de Marcos (Milestones) */}
      <div className="relative pl-6 sm:pl-8 border-l-2 border-slate-800 space-y-5">
        {visibleMilestones.map((milestone, index) => {
          const badge = getTipoBadge(milestone.tipo);

          return (
            <div key={milestone.id} className="relative group">
              {/* Ponto na timeline */}
              <div className="absolute -left-[31px] sm:-left-[39px] top-1.5 w-4 h-4 rounded-full bg-slate-950 border-2 border-cyan-400 group-hover:scale-125 transition-transform"></div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4.5 hover:border-slate-700 transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1 text-xs font-semibold text-slate-300 font-mono">
                      <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                      {new Date(`${milestone.data}T12:00:00`).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric'
                      })}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${badge.color}`}>
                      {badge.label}
                    </span>
                  </div>

                  {milestone.quantidadeDoses !== undefined && milestone.quantidadeDoses !== 0 && (
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded border font-mono ${
                        milestone.quantidadeDoses < 0
                          ? 'text-rose-300 bg-rose-950/50 border-rose-800/60'
                          : 'text-emerald-400 bg-emerald-950/40 border-emerald-800/40'
                      }`}
                    >
                      {milestone.quantidadeDoses < 0
                        ? `${milestone.quantidadeDoses.toLocaleString('pt-BR')} doses não aplicadas`
                        : `${milestone.quantidadeDoses.toLocaleString('pt-BR')} doses`}
                    </span>
                  )}
                </div>

                {milestone.urlFonte ? (
                  <a
                    href={milestone.urlFonte}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm sm:text-base font-bold text-white hover:text-cyan-300 transition-colors inline-flex items-center gap-1.5 mb-1.5 group/mtitle"
                    title={`Acessar estudo / fonte oficial: ${milestone.fonteOficial}`}
                  >
                    <span className="group-hover/mtitle:underline">{milestone.titulo}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-cyan-400 group-hover/mtitle:translate-x-0.5 transition-transform shrink-0" />
                  </a>
                ) : (
                  <h4 className="text-sm sm:text-base font-bold text-white mb-1.5">{milestone.titulo}</h4>
                )}

                <p className="text-xs text-slate-300 leading-relaxed mb-3">
                  {milestone.detalhes}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-3 border-t border-slate-800">
                  <div>
                    <span className="text-slate-400">Público-Alvo: </span>
                    <span className="text-slate-200 font-medium">{milestone.publicoAlvo}</span>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-2">
                    <span className="text-slate-400">Fonte: {milestone.fonteOficial}</span>
                    {milestone.urlFonte && (
                      <a
                        href={milestone.urlFonte}
                        target="_blank"
                        rel="noreferrer"
                        className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium"
                      >
                        Abrir <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>

                {index === 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 font-semibold text-[11px]">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                      Campanha Ativa
                    </span>
                    <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-mono">
                      <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>Próxima atualização correspondente: <strong className="text-cyan-300">{syncMetadata.proximaAtualizacaoPrevista}</strong></span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredMilestones.length > 4 && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setShowAllMilestones((prev) => !prev)}
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300 underline underline-offset-4 cursor-pointer transition-colors"
          >
            {showAllMilestones
              ? 'Ocultar marcos anteriores'
              : `Ver marcos anteriores (+${filteredMilestones.length - 4} registros históricos)`}
          </button>
        </div>
      )}
    </div>
  );
};
