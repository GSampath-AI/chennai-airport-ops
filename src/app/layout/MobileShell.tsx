import clsx from 'clsx';
import { t } from '@/i18n';
import { TopBar } from './TopBar';
import { ModuleOutlet } from './ModuleOutlet';
import { useUiStore } from '@/core/store';
import { MOBILE_TABS, NAV_ITEMS } from './navItems';
import { AlertSound } from '@/modules/alerts/AlertSound';
import { DayScrubber } from '@/modules/overview/DayScrubber';

export function MobileShell() {
  const active = useUiStore((s) => s.activeModule);
  const setActive = useUiStore((s) => s.setActiveModule);
  const locale = useUiStore((s) => s.locale);

  const tabs = NAV_ITEMS.filter((n) => MOBILE_TABS.includes(n.id));

  return (
    <div className="flex h-full flex-col">
      <AlertSound />
      <TopBar />
      <DayScrubber />
      <main className="min-h-0 flex-1 overflow-hidden">
        <ModuleOutlet />
      </main>
      <nav
        className="flex border-t border-border bg-panel pb-[env(safe-area-inset-bottom)]"
        aria-label="Mobile modules"
      >
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-label={t(locale, `nav.${item.id}`)}
            aria-current={active === item.id ? 'page' : undefined}
            className={clsx(
              'flex min-h-tap flex-1 flex-col items-center justify-center px-1 text-[10px] leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
              active === item.id ? 'text-accent' : 'text-muted',
            )}
            onClick={() => setActive(item.id)}
          >
            {t(locale, `navShort.${item.id}`)}
          </button>
        ))}
      </nav>
    </div>
  );
}
