import { googleLoginUrl } from "../services/auth.service";

export function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="mb-1 text-xl font-semibold text-slate-900">
          ReachInbox
        </h1>

        <p className="mb-6 text-sm text-slate-500">
          Sign in to schedule and manage your emails
        </p>

        <a
          href={googleLoginUrl()}
          className="block w-full rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Continue with Google
        </a>
      </div>
    </div>
  );
}