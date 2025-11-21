"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import { fetcher } from "@/utils/fetcher";
import PageHeader from "@/components/PageHeader";
import { useI18n } from "@/lib/i18n";

type Issue = {
  id: string;
  title: string;
  description?: string | null;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  severity: "LOW" | "MEDIUM" | "HIGH";
  createdAt: string;
  assigneeId?: string | null;
};

type Staff = { id: string; name: string; position?: string | null };

const STATUS_OPTIONS: Issue["status"][] = ["OPEN", "IN_PROGRESS", "RESOLVED"];
const SEVERITY_OPTIONS: Issue["severity"][] = ["LOW", "MEDIUM", "HIGH"];

export default function DIssues() {
  const { t, fDate } = useI18n();
  const [rows, setRows] = useState<Issue[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [filteredStatus, setFilteredStatus] = useState("");
  const [query, setQuery] = useState("");
  const [newIssue, setNewIssue] = useState({
    title: "",
    description: "",
    severity: "MEDIUM" as Issue["severity"],
    assigneeId: "",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [issues, staffRows] = await Promise.all([fetcher("/issues"), fetcher("/staff")]);
      setRows(issues);
      setStaff(staffRows);
    } catch (err: any) {
      setError(err?.message || t("failed_to_load"));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const add = async () => {
    if (!newIssue.title.trim()) return;
    await fetcher("/issues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newIssue.title.trim(),
        description: newIssue.description.trim() || null,
        status: "OPEN",
        severity: newIssue.severity,
        assigneeId: newIssue.assigneeId || null,
      }),
    });
    setNewIssue({ title: "", description: "", severity: "MEDIUM", assigneeId: "" });
    load();
  };

  const remove = async (id: string) => {
    await fetcher(`/issues/${id}`, { method: "DELETE" });
    load();
  };

  const updateIssue = async (id: string, data: Partial<Issue>) => {
    await fetcher(`/issues/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    load();
  };

  const filteredRows = useMemo(() => {
    return rows.filter((issue) => {
      const matchesQuery =
        !query ||
        issue.title.toLowerCase().includes(query.toLowerCase()) ||
        issue.description?.toLowerCase().includes(query.toLowerCase());
      const matchesStatus = !filteredStatus || issue.status === filteredStatus;
      return matchesQuery && matchesStatus;
    });
  }, [rows, query, filteredStatus]);

  return (
    <RoleGate allowed={["DATA_ENTRY"]}>
      <main style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
        <Sidebar />
        <div style={{ display: "grid", gap: 16 }}>
          <PageHeader title={t("issues")} subtitle={t("issues_manage_subtitle") ?? "Create, assign and update issues."} />
          <Card title={t("new_issue") ?? "New Issue"}>
            <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
              <input
                placeholder={`${t("title_col")}*`}
                value={newIssue.title}
                onChange={(e) => setNewIssue((prev) => ({ ...prev, title: e.target.value }))}
              />
              <select value={newIssue.severity} onChange={(e) => setNewIssue((prev) => ({ ...prev, severity: e.target.value as Issue["severity"] }))}>
                {SEVERITY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              <select value={newIssue.assigneeId} onChange={(e) => setNewIssue((prev) => ({ ...prev, assigneeId: e.target.value }))}>
                <option value="">{t("assignee") ?? "Assignee"}</option>
                {staff.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} {member.position ? `- ${member.position}` : ""}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              placeholder={t("description")}
              value={newIssue.description}
              onChange={(e) => setNewIssue((prev) => ({ ...prev, description: e.target.value }))}
              style={{ marginTop: 8 }}
            />
            <div style={{ marginTop: 10 }}>
              <button onClick={add}>{t("create")}</button>
            </div>
          </Card>
          <Card title={t("list")}>
            <div style={{ overflowX: "auto" }}>
              <div style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "center", flexWrap: "wrap" }}>
                <input placeholder={t("search")} value={query} onChange={(e) => setQuery(e.target.value)} />
                <select value={filteredStatus} onChange={(e) => setFilteredStatus(e.target.value)}>
                  <option value="">{t("status")} — {t("any")}</option>
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    setQuery("");
                    setFilteredStatus("");
                  }}
                >
                  {t("clear_filters")}
                </button>
              </div>
              {loading ? (
                <p>{t("loading")}</p>
              ) : error ? (
                <p style={{ color: "#b91c1c" }}>{error}</p>
              ) : filteredRows.length === 0 ? (
                <p style={{ color: "#64748b" }}>{t("no_items")}</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>{t("title_col")}</th>
                      <th>{t("description")}</th>
                      <th>{t("severity")}</th>
                      <th>{t("status")}</th>
                      <th>{t("assignee")}</th>
                      <th>{t("created")}</th>
                      <th>{t("action")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.map((issue) => (
                      <tr key={issue.id}>
                        <td>{issue.title}</td>
                        <td style={{ maxWidth: 280 }}>{issue.description || "-"}</td>
                        <td>
                          <select value={issue.severity} onChange={(e) => updateIssue(issue.id, { severity: e.target.value as Issue["severity"] })}>
                            {SEVERITY_OPTIONS.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <select value={issue.status} onChange={(e) => updateIssue(issue.id, { status: e.target.value as Issue["status"] })}>
                            {STATUS_OPTIONS.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <select value={issue.assigneeId || ""} onChange={(e) => updateIssue(issue.id, { assigneeId: e.target.value || null })}>
                            <option value="">{t("assignee") ?? "Assignee"}</option>
                            {staff.map((member) => (
                              <option key={member.id} value={member.id}>
                                {member.name} {member.position ? `- ${member.position}` : ""}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>{fDate(issue.createdAt)}</td>
                        <td>
                          <button onClick={() => remove(issue.id)}>{t("delete")}</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </Card>
        </div>
      </main>
    </RoleGate>
  );
}
