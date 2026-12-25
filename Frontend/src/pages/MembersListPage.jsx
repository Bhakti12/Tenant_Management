import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { memberApi } from '../api/client';
import { PERMISSION_LABELS, ROLE_OPTIONS } from '../constants/permissions';

export default function MembersListPage({ session, onRefreshSession }) {
  const { user } = session;
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyMemberId, setBusyMemberId] = useState('');
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let cancelled = false;

    memberApi
      .list()
      .then((data) => {
        if (!cancelled) {
          setMembers(data.members || []);
          setErrorMsg('');
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setErrorMsg(error.message || 'Failed to load members.');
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

  async function handleRoleChange(memberId, targetRole) {
    setFeedback('');
    setErrorMsg('');
    setBusyMemberId(memberId);

    try {
      const updated = await memberApi.updateRole(memberId, targetRole);
      setMembers((prev) => prev.map((m) => (m.id === memberId ? updated : m)));
      setFeedback(`Updated ${updated.email}'s role to ${updated.role.name}.`);
      if (updated.userId === user.id) {
        await onRefreshSession();
      }
    } catch (error) {
      setErrorMsg(error.message || 'Could not update role.');
    } finally {
      setBusyMemberId('');
    }
  }

  async function handleRemoveMember(member) {
    setFeedback('');
    setErrorMsg('');
    setBusyMemberId(member.id);

    try {
      await memberApi.remove(member.id);
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      setFeedback(`Removed ${member.email} from the organization.`);
    } catch (error) {
      setErrorMsg(error.message || 'Could not remove member.');
    } finally {
      setBusyMemberId('');
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-orange-500/10 p-6 border border-orange-500/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
            Team Directory
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white">Organization Members</h1>
          <p className="mt-1 text-sm text-orange-200/75">
            Change roles, remove members, or open a member&apos;s permission editor page.
          </p>
        </div>

        <Link
          to="/members/new"
          className="inline-flex items-center justify-center rounded-lg bg-orange-600/80 hover:bg-orange-500/90 px-4 py-2.5 text-sm font-semibold text-white border border-orange-400/40 transition"
        >
          + Create Member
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
          <p className="text-sm text-orange-200/70">Loading members...</p>
        ) : members.length === 0 ? (
          <p className="text-sm text-orange-200/70">No members found.</p>
        ) : (
          <div className="space-y-4">
            {members.map((member) => {
              const isSelf = member.userId === user.id;
              const isBusy = busyMemberId === member.id;

              return (
                <div
                  key={member.id}
                  className="rounded-xl bg-black/70 p-4 border border-orange-500/25 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white">{member.name}</span>
                      {isSelf && (
                        <span className="rounded bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-orange-300">
                          You
                        </span>
                      )}
                      {member.overrides?.length > 0 && (
                        <span className="rounded bg-orange-500/15 border border-orange-500/30 px-1.5 py-0.5 text-[10px] font-semibold text-orange-300">
                          Custom Permissions
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-neutral-400">{member.email}</p>
                    <p className="text-xs text-orange-200/75">
                      Active permissions: {member.effectivePermissions.length}/
                      {PERMISSION_LABELS.length}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={member.role.name}
                      disabled={isBusy || isSelf}
                      onChange={(e) => handleRoleChange(member.id, e.target.value)}
                      aria-label={`Role for ${member.email}`}
                      className="rounded-lg bg-neutral-900 px-3 py-2 text-xs font-semibold text-orange-200 border border-orange-500/30 focus:border-orange-400 focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {ROLE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt} className="bg-neutral-900">
                          {opt}
                        </option>
                      ))}
                    </select>

                    {isSelf ? (
                      <button
                        type="button"
                        disabled
                        className="rounded-lg bg-orange-500/10 px-3 py-2 text-xs font-semibold text-orange-200/40 border border-orange-500/20 opacity-40 cursor-not-allowed"
                      >
                        Edit Permissions
                      </button>
                    ) : (
                      <Link
                        to={`/members/${member.id}/permissions`}
                        className="rounded-lg bg-orange-500/20 hover:bg-orange-500/30 px-3 py-2 text-xs font-semibold text-orange-200 border border-orange-500/40 transition"
                      >
                        Edit Permissions
                      </Link>
                    )}

                    <button
                      type="button"
                      disabled={isBusy || isSelf}
                      onClick={() => handleRemoveMember(member)}
                      className="rounded-lg bg-red-950/60 hover:bg-red-900/70 disabled:opacity-40 px-3 py-2 text-xs font-semibold text-red-200 border border-red-500/35 transition cursor-pointer disabled:cursor-not-allowed"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
