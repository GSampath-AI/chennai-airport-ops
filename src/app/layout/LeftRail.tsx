import clsx from 'clsx';
import { t } from '@/i18n';
import { useUiStore } from '@/core/store';
import { NAV_ITEMS } from './navItems';

export function LeftRail() {
  const active = useUiStore((s) => s.activeModule);
  const setActive = useUiStore((s) => s.setActiveModule);
  const locale = useUiStore((s) => s.locale);

  return (
    <nav
      className="flex w-16 flex-col items-stretch gap-1 overflow-y-auto border-r border-border bg-panel py-2"
      aria-label="Modules"
    >
      {NAV_ITEMS.map((item) => {
        const label = t(locale, `nav.${item.id}`);
        return (
          <button
            key={item.id}
            type="button"
            title={label}
            aria-label={label}
            aria-current={active === item.id ? 'page' : undefined}
            className={clsx(
              'mx-1 flex min-h-tap flex-col items-center justify-center rounded px-1 text-[10px] leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent',
              active === item.id
                ? 'bg-accent/20 text-ink ring-1 ring-accent'
                : 'text-muted hover:bg-panel-2 hover:text-ink',
            )}
            onClick={() => setActive(item.id)}
          >
            <span className="text-center font-medium">{t(locale, `navShort.${item.id}`)}</span>
          </button>
        );
      })}
    </nav>
  );
}
