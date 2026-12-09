import { Panel } from '@/components/Panel';
import { useUiStore } from '@/core/store';
import { t } from '@/i18n';

export function SettingsPage() {
  const theme = useUiStore((s) => s.theme);
  const graphics = useUiStore((s) => s.graphics);
  const locale = useUiStore((s) => s.locale);
  const setTheme = useUiStore((s) => s.setTheme);
  const setGraphics = useUiStore((s) => s.setGraphics);
  const setLocale = useUiStore((s) => s.setLocale);

  return (
    <div className="h-full overflow-auto p-3">
      <Panel title={t(locale, 'settings.title')}>
        <div className="flex max-w-md flex-col gap-4 text-sm">
          <label className="flex flex-col gap-1">
            <span className="text-muted">{t(locale, 'settings.language')}</span>
            <select
              className="min-h-tap rounded border border-border bg-panel-2 px-3 text-ink"
              value={locale}
              aria-label={t(locale, 'settings.language')}
              onChange={(e) => setLocale(e.target.value as 'en' | 'ta')}
            >
              <option value="en">{t(locale, 'settings.languageEn')}</option>
              <option value="ta">{t(locale, 'settings.languageTa')}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-muted">{t(locale, 'settings.theme')}</span>
            <select
              className="min-h-tap rounded border border-border bg-panel-2 px-3 text-ink"
              value={theme}
              aria-label={t(locale, 'settings.theme')}
              onChange={(e) => setTheme(e.target.value as 'dark' | 'light')}
            >
              <option value="dark">{t(locale, 'settings.themeDark')}</option>
              <option value="light">{t(locale, 'settings.themeLight')}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-muted">{t(locale, 'settings.graphics')}</span>
            <select
              className="min-h-tap rounded border border-border bg-panel-2 px-3 text-ink"
              value={graphics}
              aria-label={t(locale, 'settings.graphics')}
              onChange={(e) => setGraphics(e.target.value as 'Low' | 'Medium' | 'High')}
            >
              <option value="Low">{t(locale, 'settings.graphicsLow')}</option>
              <option value="Medium">{t(locale, 'settings.graphicsMedium')}</option>
              <option value="High">{t(locale, 'settings.graphicsHigh')}</option>
            </select>
          </label>
          <p className="text-xs text-muted">{t(locale, 'settings.note')}</p>
        </div>
      </Panel>
    </div>
  );
}
