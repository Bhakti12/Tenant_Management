import { useEffect, useState } from 'react';
import { organizationApi } from '../api/client';
import { useTimedMessage } from '../hooks/useTimedMessage';

export default function SlaSettingsPage() {
  const [slaTimeLimitMinutes, setSlaTimeLimitMinutes] = useState('5');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, showFeedback] = useTimedMessage('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let cancelled = false;

    organizationApi
      .getSettings()
      .then((data) => {
        if (!cancelled) {
          setSlaTimeLimitMinutes(String(data.slaTimeLimitMinutes ?? 5));
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setErrorMsg(error.message || 'Failed to load SLA settings.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    showFeedback('');
    setErrorMsg('');

    const parsed = Number(slaTimeLimitMinutes);
    if (Number.isNaN(parsed) || parsed < 0.1 || parsed > 10080) {
      setErrorMsg('SLA time limit must be between 0.1 and 10080 minutes.');
      return;
    }

    setSaving(true);
    try {
      const updated = await organizationApi.updateSettings(parsed);
      setSlaTimeLimitMinutes(String(updated.slaTimeLimitMinutes));
      showFeedback(
        `Updated SLA time limit to ${updated.slaTimeLimitMinutes} minute(s) for new high/urgent tickets.`
      );
    } catch (error) {
      setErrorMsg(error.message || 'Could not update SLA settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-orange-500/10 p-6 border border-orange-500/30">
        <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
          Admin Settings
        </p>
        <h1 className="mt-1 text-2xl font-bold text-white">SLA Alert Configuration</h1>
        <p className="mt-1 text-sm text-orange-200/75">
          Configure how quickly high or urgent tickets are flagged overdue if no Admin or Agent
          comments.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-red-950/60 px-4 py-3 text-sm font-medium text-red-200 border border-red-500/40"
        >
          {errorMsg}
        </div>
      )}

      {feedback && (
        <div className="rounded-xl bg-orange-500/15 px-4 py-3 text-sm font-medium text-orange-200 border border-orange-500/35">
          {feedback}
        </div>
      )}

      <section className="rounded-2xl bg-orange-500/10 p-6 border border-orange-500/30">
        {loading ? (
          <p className="text-sm text-orange-200/70">Loading settings...</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
            <div>
              <label
                htmlFor="sla-minutes"
                className="block text-sm font-medium text-orange-200 mb-1"
              >
                SLA Time Limit (minutes)
              </label>
              <input
                id="sla-minutes"
                type="number"
                step="0.1"
                min="0.1"
                max="10080"
                value={slaTimeLimitMinutes}
                onChange={(e) => setSlaTimeLimitMinutes(e.target.value)}
                className="w-full rounded-lg bg-black/70 px-3.5 py-2.5 text-sm text-white border border-orange-500/30 focus:border-orange-400 focus:outline-none"
              />
              <p className="mt-1 text-xs text-neutral-400">
                Example: use 1 (or 0.5 for 30 seconds) to test SLA overdue alerts quickly.
              </p>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-orange-600/80 hover:bg-orange-500/90 disabled:opacity-50 px-5 py-2.5 text-sm font-semibold text-white border border-orange-400/40 transition cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save SLA Settings'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
