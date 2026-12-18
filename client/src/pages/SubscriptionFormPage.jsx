import { Link, useNavigate, useParams } from 'react-router-dom';

import SubscriptionForm from '../components/SubscriptionForm';
import Spinner from '../components/Spinner';
import { ErrorState } from '../components/StateMessages';
import { useApi } from '../hooks/useApi';
import { useToast } from '../hooks/useToast';
import { createSubscription, getSubscription, updateSubscription } from '../api/subscriptions';

/** /subscriptions/new and /subscriptions/:id/edit */
export default function SubscriptionFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const existing = useApi(() => (isEdit ? getSubscription(id) : Promise.resolve(null)), [id]);

  async function handleSubmit(payload) {
    if (isEdit) {
      await updateSubscription(id, payload);
      toast.success(`${payload.name} updated`);
    } else {
      await createSubscription(payload);
      toast.success(`${payload.name} added`);
    }
    navigate('/subscriptions');
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/subscriptions" className="text-sm text-slate-500 hover:underline">
        ← Back to subscriptions
      </Link>
      <h1 className="mb-6 mt-2 text-2xl font-semibold text-slate-900">
        {isEdit ? 'Edit subscription' : 'Add a subscription'}
      </h1>

      {existing.loading && <Spinner />}
      {!existing.loading && existing.error && (
        <ErrorState
          error={existing.error}
          onRetry={existing.error.status === 404 ? undefined : existing.reload}
        />
      )}
      {!existing.loading && !existing.error && (
        <SubscriptionForm
          // Remount when a different subscription loads, so the form resets.
          key={existing.data?.id ?? 'new'}
          subscription={existing.data}
          submitLabel={isEdit ? 'Save changes' : 'Add subscription'}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/subscriptions')}
        />
      )}
    </div>
  );
}
