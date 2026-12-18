import { formatDate, toDateInputValue, formatDaysUntil, formatCurrency } from './format';
import { toApiRequestError } from '../api/client';

describe('format helpers', () => {
  it('formats UTC-midnight dates without shifting the day', () => {
    expect(formatDate('2027-01-15T00:00:00.000Z')).toBe('15 Jan 2027');
  });

  it('converts API dates for date inputs', () => {
    expect(toDateInputValue('2027-01-15T00:00:00.000Z')).toBe('2027-01-15');
    expect(toDateInputValue(null)).toBe('');
  });

  it.each([
    [0, 'today'],
    [1, 'tomorrow'],
    [5, 'in 5 days'],
    [-1, 'yesterday'],
    [-3, '3 days ago'],
  ])('describes %d days as "%s"', (days, text) => {
    expect(formatDaysUntil(days)).toBe(text);
  });

  it('formats currency', () => {
    expect(formatCurrency(1234.5, 'INR')).toBe('₹1,234.50');
  });
});

describe('toApiRequestError', () => {
  it('reads the API error envelope', () => {
    const error = toApiRequestError({
      response: {
        status: 400,
        data: {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Request validation failed',
            details: [{ field: 'cost', message: 'Cost cannot be negative' }],
          },
        },
      },
    });
    expect(error.status).toBe(400);
    expect(error.fieldErrors).toEqual({ cost: 'Cost cannot be negative' });
  });

  it('reports a network failure in plain words', () => {
    const error = toApiRequestError({ message: 'Network Error' });
    expect(error.code).toBe('NETWORK_ERROR');
    expect(error.message).toMatch(/cannot reach the server/i);
  });
});
