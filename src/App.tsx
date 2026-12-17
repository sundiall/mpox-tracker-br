import { useState, useEffect } from 'react';
import { statesData } from './data/epidemiology';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { FeedbackModal } from './components/FeedbackModal';
import { DashboardView } from './components/DashboardView';
import { VaccinesMilestonesView } from './components/VaccinesMilestonesView';
import { ClinicalGuideFAQView } from './components/ClinicalGuideFAQView';
import { VaccinationSitesView } from './components/VaccinationSitesView';
import { AlertsRSSView } from './components/AlertsRSSView';
import { NowcastingFindingsView } from './components/NowcastingFindingsView';
import { PatentTimelineView } from './components/PatentTimelineView';
import { buildAppUrl, parseAppUrlState } from './utils/url_state.ts';

export function App() {
  const initialUrl =
    typeof window !== 'undefined'
      ? parseAppUrlState(window.location.search, window.location.hash)
      : { tab: 'painel' as const, uf: null, section: null };

  const [activeTab, setActiveTab] = useState<string>(initialUrl.tab);
  const [selectedUF, setSelectedUF] = useState<string | null>(initialUrl.uf);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  const handleSelectTab = (tab: string) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const nextUrl = buildAppUrl(window.location.pathname, tab, selectedUF, null);
      window.history.pushState({ tab, uf: selectedUF }, '', nextUrl);
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const nextUrl = buildAppUrl(
      window.location.pathname,
      activeTab,
      selectedUF,
      window.location.hash ? window.location.hash.slice(1) : null
    );
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (current !== nextUrl) {
      window.history.replaceState({ tab: activeTab, uf: selectedUF }, '', nextUrl);
    }
  }, [activeTab, selectedUF]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      const parsed = parseAppUrlState(window.location.search, window.location.hash);
      setActiveTab(parsed.tab);
      setSelectedUF(parsed.uf);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.hash) return;
    const targetId = window.location.hash.slice(1);
    const timer = window.setTimeout(() => {
      const el =
        document.getElementById(targetId) ||
        document.querySelector(`[data-testid="${CSS.escape(targetId)}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Barra de Navegação Superior */}
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenFeedback={() => setIsFeedbackOpen(true)}
      />

      {/* Conteúdo Principal Dinâmico com Semântica Acessível */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <section
          id="panel-painel"
          role="tabpanel"
          aria-labelledby="tab-painel"
          hidden={activeTab !== 'painel'}
        >
          {activeTab === 'painel' && (
            <DashboardView
              states={statesData}
              selectedUF={selectedUF}
              onSelectUF={setSelectedUF}
              onNavigateToTab={handleSelectTab}
            />
          )}
        </section>

        <section
          id="panel-vacinas"
          role="tabpanel"
          aria-labelledby="tab-vacinas"
          hidden={activeTab !== 'vacinas'}
        >
          {activeTab === 'vacinas' && (
            <VaccinesMilestonesView
              selectedUF={selectedUF}
            />
          )}
        </section>

        <section
          id="panel-postos"
          role="tabpanel"
          aria-labelledby="tab-postos"
          hidden={activeTab !== 'postos'}
        >
          {activeTab === 'postos' && (
            <VaccinationSitesView
              selectedUF={selectedUF}
              onSelectUF={setSelectedUF}
            />
          )}
        </section>

        <section
          id="panel-guia"
          role="tabpanel"
          aria-labelledby="tab-guia"
          hidden={activeTab !== 'guia'}
        >
          {activeTab === 'guia' && <ClinicalGuideFAQView />}
        </section>

        <section
          id="panel-alertas"
          role="tabpanel"
          aria-labelledby="tab-alertas"
          hidden={activeTab !== 'alertas'}
        >
          {activeTab === 'alertas' && (
            <AlertsRSSView
              selectedUF={selectedUF}
            />
          )}
        </section>

        <section
          id="panel-nowcasting"
          role="tabpanel"
          aria-labelledby="tab-nowcasting"
          hidden={activeTab !== 'nowcasting'}
        >
          {activeTab === 'nowcasting' && (
            <NowcastingFindingsView
              onNavigateToTab={handleSelectTab}
            />
          )}
        </section>

        <section
          id="panel-patentes"
          role="tabpanel"
          aria-labelledby="tab-patentes"
          hidden={activeTab !== 'patentes'}
        >
          {activeTab === 'patentes' && <PatentTimelineView />}
        </section>
      </main>

      {/* Rodapé Institucional */}
      <Footer onOpenFeedback={() => setIsFeedbackOpen(true)} />

      {/* Modal Seguro de Feedback com o Desenvolvedor */}
      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
      />
    </div>
  );
}

export default App;
