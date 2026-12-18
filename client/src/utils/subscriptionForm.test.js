import { EMPTY_SUBSCRIPTION, toFormValues, toPayload } from './subscriptionForm';

const fromApi = {
  id: 'abc',
  user: 'u1',
  name: 'AWS',
  provider: 'Amazon',
  category: 'Cloud',
  cost: 4200,
  billingCycle: 'monthly',
  nextRenewalDate: '2027-01-15T00:00:00.000Z',
  status: 'active',
  owner: 'Ops',
  notes: '',
  url: 'https://aws.amazon.com',
  createdAt: '2026-12-01T00:00:00.000Z',
};

describe('subscription form mapping', () => {
  it('uses empty defaults for a new subscription', () => {
    expect(toFormValues(undefined)).toBe(EMPTY_SUBSCRIPTION);
  });

  it('turns an API record into string form values with only form fields', () => {
    const values = toFormValues(fromApi);
    expect(values.cost).toBe('4200');
    expect(values.nextRenewalDate).toBe('2027-01-15');
    expect(Object.keys(values).sort()).toEqual(Object.keys(EMPTY_SUBSCRIPTION).sort());
  });

  it('round-trips back to an API payload, trimming text and converting cost to a number', () => {
    const payload = toPayload({ ...toFormValues(fromApi), name: '  AWS  ', cost: '99.5' });
    expect(payload).toEqual({
      name: 'AWS',
      provider: 'Amazon',
      category: 'Cloud',
      cost: 99.5,
      billingCycle: 'monthly',
      nextRenewalDate: '2027-01-15',
      status: 'active',
      owner: 'Ops',
      notes: '',
      url: 'https://aws.amazon.com',
    });
  });
});
