"use client";

interface Props { message: string; color: string; visible: boolean; }

export default function Toast({ message, color, visible }: Props) {
  return (
    <div style={{
      position: "fixed", bottom: 24, right: 24,
      background: "var(--bg2)", border: "1px solid var(--border2)",
      borderRadius: 8, padding: "10px 16px", fontSize: 12,
      fontFamily: "monospace", color: "var(--text)",
      display: "flex", alignItems: "center", gap: 8,
      boxShadow: "0 8px 32px rgba(0,0,0,.5)", zIndex: 1000,
      transform: visible ? "translateY(0)" : "translateY(20px)",
      opacity: visible ? 1 : 0, transition: "all .25s",
      pointerEvents: "none",
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: color, flexShrink: 0 }} />
      {message}
    </div>
  );
}
