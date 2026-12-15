import { useEffect, useRef } from 'react';
import { SimulatorRuntime } from './core/SimulatorRuntime';
import { TrainingLessonId } from './core/Types';
import { useSimulatorStore } from './state/useSimulatorStore';
import { SimulatorMonitorModal } from './ui/components/SimulatorMonitorModal';
import { CalibrationPage } from './ui/pages/CalibrationPage';
import { DeviceConnectionPage } from './ui/pages/DeviceConnectionPage';
import { LessonSelectPage } from './ui/pages/LessonSelectPage';
import { MainMenuPage } from './ui/pages/MainMenuPage';
import { PauseModal } from './ui/pages/PauseModal';
import { TrainingHudPage } from './ui/pages/TrainingHudPage';
import { TrainingReportPage } from './ui/pages/TrainingReportPage';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const runtimeRef = useRef<SimulatorRuntime | null>(null);

  if (!runtimeRef.current) {
    runtimeRef.current = new SimulatorRuntime();
  }
  const runtime = runtimeRef.current;

  const store = useSimulatorStore();

  useEffect(() => {
    document.body.dataset.state = useSimulatorStore.getState().simState;
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    let cancelled = false;
    void runtime.mount(mountEl).then(() => {
      if (cancelled) return;
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        const lessonParam = params.get('lesson') as TrainingLessonId | null;
        runtime.startLesson(lessonParam ?? 'lesson-02');
      }
    });

    return () => {
      cancelled = true;
      runtime.dispose();
    };
  }, [runtime]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0d1218]">
      {/* Isolated WebGL canvas container (never torn down on HUD state updates) */}
      <div
        ref={canvasMountRef}
        data-testid="equisim-webgl-viewport"
        className="absolute inset-0 h-full w-full"
      />

      {store.page === 'menu' && (
        <MainMenuPage
          activeLessonId={store.activeLessonId}
          deviceType={store.deviceType}
          deviceStatus={store.deviceStatus}
          onStartTraining={() => runtime.startLesson(store.activeLessonId)}
          onNavigate={(page) => store.setPage(page)}
        />
      )}

      {store.page === 'devices' && (
        <DeviceConnectionPage
          runtime={runtime}
          deviceType={store.deviceType}
          deviceStatus={store.deviceStatus}
          deviceError={store.deviceError}
          serialSupported={store.serialSupported}
          wsUrl={store.wsUrl}
          rawInput={store.rawInput}
          onBack={() => store.setPage('menu')}
        />
      )}

      {store.page === 'calibration' && (
        <CalibrationPage
          runtime={runtime}
          calibration={store.calibration}
          rawInput={store.rawInput}
          processedInput={store.processedInput}
          onBack={() => store.setPage('menu')}
        />
      )}

      {store.page === 'lessons' && (
        <LessonSelectPage
          activeLessonId={store.activeLessonId}
          records={store.lessonRecords}
          onSelectAndStart={(id) => runtime.startLesson(id)}
          onBack={() => store.setPage('menu')}
        />
      )}

      {store.page === 'training' && (
        <TrainingHudPage
          runtime={runtime}
          lessonId={store.activeLessonId}
          deviceType={store.deviceType}
          deviceStatus={store.deviceStatus}
          elapsedSec={store.elapsedSec}
          rawInput={store.rawInput}
          processedInput={store.processedInput}
          riderAids={store.riderAids}
          motionState={store.motionState}
          objectives={store.objectives}
          coachingHint={store.coachingHint}
          settings={store.settings}
          hardwarePanelOpen={store.hardwarePanelOpen}
          onToggleHardwarePanel={() => store.setHardwarePanelOpen(!store.hardwarePanelOpen)}
          onOpenMonitor={() => store.setSimulatorMonitorOpen(true)}
          onPause={() => runtime.pauseTraining()}
          onFinishEarly={() => runtime.completeTrainingSession()}
          onExit={() => runtime.exitToMenu()}
        />
      )}

      {store.page === 'training' && store.simState === 'paused' && (
        <PauseModal
          runtime={runtime}
          settings={store.settings}
          onResume={() => runtime.resumeTraining()}
          onRestart={() => runtime.startLesson(store.activeLessonId)}
          onExitMenu={() => runtime.exitToMenu()}
        />
      )}

      {store.page === 'training' && store.simulatorMonitorOpen && (
        <SimulatorMonitorModal
          runtime={runtime}
          status={store.simulatorStatus}
          command={store.lastSimulatorCmd}
          onClose={() => store.setSimulatorMonitorOpen(false)}
        />
      )}

      {store.page === 'report' && store.latestReport && (
        <TrainingReportPage
          report={store.latestReport}
          history={store.lessonRecords}
          onRetry={(id) => runtime.startLesson(id)}
          onNextLesson={(id) => runtime.startLesson(id)}
          onMenu={() => runtime.exitToMenu()}
        />
      )}
    </main>
  );
}
