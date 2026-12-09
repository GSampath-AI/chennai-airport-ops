import { SeedBootstrap } from './SeedBootstrap';
import { DesktopShell } from './layout/DesktopShell';
import { MobileShell } from './layout/MobileShell';
import { useIsMobile } from './layout/useIsMobile';
import { useUiStore } from '@/core/store';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';

export default function App() {
  const mobile = useIsMobile();
  const seedLoading = useUiStore((s) => s.seedLoading);
  const seedError = useUiStore((s) => s.seedError);

  return (
    <SeedBootstrap>
      <div className="h-full">
        {seedLoading ? (
          <div className="flex h-full items-center justify-center">
            <LoadingState message="Validating seed data…" />
          </div>
        ) : null}
        {seedError ? (
          <div className="mx-auto max-w-2xl p-6">
            <ErrorState
              title="Seed data invalid"
              message="Fix the reported fields or re-run npm run generate:seed"
              details={seedError.split('\n')}
            />
          </div>
        ) : null}
        {!seedLoading && !seedError ? (mobile ? <MobileShell /> : <DesktopShell />) : null}
      </div>
    </SeedBootstrap>
  );
}
