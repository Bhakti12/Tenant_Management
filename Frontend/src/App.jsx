import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { authApi, setStoredToken } from './api/client';
import AppLayout from './components/AppLayout';
import AuthForm from './components/AuthForm';
import CreateMemberPage from './pages/CreateMemberPage';
import EditMemberPermissionsPage from './pages/EditMemberPermissionsPage';
import MembersListPage from './pages/MembersListPage';
import MyPermissionsPage from './pages/MyPermissionsPage';

function App() {
  const [session, setSession] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const data = await authApi.me();
      setSession(data);
    } catch {
      setStoredToken(null);
      setSession(null);
    } finally {
      setCheckingSession(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    authApi
      .me()
      .then((data) => {
        if (!cancelled) {
          setSession(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStoredToken(null);
          setSession(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setCheckingSession(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function handleAuthSuccess(authSession) {
    setSession(authSession);
  }

  async function handleLogout() {
    try {
      await authApi.logout();
    } catch {
    } finally {
      setStoredToken(null);
      setSession(null);
    }
  }

  if (checkingSession) {
    return (
      <main className="min-h-screen bg-neutral-950 text-white flex items-center justify-center p-4">
        <div className="rounded-xl bg-orange-500/10 border border-orange-500/30 px-6 py-4 text-sm text-orange-200">
          Loading workspace...
        </div>
      </main>
    );
  }

  const canManageMembers = Boolean(session?.permissions?.includes('member:manage'));

  return (
    <BrowserRouter>
      <Routes>
        {!session ? (
          <>
            <Route
              path="/auth"
              element={
                <main className="min-h-screen bg-neutral-950 text-white flex items-center justify-center p-4 sm:p-6">
                  <AuthForm onAuthSuccess={handleAuthSuccess} />
                </main>
              }
            />
            <Route path="*" element={<Navigate to="/auth" replace />} />
          </>
        ) : (
          <Route element={<AppLayout session={session} onLogout={handleLogout} />}>
            <Route path="/permissions" element={<MyPermissionsPage session={session} />} />
            <Route
              path="/members"
              element={
                canManageMembers ? (
                  <MembersListPage session={session} onRefreshSession={refreshSession} />
                ) : (
                  <Navigate to="/permissions" replace />
                )
              }
            />
            <Route
              path="/members/new"
              element={
                canManageMembers ? (
                  <CreateMemberPage />
                ) : (
                  <Navigate to="/permissions" replace />
                )
              }
            />
            <Route
              path="/members/:memberId/permissions"
              element={
                canManageMembers ? (
                  <EditMemberPermissionsPage
                    session={session}
                    onRefreshSession={refreshSession}
                  />
                ) : (
                  <Navigate to="/permissions" replace />
                )
              }
            />
            <Route path="*" element={<Navigate to="/permissions" replace />} />
          </Route>
        )}
      </Routes>
    </BrowserRouter>
  );
}

export default App;
