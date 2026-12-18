import { useState } from 'react';

import Alert from './Alert';
import FormField from './FormField';
import { BILLING_CYCLES, CATEGORIES, STATUSES } from '../utils/constants';
import { toFormValues, toPayload } from '../utils/subscriptionForm';
import { validateSubscription } from '../utils/validation';

const capitalize = (text) => text[0].toUpperCase() + text.slice(1);

/**
 * Create/edit form. `onSubmit(payload)` does the API call; if it throws an
 * ApiRequestError, the server's field errors are shown next to the inputs.
 */
export default function SubscriptionForm({ subscription, submitLabel = 'Save', onSubmit, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(subscription));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const validationErrors = validateSubscription(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit(toPayload(values));
    } catch (error) {
      setErrors(error.fieldErrors ?? {});
      setFormError(error.message ?? 'Could not save the subscription');
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="card space-y-5">
      <Alert>{formError}</Alert>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Name *" id="name" value={values.name} onChange={handleChange} error={errors.name} placeholder="e.g. AWS" />
        <FormField
          label="Provider"
          id="provider"
          value={values.provider}
          onChange={handleChange}
          error={errors.provider}
          placeholder="e.g. Amazon Web Services"
        />
        <FormField
          label="Cost *"
          id="cost"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          value={values.cost}
          onChange={handleChange}
          error={errors.cost}
        />
        <FormField
          label="Billing cycle *"
          id="billingCycle"
          as="select"
          value={values.billingCycle}
          onChange={handleChange}
          error={errors.billingCycle}
        >
          {BILLING_CYCLES.map((cycle) => (
            <option key={cycle} value={cycle}>
              {capitalize(cycle)}
            </option>
          ))}
        </FormField>
        <FormField
          label="Next renewal date *"
          id="nextRenewalDate"
          type="date"
          value={values.nextRenewalDate}
          onChange={handleChange}
          error={errors.nextRenewalDate}
        />
        <FormField label="Category" id="category" as="select" value={values.category} onChange={handleChange} error={errors.category}>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </FormField>
        <FormField
          label="Status"
          id="status"
          as="select"
          hint="Paused and cancelled ones don't count toward your monthly spend"
          value={values.status}
          onChange={handleChange}
          error={errors.status}
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {capitalize(status)}
            </option>
          ))}
        </FormField>
        <FormField
          label="Owner"
          id="owner"
          hint="Who is responsible for it"
          value={values.owner}
          onChange={handleChange}
          error={errors.owner}
        />
      </div>

      <FormField
        label="Link"
        id="url"
        type="url"
        placeholder="https://..."
        hint="Billing or account page"
        value={values.url}
        onChange={handleChange}
        error={errors.url}
      />
      <FormField label="Notes" id="notes" as="textarea" rows={3} value={values.notes} onChange={handleChange} error={errors.notes} />

      <div className="flex justify-end gap-3">
        {onCancel && (
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
