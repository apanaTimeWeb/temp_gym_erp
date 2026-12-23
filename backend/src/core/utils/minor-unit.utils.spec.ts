// RESPONSIBILITY: Unit tests verifying anti-100x minor-unit currency conversion and ISO-4217 checks (Rules 101, 109, 124).
// FLOW: Realistic minor-unit integers -> formatMinorUnitsForExport() / isValidIso4217Currency() -> exact decimal output.

import {
  formatMinorUnitsForExport,
  getCurrencyMinorExponent,
  isValidIso4217Currency,
} from '@/core/utils/minor-unit.utils';

describe('minor-unit.utils', () => {
  it('converts realistic 2-decimal INR minor units without 100x drift', () => {
    expect(formatMinorUnitsForExport(300000, 'INR')).toBe('3000.00');
    expect(formatMinorUnitsForExport(9905, 'USD')).toBe('99.05');
    expect(formatMinorUnitsForExport(-12550, 'INR')).toBe('-125.50');
  });

  it('handles zero-decimal and three-decimal currencies per ISO-4217', () => {
    expect(getCurrencyMinorExponent('JPY')).toBe(0);
    expect(formatMinorUnitsForExport(1500, 'JPY')).toBe('1500');
    expect(getCurrencyMinorExponent('KWD')).toBe(3);
    expect(formatMinorUnitsForExport(1250, 'KWD')).toBe('1.250');
  });

  it('accepts strictly uppercase 3-letter ISO-4217 codes', () => {
    expect(isValidIso4217Currency('INR')).toBe(true);
    expect(isValidIso4217Currency('inr')).toBe(false);
    expect(isValidIso4217Currency('IN')).toBe(false);
  });
});
