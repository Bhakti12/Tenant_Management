import { NavLink, Outlet } from 'react-router-dom';

function navLinkClass({ isActive }) {
  return `block rounded-lg px-3.5 py-2.5 text-sm font-semibold transition border ${
    isActive
      ? 'bg-orange-500/20 text-orange-300 border-orange-500/40'
      : 'bg-black/40 text-neutral-300 border-transparent hover:bg-orange-500/10 hover:text-orange-200 hover:border-orange-500/20'
  }`;
}

export default function AppLayout({ session, onLogout }) {
  const { user, organization, role, permissions } = session;
  const canManageMembers = permissions.includes('member:manage');

  return (
    <div className="min-h-screen bg-neutral-950 text-white flex flex-col lg:flex-row">
      <aside className="w-full lg:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-orange-500/25 bg-orange-500/5 p-5 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div className="rounded-xl bg-orange-500/10 border border-orange-500/30 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-orange-400 truncate">
                {organization.name}
              </span>
              <span className="rounded-full bg-orange-500/20 border border-orange-500/40 px-2.5 py-0.5 text-[11px] font-bold uppercase text-orange-300">
                {role.name}
              </span>
            </div>
            <p className="mt-2 text-base font-bold text-white truncate">{user.name}</p>
            <p className="text-xs text-orange-200/70 truncate">{user.email}</p>
          </div>

          <nav className="space-y-1.5" aria-label="Workspace navigation">
            <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-orange-300/70">
              Account
            </p>
            <NavLink to="/permissions" className={navLinkClass}>
              My Permissions
            </NavLink>

            {canManageMembers && (
              <>
                <p className="px-2 pt-4 pb-1 text-[11px] font-bold uppercase tracking-wider text-orange-300/70">
                  Admin Management
                </p>
                <NavLink to="/members" className={navLinkClass}>
                  Members List
                </NavLink>
              </>
            )}
          </nav>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="w-full rounded-lg bg-orange-600/80 hover:bg-orange-500/90 px-4 py-2.5 text-sm font-semibold text-white border border-orange-400/40 transition cursor-pointer"
        >
          Log Out
        </button>
      </aside>

      <main className="flex-1 p-5 sm:p-8 overflow-y-auto">
        <div className="mx-auto max-w-4xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
