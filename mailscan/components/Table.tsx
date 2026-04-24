"use client";

import { useState, useMemo } from "react";
import type { EmailRecord, AuthStatus } from "@/lib/imap";

// ─── Column config ─────────────────────────────────────────────────────────────

interface ColDef {
  key: keyof EmailRecord;
  label: string;
  visible: boolean;
  width?: number;
}

const DEFAULT_COLS: ColDef[] = [
  { key: "category",   label: "Category",   visible: true,  width: 100 },
  { key: "ip",         label: "IP Address", visible: true,  width: 130 },
  { key: "domain",     label: "Domain",     visible: true,  width: 140 },
  { key: "from_email", label: "From Email", visible: true,  width: 200 },
  { key: "from_name",  label: "From Name",  visible: true,  width: 140 },
  { key: "subject",    label: "Subject",    visible: true,  width: 260 },
  { key: "spf",        label: "SPF",        visible: true,  width: 80  },
  { key: "dkim",       label: "DKIM",       visible: true,  width: 80  },
  { key: "dmarc",      label: "DMARC",      visible: true,  width: 80  },
  { key: "date",       label: "Date",       visible: true,  width: 140 },
  { key: "return_path",label: "Return-Path",visible: false, width: 200 },
  { key: "message_id", label: "Message-ID", visible: false, width: 220 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: AuthStatus }) {
  const map: Record<AuthStatus, { bg: string; color: string; border: string }> = {
    pass:    { bg: "rgba(34,201,126,.1)",  color: "var(--green)",  border: "rgba(34,201,126,.2)"  },
    fail:    { bg: "rgba(240,91,91,.1)",   color: "var(--red)",    border: "rgba(240,91,91,.2)"   },
    neutral: { bg: "rgba(240,185,50,.1)",  color: "var(--yellow)", border: "rgba(240,185,50,.2)"  },
    unknown: { bg: "rgba(139,147,168,.1)", color: "var(--text3)",  border: "rgba(139,147,168,.2)" },
  };
  const s = map[status] ?? map.unknown;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "2px 8px", borderRadius: 20, fontSize: 10,
      fontFamily: "monospace", fontWeight: 500, whiteSpace: "nowrap",
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
    }}>
      <span style={{ width: 5, height: 5, borderRadius: "50%", background: s.color, flexShrink: 0 }} />
      {status}
    </span>
  );
}

function CategoryBadge({ cat }: { cat: EmailRecord["category"] }) {
  const map: Record<string, { bg: string; color: string; border: string }> = {
    Primary:  { bg: "rgba(79,142,247,.12)", color: "var(--accent)",  border: "rgba(79,142,247,.2)"  },
    Updates:  { bg: "rgba(240,185,50,.1)",  color: "var(--yellow)",  border: "rgba(240,185,50,.2)"  },
    Spam:     { bg: "rgba(240,91,91,.1)",   color: "var(--red)",     border: "rgba(240,91,91,.2)"   },
    Social:   { bg: "rgba(155,124,244,.12)",color: "var(--purple)",  border: "rgba(155,124,244,.2)" },
    Unknown:  { bg: "rgba(139,147,168,.1)", color: "var(--text3)",   border: "rgba(139,147,168,.2)" },
  };
  const s = map[cat] ?? map.Unknown;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "2px 8px", borderRadius: 20, fontSize: 10,
      fontFamily: "monospace", fontWeight: 500, whiteSpace: "nowrap",
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
    }}>
      <span style={{ width: 5, height: 5, borderRadius: "50%", background: s.color, flexShrink: 0 }} />
      {cat}
    </span>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface Props {
  emails: EmailRecord[];
  showToast: (msg: string, color?: string) => void;
}

