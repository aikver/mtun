"use client";
import { useEffect, useMemo, useState } from "react";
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

type Problem = {
  id: string;
  companyId: string;
  description: string;
  severity: string;
  owner?: string | null;
  dueDate?: string | null;
  status: string;
};

export default function UIndustries() {
  const [tab, setTab] = useState<"companies" | "activities" | "problems">("companies");
  const [companies, setCompanies] = useState<Company[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [qCompany, setQCompany] = useState("");
  const { t, fDate } = useI18n();

  useEffect(() => {
    const load = async () => {
      const [companyData, activityData, problemData] = await Promise.all([
        fetcher("/companies"),
        fetcher("/activities"),
        fetcher("/problems"),
      ]);
      setCompanies(companyData);
      setActivities(activityData);
      setProblems(problemData);
    };
    load();
  }, []);

  const filteredCompanies = useMemo(
    () => companies.filter((company) => !qCompany || company.name.toLowerCase().includes(qCompany.toLowerCase())),
    [companies, qCompany]
  );

  return (
    <RoleGate allowed={["DEAN"]}>
      <main style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
        <Sidebar />
        <div style={{ display: "grid", gap: 16 }}>
          <PageHeader title={t("nav_industry_contacts")} subtitle={t("mtun_industries_desc")} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              onClick={() => setTab("companies")}
              style={{
                padding: "8px 16px",
                borderRadius: 999,
                border: "1px solid #cbd5f5",
                background: tab === "companies" ? "#0A66C2" : "#fff",
                color: tab === "companies" ? "#fff" : "#0f172a",
                cursor: "pointer",
              }}
            >
              {t("nav_industry_contacts")}
            </button>
            <button
              onClick={() => setTab("activities")}
              style={{
                padding: "8px 16px",
                borderRadius: 999,
                border: "1px solid #cbd5f5",
                background: tab === "activities" ? "#0A66C2" : "#fff",
                color: tab === "activities" ? "#fff" : "#0f172a",
                cursor: "pointer",
              }}
            >
              {t("monitoring_activities") ?? "Monitoring activities"}
            </button>
            <button
              onClick={() => setTab("problems")}
              style={{
                padding: "8px 16px",
                borderRadius: 999,
                border: "1px solid #cbd5f5",
                background: tab === "problems" ? "#0A66C2" : "#fff",
                color: tab === "problems" ? "#fff" : "#0f172a",
                cursor: "pointer",
              }}
            >
              {t("nav_industry_issues")}
            </button>
          </div>

          {tab === "companies" && (
            <Card title={t("nav_industry_contacts")}>
              <div style={{ marginBottom: 12 }}>
                <input
                  placeholder={t("search")}
                  value={qCompany}
                  onChange={(e) => setQCompany(e.target.value)}
                  style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5f5", minWidth: 240 }}
                />
              </div>
              {filteredCompanies.length === 0 ? (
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
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCompanies.map((company) => (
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
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {tab === "activities" && (
            <Card title={t("monitoring_activities") ?? "Monitoring activities"}>
              {activities.length === 0 ? (
                <p style={{ color: "#64748b" }}>{t("no_items")}</p>
              ) : (
                <div style={{ overflowX: "auto" }}>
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
                      </tr>
                    </thead>
                    <tbody>
                      {activities.map((activity) => {
                        const company = companies.find((c) => c.id === activity.companyId);
                        return (
                          <tr key={activity.id}>
                            <td>{company?.name || "-"}</td>
                            <td>{activity.date ? fDate(activity.date) : "-"}</td>
                            <td>{activity.type}</td>
                            <td>{activity.activeProject || "-"}</td>
                            <td>{activity.status || "-"}</td>
                            <td>{activity.picCompany || "-"}</td>
                            <td>{activity.picUniversity || "-"}</td>
                            <td>{activity.actionsTaken || "-"}</td>
                            <td>{activity.notes || "-"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {tab === "problems" && (
            <Card title={t("nav_industry_issues")}>
              {problems.length === 0 ? (
                <p style={{ color: "#64748b" }}>{t("no_items")}</p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table>
                    <thead>
                      <tr>
                        <th>{t("name")}</th>
                        <th>{t("description")}</th>
                        <th>{t("severity")}</th>
                        <th>{t("status")}</th>
                        <th>{t("owner")}</th>
                        <th>{t("due")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {problems.map((problem) => {
                        const company = companies.find((c) => c.id === problem.companyId);
                        return (
                          <tr key={problem.id}>
                            <td>{company?.name || "-"}</td>
                            <td>{problem.description}</td>
                            <td>{problem.severity}</td>
                            <td>{problem.status}</td>
                            <td>{problem.owner || "-"}</td>
                            <td>{problem.dueDate ? fDate(problem.dueDate) : "-"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}
        </div>
      </main>
    </RoleGate>
  );
}
