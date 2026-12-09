import { Suspense, lazy } from 'react';
import { useUiStore } from '@/core/store';
import { t } from '@/i18n';
import { LoadingState } from '@/components/LoadingState';

const OverviewPage = lazy(() =>
  import('@/modules/overview/OverviewPage').then((m) => ({ default: m.OverviewPage })),
);
const Scene3dView = lazy(() =>
  import('@/modules/scene3d/Scene3dView').then((m) => ({ default: m.Scene3dView })),
);
const FlightsPage = lazy(() =>
  import('@/modules/flights/FlightsPage').then((m) => ({ default: m.FlightsPage })),
);
const TerminalPage = lazy(() =>
  import('@/modules/terminal/TerminalPage').then((m) => ({ default: m.TerminalPage })),
);
const QueuesPage = lazy(() =>
  import('@/modules/queues/QueuesPage').then((m) => ({ default: m.QueuesPage })),
);
const BaggagePage = lazy(() =>
  import('@/modules/baggage/BaggagePage').then((m) => ({ default: m.BaggagePage })),
);
const ResourcesPage = lazy(() =>
  import('@/modules/resources/ResourcesPage').then((m) => ({ default: m.ResourcesPage })),
);
const AlertsPage = lazy(() =>
  import('@/modules/alerts/AlertsPage').then((m) => ({ default: m.AlertsPage })),
);
const WeatherPage = lazy(() =>
  import('@/modules/weather/WeatherPage').then((m) => ({ default: m.WeatherPage })),
);
const SettingsPage = lazy(() =>
  import('@/modules/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);

export function ModuleOutlet() {
  const active = useUiStore((s) => s.activeModule);
  const locale = useUiStore((s) => s.locale);

  let page = <OverviewPage />;
  switch (active) {
    case 'overview':
      page = <OverviewPage />;
      break;
    case 'scene3d':
      page = <Scene3dView />;
      break;
    case 'flights':
      page = <FlightsPage />;
      break;
    case 'terminal':
      page = <TerminalPage />;
      break;
    case 'queues':
      page = <QueuesPage />;
      break;
    case 'baggage':
      page = <BaggagePage />;
      break;
    case 'resources':
      page = <ResourcesPage />;
      break;
    case 'alerts':
      page = <AlertsPage />;
      break;
    case 'weather':
      page = <WeatherPage />;
      break;
    case 'settings':
      page = <SettingsPage />;
      break;
    default:
      page = <OverviewPage />;
  }

  return (
    <Suspense fallback={<LoadingState message={t(locale, 'loadingModule')} />}>{page}</Suspense>
  );
}
