import { useState } from "react";
import toast from "react-hot-toast";

import { Header } from "../components/Header";
import { ScheduledTable } from "../features/scheduled/ScheduledTable";
import { SentTable } from "../features/sent/SentTable";
import { ComposeModal } from "../features/compose/ComposeModal";
import { createSender } from "../services/sender.service";

type Tab = "scheduled" | "sent";

export function DashboardPage() {
  const [tab, setTab] = useState<Tab>("scheduled");
  const [composeOpen, setComposeOpen] = useState(false);
  const [senderOpen, setSenderOpen] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [smtpHost, setSmtpHost] = useState("smtp.gmail.com");
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPassword, setSmtpPassword] = useState("");
  const [savingSender, setSavingSender] = useState(false);

  async function handleAddSender() {
    if (
      !name.trim() ||
      !email.trim() ||
      !smtpUser.trim() ||
      !smtpPassword.trim()
    ) {
      toast.error("Please fill all sender fields");
      return;
    }

    setSavingSender(true);

    try {
      await createSender({
        name: name.trim(),
        email: email.trim(),
        smtpHost: smtpHost.trim(),
        smtpPort,
        smtpUser: smtpUser.trim(),
        smtpPassword,
      });

      toast.success("Sender added successfully");

      setName("");
      setEmail("");
      setSmtpHost("smtp.gmail.com");
      setSmtpPort(587);
      setSmtpUser("");
      setSmtpPassword("");
      setSenderOpen(false);
    } catch (err: any) {
      toast.error(
        err?.response?.data?.error ?? "Failed to add sender"
      );
    } finally {
      setSavingSender(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />

      <main className="mx-auto max-w-5xl px-6 py-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => setTab("scheduled")}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                tab === "scheduled"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Scheduled Emails
            </button>

            <button
              onClick={() => setTab("sent")}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                tab === "sent"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Sent Emails
            </button>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setSenderOpen(true)}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              + Add Sender
            </button>

            <button
              onClick={() => setComposeOpen(true)}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              + Compose New Email
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          {tab === "scheduled" ? (
            <ScheduledTable refreshToken={refreshToken} />
          ) : (
            <SentTable refreshToken={refreshToken} />
          )}
        </div>
      </main>

      {senderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                Add Email Sender
              </h2>

              <button
                onClick={() => setSenderOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Sender Name
                </label>

                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="My Gmail"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Email
                </label>

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@gmail.com"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  SMTP Host
                </label>

                <input
                  value={smtpHost}
                  onChange={(e) => setSmtpHost(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  SMTP Port
                </label>

                <input
                  type="number"
                  min={1}
                  value={smtpPort}
                  onChange={(e) =>
                    setSmtpPort(Number(e.target.value))
                  }
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  SMTP Username
                </label>

                <input
                  value={smtpUser}
                  onChange={(e) => setSmtpUser(e.target.value)}
                  placeholder="your@gmail.com"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  SMTP Password / App Password
                </label>

                <input
                  type="password"
                  value={smtpPassword}
                  onChange={(e) =>
                    setSmtpPassword(e.target.value)
                  }
                  placeholder="App password"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setSenderOpen(false)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-600"
              >
                Cancel
              </button>

              <button
                onClick={handleAddSender}
                disabled={savingSender}
                className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                {savingSender ? "Saving..." : "Add Sender"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ComposeModal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        onScheduled={() => setRefreshToken((t) => t + 1)}
      />
    </div>
  );
}