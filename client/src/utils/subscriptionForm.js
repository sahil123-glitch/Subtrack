import { toDateInputValue } from './format';

export const EMPTY_SUBSCRIPTION = {
  name: '',
  provider: '',
  category: 'Cloud',
  cost: '',
  billingCycle: 'monthly',
  nextRenewalDate: '',
  status: 'active',
  owner: '',
  notes: '',
  url: '',
};

/** API subscription -> form values (inputs work with strings). */
export function toFormValues(subscription) {
  if (!subscription) return EMPTY_SUBSCRIPTION;
  const values = Object.fromEntries(
    Object.keys(EMPTY_SUBSCRIPTION).map((key) => [key, subscription[key] ?? EMPTY_SUBSCRIPTION[key]]),
  );
  return {
    ...values,
    cost: String(subscription.cost),
    nextRenewalDate: toDateInputValue(subscription.nextRenewalDate),
  };
}

/** Form values -> API payload. */
export function toPayload(values) {
  return {
    name: values.name.trim(),
    provider: values.provider.trim(),
    category: values.category,
    cost: Number(values.cost),
    billingCycle: values.billingCycle,
    nextRenewalDate: values.nextRenewalDate,
    status: values.status,
    owner: values.owner.trim(),
    notes: values.notes.trim(),
    url: values.url.trim(),
  };
}
