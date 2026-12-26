import { useState } from 'react';
import { authApi, setStoredToken } from '../api/client';

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function AuthForm({ onAuthSuccess, notice = '' }) {
  const [mode, setMode] = useState('login');
  const [organizationName, setOrganizationName] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  const isSignup = mode === 'signup';

  function switchMode(nextMode) {
    setMode(nextMode);
    setErrors({});
    setFormError('');
    setPassword('');
    setConfirmPassword('');
  }

  function validate() {
    const nextErrors = {};
    const trimmedEmail = email.trim().toLowerCase();

    if (isSignup && !organizationName.trim()) {
      nextErrors.organizationName = 'Organization name is required.';
    }

    if (isSignup && !name.trim()) {
      nextErrors.name = 'Full name is required.';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Email is required.';
    } else if (!isValidEmail(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    if (isSignup) {
      if (!confirmPassword) {
        nextErrors.confirmPassword = 'Confirm your password.';
      } else if (confirmPassword !== password) {
        nextErrors.confirmPassword = 'Passwords do not match.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    if (!validate()) {
      return;
    }

    setSubmitting(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();

      if (isSignup) {
        const session = await authApi.signup({
          organizationName: organizationName.trim(),
          name: name.trim(),
          email: normalizedEmail,
          password,
        });
        setStoredToken(session.token);
        onAuthSuccess(session);
        return;
      }

      const session = await authApi.login({
        email: normalizedEmail,
        password,
      });
      setStoredToken(session.token);
      onAuthSuccess(session);
    } catch (error) {
      setFormError(error.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl bg-orange-500/10 p-6 sm:p-8 text-orange-50 border border-orange-500/30 backdrop-blur-sm shadow-2xl">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
          Tenant Management
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
          {isSignup ? 'Create organization & admin' : 'Welcome back'}
        </h1>
        <p className="mt-1 text-sm text-orange-200/70">
          {isSignup
            ? 'Signing up creates a new organization with you as Admin.'
            : 'Log in with your organization account credentials.'}
        </p>
      </div>

      <div
        className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-black/70 p-1 border border-orange-500/20"
        role="tablist"
        aria-label="Authentication mode"
      >
        <button
          type="button"
          role="tab"
          aria-selected={!isSignup}
          onClick={() => switchMode('login')}
          className={`rounded-lg py-2 text-sm font-semibold transition cursor-pointer ${
            !isSignup
              ? 'bg-orange-500/25 text-orange-300 border border-orange-500/40'
              : 'text-neutral-400 hover:text-orange-200'
          }`}
        >
          Log In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isSignup}
          onClick={() => switchMode('signup')}
          className={`rounded-lg py-2 text-sm font-semibold transition cursor-pointer ${
            isSignup
              ? 'bg-orange-500/25 text-orange-300 border border-orange-500/40'
              : 'text-neutral-400 hover:text-orange-200'
          }`}
        >
          Sign Up
        </button>
      </div>

      {notice && !formError && (
        <div
          role="alert"
          className="mb-4 rounded-lg bg-orange-500/20 px-4 py-3 text-sm font-medium text-orange-200 border border-orange-400/50"
        >
          {notice}
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="mb-4 rounded-lg bg-red-950/60 px-4 py-3 text-sm font-medium text-red-200 border border-red-500/40"
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {isSignup && (
          <div>
            <label
              htmlFor="auth-org-name"
              className="block text-sm font-medium text-orange-200 mb-1"
            >
              Organization Name
            </label>
            <input
              id="auth-org-name"
              name="organizationName"
              type="text"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              placeholder="Acme Support"
              className="w-full rounded-lg bg-black/70 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 border border-orange-500/30 focus:border-orange-400 focus:outline-none"
            />
            {errors.organizationName && (
              <p className="mt-1 text-xs font-medium text-red-400">
                {errors.organizationName}
              </p>
            )}
          </div>
        )}

        {isSignup && (
          <div>
            <label
              htmlFor="auth-name"
              className="block text-sm font-medium text-orange-200 mb-1"
            >
              Full Name
            </label>
            <input
              id="auth-name"
              name="name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jane Doe"
              className="w-full rounded-lg bg-black/70 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 border border-orange-500/30 focus:border-orange-400 focus:outline-none"
            />
            {errors.name && (
              <p className="mt-1 text-xs font-medium text-red-400">
                {errors.name}
              </p>
            )}
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="block text-sm font-medium text-orange-200 mb-1"
          >
            Email
          </label>
          <input
            id="auth-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full rounded-lg bg-black/70 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 border border-orange-500/30 focus:border-orange-400 focus:outline-none"
          />
          {errors.email && (
            <p className="mt-1 text-xs font-medium text-red-400">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label
              htmlFor="auth-password"
              className="block text-sm font-medium text-orange-200"
            >
              Password
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="text-xs font-medium text-orange-400 hover:text-orange-300 cursor-pointer"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          <input
            id="auth-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-lg bg-black/70 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 border border-orange-500/30 focus:border-orange-400 focus:outline-none"
          />
          {errors.password && (
            <p className="mt-1 text-xs font-medium text-red-400">
              {errors.password}
            </p>
          )}
        </div>

        {isSignup && (
          <div>
            <label
              htmlFor="auth-confirm-password"
              className="block text-sm font-medium text-orange-200 mb-1"
            >
              Confirm Password
            </label>
            <input
              id="auth-confirm-password"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg bg-black/70 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 border border-orange-500/30 focus:border-orange-400 focus:outline-none"
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs font-medium text-red-400">
                {errors.confirmPassword}
              </p>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 w-full rounded-lg bg-orange-600/80 hover:bg-orange-500/90 disabled:opacity-50 py-2.5 text-sm font-semibold text-white border border-orange-400/40 active:scale-[0.99] transition cursor-pointer"
        >
          {submitting
            ? 'Please wait...'
            : isSignup
              ? 'Create Organization & Sign Up'
              : 'Log In'}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-neutral-400">
        {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
        <button
          type="button"
          onClick={() => switchMode(isSignup ? 'login' : 'signup')}
          className="font-semibold text-orange-400 hover:text-orange-300 underline cursor-pointer"
        >
          {isSignup ? 'Log In' : 'Sign Up'}
        </button>
      </p>
    </div>
  );
}
