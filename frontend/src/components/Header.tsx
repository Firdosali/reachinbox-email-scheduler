import { useAuth } from "../features/auth/AuthContext";
import { SlackConnectButton } from "./SlackConnectButton";

export function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
      <div className="flex items-center gap-2">
        <span className="text-lg font-semibold text-slate-900">
          ReachInbox
        </span>

        <span className="text-xs text-slate-400">
          Email Scheduler
        </span>
      </div>

      <div className="flex items-center gap-4">
        <SlackConnectButton />

        {user && (
          <div className="flex items-center gap-3">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-8 w-8 rounded-full"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-medium text-slate-600">
                {user.name.charAt(0)}
              </div>
            )}

            <div className="text-sm leading-tight">
              <p className="font-medium text-slate-800">
                {user.name}
              </p>

              <p className="text-xs text-slate-400">
                {user.email}
              </p>
            </div>

            <button
              onClick={logout}
              className="ml-2 rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}