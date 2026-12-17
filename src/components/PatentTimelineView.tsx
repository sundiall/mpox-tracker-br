import { useState } from 'react';
import type { FC } from 'react';
import {
  Scale,
  Building2,
  CheckCircle2,
  ArrowRight,
  Globe2,
  ShieldAlert,
  FileText,
  FlaskConical,
  AlertTriangle
} from 'lucide-react';
import {
  vaccinePatentTimelineEvents,
  brazilStrategicPaths,
  mgVaccineDevelopment
} from '../data/vaccines_patent_timeline';
import type { PatentTimelineCategory, PatentTimelineEvent } from '../data/vaccines_patent_timeline';

const CATEGORY_META: Record<PatentTimelineCategory, { label: string; color: string; badgeClass: string }> = {
  patente: {
    label: 'Patente Base',
    color: '#10b981',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
  },
  evergreening: {
    label: 'Evergreening',
    color: '#f59e0b',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30'
  },
  estoque_br: {
    label: 'Estoque Brasil',
    color: '#f43f5e',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
  },
  trials_assimetria: {
    label: 'Trials & Assimetria',
    color: '#a855f7',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30'
  },
  caminhos_br: {
    label: 'Caminhos Brasil',
    color: '#22d3ee',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
  }
};

// Coordenadas gráficas por evento (eixo X comprimido por eras para leitura limpa sem sobreposição)
const NODE_POSITIONS: Record<string, { x: number; lane: 'top' | 'bottom'; tier: 1 | 2; short: string }> = {
  'pat-1953': { x: 64, lane: 'top', tier: 1, short: 'Ankara → Munique' },
  'pat-1954-1968': { x: 158, lane: 'top', tier: 2, short: 'Anton Mayr (MVA)' },
  'pat-2001-11': { x: 258, lane: 'top', tier: 1, short: 'WO0242480 / BRPI' },
  'pat-2000-2019': { x: 328, lane: 'bottom', tier: 1, short: 'BARDA/NIH & Trials' },
  'pat-2021-2022': { x: 405, lane: 'top', tier: 2, short: 'Base Vencida (20a)' },
  'pat-2022-10-ufmg': { x: 505, lane: 'bottom', tier: 2, short: 'Início MG (UFMG)' },
  'pat-2024-12-sii': { x: 625, lane: 'top', tier: 1, short: 'SII Índia (Licença)' },
  'pat-2024-2026-trials': { x: 705, lane: 'bottom', tier: 2, short: 'África & UNITY' },
  'pat-2026-01-eurofarma': { x: 785, lane: 'bottom', tier: 1, short: 'Eurofarma Vimkunya' },
  'pat-caminhos-br': { x: 870, lane: 'bottom', tier: 2, short: 'Lei 14.200 / PDP' },
  'pat-2027-2030-ufmg': { x: 945, lane: 'bottom', tier: 1, short: 'Prev. Vacina MG' },
  'pat-2028-2031': { x: 955, lane: 'top', tier: 1, short: 'Processo (2028–31)' },
  'pat-2043-2044': { x: 1052, lane: 'top', tier: 2, short: 'Codorniz (2043–44)' }
};

