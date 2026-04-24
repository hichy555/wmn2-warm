/**
 * lib/imap.ts
 * Core IMAP connection, email fetching, and security header parsing.
 * Credentials are used only for the duration of the connection and never persisted.
 */

import Imap from "imap";
import { simpleParser, ParsedMail } from "mailparser";
import { Readable } from "stream";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ImapCredentials {
  email: string;
  password: string; // Gmail App Password
  host?: string;
  port?: number;
}

export type AuthStatus = "pass" | "fail" | "neutral" | "unknown";

export interface EmailRecord {
  id: number;
  uid: number;
  category: "Primary" | "Updates" | "Social" | "Spam" | "Unknown";
  ip: string;
  domain: string;
  from_email: string;
  from_name: string;
  subject: string;
  spf: AuthStatus;
  dkim: AuthStatus;
  dmarc: AuthStatus;
  date: string;
  return_path: string;
  received: string;
  message_id: string;
  list_id: string;
  raw_auth_results: string;
}

export interface FetchOptions {
  start: number; // 1-based message sequence start
  count: number; // number of messages to fetch (max 200)
}

// ─── IMAP Connection ──────────────────────────────────────────────────────────

export function createImapConnection(creds: ImapCredentials): Imap {
  return new Imap({
    user: creds.email,
    password: creds.password,
    host: creds.host ?? "imap.gmail.com",
    port: creds.port ?? 993,
    tls: true,
    tlsOptions: { rejectUnauthorized: true },
    authTimeout: 10000,
    connTimeout: 15000,
  });
}

// ─── Fetch Emails ─────────────────────────────────────────────────────────────

export async function fetchEmails(
  creds: ImapCredentials,
  opts: FetchOptions
): Promise<EmailRecord[]> {
  const { start, count } = opts;
  const safeCount = Math.min(Math.max(count, 1), 200);

  return new Promise((resolve, reject) => {
    const imap = createImapConnection(creds);
    const results: EmailRecord[] = [];

    imap.once("ready", () => {
      imap.openBox("INBOX", true, (err, box) => {
        if (err) { imap.end(); return reject(new Error(`Cannot open INBOX: ${err.message}`)); }

        const total = box.messages.total;
        if (total === 0) { imap.end(); return resolve([]); }

        // Build sequence range (newest-first: high → low)
        const high = Math.max(total - start + 1, 1);
        const low  = Math.max(high - safeCount + 1, 1);
        const range = `${low}:${high}`;

        const fetch = imap.seq.fetch(range, {
          bodies: "",
          struct: true,
        });

        let seqCounter = 0;

        fetch.on("message", (msg, seqno) => {
          const chunks: Buffer[] = [];

          msg.on("body", (stream) => {
            stream.on("data", (chunk: Buffer) => chunks.push(chunk));
          });

          msg.once("end", async () => {
            try {
              const raw = Buffer.concat(chunks);
              const parsed = await simpleParser(Readable.from(raw));
              const record = buildEmailRecord(parsed, ++seqCounter);
              results.push(record);
            } catch (parseErr) {
              console.error("Parse error for message", seqno, parseErr);
            }
          });
        });

        fetch.once("error", (fetchErr) => {
          imap.end();
          reject(new Error(`Fetch error: ${fetchErr.message}`));
        });

        fetch.once("end", () => {
          imap.end();
        });
      });
    });

    imap.once("error", (err: Error) => {
      reject(new Error(`IMAP connection error: ${err.message}`));
    });

    imap.once("end", () => {
      resolve(results.reverse()); // newest first
    });

    imap.connect();
  });
}

// ─── Email Record Builder ─────────────────────────────────────────────────────

function buildEmailRecord(parsed: ParsedMail, idx: number): EmailRecord {
  const from = parsed.from?.value?.[0] ?? { address: "", name: "" };
  const fromEmail = from.address ?? "";
  const fromName  = from.name ?? fromEmail.split("@")[0] ?? "";
  const domain    = extractDomain(fromEmail);
  const subject   = parsed.subject ?? "(no subject)";
  const date      = formatDate(parsed.date);

  // Auth-Results header parsing
  const authResults = getHeader(parsed, "authentication-results") ?? "";
  const dkimResults = getAllHeaders(parsed, "dkim-signature");
  const spf   = parseSpf(authResults, getHeader(parsed, "received-spf") ?? "");
  const dkim  = parseDkim(authResults, dkimResults);
  const dmarc = parseDmarc(authResults);

  // IP extraction from Received headers
  const receivedHeaders = getAllHeaders(parsed, "received");
  const ip = extractIp(receivedHeaders);

  // Supporting headers
  const returnPath = getHeader(parsed, "return-path") ?? fromEmail;
  const messageId  = parsed.messageId ?? "";
  const listId     = getHeader(parsed, "list-id") ?? "";
  const firstReceived = receivedHeaders[0] ?? "";

  const category = categorize({ subject, fromEmail, domain, listId, spf, dkim });

  return {
    id: idx,
    uid: idx,
    category,
    ip,
    domain,
    from_email: fromEmail,
    from_name: fromName,
    subject,
    spf,
    dkim,
    dmarc,
    date,
    return_path: cleanHeader(returnPath),
    received: firstReceived.slice(0, 120),
    message_id: messageId,
    list_id: listId,
    raw_auth_results: authResults.slice(0, 500),
  };
}

