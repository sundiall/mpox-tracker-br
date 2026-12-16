import { useState, useMemo, useEffect } from 'react';
import type { FC } from 'react';
import { 
  Activity, 
  AlertTriangle, 
  ShieldCheck, 
  Syringe, 
  HelpCircle, 
  Building2, 
  Clock, 
  Filter, 
  ExternalLink 
} from 'lucide-react';
import { nationalSummary } from '../data/epidemiology';
import type { NationalSummary, StateEpidemiology } from '../data/epidemiology';
import {
  epidemicTimeSeries,
  ufWeeklyCases as defaultUfWeeklyCases,
  ufWeeklyProvaveis as defaultUfWeeklyProvaveis,
  ufWeeklySuspeitos as defaultUfWeeklySuspeitos,
  ufWeeklyObitos as defaultUfWeeklyObitos,
  nationalAcquiredDosesSteps,
  ufAnnouncedDosesSteps,
  getStatePeriodDeaths
} from '../data/time_series';
import type { EpidemiologicalWeekData } from '../data/time_series';
import { getEpidemiologicalWeekDateRange } from '../utils/date_converters';
import { syncMetadata } from '../data/sync_status';
import { KPICard } from './KPICard';
import { EpidemicCurveChart } from './EpidemicCurveChart';
import { DemographicBreakdownChart } from './DemographicBreakdownChart';
import { SortableStateTable } from './SortableStateTable';
import { StateDrilldownModal } from './StateDrilldownModal';

interface DashboardViewProps {
  states: StateEpidemiology[];
  selectedUF: string | null;
  onSelectUF: (uf: string | null) => void;
  onNavigateToTab: (tab: string) => void;
}

export type TemporalPeriod = 'historico' | 'ano2026' | 'ultimas12s' | 'ultimas5s' | 'personalizado';

