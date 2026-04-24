"use client";

import type { ActiveView } from "@/app/page";
import type { EmailRecord } from "@/lib/imap";

const VIEW_LABELS: Record<ActiveView, string> = {
  extraction:     "Email Extraction",
  dns:            "DNS Analysis",
  headers:        "Header Inspector",
  security:       "Security Audit",
  deliverability: "Deliverability",
  settings:       "Configuration",
};

interface Props {
  activeView: ActiveView;
  emails: EmailRecord[];
  showToast: (msg: string, color?: string) => void;
  onClear: () => void;
  hasClear: boolean;
}

export default function Topbar({ activeView, emails, showToast, onClear, hasClear }: Props) {
  const exportCSV = () => {
    if (!emails.length) { showToast("No data to export", "var(--red)"); return; }
    const cols = ["category","ip","domain","from_email","from_name","subject","spf","dkim","dmarc","date","return_path","message_id"];
    const header = cols.join(",");
    const rows = emails.map((r) => cols.map((c) => JSON.stringify((r as Record<string,unknown>)[c] ?? "")).join(","));
    const blob = new Blob([header + "\n" + rows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "mailscan-export.csv"; a.click();
    URL.revokeObjectURL(url);
    showToast("✓ CSV exported", "var(--green)");
  };

  const copyCSV = () => {
    if (!emails.length) { showToast("No data to copy", "var(--red)"); return; }
    const cols = ["category","ip","domain","from_email","from_name","subject","spf","dkim","dmarc","date"];
    const header = cols.join("\t");
    const rows = emails.map((r) => cols.map((c) => (r as Record<string,unknown>)[c] ?? "").join("\t"));
    navigator.clipboard.writeText(header + "\n" + rows.join("\n"))
      .then(() => showToast("✓ Copied to clipboard", "var(--green)"));
  };

  const btn: React.CSSProperties = {
    display: "flex", alignItems: "center", gap: 6, padding: "5px 10px",
    borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: "pointer",
    border: "1px solid var(--border2)", background: "transparent",
    color: "var(--text2)", fontFamily: "inherit", transition: "all .15s",
  };

  return (
    <div style={{
      background: "var(--bg1)", borderBottom: "1px solid var(--border)",
      padding: "0 24px", height: 56, display: "flex", alignItems: "center", gap: 16,
      flexShrink: 0,
    }}>
      <span style={{ fontSize: 15, fontWeight: 600 }}>{VIEW_LABELS[activeView]}</span>
      <span style={{ width: 1, height: 20, background: "var(--border)" }} />
      <span style={{ fontSize: 11, fontFamily: "monospace", color: "var(--text3)" }}>
        IMAP · Gmail · TLS 1.3
      </span>

      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
        <button style={btn} onClick={copyCSV}
          onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg3)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        >📋 Copy CSV</button>
        <button style={btn} onClick={exportCSV}
          onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg3)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        >⬇ Export CSV</button>
        {hasClear && (
          <button style={{ ...btn, color: "var(--red)" }} onClick={onClear}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg3)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >🗑 Clear</button>
        )}
      </div>
    </div>
  );
}
