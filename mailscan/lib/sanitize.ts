/**
 * lib/sanitize.ts
 * Input validation and sanitization for API route parameters.
 */

export interface ExtractPayload {
  email: string;
  password: string;
  host: string;
  port: number;
  start: number;
  count: number;
}

export interface ValidationResult {
  ok: boolean;
  error?: string;
  data?: ExtractPayload;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HOST_RE  = /^[a-zA-Z0-9.\-]+$/;

export function validateExtractPayload(body: unknown): ValidationResult {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Invalid request body" };
  }

  const b = body as Record<string, unknown>;

  // Email
  const email = String(b.email ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: "Invalid email address" };
  }

  // Password (App Password: 16 chars or with spaces like "xxxx xxxx xxxx xxxx")
  const password = String(b.password ?? "").trim();
  if (!password || password.length < 8) {
    return { ok: false, error: "App Password too short" };
  }

  // Host
  const host = String(b.host ?? "imap.gmail.com").trim();
  if (!HOST_RE.test(host)) {
    return { ok: false, error: "Invalid IMAP host" };
  }

  // Port
  const port = parseInt(String(b.port ?? "993"), 10);
  if (isNaN(port) || port < 1 || port > 65535) {
    return { ok: false, error: "Invalid port number" };
  }

  // Start
  const start = Math.max(1, parseInt(String(b.start ?? "1"), 10));

  // Count
  const count = Math.min(200, Math.max(1, parseInt(String(b.count ?? "20"), 10)));

  return { ok: true, data: { email, password, host, port, start, count } };
}
