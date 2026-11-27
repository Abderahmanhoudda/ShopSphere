// Formatting helper unit tests.

import { describe, expect, it } from 'vitest';
import {
    centsToDollars,
    dollarsToCents,
    formatDate,
    formatDateTime,
    formatMoney,
    statusLabel,
} from './format';

describe('formatMoney', () => {
    it('formats integer cents as USD', () => {
        expect(formatMoney(1999)).toBe('$19.99');
        expect(formatMoney(8900)).toBe('$89.00');
        expect(formatMoney(0)).toBe('$0.00');
        expect(formatMoney(5)).toBe('$0.05');
    });

    it('handles thousands separators', () => {
        expect(formatMoney(1234567)).toBe('$12,345.67');
    });
});

describe('dollarsToCents', () => {
    it('parses valid dollar amounts', () => {
        expect(dollarsToCents('19.99')).toBe(1999);
        expect(dollarsToCents('5')).toBe(500);
        expect(dollarsToCents('0.05')).toBe(5);
        expect(dollarsToCents('  42  ')).toBe(4200);
    });

    it('rejects invalid or non-positive amounts', () => {
        expect(dollarsToCents('0')).toBeNull();
        expect(dollarsToCents('-5')).toBeNull();
        expect(dollarsToCents('abc')).toBeNull();
        expect(dollarsToCents('19.999')).toBeNull();
        expect(dollarsToCents('')).toBeNull();
    });
});

describe('centsToDollars', () => {
    it('round-trips with dollarsToCents', () => {
        expect(centsToDollars(1999)).toBe('19.99');
        expect(centsToDollars(500)).toBe('5.00');
        expect(centsToDollars(5)).toBe('0.05');
    });
});

describe('formatDate / formatDateTime', () => {
    it('parses backend "YYYY-MM-DD HH:MM:SS" timestamps', () => {
        expect(formatDate('2026-02-01 12:00:00')).toContain('2026');
        expect(formatDateTime('2026-02-01 12:00:00')).toContain('2026');
    });

    it('returns the input when the timestamp is unparseable', () => {
        expect(formatDate('not-a-date')).toBe('not-a-date');
        expect(formatDateTime('not-a-date')).toBe('not-a-date');
    });
});

describe('statusLabel', () => {
    it('capitalizes status words', () => {
        expect(statusLabel('pending')).toBe('Pending');
        expect(statusLabel('processing')).toBe('Processing');
        expect(statusLabel('cancelled')).toBe('Cancelled');
    });
});
