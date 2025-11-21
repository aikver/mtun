"use client";
import { useEffect, useMemo, useState } from "react";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import PageHeader from "@/components/PageHeader";
import { fetcher } from "@/utils/fetcher";

type Row = { id: string; actorId?: string | null; actorRole?: string | null; action: string; entity: string; entityId?: string | null; createdAt: string; before?: any; after?: any };

const actionColors: Record<string, string> = {
  create: "#22c55e",
  update: "#eab308",
  delete: "#ef4444",
  invite: "#0ea5e9",
  bulkImport: "#6366f1",
};

export default function SaAudit() {
  const [rows, setRows] = useState<Row[]>([]);
  const [actorId, setActorId] = useState("");
  const [action, setAction] = useState("");
  const [entity, setEntity] = useState("");

  const load = async () => {
    const p = new URLSearchParams();
    if (actorId) p.set("actorId", actorId);
    if (action) p.set("action", action);
    if (entity) p.set("entity", entity);
    const query = p.toString();
    setRows(await fetcher(`/admin/audit${query ? `?${query}` : ""}`));
  };

  useEffect(() => {
    load();
  }, []);

  const summary = useMemo(() => {
    const total = rows.length;
    const uniqueActors = new Set(rows.map((row) => row.actorId || row.actorRole || "unknown")).size;
    const byAction = rows.reduce<Record<string, number>>((acc, row) => {
      acc[row.action] = (acc[row.action] || 0) + 1;
      return acc;
    }, {});
    return { total, uniqueActors, byAction };
  }, [rows]);

  const actionBadge = (value: string) => (
    <span
      style={{
        padding: "2px 10px",
        borderRadius: 999,
        fontSize: 12,
        background: "rgba(14,165,233,0.1)",
        color: actionColors[value] || "#0f172a",
        border: `1px solid ${actionColors[value] || "#94a3b8"}`,
      }}
    >
      {value}
    </span>
  );

  const JsonPreview = ({ data }: { data?: any }) =>
    data ? (
      <details>
        <summary style={{ cursor: "pointer", color: "#0A66C2" }}>View</summary>
        <pre style={{ whiteSpace: "pre-wrap", maxWidth: 360 }}>{JSON.stringify(data, null, 2)}</pre>
      </details>
    ) : (
      <span style={{ color: "#94a3b8" }}>—</span>
    );

  return (
    <RoleGate allowed={["SUPER_ADMIN"]}>
      <main style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
        <Sidebar />
        <div style={{ display: "grid", gap: 16 }}>
          <PageHeader title="Audit" subtitle="Activity logs with before/after" />
          <Card title="Snapshot">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
              <div>
                <span style={{ color: "#64748b", fontSize: 12 }}>Entries</span>
                <div style={{ fontSize: 28, fontWeight: 700 }}>{summary.total}</div>
              </div>
              <div>
                <span style={{ color: "#64748b", fontSize: 12 }}>Unique actors</span>
                <div style={{ fontSize: 28, fontWeight: 700 }}>{summary.uniqueActors}</div>
              </div>
              <div>
                <span style={{ color: "#64748b", fontSize: 12 }}>Top actions</span>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                  {Object.entries(summary.byAction)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 3)
                    .map(([key, value]) => (
                      <span key={key} style={{ fontSize: 12, color: "#0f172a" }}>
                        {actionBadge(key)} {value}
                      </span>
                    ))}
                </div>
              </div>
            </div>
          </Card>
          <Card title="Filters">
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <input placeholder="Actor ID" value={actorId} onChange={(e) => setActorId(e.target.value)} />
              <input placeholder="Action (create/update/delete/...)" value={action} onChange={(e) => setAction(e.target.value)} />
              <input placeholder="Entity (User, University, ...)" value={entity} onChange={(e) => setEntity(e.target.value)} />
              <button onClick={load}>Apply</button>
              <button
                onClick={() => {
                  setActorId("");
                  setAction("");
                  setEntity("");
                  setTimeout(load, 0);
                }}
              >
                Clear
              </button>
            </div>
          </Card>
          <Card title="Logs">
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Before</th>
                    <th>After</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ color: "#64748b" }}>
                        No items
                      </td>
                    </tr>
                  ) : (
                    rows.map((r) => (
                      <tr key={r.id}>
                        <td>{new Date(r.createdAt).toLocaleString()}</td>
                        <td>
                          {r.actorRole || "-"}
                          {r.actorId ? ` (${r.actorId})` : ""}
                        </td>
                        <td>{actionBadge(r.action)}</td>
                        <td>
                          {r.entity}
                          {r.entityId ? ` #${r.entityId}` : ""}
                        </td>
                        <td>
                          <JsonPreview data={r.before} />
                        </td>
                        <td>
                          <JsonPreview data={r.after} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </main>
    </RoleGate>
  );
}
