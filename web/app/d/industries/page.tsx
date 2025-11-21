"use client";
import { useEffect, useState } from "react";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import PageHeader from "@/components/PageHeader";
import { fetcher } from "@/utils/fetcher";
import { useI18n } from "@/lib/i18n";

type Company = {
  id: string;
  name: string;
  regNo?: string | null;
  sector: string;
  address?: string | null;
  state?: string | null;
  website?: string | null;
  contactPerson?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  activeProjects: number;
  status: string;
};

const INITIAL_FORM: Partial<Company> = {
  name: "",
  sector: "",
  address: "",
  state: "",
  contactPerson: "",
  contactEmail: "",
  contactPhone: "",
  activeProjects: 0,
  status: "ACTIVE",
};

type Activity = {
  id: string;
  companyId: string;
  date: string;
  type: string;
  activeProject?: string | null;
  status?: string | null;
  participants?: string | null;
  picCompany?: string | null;
  picUniversity?: string | null;
  actionsTaken?: string | null;
  notes?: string | null;
};

const INITIAL_ACTIVITY: Partial<Activity> = {
  companyId: "",
  date: "",
  type: "",
  activeProject: "",
  status: "",
  participants: "",
  picCompany: "",
  picUniversity: "",
  actionsTaken: "",
  notes: "",
};

type Problem = {
  id: string;
  companyId: string;
  description: string;
  severity: string;
  owner?: string | null;
  dueDate?: string | null;
  status: string;
};

const INITIAL_PROBLEM: Partial<Problem> = {
  companyId: "",
  description: "",
  severity: "MEDIUM",
  owner: "",
  dueDate: "",
  status: "OPEN",
};

