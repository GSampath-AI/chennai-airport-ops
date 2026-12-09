import { Suspense, lazy } from 'react';
import { TopBar } from './TopBar';
import { LeftRail } from './LeftRail';
import { RightPanel } from './RightPanel';
import { BottomDrawer } from './BottomDrawer';
import { ModuleOutlet } from './ModuleOutlet';
import { useUiStore } from '@/core/store';
import { Scene3dTeaser } from '@/modules/scene3d/Scene3dTeaser';
import { AlertSound } from '@/modules/alerts/AlertSound';
import { DayScrubber } from '@/modules/overview/DayScrubber';
import { LoadingState } from '@/components/LoadingState';

const Scene3dView = lazy(() =>
  import('@/modules/scene3d/Scene3dView').then((m) => ({ default: m.Scene3dView })),
);

export function DesktopShell() {
  const active = useUiStore((s) => s.activeModule);
  const rightOpen = useUiStore((s) => s.rightPanelOpen);

  return (
    <div className="flex h-full flex-col">
      <AlertSound />
      <TopBar />
      <DayScrubber />
      <div className="flex min-h-0 flex-1">
        <LeftRail />
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="min-h-0 flex-1">
            {active === 'scene3d' ? (
              <Suspense fallback={<LoadingState message="Loading 3D engine…" />}>
                <Scene3dView />
              </Suspense>
            ) : active === 'overview' ? (
              <div className="grid h-full min-h-0 grid-cols-1 xl:grid-cols-2">
                <ModuleOutlet />
                <Scene3dTeaser />
              </div>
            ) : (
              <ModuleOutlet />
            )}
          </div>
          <BottomDrawer />
        </main>
        {rightOpen ? <RightPanel /> : null}
      </div>
    </div>
  );
}
