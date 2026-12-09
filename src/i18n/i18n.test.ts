import { describe, expect, it } from 'vitest';
import { t } from './index';

describe('i18n', () => {
  it('resolves English and Tamil labels', () => {
    expect(t('en', 'nav.flights')).toBe('Flights');
    expect(t('ta', 'nav.baggage')).toBe('பைகள்');
    expect(t('en', 'missing.key')).toBe('missing.key');
  });
});