export default function DIndustries() {
  const [rows, setRows] = useState<Company[]>([]);
  const [form, setForm] = useState<Partial<Company>>(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [activityForm, setActivityForm] = useState<Partial<Activity>>(INITIAL_ACTIVITY);
  const [activityLoading, setActivityLoading] = useState(true);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [problemForm, setProblemForm] = useState<Partial<Problem>>(INITIAL_PROBLEM);
  const [problemLoading, setProblemLoading] = useState(true);
  const { t } = useI18n();

  const load = async () => {
    setLoading(true);
    try {
      setRows(await fetcher("/companies"));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
    loadActivities();
    loadProblems();
  }, []);

  const handleChange = (field: keyof Company, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!form.name?.trim() || !form.sector?.trim()) return;
    const payload = {
      name: form.name.trim(),
      regNo: form.regNo || null,
      sector: form.sector.trim(),
      address: form.address || null,
      state: form.state || null,
      website: form.website || null,
      contactPerson: form.contactPerson || null,
      contactEmail: form.contactEmail || null,
      contactPhone: form.contactPhone || null,
      activeProjects: Number(form.activeProjects) || 0,
      status: form.status || "ACTIVE",
    };
    if (editingId) {
      await fetcher(`/companies/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } else {
      await fetcher("/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    setForm(INITIAL_FORM);
    setEditingId(null);
    load();
  };

  const onEdit = (company: Company) => {
    setEditingId(company.id);
    setForm({
      name: company.name,
      regNo: company.regNo || "",
      sector: company.sector,
      address: company.address || "",
      state: company.state || "",
      website: company.website || "",
      contactPerson: company.contactPerson || "",
      contactEmail: company.contactEmail || "",
      contactPhone: company.contactPhone || "",
      activeProjects: company.activeProjects,
      status: company.status,
    });
  };

  const onCancel = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
  };

  const remove = async (id: string) => {
    await fetcher(`/companies/${id}`, { method: "DELETE" });
    load();
  };

  const loadActivities = async () => {
    setActivityLoading(true);
    try {
      setActivities(await fetcher("/activities"));
    } finally {
      setActivityLoading(false);
    }
  };

  const submitActivity = async () => {
    if (!activityForm.companyId || !activityForm.date || !activityForm.type) return;
    await fetcher("/activities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(activityForm),
    });
    setActivityForm(INITIAL_ACTIVITY);
    loadActivities();
  };

  const deleteActivity = async (id: string) => {
    await fetcher(`/activities/${id}`, { method: "DELETE" });
    loadActivities();
  };

  const loadProblems = async () => {
    setProblemLoading(true);
    try {
      setProblems(await fetcher("/problems"));
    } finally {
      setProblemLoading(false);
    }
  };

  const submitProblem = async () => {
    if (!problemForm.companyId || !problemForm.description) return;
    await fetcher("/problems", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(problemForm),
    });
    setProblemForm(INITIAL_PROBLEM);
    loadProblems();
  };

  const deleteProblem = async (id: string) => {
    await fetcher(`/problems/${id}`, { method: "DELETE" });
    loadProblems();
  };

  return (
    <RoleGate allowed={["DATA_ENTRY"]}>
      <main style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
        <Sidebar />
        <div style={{ display: "grid", gap: 16 }}>
          <PageHeader title={t("nav_industry_contacts")} subtitle={t("data_entry_home_subtitle")} />
          <Card title={editingId ? t("edit") : t("add")}>
            <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
              <input placeholder={`${t("name")}*`} value={form.name || ""} onChange={(e) => handleChange("name", e.target.value)} />
              <input placeholder={`${t("sector")}*`} value={form.sector || ""} onChange={(e) => handleChange("sector", e.target.value)} />
              <input placeholder={t("address") ?? "Address"} value={form.address || ""} onChange={(e) => handleChange("address", e.target.value)} />
              <input placeholder={t("state_label") ?? "State"} value={form.state || ""} onChange={(e) => handleChange("state", e.target.value)} />
              <input placeholder="Reg. No." value={form.regNo || ""} onChange={(e) => handleChange("regNo", e.target.value)} />
              <input placeholder="Website" value={form.website || ""} onChange={(e) => handleChange("website", e.target.value)} />
              <input placeholder={t("contact_person")} value={form.contactPerson || ""} onChange={(e) => handleChange("contactPerson", e.target.value)} />
              <input placeholder={t("contact_email") ?? "Email"} value={form.contactEmail || ""} onChange={(e) => handleChange("contactEmail", e.target.value)} />
              <input placeholder={t("contact_phone")} value={form.contactPhone || ""} onChange={(e) => handleChange("contactPhone", e.target.value)} />
              <input type="number" placeholder={t("active_projects")} value={form.activeProjects?.toString() ?? "0"} onChange={(e) => handleChange("activeProjects", e.target.value)} />
              <select value={form.status || "ACTIVE"} onChange={(e) => handleChange("status", e.target.value)}>
                <option value="ACTIVE">{t("active") || "Active"}</option>
                <option value="INACTIVE">{t("inactive") || "Inactive"}</option>
              </select>
            </div>
            <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
              <button onClick={handleSubmit}>{editingId ? t("save") : t("add")}</button>
              {editingId && (
                <button onClick={onCancel} style={{ background: "transparent", border: "1px solid #94a3b8", color: "#475569" }}>
                  {t("cancel")}
                </button>
              )}
            </div>
          </Card>
          <Card title={t("nav_industry_contacts")}>
            {loading ? (
              <p>{t("loading")}</p>
            ) : rows.length === 0 ? (
              <p style={{ color: "#64748b" }}>{t("no_items")}</p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table>
                  <thead>
                    <tr>
                      <th>{t("name")}</th>
                      <th>{t("sector")}</th>
                      <th>{t("address") ?? "Address"}</th>
                      <th>{t("state_label") ?? "State"}</th>
                      <th>{t("contact_person")}</th>
                      <th>{t("contact_email") ?? "Email"}</th>
                      <th>{t("contact_phone")}</th>
                      <th>{t("active_projects")}</th>
                      <th>{t("status")}</th>
                      <th>{t("action")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((company) => (
                      <tr key={company.id}>
                        <td>{company.name}</td>
                        <td>{company.sector}</td>
                        <td>{company.address || "-"}</td>
                        <td>{company.state || "-"}</td>
                        <td>{company.contactPerson || "-"}</td>
                        <td>{company.contactEmail || "-"}</td>
                        <td>{company.contactPhone || "-"}</td>
                        <td>{company.activeProjects}</td>
                        <td>{company.status}</td>
                        <td style={{ display: "flex", gap: 8 }}>
                          <button onClick={() => onEdit(company)}>{t("edit")}</button>
                          <button onClick={() => remove(company.id)}>{t("delete")}</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card title={t("monitoring_activities") ?? "Monitoring activities"}>
            <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", marginBottom: 12 }}>
              <select value={activityForm.companyId || ""} onChange={(e) => setActivityForm((prev) => ({ ...prev, companyId: e.target.value }))}>
                <option value="">{t("name")}*</option>
                {rows.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>
              <input type="date" value={activityForm.date || ""} onChange={(e) => setActivityForm((prev) => ({ ...prev, date: e.target.value }))} />
              <input placeholder={`${t("type_")}*`} value={activityForm.type || ""} onChange={(e) => setActivityForm((prev) => ({ ...prev, type: e.target.value }))} />
              <input placeholder={t("active_project") ?? "Active project"} value={activityForm.activeProject || ""} onChange={(e) => setActivityForm((prev) => ({ ...prev, activeProject: e.target.value }))} />
              <input placeholder={t("status")} value={activityForm.status || ""} onChange={(e) => setActivityForm((prev) => ({ ...prev, status: e.target.value }))} />
              <input placeholder={t("contact_person")} value={activityForm.picCompany || ""} onChange={(e) => setActivityForm((prev) => ({ ...prev, picCompany: e.target.value }))} />
              <input placeholder={t("pic_university") ?? "PIC (University)"} value={activityForm.picUniversity || ""} onChange={(e) => setActivityForm((prev) => ({ ...prev, picUniversity: e.target.value }))} />
              <textarea placeholder={t("actions_taken") ?? "Actions taken"} value={activityForm.actionsTaken || ""} onChange={(e) => setActivityForm((prev) => ({ ...prev, actionsTaken: e.target.value }))} />
              <textarea placeholder={t("notes")} value={activityForm.notes || ""} onChange={(e) => setActivityForm((prev) => ({ ...prev, notes: e.target.value }))} />
            </div>
            <button onClick={submitActivity}>{t("add")}</button>
            {activityLoading ? (
              <p style={{ marginTop: 12 }}>{t("loading")}</p>
            ) : activities.length === 0 ? (
              <p style={{ color: "#64748b", marginTop: 12 }}>{t("no_items")}</p>
            ) : (
              <div style={{ overflowX: "auto", marginTop: 12 }}>
                <table>
                  <thead>
                    <tr>
                      <th>{t("name")}</th>
                      <th>{t("date")}</th>
                      <th>{t("type_")}</th>
                      <th>{t("active_project") ?? "Active project"}</th>
                      <th>{t("status")}</th>
                      <th>{t("pic_company") ?? "PIC (Company)"}</th>
                      <th>{t("pic_university") ?? "PIC (University)"}</th>
                      <th>{t("actions_taken") ?? "Actions taken"}</th>
                      <th>{t("notes")}</th>
                      <th>{t("action")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activities.map((activity) => {
                      const company = rows.find((company) => company.id === activity.companyId);
                      return (
                        <tr key={activity.id}>
                          <td>{company?.name || "-"}</td>
                          <td>{activity.date ? new Date(activity.date).toLocaleDateString() : "-"}</td>
                          <td>{activity.type}</td>
                          <td>{activity.activeProject || "-"}</td>
                          <td>{activity.status || "-"}</td>
                          <td>{activity.picCompany || "-"}</td>
                          <td>{activity.picUniversity || "-"}</td>
                          <td>{activity.actionsTaken || "-"}</td>
                          <td>{activity.notes || "-"}</td>
                          <td>
                            <button onClick={() => deleteActivity(activity.id)}>{t("delete")}</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card title={t("nav_industry_issues")}>
            <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", marginBottom: 12 }}>
              <select value={problemForm.companyId || ""} onChange={(e) => setProblemForm((prev) => ({ ...prev, companyId: e.target.value }))}>
                <option value="">{t("name")}*</option>
                {rows.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>
              <input placeholder={`${t("description")}*`} value={problemForm.description || ""} onChange={(e) => setProblemForm((prev) => ({ ...prev, description: e.target.value }))} />
              <select value={problemForm.severity || "MEDIUM"} onChange={(e) => setProblemForm((prev) => ({ ...prev, severity: e.target.value }))}>
                <option value="LOW">{t("severity_low") || "Low"}</option>
                <option value="MEDIUM">{t("severity_medium") || "Medium"}</option>
                <option value="HIGH">{t("severity_high") || "High"}</option>
              </select>
              <select value={problemForm.status || "OPEN"} onChange={(e) => setProblemForm((prev) => ({ ...prev, status: e.target.value }))}>
                <option value="OPEN">{t("status_open") || "Open"}</option>
                <option value="IN_PROGRESS">{t("status_in_progress") || "In progress"}</option>
                <option value="RESOLVED">{t("status_resolved") || "Resolved"}</option>
              </select>
              <input placeholder={t("owner")} value={problemForm.owner || ""} onChange={(e) => setProblemForm((prev) => ({ ...prev, owner: e.target.value }))} />
              <input type="date" placeholder={t("due")} value={problemForm.dueDate || ""} onChange={(e) => setProblemForm((prev) => ({ ...prev, dueDate: e.target.value }))} />
            </div>
            <button onClick={submitProblem}>{t("add")}</button>
            {problemLoading ? (
              <p style={{ marginTop: 12 }}>{t("loading")}</p>
            ) : problems.length === 0 ? (
              <p style={{ color: "#64748b", marginTop: 12 }}>{t("no_items")}</p>
            ) : (
              <div style={{ overflowX: "auto", marginTop: 12 }}>
                <table>
                  <thead>
                    <tr>
                      <th>{t("name")}</th>
                      <th>{t("description")}</th>
                      <th>{t("severity")}</th>
                      <th>{t("status")}</th>
                      <th>{t("owner")}</th>
                      <th>{t("due")}</th>
                      <th>{t("action")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {problems.map((problem) => {
                      const company = rows.find((company) => company.id === problem.companyId);
                      return (
                        <tr key={problem.id}>
                          <td>{company?.name || "-"}</td>
                          <td>{problem.description}</td>
                          <td>{problem.severity}</td>
                          <td>{problem.status}</td>
                          <td>{problem.owner || "-"}</td>
                          <td>{problem.dueDate ? new Date(problem.dueDate).toLocaleDateString() : "-"}</td>
                          <td>
                            <button onClick={() => deleteProblem(problem.id)}>{t("delete")}</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </main>
    </RoleGate>
  );
}
