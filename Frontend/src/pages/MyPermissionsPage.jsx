import { PERMISSION_LABELS } from '../constants/permissions';

export default function MyPermissionsPage({ session }) {
  const { user, permissions } = session;
  const allowedPermissions = PERMISSION_LABELS.filter((item) =>
    permissions.includes(item.key)
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-orange-500/10 p-6 border border-orange-500/30">
        <h1 className="text-2xl font-bold text-white">
          Permissions for {user.name}
        </h1>
      </div>

      {allowedPermissions.length === 0 ? (
        <div className="rounded-2xl bg-orange-500/10 p-6 border border-orange-500/30 text-sm text-orange-200/75">
          No permissions assigned.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {allowedPermissions.map((item) => (
            <div
              key={item.key}
              className="rounded-2xl p-5 border bg-orange-500/10 border-orange-500/40 text-orange-50 transition"
            >
              <span className="text-sm font-mono font-bold text-orange-300">
                {item.key}
              </span>
              <h2 className="mt-3 text-sm font-semibold text-white">{item.label}</h2>
              <p className="mt-1 text-xs opacity-80">{item.description}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
