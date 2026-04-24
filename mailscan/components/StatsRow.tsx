"use client";

import type { EmailRecord } from "@/lib/imap";

interface Props { emails: EmailRecord[]; }

export default function StatsRow({ emails }: Props) {
  const t = emails.length;
  const spfP  = emails.filter((r) => r.spf  === "pass").length;
  const dkimP = emails.filter((r) => r.dkim === "pass").length;
  const dmarcP= emails.filter((r) => r.dmarc=== "pass").length;
  const spam  = emails.filter((r) => r.category === "Spam").length;
  const pct   = (n: number) => t ? `${Math.round(n / t * 100)}%` : "0%";

  const cards = [
    { label: "Total Fetched", value: String(t),    sub: "emails analyzed",   color: "var(--text)" },
    { label: "SPF Pass",      value: pct(spfP),    sub: "authentication",    color: "var(--green)" },
    { label: "DKIM Pass",     value: pct(dkimP),   sub: "signature valid",   color: "var(--green)" },
    { label: "DMARC Pass",    value: pct(dmarcP),  sub: "policy aligned",    color: dmarcP / t > .8 ? "var(--green)" : "var(--yellow)" },
    { label: "Spam Detected", value: String(spam), sub: "flagged emails",    color: spam > 0 ? "var(--red)" : "var(--green)" },
  ];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 12 }}>
      {cards.map((c) => (
        <div key={c.label} style={{
          background: "var(--bg1)", border: "1px solid var(--border)",
          borderRadius: 12, padding: "14px 16px",
        }}>
          <div style={{ fontSize: 10, fontFamily: "monospace", color: "var(--text3)", letterSpacing: "1px", textTransform: "uppercase", marginBottom: 6 }}>
            {c.label}
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: c.color, letterSpacing: "-1px" }}>
            {c.value}
          </div>
          <div style={{ fontSize: 10, fontFamily: "monospace", color: "var(--text3)", marginTop: 4 }}>
            {c.sub}
          </div>
        </div>
      ))}
    </div>
  );
}
