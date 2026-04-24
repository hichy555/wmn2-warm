"use client";

import { useState } from "react";

interface Props {
  onExtract: (payload: {
    email: string; password: string; host: string;
    port: number; start: number; count: number;
  }) => void;
  loading: boolean;
  progress: number;
  progressLabel: string;
  showToast: (msg: string, color?: string) => void;
}

const inp: React.CSSProperties = {
  background: "var(--bg)", border: "1px solid var(--border2)", borderRadius: 8,
  padding: "8px 12px", fontSize: 13, color: "var(--text)", fontFamily: "inherit",
  outline: "none", width: "100%", transition: "border-color .15s",
};
const label: React.CSSProperties = {
  fontSize: 11, fontFamily: "monospace", color: "var(--text3)",
  letterSpacing: ".5px", textTransform: "uppercase", marginBottom: 5, display: "block",
};

const DEMO = {
  email: "demo@gmail.com",
  password: "abcd efgh ijkl mnop",
  host: "imap.gmail.com",
  port: 993,
  start: 1,
  count: 20,
};

export default function ExtractionForm({ onExtract, loading, progress, progressLabel, showToast }: Props) {
  const [form, setForm] = useState(DEMO);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: k === "port" || k === "start" || k === "count" ? Number(e.target.value) : e.target.value });

  const handleSubmit = () => {
    if (!form.email || !form.password) {
      showToast("Please fill in email and App Password", "var(--red)");
      return;
    }
    onExtract(form);
  };

  const loadDemo = () => {
    setForm(DEMO);
    onExtract(DEMO);
  };

  const btnPrimary: React.CSSProperties = {
    display: "flex", alignItems: "center", gap: 6, padding: "9px 18px",
    borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: loading ? "not-allowed" : "pointer",
    border: "none", background: loading ? "var(--border2)" : "var(--accent)",
    color: loading ? "var(--text3)" : "#fff", fontFamily: "inherit",
    opacity: loading ? .7 : 1, transition: "all .15s",
  };
  const btnGhost: React.CSSProperties = {
    display: "flex", alignItems: "center", gap: 6, padding: "9px 18px",
    borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer",
    border: "1px solid var(--border2)", background: "transparent",
    color: "var(--text2)", fontFamily: "inherit", transition: "all .15s",
  };

  return (
    <div style={{ background: "var(--bg1)", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
      {/* Header */}
      <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: 16 }}>🔐</span>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Gmail IMAP Connection</div>
          <div style={{ fontSize: 11, fontFamily: "monospace", color: "var(--text3)" }}>
            Connect with App Password — never your real password
          </div>
        </div>
      </div>

      <div style={{ padding: 20 }}>
        {/* Row 1: credentials */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
          <div>
            <label style={label}>Email Address</label>
            <input style={inp} type="email" value={form.email} onChange={set("email")} placeholder="you@gmail.com"
              onFocus={(e) => (e.target.style.borderColor = "var(--accent)")}
              onBlur={(e) => (e.target.style.borderColor = "var(--border2)")} />
          </div>
          <div>
            <label style={label}>App Password</label>
            <input style={inp} type="password" value={form.password} onChange={set("password")} placeholder="xxxx xxxx xxxx xxxx"
              onFocus={(e) => (e.target.style.borderColor = "var(--accent)")}
              onBlur={(e) => (e.target.style.borderColor = "var(--border2)")} />
            <div style={{ fontSize: 10, fontFamily: "monospace", color: "var(--text3)", marginTop: 4 }}>
              Google Account → Security → 2-Step Verification → App passwords
            </div>
          </div>
        </div>

        {/* Row 2: connection params */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 12, marginBottom: 14 }}>
          {[
            { k: "host" as const, lbl: "IMAP Host", type: "text", placeholder: "imap.gmail.com" },
            { k: "port" as const, lbl: "Port", type: "number", placeholder: "993" },
            { k: "start" as const, lbl: "Start Index", type: "number", placeholder: "1" },
            { k: "count" as const, lbl: "Count (max 200)", type: "number", placeholder: "20" },
          ].map(({ k, lbl, type, placeholder }) => (
            <div key={k}>
              <label style={label}>{lbl}</label>
              <input style={inp} type={type} value={form[k]} onChange={set(k)} placeholder={placeholder}
                onFocus={(e) => (e.target.style.borderColor = "var(--accent)")}
                onBlur={(e) => (e.target.style.borderColor = "var(--border2)")} />
            </div>
          ))}
        </div>

        {/* Security note */}
        <div style={{
          display: "flex", alignItems: "center", gap: 8, padding: "10px 14px",
          background: "rgba(79,142,247,.06)", border: "1px solid rgba(79,142,247,.15)",
          borderRadius: 8, fontSize: 11, fontFamily: "monospace", color: "var(--accent)", marginBottom: 16,
        }}>
          <span>🔒</span>
          <span>Credentials transmitted only to IMAP server via TLS. Never stored on disk. API routes proxy all connections server-side.</span>
        </div>

        {/* Actions + progress */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button style={btnPrimary} onClick={handleSubmit} disabled={loading}
            onMouseEnter={(e) => { if (!loading) (e.currentTarget.style.background = "var(--accent2)"); }}
            onMouseLeave={(e) => { if (!loading) (e.currentTarget.style.background = "var(--accent)"); }}
          >
            <span>⚡</span> {loading ? "Fetching..." : "Extract Emails"}
          </button>
          <button style={btnGhost} onClick={loadDemo} disabled={loading}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg3)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            🎭 Load Demo Data
          </button>

          {loading && (
            <>
              <div style={{ flex: 1, height: 4, background: "var(--bg3)", borderRadius: 2, overflow: "hidden" }}>
                <div style={{
                  height: "100%", width: `${progress}%`, transition: "width .3s",
                  background: "linear-gradient(90deg, var(--accent), var(--purple))", borderRadius: 2,
                }} />
              </div>
              <span style={{ fontSize: 11, fontFamily: "monospace", color: "var(--text3)", minWidth: 160, textAlign: "right" }}>
                {progressLabel}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
