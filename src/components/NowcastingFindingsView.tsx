import type { FC } from 'react';
import {
  Activity,
  AlertTriangle,
  Clock,
  Database,
  GitBranch,
  Layers,
  ShieldCheck,
  TrendingUp
} from 'lucide-react';
import { nationalSummary } from '../data/epidemiology';

interface NowcastingFindingsViewProps {
  onNavigateToTab: (tab: string) => void;
}

const COMPLETENESS_ROWS = [
  {
    lag: 'd = 0 (Semana em curso)',
    exampleWeek: '2026-SE49 (06/12–12/12/2026)',
    completeness: '1,4% – 2,4%',
    observed: '1',
    nowcastMedian: '94,0',
    pi80: '32,0 – 214,0',
    note: 'Semana aberta; subregistro severo por atraso de digitação.'
  },
  {
    lag: 'd = 1 (1º fechamento)',
    exampleWeek: '2026-SE48 (29/11–05/12/2026)',
    completeness: '62,0%',
    observed: '127',
    nowcastMedian: '205,0',
    pi80: '178,0 – 243,0',
    note: 'Queda aparente artificial: ~38% das notificações ainda em digitação/laudo.'
  },
  {
    lag: 'd = 2 (2º fechamento)',
    exampleWeek: '2026-SE47 (22/11–28/11/2026)',
    completeness: '87,6%',
    observed: '412',
    nowcastMedian: '468,0',
    pi80: '442,0 – 506,1',
    note: 'Aproximação da consolidação; ~12,4% ainda pendentes.'
  },
  {
    lag: 'd ≥ 3 (Referência consolidada)',
    exampleWeek: '2026-SE46 (15/11–21/11/2026)',
    completeness: '100,0%',
    observed: '418',
    nowcastMedian: '418,0',
    pi80: '418,0 – 418,0',
    note: 'Patamar de referência para avaliação de modelos (d ≥ 3).'
  }
];

