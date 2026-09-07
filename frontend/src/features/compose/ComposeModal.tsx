import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

import { parseRecipientsFromText } from "./parseRecipients";
import { getSenders } from "../../services/sender.service";
import { scheduleEmails } from "../../services/email.service";
import type { Sender } from "../../types";

export function ComposeModal({
  open,
  onClose,
  onScheduled,
}: {
  open: boolean;
  onClose: () => void;
  onScheduled: () => void;
}) {
  const [senders, setSenders] = useState<Sender[]>([]);
  const [senderId, setSenderId] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [recipientsText, setRecipientsText] = useState("");
  const [startTime, setStartTime] = useState("");
  const [delayMs, setDelayMs] = useState(2000);
  const [hourlyLimit, setHourlyLimit] = useState(200);
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      getSenders()
        .then((list) => {
          setSenders(list);

          if (list.length && !senderId) {
            setSenderId(list[0].id);
          }
        })
        .catch(() => toast.error("Failed to load senders"));
    }
  }, [open, senderId]);

  const parsed = parseRecipientsFromText(recipientsText);

  async function handleFileUpload(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];

    if (!file) return;

    const text = await file.text();

    setRecipientsText((prev) => `${prev}\n${text}`);
  }

  async function handleSubmit() {
    if (!senderId) {
      return toast.error("Select a sender");
    }

    if (!subject.trim()) {
      return toast.error("Subject is required");
    }

    if (!body.trim()) {
      return toast.error("Body is required");
    }

    if (parsed.emails.length === 0) {
      return toast.error("No valid recipients detected");
    }

    if (!startTime) {
      return toast.error("Start time is required");
    }

    setSubmitting(true);

    try {
      const result = await scheduleEmails({
        subject,
        body,
        senderId,
        recipients: parsed.emails,
        scheduledAt: new Date(startTime).toISOString(),
        delayBetweenEmails: delayMs,
        hourlyLimit,
      });

      toast.success(`${result.scheduledCount} email(s) scheduled`);

      onScheduled();
      onClose();

      setSubject("");
      setBody("");
      setRecipientsText("");
    } catch (err: any) {
      toast.error(
        err?.response?.data?.error ?? "Failed to schedule emails"
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Compose New Email
          </h2>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Sender
            </label>

            <select
              value={senderId}
              onChange={(e) => setSenderId(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              {senders.length === 0 && (
                <option value="">
                  No senders — add one first
                </option>
              )}

              {senders.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Subject
            </label>

            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Body
            </label>

            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={5}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Recipients (paste CSV/text, or upload a file)
            </label>

            <textarea
              value={recipientsText}
              onChange={(e) => setRecipientsText(e.target.value)}
              rows={4}
              placeholder="one@example.com, two@example.com..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />

            <div className="mt-1 flex items-center justify-between">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt"
                onChange={handleFileUpload}
                className="text-xs"
              />

              <span className="text-xs font-medium text-slate-500">
                {parsed.detectedCount} email address
                {parsed.detectedCount === 1 ? "" : "es"} detected
                {parsed.duplicatesRemoved > 0 &&
                  ` (${parsed.duplicatesRemoved} duplicates removed)`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Start time
              </label>

              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Delay (ms)
              </label>

              <input
                type="number"
                min={0}
                value={delayMs}
                onChange={(e) => setDelayMs(Number(e.target.value))}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Hourly limit
              </label>

              <input
                type="number"
                min={1}
                value={hourlyLimit}
                onChange={(e) => setHourlyLimit(Number(e.target.value))}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-600"
          >
            Cancel
          </button>

          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {submitting ? "Scheduling..." : "Schedule"}
          </button>
        </div>
      </div>
    </div>
  );
}