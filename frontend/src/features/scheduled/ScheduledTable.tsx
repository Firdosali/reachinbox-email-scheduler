import { useCallback, useEffect, useState } from "react";
import type { EmailRecord } from "../../types";
import { getScheduledEmails, searchEmails } from "../../services/email.service";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { EmptyState } from "../../components/EmptyState";
import { ErrorState } from "../../components/ErrorState";
import { StatusBadge } from "../../components/StatusBadge";
import { SearchBar } from "../../components/SearchBar";

export function ScheduledTable({ refreshToken }: { refreshToken: number }) {
  const [items, setItems] = useState<EmailRecord[]>([]);
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");
  const [query, setQuery] = useState("");

  const load = useCallback(async (q: string) => {
    setState("loading");
    try {
      const data = q ? await searchEmails(q) : await getScheduledEmails();
      const items = q ? data.items.filter((e) => e.status === "SCHEDULED" || e.status === "PROCESSING") : data.items;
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

      {state === "loading" && <LoadingSpinner label="Loading scheduled emails..." />}
      {state === "error" && <ErrorState message="Failed to load scheduled emails" onRetry={() => load(query)} />}
      {state === "ready" && items.length === 0 && (
        <EmptyState title="No scheduled emails" subtitle="Compose a new email to get started" />
      )}
      {state === "ready" && items.length > 0 && (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
              <th className="py-2">Email</th>
              <th className="py-2">Subject</th>
              <th className="py-2">Scheduled Time</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((e) => (
              <tr key={e.id} className="border-b border-slate-100">
                <td className="py-2">{e.recipient}</td>
                <td className="py-2">{e.subject}</td>
                <td className="py-2">{new Date(e.scheduledAt).toLocaleString()}</td>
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