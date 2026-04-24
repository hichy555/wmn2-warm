/**
 * app/api/emails/route.ts
 *
 * POST /api/emails
 * Accepts IMAP credentials + fetch options, returns parsed email records.
 * Credentials are NEVER stored — used only for the duration of the request.
 */

import { NextRequest, NextResponse } from "next/server";
import { fetchEmails } from "@/lib/imap";
import { validateExtractPayload } from "@/lib/sanitize";

export const runtime = "nodejs"; // Required for imap (Node.js streams)
export const maxDuration = 60;   // Allow up to 60s for large inboxes

export async function POST(req: NextRequest) {
  // ── Parse body ──────────────────────────────────────────────────────────────
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // ── Validate & sanitize ─────────────────────────────────────────────────────
  const validation = validateExtractPayload(body);
  if (!validation.ok || !validation.data) {
    return NextResponse.json({ error: validation.error }, { status: 422 });
  }

  const { email, password, host, port, start, count } = validation.data;

  // ── Fetch via IMAP ──────────────────────────────────────────────────────────
  try {
    const emails = await fetchEmails(
      { email, password, host, port },
      { start, count }
    );

    return NextResponse.json(
      { ok: true, count: emails.length, emails },
      {
        status: 200,
        headers: {
          // Prevent credentials leaking into any cache
          "Cache-Control": "no-store, no-cache, must-revalidate",
          "Pragma": "no-cache",
        },
      }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown IMAP error";

    // Classify error type for better UX
    const isAuth = /auth|login|credentials|password/i.test(message);
    const isConn = /connect|timeout|network|ECONNREFUSED/i.test(message);

    const status = isAuth ? 401 : isConn ? 503 : 500;
    const friendly = isAuth
      ? "Authentication failed. Check your email and App Password."
      : isConn
      ? "Could not connect to IMAP server. Check host and port."
      : `IMAP error: ${message}`;

    console.error("[/api/emails] Error:", message);
    return NextResponse.json({ error: friendly }, { status });
  }
}

// Health check
export async function GET() {
  return NextResponse.json({ ok: true, service: "mailscan-api", version: "1.0.0" });
}
