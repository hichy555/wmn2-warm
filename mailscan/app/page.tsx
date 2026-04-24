"use client";

import { useState, useCallback } from "react";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import ExtractionForm from "@/components/ExtractionForm";
import StatsRow from "@/components/StatsRow";
import EmailTable from "@/components/Table";
import Toast from "@/components/Toast";
import type { EmailRecord } from "@/lib/imap";

export type ActiveView =
  | "extraction"
  | "dns"
  | "headers"
  | "security"
  | "deliverability"
  | "settings";

export interface ToastState {
  message: string;
  color: string;
  visible: boolean;
}

export default function Dashboard() {
  const [activeView, setActiveView] = useState<ActiveView>("extraction");
  const [emails, setEmails] = useState<EmailRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [connected, setConnected] = useState(false);
  const [toast, setToast] = useState<ToastState>({ message: "", color: "var(--green)", visible: false });

  const showToast = useCallback((message: string, color = "var(--green)") => {
    setToast({ message, color, visible: true });
    setTimeout(() => setToast((t) => ({ ...t, visible: false })), 2800);
  }, []);

  const handleExtract = async (payload: {
    email: string; password: string; host: string;
    port: number; start: number; count: number;
  }) => {
    setLoading(true);
    setProgress(0);
    setProgressLabel("Connecting to IMAP server...");
    showToast("Connecting to IMAP server...", "var(--yellow)");

    // Animate progress during fetch
    const iv = setInterval(() => {
      setProgress((p) => {
        if (p >= 85) { clearInterval(iv); return 85; }
        return p + Math.random() * 12;
      });
    }, 400);

    try {
      const res = await fetch("/api/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      clearInterval(iv);
      setProgress(95);
      setProgressLabel("Parsing headers...");

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "Unknown error");
      }

      setProgress(100);
      setTimeout(() => {
        setEmails(data.emails);
        setConnected(true);
        setLoading(false);
        setProgress(0);
        showToast(`✓ ${data.count} emails loaded`, "var(--green)");
      }, 400);
    } catch (err: unknown) {
      clearInterval(iv);
      setLoading(false);
      setProgress(0);
      const msg = err instanceof Error ? err.message : "Connection failed";
      showToast(`✗ ${msg}`, "var(--red)");
    }
  };

  const clearData = () => {
    setEmails([]);
    setConnected(false);
    showToast("Data cleared", "var(--text3)");
  };

  return (
    <div style={{ display: "flex", height: "100vh", background: "var(--bg)" }}>
      <Sidebar
        activeView={activeView}
        onViewChange={setActiveView}
        emailCount={emails.length}
        connected={connected}
        showToast={showToast}
      />

      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <Topbar
          activeView={activeView}
          emails={emails}
          showToast={showToast}
          onClear={clearData}
          hasClear={emails.length > 0}
        />

        <div style={{ flex: 1, overflow: "auto", padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
          <ExtractionForm
            onExtract={handleExtract}
            loading={loading}
            progress={progress}
            progressLabel={progressLabel}
            showToast={showToast}
          />

          {emails.length > 0 && (
            <>
              <StatsRow emails={emails} />
              <EmailTable emails={emails} showToast={showToast} />
            </>
          )}
        </div>
      </div>

      <Toast {...toast} />
    </div>
  );
}