export const DashboardView: FC<DashboardViewProps> = ({
  states,
  selectedUF,
  onSelectUF,
  onNavigateToTab
}) => {
  const [liveTimeSeries, setLiveTimeSeries] = useState<EpidemiologicalWeekData[]>(epidemicTimeSeries);
  const [liveUfWeeklyCases, setLiveUfWeeklyCases] = useState<Record<string, Record<string, number>>>(defaultUfWeeklyCases);
  const [liveUfWeeklyProvaveis, setLiveUfWeeklyProvaveis] = useState<Record<string, Record<string, number>>>(defaultUfWeeklyProvaveis);
  const [liveUfWeeklySuspeitos, setLiveUfWeeklySuspeitos] = useState<Record<string, Record<string, number>>>(defaultUfWeeklySuspeitos);
  const [liveUfWeeklyObitos, setLiveUfWeeklyObitos] = useState<Record<string, Record<string, number>>>(defaultUfWeeklyObitos);
  const [liveNationalSummary, setLiveNationalSummary] = useState<NationalSummary>(nationalSummary);
  const [liveStates, setLiveStates] = useState<StateEpidemiology[]>(states);

  useEffect(() => {
    fetch(`/data/time_series.json?t=${Date.now()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.epidemicTimeSeries && Array.isArray(data.epidemicTimeSeries) && data.epidemicTimeSeries.length > 0) {
          setLiveTimeSeries(data.epidemicTimeSeries);
        }
        if (data?.ufWeeklyCases && typeof data.ufWeeklyCases === 'object') {
          setLiveUfWeeklyCases(data.ufWeeklyCases);
        }
        if (data?.ufWeeklyProvaveis && typeof data.ufWeeklyProvaveis === 'object') {
          setLiveUfWeeklyProvaveis(data.ufWeeklyProvaveis);
        }
        if (data?.ufWeeklySuspeitos && typeof data.ufWeeklySuspeitos === 'object') {
          setLiveUfWeeklySuspeitos(data.ufWeeklySuspeitos);
        }
        if (data?.ufWeeklyObitos && typeof data.ufWeeklyObitos === 'object') {
          setLiveUfWeeklyObitos(data.ufWeeklyObitos);
        }
      })
      .catch(() => {});

    fetch(`/data/epidemiology.json?t=${Date.now()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.nationalSummary && typeof data.nationalSummary === 'object') {
          setLiveNationalSummary(data.nationalSummary);
        }
        if (data?.statesData && Array.isArray(data.statesData) && data.statesData.length > 0) {
          setLiveStates(data.statesData);
        }
      })
      .catch(() => {});
  }, []);

  const allWeeks = useMemo(() => liveTimeSeries.map((d) => d.semana), [liveTimeSeries]);
  const firstWeek = useMemo(() => (allWeeks.length > 0 ? allWeeks[0] : ''), [allWeeks]);
  const latestWeek = useMemo(() => (allWeeks.length > 0 ? allWeeks[allWeeks.length - 1] : ''), [allWeeks]);
  const firstYear = firstWeek ? firstWeek.slice(0, 4) : '';
  const latestYear = latestWeek ? latestWeek.slice(0, 4) : '';

  const formatWeekLabel = (w: string) => {
    const m = w.match(/^(\d{4})-SE(\d{1,2})$/);
    if (!m) return w;
    return `SE ${m[2]}/${m[1]}`;
  };

  const [inspectingState, setInspectingState] = useState<StateEpidemiology | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<TemporalPeriod>('historico');
  const [customStartWeekOverride, setCustomStartWeekOverride] = useState<string | null>(null);
  const [customEndWeekOverride, setCustomEndWeekOverride] = useState<string | null>(null);
  const customStartWeek = customStartWeekOverride ?? firstWeek;
  const customEndWeek = customEndWeekOverride ?? latestWeek;
  const setCustomStartWeek = (w: string) => setCustomStartWeekOverride(w);
  const setCustomEndWeek = (w: string) => setCustomEndWeekOverride(w);

  // Estados em ordem alfabética estrita para o seletor superior
  const sortedStates = useMemo(() => {
    return [...liveStates].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [liveStates]);

  const currentState = selectedUF ? liveStates.find((s) => s.uf === selectedUF) : null;
  const stateWeight = (selectedUF && currentState && liveNationalSummary.totalConfirmados > 0)
    ? (currentState.casosConfirmados / liveNationalSummary.totalConfirmados)
    : 1.0;

  // Definição unificada do intervalo temporal compartilhado por todas as tarjetas e gráficos
  const periodConfig = useMemo(() => {
    let start = firstWeek;
    let end = latestWeek;
    let nome = 'Série Histórica Completa';
    let label = `${formatWeekLabel(firstWeek)} a ${formatWeekLabel(latestWeek)}`;

    switch (selectedPeriod) {
      case 'ano2026': {
        const yearStart = allWeeks.find((w) => w.startsWith(`${latestYear}-`)) || `${latestYear}-SE01`;
        start = yearStart;
        end = latestWeek;
        nome = `Ano Corrente ${latestYear}`;
        label = `SE 01/${latestYear} a ${formatWeekLabel(latestWeek)}`;
        break;
      }
      case 'ultimas12s': {
        const idx = allWeeks.indexOf(latestWeek);
        const startIdx = Math.max(0, idx - 11);
        start = allWeeks[startIdx] || firstWeek;
        end = latestWeek;
        nome = 'Últimas 12 Semanas';
        label = `${formatWeekLabel(start)} a ${formatWeekLabel(end)}`;
        break;
      }
      case 'ultimas5s': {
        const idx = allWeeks.indexOf(latestWeek);
        const startIdx = Math.max(0, idx - 4);
        start = allWeeks[startIdx] || firstWeek;
        end = latestWeek;
        nome = 'Últimas 5 Semanas';
        label = `${formatWeekLabel(start)} a ${formatWeekLabel(end)}`;
        break;
      }
      case 'personalizado':
        start = customStartWeek <= customEndWeek ? customStartWeek : customEndWeek;
        end = customStartWeek <= customEndWeek ? customEndWeek : customStartWeek;
        nome = 'Período Personalizado';
        label = `${start} a ${end}`;
        break;
      case 'historico':
      default:
        start = firstWeek;
        end = latestWeek;
        nome = 'Série Histórica Completa';
        label = `${formatWeekLabel(firstWeek)} a ${formatWeekLabel(latestWeek)}`;
        break;
    }

    const slice = liveTimeSeries.filter((d) => d.semana >= start && d.semana <= end);
    const casosNacionais = slice.reduce(
      (acc, d) => acc + (d.casosConfirmados ?? Math.max(0, d.casosNovos - (d.casosProvaveis ?? 0))),
      0
    );
    const obitosNacionais = slice.reduce((acc, d) => acc + d.obitosNovos, 0);
    const provaveisNacionais = slice.reduce((acc, d) => acc + (d.casosProvaveis ?? 0), 0);

    return {
      start,
      end,
      label,
      nome,
      casosNacionais: selectedPeriod === 'historico' ? liveNationalSummary.totalConfirmados : casosNacionais,
      provaveisNacionais: selectedPeriod === 'historico' ? liveNationalSummary.totalProvaveis : provaveisNacionais,
      obitosNacionais: selectedPeriod === 'historico' ? liveNationalSummary.totalObitos : obitosNacionais,
      dosesNacionais: selectedPeriod === 'historico' ? liveNationalSummary.totalDosesAplicadas : null,
      periodScale: liveNationalSummary.totalConfirmados > 0 ? casosNacionais / liveNationalSummary.totalConfirmados : 1
    };
  }, [selectedPeriod, customStartWeek, customEndWeek, firstWeek, latestWeek, latestYear, allWeeks, liveTimeSeries, liveNationalSummary]);

  // Métricas dinamicamente calculadas para o período e território ativos
  const ufPeriodBreakdown = useMemo(() => {
    if (!selectedUF) return null;
    const ufMap = liveUfWeeklyCases[selectedUF];
    if (!ufMap) return null;
    const ufProvMap = liveUfWeeklyProvaveis[selectedUF] || {};
    let total = 0;
    let provaveis = 0;
    for (const d of liveTimeSeries) {
      if (d.semana >= periodConfig.start && d.semana <= periodConfig.end) {
        total += ufMap[d.semana] ?? 0;
        provaveis += ufProvMap[d.semana] ?? 0;
      }
    }
    return { confirmados: Math.max(0, total - provaveis), provaveis };
  }, [selectedUF, liveUfWeeklyCases, liveUfWeeklyProvaveis, liveTimeSeries, periodConfig.start, periodConfig.end]);

  const totalConfirmados = selectedUF 
    ? (selectedPeriod === 'historico'
        ? (currentState?.casosConfirmados || 0)
        : (ufPeriodBreakdown ? ufPeriodBreakdown.confirmados : Math.round(periodConfig.casosNacionais * stateWeight)))
    : periodConfig.casosNacionais;

  const totalProvaveis = selectedUF 
    ? (selectedPeriod === 'historico'
        ? (currentState?.casosProvaveis || 0)
        : (ufPeriodBreakdown ? ufPeriodBreakdown.provaveis : Math.round(periodConfig.provaveisNacionais * stateWeight)))
    : periodConfig.provaveisNacionais;

  // Mesma regra de consolidação oficial do semáforo: exclui semana em curso ou antes da terça-feira (+60h) e usa janela de 3 semanas fechadas
  const suspeitosUltimas3Semanas = useMemo(() => {
    const consolidated = liveTimeSeries.filter((d) => d.statusConsolidacao !== 'preliminar_em_curso');
    let closedSeries = consolidated;
    if (consolidated.length > 0) {
      const last = consolidated[consolidated.length - 1];
      const range = getEpidemiologicalWeekDateRange(last.ano, last.semanaNum);
      const consolidationDate = new Date(range.endDate.getTime() + 60 * 3600000);
      if (Date.now() <= consolidationDate.getTime()) {
        closedSeries = consolidated.slice(0, -1);
      }
    }
    const last3 = closedSeries.slice(-3);
    const ufSuspMap = selectedUF ? (liveUfWeeklySuspeitos[selectedUF] || {}) : null;
    const values = last3.map((d) => (ufSuspMap ? (ufSuspMap[d.semana] ?? 0) : (d.casosSuspeitos ?? 0)));
    const total = values.reduce((acc, v) => acc + v, 0);
    const periodoLabel =
      last3.length >= 2
        ? `${formatWeekLabel(last3[0].semana)} a ${formatWeekLabel(last3[last3.length - 1].semana)}`
        : last3.length === 1
        ? formatWeekLabel(last3[0].semana)
        : periodConfig.label;
    return { total, periodoLabel, values };
  }, [liveTimeSeries, selectedUF, liveUfWeeklySuspeitos, periodConfig.label]);

  const totalObitos = selectedUF
    ? (selectedPeriod === 'historico'
        ? (currentState?.obitos || 0)
        : getStatePeriodDeaths(selectedUF, periodConfig.start, periodConfig.end, liveUfWeeklyObitos))
    : periodConfig.obitosNacionais;

  const vacinasAdquiridas = useMemo(() => {
    const stepMap = selectedUF ? ufAnnouncedDosesSteps[selectedUF] : nationalAcquiredDosesSteps;
    if (!stepMap) return null;
    let total = 0;
    for (const [semana, qty] of Object.entries(stepMap)) {
      if (semana >= periodConfig.start && semana <= periodConfig.end) {
        total += qty;
      }
    }
    return total;
  }, [selectedUF, periodConfig.start, periodConfig.end]);

  const taxaLetalidade = totalConfirmados > 0 ? (totalObitos / totalConfirmados) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Banner Institucional & Filtros Globais Unificados (Período e Estado) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-950 text-cyan-400 border border-cyan-800/60">
                Vigilância Epidemiológica Unificada
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Semana Atual: <strong className="text-cyan-300">{formatWeekLabel(latestWeek)}</strong> • Dados consolidados até {syncMetadata.ultimaAtualizacaoFormatada.split(' ')[0]}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Painel de Monitoramento Epidemiológico & Resposta à Mpox
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Consolidação analítica de dados abertos do Ministério da Saúde (CNIE/SVSA/DATHI) e Fiocruz.
              Todas as métricas, cartões e gráficos compartilham filtros sincronizados de território e intervalo temporal.
            </p>
            {/* Chips de Acesso Direto às Fontes Primárias Oficiais */}
            <div className="flex flex-wrap items-center gap-2 pt-1.5">
              <span className="text-[11px] text-slate-400 font-semibold">Fontes Auditáveis:</span>
              <a
                href="https://www.gov.br/saude/pt-br/composicao/svsa/cnie/painel-mpox"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800/90 text-cyan-300 hover:bg-slate-700 border border-slate-700 transition-colors"
              >
                Painel Gov.br (CNIE) <ExternalLink className="w-2.5 h-2.5" />
              </a>
              <a
                href="https://app.powerbi.com/view?r=eyJrIjoiYTU1Zjg4OGUtNjA1ZC00NTBkLTg1NzAtZjljOTNmMmNkM2ZiIiwidCI6IjlhNTU0YWQzLWI1MmItNDg2Mi1hMzZmLTg0ZDg5MWU1YzcwNSJ9"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800/90 text-emerald-300 hover:bg-slate-700 border border-slate-700 transition-colors"
              >
                PowerBI Oficial MS <ExternalLink className="w-2.5 h-2.5" />
              </a>
              <a
                href="https://opendatasus.saude.gov.br/dataset/notificacoes-de-mpox"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800/90 text-indigo-300 hover:bg-slate-700 border border-slate-700 transition-colors"
              >
                OpenDataSUS (Sinan) <ExternalLink className="w-2.5 h-2.5" />
              </a>
              <a
                href="https://www.who.int/emergencies/situations/mpox-outbreak"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800/90 text-amber-300 hover:bg-slate-700 border border-slate-700 transition-colors"
              >
                OMS (WHO) <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>

            {/* Timestamps de Atualização da SVSA/MS */}
            <div className="flex flex-wrap items-center gap-2 pt-2 text-xs">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/70 border border-emerald-500/40 text-[11px] text-emerald-300 font-semibold shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Campanha Ativa</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px]">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span className="text-slate-400">Última atualização:</span>
                <strong className="text-slate-200 font-mono">{syncMetadata.ultimaAtualizacaoFormatada}</strong>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px]">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-slate-400">Próxima prevista:</span>
                <strong className="text-cyan-300 font-mono">{syncMetadata.proximaAtualizacaoPrevista}</strong>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={() => onNavigateToTab('guia')}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-colors flex items-center gap-1.5"
            >
              <HelpCircle className="w-4 h-4" />
              Guia Clínico & Sintomas
            </button>
            <button
              onClick={() => onNavigateToTab('postos')}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center gap-1.5"
            >
              <Building2 className="w-4 h-4" />
              Onde se Vacinar (Rede SUS)
            </button>
          </div>
        </div>

        {/* Barra de Filtros Unificados: Intervalo Temporal + Território */}
        <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Seletor de Período Temporal Compartilhado */}
          <div className="flex items-center gap-2">
            <span className="text-slate-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              Período de Dados:
            </span>
            <div className="flex flex-wrap gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
              {[
                { id: 'historico', label: `Série Histórica (${firstYear}–${latestYear})` },
                { id: 'ano2026', label: `Ano ${latestYear} (SE 01–${latestWeek.replace(`${latestYear}-SE`, '')})` },
                { id: 'ultimas12s', label: 'Últimas 12 Semanas' },
                { id: 'ultimas5s', label: 'Últimas 5 Semanas' },
                { id: 'personalizado', label: 'Personalizado' }
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedPeriod(p.id as TemporalPeriod)}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    selectedPeriod === p.id
                      ? 'bg-cyan-600 text-white font-medium shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Seletores de Semanas Específicas quando Personalizado estiver ativo */}
            {selectedPeriod === 'personalizado' && (
              <div className="flex items-center gap-1.5 bg-slate-950/80 px-2 py-1 rounded-lg border border-cyan-800/60 text-slate-300">
                <span className="text-[11px] text-slate-400">De:</span>
                <select
                  value={customStartWeek}
                  onChange={(e) => setCustomStartWeek(e.target.value)}
                  className="bg-slate-900 border border-slate-700 text-xs text-cyan-300 rounded px-1.5 py-0.5 font-mono focus:outline-none focus:border-cyan-500"
                >
                  {allWeeks.map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
                <span className="text-[11px] text-slate-400">Até:</span>
                <select
                  value={customEndWeek}
                  onChange={(e) => setCustomEndWeek(e.target.value)}
                  className="bg-slate-900 border border-slate-700 text-xs text-cyan-300 rounded px-1.5 py-0.5 font-mono focus:outline-none focus:border-cyan-500"
                >
                  {allWeeks.map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Seletor de Estado em Ordem Alfabética */}
          <div className="flex items-center gap-2">
            <span className="text-slate-400 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5 text-cyan-400" />
              Território:
            </span>
            <select
              value={selectedUF || 'todos'}
              onChange={(e) => onSelectUF(e.target.value === 'todos' ? null : e.target.value)}
              className="bg-slate-950 border border-slate-700 text-xs text-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-cyan-500 font-medium"
            >
              <option value="todos">🇧🇷 Brasil Inteiro (Consolidado)</option>
              {sortedStates.map((s) => (
                <option key={s.uf} value={s.uf}>
                  {s.nome} ({s.uf})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Grid de KPIs: Todas as tarjetas compartilham exatamente as mesmas datas de início e fim */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        <KPICard
          titulo="Casos Confirmados"
          valor={totalConfirmados}
          periodo={periodConfig.label}
          subtexto={selectedUF ? `Em ${currentState?.nome} (+ ${totalProvaveis} prováveis)` : `+ ${totalProvaveis} prováveis no período`}
          icon={Activity}
          destaqueCor="cyan"
          badge={{ texto: selectedUF ? `${currentState?.uf} • ${periodConfig.nome}` : periodConfig.nome, tipo: 'neutro' }}
        />

        <KPICard
          titulo="Suspeitos em Investigação (3 Sem.)"
          valor={suspeitosUltimas3Semanas.total}
          periodo={suspeitosUltimas3Semanas.periodoLabel}
          subtexto={
            selectedUF
              ? `Aguardando laudo/descarte PCR em ${currentState?.uf} • Não somados aos confirmados`
              : 'Aguardando laudo/descarte PCR no Sinan • Não somados aos confirmados'
          }
          icon={AlertTriangle}
          destaqueCor="amber"
          badge={{ texto: `${selectedUF ? currentState?.uf : 'Brasil'} • Últ. 3 Sem.`, tipo: 'alerta' }}
        />

        <KPICard
          titulo="Óbitos Confirmados"
          valor={totalObitos}
          periodo={periodConfig.label}
          subtexto={`Taxa de letalidade no recorte: ${taxaLetalidade.toFixed(2)}%`}
          icon={ShieldCheck}
          destaqueCor="purple"
          badge={{
            texto: `${selectedUF ? currentState?.uf : 'Brasil'} • Let. ${taxaLetalidade.toFixed(2)}%`,
            tipo: totalObitos > 0 ? 'alerta' : 'positivo'
          }}
        />

        <KPICard
          titulo={selectedUF ? `Remessas Anunciadas (${selectedUF})` : 'Vacinas Disponíveis (Líquido MS)'}
          valor={vacinasAdquiridas !== null ? vacinasAdquiridas : 'N/D'}
          periodo={periodConfig.label}
          subtexto={
            vacinasAdquiridas === null
              ? `Sem repasse individual publicado para ${currentState?.uf}. Não há dado real de doses aplicadas (RNDS).`
              : 'Desconta −18.139 doses não aplicadas/perdidas da cohorte 2023 (set/2024). Pela NT nº 403/2026 (0,1 mL ID), 1 frasco rende até 5 doses.'
          }
          icon={Syringe}
          destaqueCor="emerald"
          badge={
            vacinasAdquiridas === null
              ? { texto: `${currentState?.uf} • Sem repasse`, tipo: 'neutro' }
              : { texto: `${selectedUF ? currentState?.uf : 'Brasil'} • Até 5x ID (0,1 mL)`, tipo: 'positivo' }
          }
        />
      </div>

      {/* Nota Metodológica: Reporte Tardio (SINAN) & Casos Suspeitos sem Baixa */}
      <div className="bg-amber-950/20 border border-amber-500/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5 text-slate-300">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong className="text-amber-300">Nota sobre Atraso de Notificação & Suspeitos sem Baixa:</strong>{' '}
            As semanas recentes no SINAN apresentam subregistro temporário por reporte tardio (completitud média de{' '}
            <strong className="text-slate-100">62,0%</strong> em <code className="text-cyan-300">d=1</code> e{' '}
            <strong className="text-slate-100">87,6%</strong> em <code className="text-cyan-300">d=2</code>; consolidação em{' '}
            <code className="text-cyan-300">d ≥ 3</code>). Além disso, notificações suspeitas frequentemente permanecem abertas sem baixa/descarte
            oportuno ({nationalSummary.totalSuspeitos.toLocaleString('pt-BR')} suspeitos acumulados), razão pela qual não são somadas aos confirmados.
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigateToTab('nowcasting')}
          className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 transition-colors shrink-0 cursor-pointer flex items-center gap-1 self-start sm:self-center"
        >
          <span>Ver achados de Nowcasting</span>
          <ExternalLink className="w-3 h-3" />
        </button>
      </div>

      {/* Gráfico 1: Curva Epidêmica com Doses Aplicadas Superpostas, Hitos e Notas */}
      <EpidemicCurveChart 
        timeSeries={liveTimeSeries}
        ufWeeklyCases={liveUfWeeklyCases}
        ufWeeklyProvaveis={liveUfWeeklyProvaveis}
        selectedUF={selectedUF} 
        onSelectUF={onSelectUF} 
        startWeek={periodConfig.start}
        endWeek={periodConfig.end}
        periodLabel={periodConfig.label}
        selectedPeriod={selectedPeriod}
        onSelectPeriod={(p) => setSelectedPeriod(p as TemporalPeriod)}
        customStartWeek={customStartWeek}
        onSelectCustomStartWeek={setCustomStartWeek}
        customEndWeek={customEndWeek}
        onSelectCustomEndWeek={setCustomEndWeek}
      />

      {/* Gráfico 2: Perfil Sociodemográfico, Sintomas/Lesões e Imunologia com Donuts */}
      <DemographicBreakdownChart 
        selectedUF={selectedUF} 
        onSelectUF={onSelectUF} 
        periodTotalCases={totalConfirmados}
        periodTotalDeaths={totalObitos}
        periodLabel={periodConfig.label}
      />

      {/* Tabela Navegável com Tabs por Cada Região e Colorimetria Mantida */}
      <SortableStateTable 
        states={liveStates} 
        onOpenStateInspector={(state) => setInspectingState(state)} 
        selectedPeriod={selectedPeriod}
        periodLabel={periodConfig.label}
        periodScale={periodConfig.periodScale}
      />

      {/* Modal / Inspector de Estado Selecionado */}
      {inspectingState && (
        <StateDrilldownModal 
          state={inspectingState} 
          onClose={() => setInspectingState(null)} 
        />
      )}
    </div>
  );
};
