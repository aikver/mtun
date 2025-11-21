"use client";
import { useEffect, useMemo, useState } from "react";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import PageHeader from "@/components/PageHeader";
import { fetcher } from "@/utils/fetcher";
import { getToken } from "@/lib/auth";

type Uni = { id: string; name: string; shortCode?: string | null; domain?: string | null; deanEmail?: string | null; logoUrl?: string | null; status: string; createdAt: string };

export default function SaTenants() {
  const [rows, setRows] = useState<Uni[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState<Partial<Uni>>({ name: "", shortCode: "", domain: "", deanEmail: "", status: "ACTIVE" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<Uni>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = async () => {
    setRows(await fetcher("/universities"));
  };
  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const active = rows.filter((u) => u.status === "ACTIVE").length;
    const suspended = rows.filter((u) => u.status === "SUSPENDED").length;
    return { active, suspended, total: rows.length };
  }, [rows]);

  const filtered = rows.filter(
    (u) =>
      (!statusFilter || u.status === statusFilter) &&
      (!q || u.name.toLowerCase().includes(q.toLowerCase()) || (u.domain || "").toLowerCase().includes(q.toLowerCase()))
  );

  const createUni = async () => {
    if (!creating.name?.trim()) return;
    await fetcher("/universities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: creating.name?.trim(),
        shortCode: creating.shortCode || null,
        domain: creating.domain || null,
        deanEmail: creating.deanEmail || null,
        status: creating.status || "ACTIVE",
        logoUrl: creating.logoUrl || null,
      }),
    });
    setCreating({ name: "", shortCode: "", domain: "", deanEmail: "", status: "ACTIVE" });
    load();
  };

  const startEdit = (u: Uni) => {
    setEditingId(u.id);
    setEditDraft({ ...u });
  };

  const saveEdit = async () => {
    if (!editingId) return;
    setSavingId(editingId);
    const { name, shortCode, domain, deanEmail, status, logoUrl } = editDraft;
    await fetcher(`/universities/${editingId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, shortCode, domain, deanEmail, status, logoUrl }),
    });
    setSavingId(null);
    setEditingId(null);
    setEditDraft({});
    load();
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditDraft({});
  };

  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
  const uploadLogo = async (u: Uni, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("linkedEntity", "University");
    fd.append("entityId", u.id);
    const token = typeof window !== "undefined" ? getToken() : null;
    const res = await fetch(`${apiBase}/documents/upload`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : undefined, body: fd });
    if (!res.ok) throw new Error("Upload failed");
    const doc = await res.json();
    await fetcher(`/universities/${u.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ logoUrl: doc.url }) });
    load();
  };

  const toggleStatus = async (u: Uni) => {
    setSavingId(u.id);
    const next = u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    await fetcher(`/universities/${u.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }) });
    setSavingId(null);
    load();
  };

  const StatusBadge = ({ status }: { status: string }) => (
    <span
      style={{
        padding: "2px 10px",
        borderRadius: 999,
        fontSize: 12,
        background: status === "ACTIVE" ? "rgba(34,197,94,0.15)" : "rgba(248,113,113,0.15)",
        color: status === "ACTIVE" ? "#15803d" : "#b91c1c",
      }}
    >
      {status}
    </span>
  );

  return (
    <RoleGate allowed={["SUPER_ADMIN"]}>
      <main style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
        <Sidebar />
        <div style={{ display: "grid", gap: 16 }}>
          <PageHeader title="Tenants" subtitle="Universities overview" />
          <Card title="Network Snapshot">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
              <div>
                <span style={{ color: "#64748b", fontSize: 12 }}>Total universities</span>
                <div style={{ fontSize: 28, fontWeight: 700 }}>{stats.total}</div>
              </div>
              <div>
                <span style={{ color: "#64748b", fontSize: 12 }}>Active</span>
                <div style={{ fontSize: 28, fontWeight: 700 }}>{stats.active}</div>
              </div>
              <div>
                <span style={{ color: "#64748b", fontSize: 12 }}>Suspended</span>
                <div style={{ fontSize: 28, fontWeight: 700 }}>{stats.suspended}</div>
              </div>
            </div>
          </Card>
          <Card title="Create University">
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <input placeholder="Name*" value={creating.name || ""} onChange={(e) => setCreating((v) => ({ ...v, name: e.target.value }))} />
              <input placeholder="Short code" value={creating.shortCode || ""} onChange={(e) => setCreating((v) => ({ ...v, shortCode: e.target.value }))} />
              <input placeholder="Domain" value={creating.domain || ""} onChange={(e) => setCreating((v) => ({ ...v, domain: e.target.value }))} />
              <input placeholder="Dean email" value={creating.deanEmail || ""} onChange={(e) => setCreating((v) => ({ ...v, deanEmail: e.target.value }))} />
              <select value={creating.status || "ACTIVE"} onChange={(e) => setCreating((v) => ({ ...v, status: e.target.value }))}>
                <option>ACTIVE</option>
                <option>SUSPENDED</option>
              </select>
              <button onClick={createUni} disabled={!creating.name?.trim()}>
                Create
              </button>
            </div>
          </Card>
          <Card title="Universities">
            <div style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "center", flexWrap: "wrap" }}>
              <input placeholder="Search name/domain" value={q} onChange={(e) => setQ(e.target.value)} />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">{`Status — Any`}</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="SUSPENDED">SUSPENDED</option>
              </select>
              <button
                onClick={() => {
                  setQ("");
                  setStatusFilter("");
                }}
              >
                Clear
              </button>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>Logo</th>
                    <th>Name</th>
                    <th>Domain</th>
                    <th>Dean Email</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ color: "#64748b" }}>
                        {q || statusFilter ? "No results" : "No items"}
                      </td>
                    </tr>
                  ) : (
                    filtered.map((u) => (
                      <tr key={u.id}>
                        <td>{u.logoUrl ? <img src={u.logoUrl} alt={u.name} style={{ width: 36, height: 36, objectFit: "contain" }} /> : "—"}</td>
                        <td>
                          {editingId === u.id ? <input value={(editDraft.name as string) || ""} onChange={(e) => setEditDraft((v) => ({ ...v, name: e.target.value }))} /> : u.name}
                        </td>
                        <td>
                          {editingId === u.id ? <input value={(editDraft.domain as string) || ""} onChange={(e) => setEditDraft((v) => ({ ...v, domain: e.target.value }))} /> : u.domain || "—"}
                        </td>
                        <td>
                          {editingId === u.id ? <input value={(editDraft.deanEmail as string) || ""} onChange={(e) => setEditDraft((v) => ({ ...v, deanEmail: e.target.value }))} /> : u.deanEmail || "—"}
                        </td>
                        <td>{editingId === u.id ? <select value={(editDraft.status as string) || "ACTIVE"} onChange={(e) => setEditDraft((v) => ({ ...v, status: e.target.value }))}><option>ACTIVE</option><option>SUSPENDED</option></select> : <StatusBadge status={u.status} />}</td>
                        <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                        <td style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          {editingId === u.id ? (
                            <>
                              <button onClick={saveEdit} disabled={savingId === u.id}>
                                Save
                              </button>
                              <button onClick={cancelEdit}>Cancel</button>
                              <label style={{ fontSize: 12 }}>
                                Upload logo
                                <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadLogo(u, f); }} />
                              </label>
                            </>
                          ) : (
                            <>
                              <button onClick={() => startEdit(u)}>Edit</button>
                              <button onClick={() => toggleStatus(u)} disabled={savingId === u.id}>
                                {u.status === "ACTIVE" ? "Suspend" : "Activate"}
                              </button>
                            </>
                          )}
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