export const PatentTimelineView: FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<'todos' | PatentTimelineCategory>('todos');
  const [selectedEventId, setSelectedEventId] = useState<string>('pat-2021-2022');

  const filteredEvents =
    selectedCategory === 'todos'
      ? vaccinePatentTimelineEvents
      : vaccinePatentTimelineEvents.filter((ev) => ev.categoria === selectedCategory);

  const activeEvent: PatentTimelineEvent =
    filteredEvents.find((ev) => ev.id === selectedEventId) ||
    filteredEvents[0] ||
    vaccinePatentTimelineEvents[0];

  const axisY = 188;

  return (
    <div className="space-y-6" data-testid="patent-timeline-view">
      {/* Cabeçalho Institucional da Aba */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-950/80 text-amber-300 border border-amber-700/60 flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5" />
              História das Patentes MVA-BN &amp; Soberania no Brasil
            </span>
            <span className="text-xs font-mono text-slate-400">
              Lei nº 14.200/2021 (Art. 71 LPI) • Acordo TRIPS Art. 31
            </span>
          </div>
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
          Evolução da Patente (1953–2044), Assimetria Global e Caminhos para o Brasil
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-4xl">
          Rastreamento histórico da cepa Ankara (desenvolvida com verba pública alemã e financiada por contratos dos EUA),
          o vencimento da patente base em 2021–2022, a extensão por patentes secundárias (<em>evergreening</em>) e as alternativas
          regulatórias, produtivas e jurídicas para ampliar o acesso no SUS.
        </p>

        {/* 4 KPIs de Patentes & Cobertura */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-slate-400">Origem Pública (MVA)</span>
            <div className="text-sm font-bold text-emerald-400">1953–1968 (Alemanha)</div>
            <p className="text-[11px] text-slate-400">&gt;516 passagens por Anton Mayr (Munique) + bilhões BARDA/NIH</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-slate-400">Patente Base (BRPI0115533)</span>
            <div className="text-sm font-bold text-emerald-300">Vencida em 2021–2022</div>
            <p className="text-[11px] text-slate-400">Depósito nov/2001 (20 anos) • Cepa original sem proteção primária</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-amber-900/50 space-y-1">
            <span className="text-slate-400">Evergreening &amp; Know-How</span>
            <div className="text-sm font-bold text-amber-300">2028–2031 / 2043–2044</div>
            <p className="text-[11px] text-slate-400">US7,964,395 / US8,268,329 + codorniz WO2024188801A1</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-900/50 space-y-1">
            <span className="text-slate-400">Cobertura Aplicada (Comparativo)</span>
            <div className="text-sm font-bold text-cyan-300">Brasil ~0,009% da população</div>
            <p className="text-[11px] text-slate-400">EUA ~0,236% / UK ~0,175% (uso + reservas) vs. remessas de 25 mil no SUS</p>
          </div>
        </div>
      </div>

      {/* Linha do Tempo GRÁFICA Interativa (SVG) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-cyan-400" />
              Linha do Tempo Gráfica: Patente, Evergreening &amp; Caminhos Brasil (1953 → 2044)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Faixa superior: Propriedade Intelectual &amp; Patentes • Faixa inferior: Ensaios, Estoque Brasil &amp; Estratégia Legal. Clique em qualquer nó.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => setSelectedCategory('todos')}
              className={`px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                selectedCategory === 'todos'
                  ? 'bg-cyan-600 text-white border-cyan-500 font-semibold'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
              }`}
            >
              Todos ({vaccinePatentTimelineEvents.length})
            </button>
            {(Object.keys(CATEGORY_META) as PatentTimelineCategory[])
              .filter((cat) => vaccinePatentTimelineEvents.some((ev) => ev.categoria === cat))
              .map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-cyan-600 text-white border-cyan-500 font-semibold'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
              >
                {CATEGORY_META[cat].label}
              </button>
            ))}
          </div>
        </div>

        {/* SVG Gráfico da Linha do Tempo */}
        <div className="w-full overflow-x-auto bg-slate-950 border border-slate-800 rounded-xl p-3">
          <svg
            viewBox="0 0 1140 355"
            className="w-full min-w-[900px] h-[340px] block select-none"
            role="img"
            aria-label="Linha do tempo gráfica da evolução da patente MVA-BN e caminhos para o Brasil"
          >
            {/* Bandas de Eras */}
            <rect x="20" y="18" width="180" height="318" rx="10" fill="#10b981" fillOpacity="0.06" stroke="#10b981" strokeOpacity="0.18" />
            <text x="110" y="36" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="700">
              1953–1970s · ORIGEM PÚBLICA
            </text>

            <rect x="210" y="18" width="245" height="318" rx="10" fill="#38bdf8" fillOpacity="0.05" stroke="#38bdf8" strokeOpacity="0.18" />
            <text x="332" y="36" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontWeight="700">
              2001–2022 · PATENTE BASE (20 ANOS)
            </text>

            <rect x="465" y="18" width="655" height="318" rx="10" fill="#f59e0b" fillOpacity="0.05" stroke="#f59e0b" strokeOpacity="0.18" />
            <text x="792" y="36" textAnchor="middle" fill="#fcd34d" fontSize="11" fontWeight="700">
              2022–2044 · EVERGREENING, VACINA MG &amp; CAMINHOS BRASIL
            </text>

            {/* Rótulos das duas trilhas */}
            <text x="30" y="54" fill="#94a3b8" fontSize="10" fontWeight="600">
              ▲ TRILHA SUPERIOR: PROPRIEDADE INTELECTUAL &amp; PATENTES
            </text>
            <text x="30" y="330" fill="#94a3b8" fontSize="10" fontWeight="600">
              ▼ TRILHA INFERIOR: ENSAIOS CLÍNICOS, BRASIL &amp; AÇÕES ESTRATÉGICAS
            </text>

            {/* Eixo Horizontal Principal */}
            <line x1="30" y1={axisY} x2="1110" y2={axisY} stroke="#475569" strokeWidth="3" strokeLinecap="round" />

            {/* Nós Gráficos */}
            {vaccinePatentTimelineEvents.map((ev) => {
              const pos = NODE_POSITIONS[ev.id];
              if (!pos) return null;
              const isVisible = selectedCategory === 'todos' || ev.categoria === selectedCategory;
              const isSelected = ev.id === activeEvent.id;
              const meta = CATEGORY_META[ev.categoria];
              const yOffset = pos.tier === 1 ? 42 : 82;
              const nodeY = pos.lane === 'top' ? axisY - yOffset : axisY + yOffset;
              const labelY = pos.lane === 'top' ? nodeY - 14 : nodeY + 20;
              const periodY = pos.lane === 'top' ? nodeY - 26 : nodeY + 32;

              return (
                <g
                  key={ev.id}
                  onClick={() => setSelectedEventId(ev.id)}
                  style={{ cursor: 'pointer', opacity: isVisible ? 1 : 0.22 }}
                >
                  <line
                    x1={pos.x}
                    y1={axisY}
                    x2={pos.x}
                    y2={nodeY}
                    stroke={meta.color}
                    strokeWidth={isSelected ? 2.8 : 1.6}
                    strokeDasharray={isSelected ? undefined : '4 3'}
                  />
                  <circle cx={pos.x} cy={axisY} r="3.5" fill={meta.color} />
                  {isSelected && (
                    <circle
                      cx={pos.x}
                      cy={nodeY}
                      r="13"
                      fill={meta.color}
                      fillOpacity="0.2"
                      stroke={meta.color}
                      strokeWidth="1.5"
                    />
                  )}
                  <circle
                    cx={pos.x}
                    cy={nodeY}
                    r={isSelected ? 8.5 : 6.5}
                    fill={isSelected ? meta.color : '#020617'}
                    stroke={meta.color}
                    strokeWidth="2.5"
                  />
                  <text
                    x={pos.x}
                    y={periodY}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="10"
                    fontFamily="monospace"
                    fontWeight="700"
                  >
                    {ev.periodo}
                  </text>
                  <text
                    x={pos.x}
                    y={labelY}
                    textAnchor="middle"
                    fill={isSelected ? '#ffffff' : '#cbd5e1'}
                    fontSize="10.5"
                    fontWeight={isSelected ? '700' : '500'}
                  >
                    {pos.short}
                  </text>
                  <title>{`${ev.periodo}: ${ev.titulo}`}</title>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Painel de Detalhe do Marco Selecionado + Seletor Rápido */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-5 space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {filteredEvents.map((ev) => {
              const meta = CATEGORY_META[ev.categoria];
              const isSelected = ev.id === activeEvent.id;
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setSelectedEventId(ev.id)}
                  className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-950 border-cyan-500/80'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold text-cyan-300">{ev.periodo}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] border ${meta.badgeClass}`}>{ev.selo}</span>
                  </div>
                  <div className="text-xs font-semibold text-white mt-0.5 leading-snug">{ev.titulo}</div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300">
                {activeEvent.periodo}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                  CATEGORY_META[activeEvent.categoria].badgeClass
                }`}
              >
                {activeEvent.selo}
              </span>
            </div>
            <h4 className="text-base font-bold text-white leading-snug">{activeEvent.titulo}</h4>
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs">
              <div className="font-semibold text-cyan-300 mb-1">Impacto Jurídico / Sanitário</div>
              <div className="text-slate-200 leading-relaxed">{activeEvent.impacto}</div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{activeEvent.detalhes}</p>
            <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>
                <strong>Referência:</strong> {activeEvent.referencia}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabela Resumo da Arquitetura de Patentes */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-400" />
          Arquitetura de Patentes MVA-BN &amp; Mecanismo de Evergreening
        </h3>
        <div className="overflow-x-auto bg-slate-950 rounded-xl border border-slate-800 p-3">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-3 font-semibold">Tipo de Patente</th>
                <th className="py-2 pr-3 font-semibold">Registro / Jurisdição</th>
                <th className="py-2 pr-3 font-semibold">Vigência / Vencimento</th>
                <th className="py-2 font-semibold">Impacto no Brasil &amp; Sul Global</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-300">
              <tr>
                <td className="py-2.5 pr-3 font-medium text-emerald-300">Patente base da cepa MVA-BN</td>
                <td className="py-2.5 pr-3 font-mono">WO0242480 / BRPI0115533 (nov/2001)</td>
                <td className="py-2.5 pr-3 font-semibold text-emerald-400">Vencida (2021–2022)</td>
                <td className="py-2.5">A cepa base já expirou; o bloqueio atual depende de segredo industrial (know-how).</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-medium text-amber-300">Patentes de processo e purificação</td>
                <td className="py-2.5 pr-3 font-mono">US7,964,395 e US8,268,329 (EUA / UE)</td>
                <td className="py-2.5 pr-3 font-semibold text-amber-300">Ago/2028 e Mar/2031</td>
                <td className="py-2.5">Bloqueiam exportação e validação reguladora de biossimilares sob padrões FDA/EMA.</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-medium text-rose-300">Nova geração (linhagem celular)</td>
                <td className="py-2.5 pr-3 font-mono">WO2024188801A1 (células de codorniz)</td>
                <td className="py-2.5 pr-3 font-semibold text-rose-300">Horizonte 2043–2044</td>
                <td className="py-2.5">Resultados pivotais em dez/2026 com potencial de proteção até 2043–2044; alcançável pela Lei 14.200/2021.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Os 3 Caminhos Estratégicos para o Brasil */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="border-b border-slate-800/80 pb-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-400" />
            Possíveis Caminhos à Frente no Brasil (Escalada Institucional &amp; Jurídica)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Roteiro em 3 níveis para ampliar o abastecimento além de remessas pontuais de 25 mil doses via OPAS, PDP (Fiocruz/Butantan) e Lei nº 14.200/2021.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          {brazilStrategicPaths.map((path, idx) => (
            <div
              key={path.nivel}
              className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      idx === 0
                        ? 'bg-cyan-950 text-cyan-300 border-cyan-800'
                        : idx === 1
                        ? 'bg-amber-950 text-amber-300 border-amber-800'
                        : 'bg-rose-950 text-rose-300 border-rose-800'
                    }`}
                  >
                    {path.nivel}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">{path.prazo}</span>
                </div>
                <h4 className="text-sm font-bold text-white leading-snug">{path.titulo}</h4>
                <div className="text-[11px] font-medium text-emerald-300 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{path.mecanismoLegal}</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">{path.resumo}</p>
              </div>

              <div className="pt-2.5 border-t border-slate-800 space-y-1.5">
                <div className="text-[11px] font-mono text-cyan-300 flex items-center gap-1">
                  <ArrowRight className="w-3 h-3 shrink-0" />
                  <span>{path.destaqueMetrica}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {path.destinatarios.map((dest) => (
                    <span
                      key={dest}
                      className="px-1.5 py-0.5 rounded text-[10px] bg-slate-900 border border-slate-800 text-slate-300"
                    >
                      {dest}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Vacina Nacional em Desenvolvimento em Minas Gerais (CTVacinas / UFMG) */}
      <div
        id="vacina-mg"
        className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4"
        data-testid="mg-vaccine-section"
      >
        <div className="border-b border-slate-800/80 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-950/80 text-cyan-300 border border-cyan-700/60 flex items-center gap-1.5">
                <FlaskConical className="w-3.5 h-3.5" />
                Alternativa Nacional em Desenvolvimento (MG)
              </span>
              <span className="text-[11px] font-mono text-slate-400">{mgVaccineDevelopment.local}</span>
            </div>
            <h3 className="text-base font-bold text-white">{mgVaccineDevelopment.nome}</h3>
            <p className="text-xs text-slate-400 mt-0.5">{mgVaccineDevelopment.instituicao}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {mgVaccineDevelopment.parceiros.map((p) => (
              <span
                key={p}
                className="px-2 py-0.5 rounded text-[10px] bg-slate-950 border border-slate-800 text-slate-300"
              >
                {p}
              </span>
            ))}
          </div>
        </div>

        {/* Linha resumo de marco temporal e plataforma */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-slate-400">Início do Desenvolvimento</span>
            <div className="font-bold text-cyan-300">{mgVaccineDevelopment.inicioDesenvolvimento}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-slate-400">Estágio Atual</span>
            <div className="font-semibold text-emerald-300">{mgVaccineDevelopment.estagioAtual}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-amber-900/50 space-y-1">
            <span className="text-slate-400">Conclusão Esperada</span>
            <div className="font-semibold text-amber-300">{mgVaccineDevelopment.conclusaoEsperada}</div>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200">
          <span className="font-semibold text-cyan-300">Plataforma Tecnológica: </span>
          {mgVaccineDevelopment.plataforma}
        </div>

        {/* Detalhes Técnicos vs. Limitantes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <h4 className="text-sm font-bold text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Detalhes Técnicos &amp; Avanços
            </h4>
            <div className="space-y-2.5">
              {mgVaccineDevelopment.detalhesTecnicos.map((item) => (
                <div key={item.titulo} className="border-l-2 border-emerald-500/50 pl-3 space-y-0.5">
                  <div className="font-semibold text-white">{item.titulo}</div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">{item.descricao}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-amber-900/40 space-y-3">
            <h4 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Limitantes &amp; Gargalos Regulatórios
            </h4>
            <div className="space-y-2.5">
              {mgVaccineDevelopment.limitantes.map((item) => (
                <div key={item.titulo} className="border-l-2 border-amber-500/50 pl-3 space-y-0.5">
                  <div className="font-semibold text-white">{item.titulo}</div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">{item.descricao}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
