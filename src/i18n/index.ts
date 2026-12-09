import en from './en.json';
import ta from './ta.json';

export const messages = { en, ta } as const;
export type Locale = keyof typeof messages;

export function t(locale: Locale, path: string): string {
  const parts = path.split('.');
  let cur: unknown = messages[locale];
  for (const p of parts) {
    if (cur && typeof cur === 'object' && p in cur) {
      cur = (cur as Record<string, unknown>)[p];
    } else {
      return path;
    }
  }
  return typeof cur === 'string' ? cur : path;
}
