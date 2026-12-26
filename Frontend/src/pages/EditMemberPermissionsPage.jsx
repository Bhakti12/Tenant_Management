import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { memberApi } from '../api/client';
import { PERMISSION_LABELS } from '../constants/permissions';
import { useRealtimeEvents } from '../hooks/useRealtimeEvents';
import { useTimedMessage } from '../hooks/useTimedMessage';

export default function EditMemberPermissionsPage({ session, onRefreshSession }) {
  const { memberId } = useParams();
  const { user } = session;

  const [member, setMember] = useState(null);
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, showFeedback] = useTimedMessage('');
  const [errorMsg, setErrorMsg] = useState('');
  const isSelf = member?.userId === user.id;

  useRealtimeEvents({
    enabled: true,
    onMemberUpdated: (payload) => {
      const updated = payload?.member;
      if (!updated || updated.id !== memberId || saving) return;
      setMember(updated);
      setSelectedPermissions(updated.effectivePermissions || []);
    },
    onMemberRemoved: (payload) => {
      if (payload?.memberId !== memberId) return;
      setMember(null);
      setErrorMsg('This member was removed from the organization.');
    },
  });

  useEffect(() => {
    let cancelled = false;

    memberApi
      .list()
      .then((data) => {
        if (cancelled) return;
        const found = (data.members || []).find((item) => item.id === memberId);
        if (!found) {
          setErrorMsg('Member not found in this organization.');
        } else {
          setMember(found);
          setSelectedPermissions(found.effectivePermissions || []);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setErrorMsg(error.message || 'Failed to load member permissions.');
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
  }, [memberId]);

  function togglePermission(key) {
    showFeedback('');
    setSelectedPermissions((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  }

  function resetToRoleDefaults() {
    if (!member) return;
    showFeedback('');
    setSelectedPermissions(member.rolePermissions || []);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!member) return;

    setSaving(true);
    showFeedback('');
    setErrorMsg('');

    try {
      const updated = await memberApi.updatePermissions(member.id, selectedPermissions);
      setMember(updated);
      setSelectedPermissions(updated.effectivePermissions || []);
      showFeedback(`Saved permissions for ${updated.email}.`);
      if (updated.userId === user.id) {
        await onRefreshSession();
      }
    } catch (error) {
      setErrorMsg(error.message || 'Could not update permissions.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-orange-500/10 p-6 border border-orange-500/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
            Permission Editor
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white">
            {member ? `Edit Permissions: ${member.name}` : 'Edit User Permissions'}
          </h1>
          {member && (
            <p className="mt-1 text-sm text-orange-200/75">
              {member.email} &middot; Role:{' '}
              <span className="font-semibold uppercase text-orange-300">{member.role.name}</span>
            </p>
          )}
        </div>

        <Link
          to="/members"
          className="inline-flex items-center justify-center rounded-lg bg-black/70 hover:bg-black px-4 py-2 text-sm font-medium text-orange-300 border border-orange-500/30 transition"
        >
          Back to Members
        </Link>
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
          <p className="text-sm text-orange-200/70">Loading member permissions...</p>
        ) : !member ? (
          <p className="text-sm text-orange-200/70">Unable to load member details.</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-5">
            {isSelf && (
              <div
                role="alert"
                className="rounded-xl bg-orange-500/15 px-4 py-3 text-sm font-medium text-orange-200 border border-orange-500/35"
              >
                You cannot change your own permissions.
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-300">
                Assigned ({selectedPermissions.length}/{PERMISSION_LABELS.length})
              </p>
              <button
                type="button"
                disabled={saving || isSelf}
                onClick={resetToRoleDefaults}
                className="rounded-lg bg-black/70 hover:bg-black disabled:opacity-40 disabled:cursor-not-allowed px-3 py-1.5 text-xs font-semibold text-orange-300 border border-orange-500/30 transition cursor-pointer"
              >
                Reset to {member.role.name} Defaults
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PERMISSION_LABELS.map((perm) => {
                const checked = selectedPermissions.includes(perm.key);
                const isDefault = member.rolePermissions?.includes(perm.key);

                return (
                  <label
                    key={perm.key}
                    className={`flex items-start gap-3 rounded-xl p-4 border transition ${
                      isSelf ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                    } ${
                      checked
                        ? 'bg-orange-500/15 border-orange-500/45 text-orange-50'
                        : 'bg-black/60 border-neutral-800 text-neutral-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={saving || isSelf}
                      onChange={() => togglePermission(perm.key)}
                      className="mt-1 accent-orange-500 cursor-pointer disabled:cursor-not-allowed"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">{perm.label}</span>
                        <span className="text-[11px] font-semibold text-orange-300/80">
                          {checked ? 'Assigned: 1' : 'Assigned: 0'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs opacity-85">{perm.description}</p>
                      <p className="mt-0.5 text-[11px] opacity-75">
                        {isDefault ? 'Included in role default' : 'Not in role default'}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="submit"
                disabled={saving || isSelf}
                className="rounded-lg bg-orange-600/80 hover:bg-orange-500/90 disabled:opacity-40 disabled:cursor-not-allowed px-5 py-2.5 text-sm font-semibold text-white border border-orange-400/40 transition cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Permissions'}
              </button>
              <Link
                to="/members"
                className="rounded-lg bg-black/70 hover:bg-black px-4 py-2.5 text-sm font-medium text-neutral-300 border border-neutral-800 transition"
              >
                Cancel
              </Link>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
