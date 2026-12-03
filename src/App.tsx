import { Suspense, lazy, useEffect } from 'react';
import { PhaserGame } from './game/PhaserGame';
import { useGameStore } from './store/useGameStore';
import { ActiveTicketsPanel } from './ui/ActiveTicketsPanel';
import { BlockTransitionBanner } from './ui/BlockTransitionBanner';
import { HudTopBar } from './ui/HudTopBar';
import { OnboardingModal } from './ui/OnboardingModal';
import { initAnalytics } from './utils/analytics';

const IncidentModal = lazy(() =>
  import('./ui/IncidentModal').then((m) => ({ default: m.IncidentModal })),
);
const HelpControlsModal = lazy(() =>
  import('./ui/HelpControlsModal').then((m) => ({ default: m.HelpControlsModal })),
);
const VocationalReportModal = lazy(() =>
  import('./ui/VocationalReportModal').then((m) => ({
    default: m.VocationalReportModal,
  })),
);

export function App() {
  const phase = useGameStore((s) => s.phase);
  const activeIncidentId = useGameStore((s) => s.activeIncidentId);
  const isHelpOpen = useGameStore((s) => s.isHelpOpen);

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
      <Suspense fallback={null}>
        {phase === 'PLAYING' && activeIncidentId ? <IncidentModal /> : null}
        {isHelpOpen ? <HelpControlsModal /> : null}
        {phase === 'REPORT' ? <VocationalReportModal /> : null}
      </Suspense>
    </main>
  );
}

export default App;