export default function EmailTable({ emails, showToast }: Props) {
  const [cols, setCols] = useState<ColDef[]>(DEFAULT_COLS);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [spfFilter, setSpfFilter] = useState("");
  const [sortKey, setSortKey] = useState<keyof EmailRecord | "">("");
  const [sortDir, setSortDir] = useState<1 | -1>(1);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [showColMenu, setShowColMenu] = useState(false);

  const visCols = cols.filter((c) => c.visible);

  const filtered = useMemo(() => {
    let d = [...emails];
    if (search) {
      const q = search.toLowerCase();
      d = d.filter((r) => Object.values(r).join(" ").toLowerCase().includes(q));
    }
    if (catFilter) d = d.filter((r) => r.category === catFilter);
    if (spfFilter) d = d.filter((r) => r.spf === spfFilter);
    if (sortKey) {
      d.sort((a, b) => {
        const av = String(a[sortKey] ?? "");
        const bv = String(b[sortKey] ?? "");
        return av.localeCompare(bv) * sortDir;
      });
    }
    return d;
  }, [emails, search, catFilter, spfFilter, sortKey, sortDir]);

  const sort = (key: keyof EmailRecord) => {
    if (sortKey === key) setSortDir((d) => (d === 1 ? -1 : 1));
    else { setSortKey(key); setSortDir(1); }
  };

  const toggleExpand = (id: number) =>
    setExpandedId((prev) => (prev === id ? null : id));

  const toggleCol = (idx: number) =>
    setCols((prev) => prev.map((c, i) => i === idx ? { ...c, visible: !c.visible } : c));

  // Shared styles
  const thStyle: React.CSSProperties = {
    padding: "10px 14px", textAlign: "left", fontSize: 10,
    fontFamily: "monospace", fontWeight: 500, color: "var(--text3)",
    letterSpacing: "1px", textTransform: "uppercase",
    background: "var(--bg2)", borderBottom: "1px solid var(--border)",
    whiteSpace: "nowrap", cursor: "pointer", userSelect: "none",
    position: "sticky", top: 0, zIndex: 2,
  };
  const tdStyle: React.CSSProperties = {
    padding: "10px 14px", color: "var(--text2)",
    fontFamily: "monospace", fontSize: 11,
    whiteSpace: "nowrap", verticalAlign: "middle",
  };
  const selectStyle: React.CSSProperties = {
    background: "var(--bg)", border: "1px solid var(--border2)", borderRadius: 8,
    padding: "6px 10px", fontSize: 12, color: "var(--text2)",
    fontFamily: "monospace", outline: "none", cursor: "pointer",
  };
  const btnGhost: React.CSSProperties = {
    display: "flex", alignItems: "center", gap: 6, padding: "5px 10px",
    borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: "pointer",
    border: "1px solid var(--border2)", background: "transparent",
    color: "var(--text2)", fontFamily: "inherit",
  };

  return (
    <div style={{ background: "var(--bg1)", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>

      {/* Toolbar */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
        {/* Search */}
        <div style={{ position: "relative", flex: 1, maxWidth: 320 }}>
          <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text3)", fontSize: 13, pointerEvents: "none" }}>🔍</span>
          <input
            type="text" placeholder="Search emails..."
            value={search} onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%", background: "var(--bg)", border: "1px solid var(--border2)",
              borderRadius: 8, padding: "7px 12px 7px 34px", fontSize: 12,
              color: "var(--text)", fontFamily: "monospace", outline: "none",
            }}
            onFocus={(e) => (e.target.style.borderColor = "var(--accent)")}
            onBlur={(e) => (e.target.style.borderColor = "var(--border2)")}
          />
        </div>

        {/* Filters */}
        <select style={selectStyle} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="">All Categories</option>
          {["Primary", "Updates", "Social", "Spam"].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select style={selectStyle} value={spfFilter} onChange={(e) => setSpfFilter(e.target.value)}>
          <option value="">All SPF</option>
          {["pass", "fail", "neutral", "unknown"].map((v) => <option key={v} value={v}>{v}</option>)}
        </select>

        {/* Right side */}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, position: "relative" }}>
          <button style={btnGhost} onClick={() => setShowColMenu((v) => !v)}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg3)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >⚙ Columns</button>

          {/* Column menu */}
          {showColMenu && (
            <>
              <div style={{ position: "fixed", inset: 0, zIndex: 99 }} onClick={() => setShowColMenu(false)} />
              <div style={{
                position: "absolute", top: "calc(100% + 6px)", right: 0,
                background: "var(--bg2)", border: "1px solid var(--border2)",
                borderRadius: 12, padding: 8, minWidth: 200, zIndex: 100,
                boxShadow: "0 8px 32px rgba(0,0,0,.5)",
              }}>
                <div style={{ fontSize: 10, fontFamily: "monospace", color: "var(--text3)", padding: "4px 8px 8px", letterSpacing: 1 }}>
                  TOGGLE COLUMNS
                </div>
                {cols.map((c, i) => (
                  <label key={c.key} style={{
                    display: "flex", alignItems: "center", gap: 8, padding: "5px 8px",
                    borderRadius: 6, cursor: "pointer", fontSize: 12,
                    fontFamily: "monospace", color: "var(--text2)",
                  }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg3)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <input type="checkbox" checked={c.visible} onChange={() => toggleCol(i)}
                      style={{ accentColor: "var(--accent)", cursor: "pointer" }} />
                    {c.label}
                  </label>
                ))}
              </div>
            </>
          )}

          <span style={{ fontSize: 11, fontFamily: "monospace", color: "var(--text3)" }}>
            {filtered.length} row{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Table */}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr>
              <th style={{ ...thStyle, width: 24, cursor: "default" }} />
              {visCols.map((c) => (
                <th key={c.key} style={{ ...thStyle, width: c.width }} onClick={() => sort(c.key)}>
                  {c.label}
                  {sortKey === c.key && <span style={{ marginLeft: 4 }}>{sortDir === 1 ? "↑" : "↓"}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={visCols.length + 1} style={{ textAlign: "center", padding: "80px 24px" }}>
                  <div style={{ fontSize: 36, opacity: .2, marginBottom: 12 }}>📭</div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text3)", marginBottom: 6 }}>No emails match your filters</div>
                  <div style={{ fontSize: 12, fontFamily: "monospace", color: "var(--text3)" }}>Try adjusting search or category filter</div>
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <>
                  <tr key={row.id}
                    onClick={() => toggleExpand(row.id)}
                    style={{
                      borderBottom: "1px solid var(--border)", cursor: "pointer",
                      background: expandedId === row.id ? "var(--bg2)" : "transparent",
                      transition: "background .1s",
                    }}
                    onMouseEnter={(e) => { if (expandedId !== row.id) (e.currentTarget as HTMLTableRowElement).style.background = "var(--bg2)"; }}
                    onMouseLeave={(e) => { if (expandedId !== row.id) (e.currentTarget as HTMLTableRowElement).style.background = "transparent"; }}
                  >
                    <td style={{ ...tdStyle, width: 24, color: "var(--text3)", fontSize: 9 }}>
                      {expandedId === row.id ? "▼" : "▶"}
                    </td>
                    {visCols.map((col) => {
                      const val = row[col.key];
                      if (col.key === "spf" || col.key === "dkim" || col.key === "dmarc")
                        return <td key={col.key} style={tdStyle}><StatusBadge status={val as AuthStatus} /></td>;
                      if (col.key === "category")
                        return <td key={col.key} style={tdStyle}><CategoryBadge cat={val as EmailRecord["category"]} /></td>;
                      if (col.key === "subject")
                        return <td key={col.key} style={{ ...tdStyle, fontFamily: "inherit", fontSize: 12, color: "var(--text)", maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis" }} title={String(val)}>{String(val)}</td>;
                      if (col.key === "from_name")
                        return <td key={col.key} style={{ ...tdStyle, fontFamily: "inherit", fontSize: 12, color: "var(--text)", maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis" }} title={String(val)}>{String(val)}</td>;
                      return <td key={col.key} style={{ ...tdStyle, maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis" }} title={String(val ?? "")}>{String(val ?? "—")}</td>;
                    })}
                  </tr>

                  {/* Expanded detail row */}
                  {expandedId === row.id && (
                    <tr key={`exp-${row.id}`} style={{ borderBottom: "1px solid var(--border)", background: "var(--bg2)" }}>
                      <td colSpan={visCols.length + 1} style={{ padding: 0 }}>
                        <div style={{ padding: "16px 24px", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
                          {[
                            ["Return-Path", row.return_path],
                            ["Message-ID",  row.message_id],
                            ["Received From",row.received],
                            ["List-ID",     row.list_id || "—"],
                            ["Raw IP",      row.ip],
                            ["Full From",   `${row.from_name} <${row.from_email}>`],
                          ].map(([lbl, val]) => (
                            <div key={lbl} style={{ fontSize: 11, fontFamily: "monospace" }}>
                              <div style={{ fontSize: 10, letterSpacing: "1px", textTransform: "uppercase", color: "var(--text3)", marginBottom: 6 }}>{lbl}</div>
                              <div style={{ color: "var(--text2)", wordBreak: "break-all", lineHeight: 1.6 }}>{val}</div>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
