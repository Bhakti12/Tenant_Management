import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { authApi, setStoredToken } from './api/client';
import AppLayout from './components/AppLayout';
import AuthForm from './components/AuthForm';
import CreateMemberPage from './pages/CreateMemberPage';
import CreateTicketPage from './pages/CreateTicketPage';
import EditMemberPermissionsPage from './pages/EditMemberPermissionsPage';
import MembersListPage from './pages/MembersListPage';
import MyPermissionsPage from './pages/MyPermissionsPage';
import SlaSettingsPage from './pages/SlaSettingsPage';
import TicketDetailPage from './pages/TicketDetailPage';
import TicketsListPage from './pages/TicketsListPage';

function App() {
  const [session, setSession] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [authNotice, setAuthNotice] = useState('');

  const handleSessionRevoked = useCallback((message) => {
    setStoredToken(null);
    setSession(null);
    setAuthNotice(message || 'Your permissions or role changed. Please log in again.');
  }, []);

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
    function onWindowSessionRevoked(event) {
      handleSessionRevoked(event.detail?.message);
    }

    window.addEventListener('tm:session-revoked', onWindowSessionRevoked);
    return () => {
      window.removeEventListener('tm:session-revoked', onWindowSessionRevoked);
    };
  }, [handleSessionRevoked]);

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
    setAuthNotice('');
    setSession(authSession);
  }

  async function handleLogout() {
    try {
      await authApi.logout();
    } catch {
    } finally {
      setAuthNotice('');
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

  const permissions = session?.permissions || [];
  const canViewTickets = permissions.includes('ticket:view');
  const canCreateTickets = permissions.includes('ticket:create');
  const canManageMembers = permissions.includes('member:manage');
  const defaultRoute = canViewTickets ? '/tickets' : '/permissions';

  return (
    <BrowserRouter>
      <Routes>
        {!session ? (
          <>
            <Route
              path="/auth"
              element={
                <main className="min-h-screen bg-neutral-950 text-white flex items-center justify-center p-4 sm:p-6">
                  <AuthForm onAuthSuccess={handleAuthSuccess} notice={authNotice} />
                </main>
              }
            />
            <Route path="*" element={<Navigate to="/auth" replace />} />
          </>
        ) : (
          <Route
            element={
              <AppLayout
                session={session}
                onLogout={handleLogout}
                onSessionRevoked={handleSessionRevoked}
              />
            }
          >
            <Route
              path="/tickets"
              element={
                canViewTickets ? (
                  <TicketsListPage session={session} />
                ) : (
                  <Navigate to="/permissions" replace />
                )
              }
            />
            <Route
              path="/tickets/new"
              element={
                canCreateTickets ? (
                  <CreateTicketPage />
                ) : (
                  <Navigate to={defaultRoute} replace />
                )
              }
            />
            <Route
              path="/tickets/:ticketId"
              element={
                canViewTickets ? (
                  <TicketDetailPage session={session} />
                ) : (
                  <Navigate to="/permissions" replace />
                )
              }
            />
            <Route path="/permissions" element={<MyPermissionsPage session={session} />} />
            <Route
              path="/members"
              element={
                canManageMembers ? (
                  <MembersListPage session={session} onRefreshSession={refreshSession} />
                ) : (
                  <Navigate to={defaultRoute} replace />
                )
              }
            />
            <Route
              path="/members/new"
              element={
                canManageMembers ? (
                  <CreateMemberPage />
                ) : (
                  <Navigate to={defaultRoute} replace />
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
                  <Navigate to={defaultRoute} replace />
                )
              }
            />
            <Route
              path="/settings"
              element={
                canManageMembers ? (
                  <SlaSettingsPage />
                ) : (
                  <Navigate to={defaultRoute} replace />
                )
              }
            />
            <Route path="*" element={<Navigate to={defaultRoute} replace />} />
          </Route>
        )}
      </Routes>
    </BrowserRouter>
  );
}

export default App;
