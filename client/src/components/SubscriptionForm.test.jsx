import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import SubscriptionForm from './SubscriptionForm';
import { ApiRequestError } from '../api/client';

async function fillRequiredFields() {
  await userEvent.type(screen.getByLabelText('Name *'), '  AWS  ');
  await userEvent.type(screen.getByLabelText('Cost *'), '4200');
  await userEvent.selectOptions(screen.getByLabelText('Billing cycle *'), 'quarterly');
  // jsdom date inputs don't accept typed characters, so set the value directly.
  fireEvent.change(screen.getByLabelText('Next renewal date *'), { target: { value: '2027-01-15' } });
}

describe('SubscriptionForm', () => {
  it('shows errors for missing required fields and does not submit', async () => {
    const onSubmit = vi.fn();
    render(<SubscriptionForm onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Cost is required')).toBeInTheDocument();
    expect(screen.getByText('Pick the next renewal date')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects a non-http link before sending anything', async () => {
    const onSubmit = vi.fn();
    render(<SubscriptionForm onSubmit={onSubmit} />);
    await fillRequiredFields();

    await userEvent.type(screen.getByLabelText('Link'), 'javascript:alert(1)');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText('Enter a valid http(s) URL')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits the correct payload', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<SubscriptionForm onSubmit={onSubmit} submitLabel="Add subscription" />);
    await fillRequiredFields();
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'DevTools');
    await userEvent.type(screen.getByLabelText('Owner'), 'Ops');

    await userEvent.click(screen.getByRole('button', { name: 'Add subscription' }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'AWS',
      provider: '',
      category: 'DevTools',
      cost: 4200,
      billingCycle: 'quarterly',
      nextRenewalDate: '2027-01-15',
      status: 'active',
      owner: 'Ops',
      notes: '',
      url: '',
    });
  });

  it('shows server-side field errors next to the inputs', async () => {
    const onSubmit = vi.fn().mockRejectedValue(
      new ApiRequestError({
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: [{ field: 'cost', message: 'Cost is unrealistically high' }],
      }),
    );
    render(<SubscriptionForm onSubmit={onSubmit} />);
    await fillRequiredFields();

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Cost is unrealistically high')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Request validation failed');
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('pre-fills the form when editing', () => {
    render(
      <SubscriptionForm
        onSubmit={vi.fn()}
        subscription={{
          id: 's1',
          name: 'Netflix',
          provider: 'Netflix Inc.',
          category: 'Entertainment',
          cost: 649,
          billingCycle: 'monthly',
          nextRenewalDate: '2027-01-15T00:00:00.000Z',
          status: 'paused',
          owner: '',
          notes: 'Family plan',
          url: '',
        }}
      />,
    );

    expect(screen.getByLabelText('Name *')).toHaveValue('Netflix');
    expect(screen.getByLabelText('Cost *')).toHaveValue(649);
    expect(screen.getByLabelText('Next renewal date *')).toHaveValue('2027-01-15');
    expect(screen.getByLabelText('Status')).toHaveValue('paused');
    expect(screen.getByLabelText('Notes')).toHaveValue('Family plan');
  });
});