export const NowcastingFindingsView: FC<NowcastingFindingsViewProps> = ({
  onNavigateToTab
}) => {
  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Cabeçalho */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-cyan-950 border border-cyan-700/60 flex items-center justify-center text-cyan-400">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                Nowcasting Bayesiano, Atraso SINAN & Achados Metodológicos
              </h2>
              <p className="text-xs text-slate-400">
                Síntese contínua do estudo prospectivo (Notebook 04 · Corte de referência: 09/12/2026 · 2026-SE49)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateToTab('painel')}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
          >
            ← Voltar ao Painel Geral
          </button>
        </div>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-4xl">
          Esta página publica e atualiza os principais achados sobre <strong>atraso de notificação no SINAN (reporte tardio)</strong>,
          <strong> acúmulo de casos suspeitos sem baixa</strong> e a <strong>calibração do Nowcasting Bayesiano</strong> utilizada para
          evitar interpretações falsas de queda nas semanas epidemiológicas recentes.
        </p>
      </div>

      {/* Cards de Achados Principais */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Card 1: Reporte Tardío */}
        <div className="bg-slate-900/90 border border-amber-500/30 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
            <Clock className="w-4 h-4 shrink-0" />
            <span>1. Reporte Tardio (Atraso de Digitação e Laboratório no SINAN)</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            O modelo conjugado <strong>Dirichlet–Binomial Negativa</strong> mostra que os casos confirmados das últimas semanas
            sofrem truncamento severo por atraso de notificação e liberação de laudos PCR: apenas{' '}
            <strong className="text-amber-300">1,4%–2,4%</strong> chegam na semana aberta (<code className="text-cyan-300">d=0</code>),{' '}
            <strong className="text-amber-300">62,0%</strong> no primeiro fechamento (<code className="text-cyan-300">d=1</code>) e{' '}
            <strong className="text-amber-300">87,6%</strong> no segundo (<code className="text-cyan-300">d=2</code>), atingindo consolidação
            de referência apenas em <code className="text-cyan-300">d ≥ 3</code> semanas.
          </p>
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 text-[11px] text-slate-300 space-y-1">
            <p className="font-semibold text-cyan-300">Impacto observado nas projeções:</p>
            <p>
              Alimentar modelos univariados diretamente com <code className="text-cyan-300">d=1</code> gerou subestimação sistemática
              (<strong>MAE = 7,792</strong>, <strong>Sesgo = −7,359</strong>, cobertura PI 80% de 33,3%). Com a promoção de{' '}
              <strong>timesfm_2p5_hybrid_ensemble</strong> nas 9 UFs seguidoras (e <strong>hub_regime_blend</strong> em SP, RJ, AM),
              o erro caiu para <strong>MAE = 1,431</strong> e <strong>Sesgo = −0,726</strong>.
            </p>
          </div>
        </div>

        {/* Card 2: Casos Sospeitos sem Baixa */}
        <div className="bg-slate-900/90 border border-rose-500/30 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-rose-300 font-bold text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>2. Casos Suspeitos que Não Recebem Baixa / Descarte no SINAN</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Na base oficial do Power BI do Ministério da Saúde, registros classificados inicialmente como{' '}
            <strong>suspeitos</strong> frequentemente permanecem em aberto sem encerramento laboratorial ou descarte oportuno no SINAN
            (acumulando <strong className="text-rose-300">{nationalSummary.totalSuspeitos.toLocaleString('pt-BR')} casos suspeitos</strong> no
            resumo nacional vigente).
          </p>
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 text-[11px] text-slate-300 space-y-1">
            <p className="font-semibold text-rose-300">Regra de leitura no painel:</p>
            <p>
              Por não receberem baixa sistemática, os casos suspeitos e prováveis <strong>não são somados aos confirmados</strong> na curva
              principal nem usados como covariável direta em <code className="text-cyan-300">XReg</code> (testes com <code className="text-cyan-300">provaveis</code>{' '}
              pioraram o erro para <strong>MAE = 9,803</strong>), sendo exibidos apenas como indicador de demanda em investigação.
            </p>
          </div>
        </div>
      </div>

      {/* Tabela de Completitud por Rezago */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            Curva Posterior de Completitud SINAN & Nowcast Nacional (Corte 07–09/12/2026)
          </h3>
          <span className="text-[11px] font-mono text-cyan-300 bg-cyan-950/70 px-2.5 py-0.5 rounded border border-cyan-800/60">
            Dirichlet–Binomial Negativa
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-3 font-semibold">Rezago (d)</th>
                <th className="py-2 pr-3 font-semibold">Semana Exemplo</th>
                <th className="py-2 pr-3 font-semibold">Completitud Média</th>
                <th className="py-2 pr-3 font-semibold text-right">Obs. SINAN</th>
                <th className="py-2 pr-3 font-semibold text-right">Nowcast Mediana</th>
                <th className="py-2 pr-3 font-semibold text-right">PI 80%</th>
                <th className="py-2 font-semibold">Interpretação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-300">
              {COMPLETENESS_ROWS.map((row) => (
                <tr key={row.lag} className="hover:bg-slate-800/30">
                  <td className="py-2.5 pr-3 font-mono text-cyan-300 whitespace-nowrap">{row.lag}</td>
                  <td className="py-2.5 pr-3 font-mono text-slate-400 whitespace-nowrap">{row.exampleWeek}</td>
                  <td className="py-2.5 pr-3 font-bold text-amber-300">{row.completeness}</td>
                  <td className="py-2.5 pr-3 text-right font-mono">{row.observed}</td>
                  <td className="py-2.5 pr-3 text-right font-mono font-bold text-emerald-300">{row.nowcastMedian}</td>
                  <td className="py-2.5 pr-3 text-right font-mono text-slate-400 whitespace-nowrap">{row.pi80}</td>
                  <td className="py-2.5 text-slate-300">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Estado das Ramas Auditáveis */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
        <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-emerald-400" />
          Rastreabilidade Contínua (Ramas <code className="text-cyan-300 font-mono">nowcasting-vintages</code> & <code className="text-cyan-300 font-mono">forecast-ledger</code>)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-300">
          <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-cyan-300">
              <Database className="w-3.5 h-3.5" />
              <span>Rama nowcasting-vintages</span>
            </div>
            <p>
              Acumula <strong>2 cortes semanales por UF</strong> (faltam 2 semanas para o modelo Bayesiano <em>pooled</em> de 4 cortes e 6 para o hierárquico por UF de 8 cortes).
            </p>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Rama forecast-ledger</span>
            </div>
            <p>
              Soma <strong>2 cortes prospectivos selados</strong> (<code className="text-cyan-300">origin-2026-SE47</code> e <code className="text-cyan-300">origin-2026-SE48</code>), com{' '}
              <strong>63 linhas avaliadas</strong>, <strong>315 pendentes</strong> e cadeia criptográfica SHA-256 íntegra (<code className="text-emerald-300">chain_valid: true</code>).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-1">
          <Activity className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span>
            Esta seção é atualizada conforme novos cortes semanais fecham no caderno prospectivo de nowcasting (Notebook 04 & 05).
          </span>
        </div>
      </div>
    </div>
  );
};
