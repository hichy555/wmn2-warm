"use client";

import type { ActiveView } from "@/app/page";

interface Props {
  activeView: ActiveView;
  onViewChange: (v: ActiveView) => void;
  emailCount: number;
  connected: boolean;
  showToast: (msg: string, color?: string) => void;
}

const NAV_ITEMS: { id: ActiveView; icon: string; label: string; soon?: boolean }[] = [
  { id: "extraction",     icon: "📥", label: "Email Extraction" },
  { id: "dns",            icon: "🔍", label: "DNS Analysis",      soon: true },
  { id: "headers",        icon: "🔐", label: "Header Inspector",  soon: true },
  { id: "security",       icon: "🛡️",  label: "Security Audit",   soon: true },
  { id: "deliverability", icon: "📊", label: "Deliverability",    soon: true },
  { id: "settings",       icon: "⚙️",  label: "Configuration",    soon: true },
];

export default function Sidebar({ activeView, onViewChange, emailCount, connected, showToast }: Props) {
  const handleClick = (item: typeof NAV_ITEMS[0]) => {
    onViewChange(item.id);
    if (item.soon) showToast("Section available in full build", "var(--yellow)");
  };

  return (
    <aside style={{
      width: 220, minWidth: 220, background: "var(--bg1)",
      borderRight: "1px solid var(--border)", display: "flex",
      flexDirection: "column",
    }}>
      {/* Logo */}
      <div style={{ padding: "20px 20px 16px", borderBottom: "1px solid var(--border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 7, display: "flex",
            alignItems: "center", justifyContent: "center", fontSize: 13,
            background: "linear-gradient(135deg, #4f8ef7, #9b7cf4)",
          }}>📡</div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: ".5px" }}>MailScan</div>
            <div style={{ fontSize: 10, color: "var(--text3)", fontFamily: "monospace", marginTop: 1 }}>
              Intelligence Platform
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ padding: "12px 8px", flex: 1 }}>
        {["Workspace", "Reports", "Settings"].map((section, si) => {
          const sectionItems = si === 0
            ? NAV_ITEMS.slice(0, 3)
            : si === 1
            ? NAV_ITEMS.slice(3, 5)
            : NAV_ITEMS.slice(5);

          return (
            <div key={section}>
              <div style={{
                fontSize: 10, fontFamily: "monospace", color: "var(--text3)",
                letterSpacing: "1.5px", padding: "8px 12px 4px", textTransform: "uppercase",
              }}>{section}</div>
              {sectionItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleClick(item)}
                  style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "8px 12px", borderRadius: 8, fontSize: 13,
                    cursor: "pointer", margin: "1px 0", position: "relative",
                    color: activeView === item.id ? "var(--accent)" : "var(--text2)",
                    background: activeView === item.id ? "rgba(79,142,247,.12)" : "transparent",
                    fontWeight: activeView === item.id ? 600 : 400,
                    transition: "all .15s",
                  }}
                  onMouseEnter={(e) => {
                    if (activeView !== item.id)
                      (e.currentTarget as HTMLDivElement).style.background = "var(--bg3)";
                  }}
                  onMouseLeave={(e) => {
                    if (activeView !== item.id)
                      (e.currentTarget as HTMLDivElement).style.background = "transparent";
                  }}
                >
                  {activeView === item.id && (
                    <span style={{
                      position: "absolute", left: 0, top: "50%",
                      transform: "translateY(-50%)", width: 2,
                      height: "60%", background: "var(--accent)", borderRadius: 2,
                    }} />
                  )}
                  <span style={{ fontSize: 14, width: 16, textAlign: "center" }}>{item.icon}</span>
                  {item.label}
                  {item.id === "extraction" && emailCount > 0 && (
                    <span style={{
                      marginLeft: "auto", fontSize: 10, fontFamily: "monospace",
                      background: "rgba(79,142,247,.2)", color: "var(--accent)",
                      padding: "2px 6px", borderRadius: 20,
                    }}>{emailCount}</span>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div style={{ padding: 12, borderTop: "1px solid var(--border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontFamily: "monospace", color: "var(--text3)" }}>
          <span style={{
            width: 6, height: 6, borderRadius: "50%",
            background: connected ? "var(--green)" : "var(--text3)",
            boxShadow: connected ? "0 0 6px var(--green)" : "none",
            flexShrink: 0,
          }} />
          {connected ? "Connected · Gmail IMAP" : "Not connected"}
        </div>
      </div>
    </aside>
  );
}
