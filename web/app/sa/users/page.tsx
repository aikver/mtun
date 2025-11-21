"use client";
import { useEffect, useMemo, useState } from "react";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import PageHeader from "@/components/PageHeader";
import { fetcher } from "@/utils/fetcher";

type User = { id: string; email: string; role: string; universityId: string; status?: string };
type Uni = { id: string; name: string };

const roles = ["SUPER_ADMIN", "DEAN", "DATA_ENTRY", "VIEWER"];
const statuses = ["ACTIVE", "INACTIVE"];

export default function SaUsers() {
  const [rows, setRows] = useState<User[]>([]);
  const [unis, setUnis] = useState<Uni[]>([]);
  const [q, setQ] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invEmail, setInvEmail] = useState("");
  const [invRole, setInvRole] = useState("DATA_ENTRY");
  const [invUni, setInvUni] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<User>>({});
  const [resetInfo, setResetInfo] = useState<string>("");

  const load = async () => {
    const [users, universities] = await Promise.all([fetcher("/users"), fetcher("/universities")]);
    setRows(users);
    setUnis(universities);
  };
  useEffect(() => {
    load();
  }, []);

  const universityName = useMemo(() => {
    const map = new Map<string, string>();
    unis.forEach((u) => map.set(u.id, u.name));
    return map;
  }, [unis]);

  const filtered = rows.filter((u) => !q || u.email.toLowerCase().includes(q.toLowerCase()));

  const invite = async () => {
    if (!invEmail || !invRole || !invUni) return;
    await fetcher("/users/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: invEmail, role: invRole, universityId: invUni }),
    });
    setInviteOpen(false);
    setInvEmail("");
    setInvRole("DATA_ENTRY");
    setInvUni("");
  };

  const startEdit = (user: User) => {
    setEditingId(user.id);
    setDraft({ role: user.role, universityId: user.universityId, status: user.status || "ACTIVE" });
    setResetInfo("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft({});
    setResetInfo("");
  };

  const saveEdit = async () => {
    if (!editingId) return;
    await fetcher(`/users/${editingId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    cancelEdit();
    load();
  };

  const removeUser = async (id: string) => {
    if (!confirm("Delete this user?")) return;
    await fetcher(`/users/${id}`, { method: "DELETE" });
    load();
  };

  const resetPassword = async (id: string) => {
    const newPassword = Math.random().toString(36).slice(2, 10) + "A1!";
    await fetcher(`/users/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: newPassword }),
    });
    setResetInfo(`Password reset to temporary value: ${newPassword}`);
  };

  return (
    <RoleGate allowed={["SUPER_ADMIN"]}>
      <main style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
        <Sidebar />
        <div style={{ display: "grid", gap: 16 }}>
          <PageHeader title="Users" subtitle="Invite, update role and reset access" actions={<button onClick={() => setInviteOpen(true)}>Invite</button>} />
          <Card title="All Users">
            <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              <input placeholder="Search email" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>University</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ color: "#64748b" }}>
                        {q ? "No results" : "No items"}
                      </td>
                    </tr>
                  ) : (
                    filtered.map((user) => (
                      <tr key={user.id}>
                        <td>{user.email}</td>
                        <td>
                          {editingId === user.id ? (
                            <select value={draft.role || user.role} onChange={(e) => setDraft((prev) => ({ ...prev, role: e.target.value }))}>
                              {roles.map((role) => (
                                <option key={role}>{role}</option>
                              ))}
                            </select>
                          ) : (
                            user.role
                          )}
                        </td>
                        <td>
                          {editingId === user.id ? (
                            <select value={draft.status || user.status || "ACTIVE"} onChange={(e) => setDraft((prev) => ({ ...prev, status: e.target.value }))}>
                              {statuses.map((status) => (
                                <option key={status}>{status}</option>
                              ))}
                            </select>
                          ) : (
                            user.status || "ACTIVE"
                          )}
                        </td>
                        <td>
                          {editingId === user.id ? (
                            <select value={draft.universityId || user.universityId} onChange={(e) => setDraft((prev) => ({ ...prev, universityId: e.target.value }))}>
                              {unis.map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            universityName.get(user.universityId) || user.universityId
                          )}
                        </td>
                        <td style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          {editingId === user.id ? (
                            <>
                              <button onClick={saveEdit}>Save</button>
                              <button onClick={cancelEdit}>Cancel</button>
                              <button onClick={() => resetPassword(user.id)}>Reset password</button>
                            </>
                          ) : (
                            <>
                              <button onClick={() => startEdit(user)}>Edit</button>
                              <button onClick={() => removeUser(user.id)}>Delete</button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {resetInfo && <p style={{ marginTop: 12, color: "#0A66C2" }}>{resetInfo}</p>}
          </Card>
          {inviteOpen && (
            <Card title="Invite User">
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <input placeholder="email@domain" value={invEmail} onChange={(e) => setInvEmail(e.target.value)} />
                <select value={invRole} onChange={(e) => setInvRole(e.target.value)}>
                  {roles.map((role) => (
                    <option key={role}>{role}</option>
                  ))}
                </select>
                <select value={invUni} onChange={(e) => setInvUni(e.target.value)}>
                  <option value="">University</option>
                  {unis.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
                <button onClick={invite} disabled={!invEmail || !invUni}>
                  Send Invite
                </button>
                <button onClick={() => setInviteOpen(false)}>Cancel</button>
              </div>
            </Card>
          )}
        </div>
      </main>
    </RoleGate>
  );
}