// ─── Header Utilities ─────────────────────────────────────────────────────────

function getHeader(parsed: ParsedMail, name: string): string | undefined {
  const val = parsed.headers?.get(name);
  if (!val) return undefined;
  if (typeof val === "string") return val;
  if (Array.isArray(val)) return val[0] as string;
  return String(val);
}

function getAllHeaders(parsed: ParsedMail, name: string): string[] {
  const val = parsed.headers?.get(name);
  if (!val) return [];
  if (Array.isArray(val)) return val as string[];
  if (typeof val === "string") return [val];
  return [String(val)];
}

function cleanHeader(h: string): string {
  return h.replace(/<|>/g, "").trim();
}

// ─── SPF Parser ───────────────────────────────────────────────────────────────

function parseSpf(authResults: string, receivedSpf: string): AuthStatus {
  // Try Authentication-Results first
  const arMatch = authResults.match(/spf=(\w+)/i);
  if (arMatch) return normalizeStatus(arMatch[1]);

  // Fallback to Received-SPF header
  const rspfMatch = receivedSpf.match(/^(\w+)/i);
  if (rspfMatch) return normalizeStatus(rspfMatch[1]);

  return "unknown";
}

// ─── DKIM Parser ──────────────────────────────────────────────────────────────

function parseDkim(authResults: string, dkimHeaders: string[]): AuthStatus {
  // Try Authentication-Results
  const arMatch = authResults.match(/dkim=(\w+)/i);
  if (arMatch) return normalizeStatus(arMatch[1]);

  // Presence of DKIM-Signature header means it was signed (not necessarily verified)
  if (dkimHeaders.length > 0) return "neutral";
  return "unknown";
}

// ─── DMARC Parser ─────────────────────────────────────────────────────────────

function parseDmarc(authResults: string): AuthStatus {
  const match = authResults.match(/dmarc=(\w+)/i);
  if (match) return normalizeStatus(match[1]);
  return "unknown";
}

function normalizeStatus(raw: string): AuthStatus {
  const v = raw.toLowerCase();
  if (v === "pass") return "pass";
  if (v === "fail" || v === "hardfail" || v === "softfail") return "fail";
  if (v === "neutral" || v === "none" || v === "temperror" || v === "permerror") return "neutral";
  return "unknown";
}

// ─── IP Extractor ─────────────────────────────────────────────────────────────

const IP_RE = /\[(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\]/;
const IP_BARE = /(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/;

function extractIp(receivedHeaders: string[]): string {
  for (const h of receivedHeaders) {
    const m = h.match(IP_RE) ?? h.match(IP_BARE);
    if (m) {
      const ip = m[1];
      // Skip private/loopback ranges
      if (!isPrivateIp(ip)) return ip;
    }
  }
  return "—";
}

function isPrivateIp(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts[0] === 10) return true;
  if (parts[0] === 127) return true;
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  if (parts[0] === 192 && parts[1] === 168) return true;
  return false;
}

// ─── Domain Extractor ─────────────────────────────────────────────────────────

function extractDomain(email: string): string {
  const at = email.indexOf("@");
  if (at === -1) return "—";
  return email.slice(at + 1).toLowerCase();
}

// ─── Date Formatter ───────────────────────────────────────────────────────────

function formatDate(d: Date | undefined): string {
  if (!d) return "—";
  try {
    return d.toISOString().replace("T", " ").slice(0, 16);
  } catch {
    return "—";
  }
}

// ─── Category Classifier ─────────────────────────────────────────────────────

interface ClassifyInput {
  subject: string;
  fromEmail: string;
  domain: string;
  listId: string;
  spf: AuthStatus;
  dkim: AuthStatus;
}

const SPAM_DOMAINS = new Set(["xyz", "ru", "biz", "click", "work", "loan", "win"]);
const SOCIAL_DOMAINS = [
  "facebook", "twitter", "instagram", "linkedin", "tiktok",
  "snapchat", "pinterest", "reddit", "facebookmail"
];
const UPDATE_DOMAINS = [
  "github", "gitlab", "jira", "notion", "slack", "vercel", "netlify",
  "cloudflare", "stripe", "paypal", "amazon", "dropbox", "google",
  "microsoft", "apple", "shopify", "hubspot", "mailchimp", "sendgrid"
];

function categorize(inp: ClassifyInput): EmailRecord["category"] {
  const { subject, fromEmail, domain, listId, spf, dkim } = inp;
  const tld = domain.split(".").pop() ?? "";
  const subj = subject.toLowerCase();

  // Hard spam signals
  if (spf === "fail" && dkim === "fail") return "Spam";
  if (SPAM_DOMAINS.has(tld)) return "Spam";
  if (/\b(congratulations|winner|prize|claim|urgent|free|guaranteed|act now|limited offer)\b/i.test(subj))
    return "Spam";

  // Social networks
  if (SOCIAL_DOMAINS.some((s) => domain.includes(s))) return "Social";

  // Updates: newsletters/SaaS notifications
  if (listId) return "Updates";
  if (UPDATE_DOMAINS.some((s) => domain.includes(s))) return "Updates";
  if (/\b(unsubscribe|newsletter|digest|notification|alert|update|deployment|shipped)\b/i.test(subj))
    return "Updates";

  return "Primary";
}
