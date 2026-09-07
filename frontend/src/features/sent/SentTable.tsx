import { useCallback, useEffect, useState } from "react";
import type { EmailRecord } from "../../types";
import { getSentEmails, searchEmails } from "../../services/email.service";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { EmptyState } from "../../components/EmptyState";
import { ErrorState } from "../../components/ErrorState";
import { StatusBadge } from "../../components/StatusBadge";
import { SearchBar } from "../../components/SearchBar";

export function SentTable({ refreshToken }: { refreshToken: number }) {
  const [items, setItems] = useState<EmailRecord[]>([]);
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");
  const [query, setQuery] = useState("");

  const load = useCallback(async (q: string) => {
    setState("loading");
    try {
      const data = q ? await searchEmails(q) : await getSentEmails();
      const items = q ? data.items.filter((e) => e.status === "SENT" || e.status === "FAILED") : data.items;
      setItems(items);
      setState("ready");
    } catch {
      setState("error");
    }
  }, []);

  useEffect(() => {
    load(query);
  }, [load, query, refreshToken]);

  return (
    <div>
      <div className="mb-3">
        <SearchBar onSearch={setQuery} />
      </div>

      {state === "loading" && <LoadingSpinner label="Loading sent emails..." />}
      {state === "error" && <ErrorState message="Failed to load sent emails" onRetry={() => load(query)} />}
      {state === "ready" && items.length === 0 && (
        <EmptyState title="No sent emails yet" subtitle="Sent and failed emails will appear here" />
      )}
      {state === "ready" && items.length > 0 && (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
              <th className="py-2">Email</th>
              <th className="py-2">Subject</th>
              <th className="py-2">Sent Time</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((e) => (
              <tr key={e.id} className="border-b border-slate-100">
                <td className="py-2">{e.recipient}</td>
                <td className="py-2">{e.subject}</td>
                <td className="py-2">{e.sentAt ? new Date(e.sentAt).toLocaleString() : "—"}</td>
                <td className="py-2">
                  <StatusBadge status={e.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}