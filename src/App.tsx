import { useEffect } from 'react';
import { PhaserGame } from './game/PhaserGame';
import { ActiveTicketsPanel } from './ui/ActiveTicketsPanel';
import { BlockTransitionBanner } from './ui/BlockTransitionBanner';
import { HelpControlsModal } from './ui/HelpControlsModal';
import { HudTopBar } from './ui/HudTopBar';
import { IncidentModal } from './ui/IncidentModal';
import { OnboardingModal } from './ui/OnboardingModal';
import { VocationalReportModal } from './ui/VocationalReportModal';
import { initAnalytics } from './utils/analytics';

export function App() {
  useEffect(() => {
    initAnalytics();
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-slate-950 select-none">
      <PhaserGame />
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-col items-center gap-2 p-2 sm:p-3">
        <HudTopBar />
        <BlockTransitionBanner />
      </div>
      <ActiveTicketsPanel />
      <OnboardingModal />
      <IncidentModal />
      <HelpControlsModal />
      <VocationalReportModal />
    </main>
  );
}

export default App;
