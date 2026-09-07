const EMAIL_REGEX =
  /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

export interface ParseResult {
  emails: string[];
  detectedCount: number;
  duplicatesRemoved: number;
}

export function parseRecipientsFromText(text: string): ParseResult {
  const matches = text.match(EMAIL_REGEX) ?? [];

  const normalized = matches.map((email) =>
    email.trim().toLowerCase()
  );

  const emails = [...new Set(normalized)];

  return {
    emails,
    detectedCount: emails.length,
    duplicatesRemoved: normalized.length - emails.length,
  };
}