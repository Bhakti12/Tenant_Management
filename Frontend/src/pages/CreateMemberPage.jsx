import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { memberApi } from '../api/client';
import { ROLE_OPTIONS } from '../constants/permissions';

export default function CreateMemberPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('agent');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim() || !email.trim() || !password) {
      setErrorMsg('Full name, email, and password are required.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const added = await memberApi.add({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
      });
      navigate('/members', {
        state: { feedback: `Added ${added.email} as ${added.role.name}.` },
      });
    } catch (error) {
      setErrorMsg(error.message || 'Could not create member.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-orange-500/10 p-6 border border-orange-500/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
            Admin Action
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white">Create Organization Member</h1>
          <p className="mt-1 text-sm text-orange-200/75">
            Add a new member with a default role. They can log in right away using these
            credentials.
          </p>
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

      <section className="rounded-2xl bg-orange-500/10 p-6 border border-orange-500/30">
        <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
          <div>
            <label htmlFor="member-name" className="block text-sm font-medium text-orange-200 mb-1">
              Full Name
            </label>
            <input
              id="member-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Agent"
              className="w-full rounded-lg bg-black/70 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 border border-orange-500/30 focus:border-orange-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="member-email"
              className="block text-sm font-medium text-orange-200 mb-1"
            >
              Email
            </label>
            <input
              id="member-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@company.com"
              className="w-full rounded-lg bg-black/70 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 border border-orange-500/30 focus:border-orange-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="member-password"
              className="block text-sm font-medium text-orange-200 mb-1"
            >
              Password
            </label>
            <input
              id="member-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-lg bg-black/70 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 border border-orange-500/30 focus:border-orange-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="member-role" className="block text-sm font-medium text-orange-200 mb-1">
              Role
            </label>
            <select
              id="member-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-lg bg-black/70 px-3.5 py-2.5 text-sm text-white border border-orange-500/30 focus:border-orange-400 focus:outline-none"
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt} value={opt} className="bg-neutral-900">
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-orange-600/80 hover:bg-orange-500/90 disabled:opacity-50 px-5 py-2.5 text-sm font-semibold text-white border border-orange-400/40 transition cursor-pointer"
            >
              {submitting ? 'Creating...' : 'Create Member'}
            </button>
            <Link
              to="/members"
              className="rounded-lg bg-black/70 hover:bg-black px-4 py-2.5 text-sm font-medium text-neutral-300 border border-neutral-800 transition"
            >
              Cancel
            </Link>
          </div>
        </form>
      </section>
    </div>
  );
}
