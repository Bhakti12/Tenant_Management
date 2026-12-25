import { useState } from 'react';
import AuthForm from './components/AuthForm';

const SESSION_KEY = 'tm_session';

function getStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function App() {
  const [user, setUser] = useState(getStoredSession);
  const [statusMessage, setStatusMessage] = useState('');

  function handleAuthSuccess(authenticatedUser, action) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(authenticatedUser));
    setUser(authenticatedUser);
    setStatusMessage(
      action === 'signup'
        ? 'Account created and logged in.'
        : 'Logged in successfully.'
    );
  }

  function handleLogout() {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
    setStatusMessage('');
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-white flex items-center justify-center p-4">
      {user ? (
        <section className="w-full max-w-md rounded-2xl bg-orange-500/10 p-6 sm:p-8 text-orange-50 border border-orange-500/30 backdrop-blur-sm shadow-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
            Authenticated
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white">
            Welcome, {user.name}
          </h1>
          <p className="mt-1 text-sm text-orange-200/70">
            {user.email}
          </p>
          {statusMessage && (
            <div className="mt-4 rounded-lg bg-orange-500/15 px-4 py-2.5 text-sm font-medium text-orange-200 border border-orange-500/30">
              {statusMessage}
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="mt-6 w-full rounded-lg bg-orange-600/80 hover:bg-orange-500/90 py-2.5 text-sm font-semibold text-white border border-orange-400/40 transition cursor-pointer"
          >
            Log Out
          </button>
        </section>
      ) : (
        <AuthForm onAuthSuccess={handleAuthSuccess} />
      )}
    </main>
  );
}

export default App;
