"use client";
import { useEffect, useMemo, useState } from "react";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import PageHeader from "@/components/PageHeader";
import { fetcher } from "@/utils/fetcher";
import { useI18n } from "@/lib/i18n";

type StaffCategory = "EXECUTIVE" | "STAFF";

type Staff = {
  id: string;
  name: string;
  titlePrefix?: string | null;
  position: string;
  department: string;
  faculty?: string | null;
  researchField?: string | null;
  project?: string | null;
  collaborationCompany?: string | null;
  description?: string | null;
  email: string;
  phone?: string | null;
  category?: StaffCategory | null;
  photoUrl?: string | null;
};

const categoryOrder: StaffCategory[] = ["EXECUTIVE", "STAFF"];

const avatarStyle: React.CSSProperties = {
  width: 64,
  height: 64,
  borderRadius: "50%",
  background: "#0A66C2",
  color: "#fff",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontWeight: 600,
  fontSize: 22,
};

export default function UStaff() {
  const { t } = useI18n();
  const [rows, setRows] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<StaffCategory | "ALL">("ALL");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        setRows(await fetcher("/staff"));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = useMemo(
    () =>
      rows.filter((staff) => {
        const matchCategory = categoryFilter === "ALL" || staff.category === categoryFilter;
        const haystack = [
          staff.titlePrefix,
          staff.name,
          staff.position,
          staff.department,
          staff.faculty,
          staff.researchField,
          staff.project,
          staff.collaborationCompany,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        const matchSearch = !search || haystack.includes(search.toLowerCase());
        return matchCategory && matchSearch;
      }),
    [rows, categoryFilter, search]
  );

  const grouped = useMemo(() => {
    const map = new Map<StaffCategory, Staff[]>();
    categoryOrder.forEach((cat) => map.set(cat, []));
    filtered.forEach((staff) => {
      const key = staff.category === "EXECUTIVE" ? "EXECUTIVE" : "STAFF";
      map.get(key)!.push(staff);
    });
    return map;
  }, [filtered]);

  const getInitials = (name: string) =>
    name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0]?.toUpperCase() || "")
      .slice(0, 2)
      .join("") || "MT";

  const StaffCard = ({ staff }: { staff: Staff }) => (
    <article style={{ display: "flex", gap: 16, padding: 16, border: "1px solid #e2e8f0", borderRadius: 16 }}>
      {staff.photoUrl ? (
        <img src={staff.photoUrl} alt={staff.name} style={{ width: 64, height: 64, borderRadius: "50%", objectFit: "cover" }} />
      ) : (
        <div style={avatarStyle}>{getInitials(staff.name)}</div>
      )}
      <div style={{ display: "grid", gap: 4 }}>
        <strong>{staff.titlePrefix ? `${staff.titlePrefix} ${staff.name}` : staff.name}</strong>
        <span>{staff.position}</span>
        <span style={{ color: "#475569", fontSize: 13 }}>{staff.department}</span>
        {staff.faculty && <span style={{ color: "#475569" }}>{staff.faculty}</span>}
        {staff.researchField && <span style={{ color: "#475569" }}>{staff.researchField}</span>}
        {staff.project && (
          <span>
            <strong>{t("project_label") ?? "Project"}:</strong> {staff.project}
          </span>
        )}
        {staff.collaborationCompany && (
          <span>
            <strong>{t("collaboration_company_label") ?? "Collaboration"}:</strong> {staff.collaborationCompany}
          </span>
        )}
        {staff.description && <p style={{ margin: "4px 0", color: "#475569" }}>{staff.description}</p>}
        <span>{staff.email}</span>
        <span>{staff.phone || "-"}</span>
      </div>
    </article>
  );

  return (
    <RoleGate allowed={["DEAN"]}>
      <main style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
        <Sidebar />
        <div style={{ display: "grid", gap: 16 }}>
          <PageHeader title={t("staff")} subtitle={t("staff_industries_subtitle")} />
          <Card title={t("filters")}>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <input placeholder={t("search")} value={search} onChange={(e) => setSearch(e.target.value)} style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5f5" }} />
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as any)} style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5f5" }}>
                <option value="ALL">{t("any")}</option>
                {categoryOrder.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === "EXECUTIVE" ? t("staff_category_management") : t("staff_category_staff")}
                  </option>
                ))}
              </select>
            </div>
          </Card>

          {loading ? (
            <p>{t("loading")}</p>
          ) : filtered.length === 0 ? (
            <p style={{ color: "#64748b" }}>{t("no_items")}</p>
          ) : (
            categoryOrder.map((cat) => {
              const members = grouped.get(cat) || [];
              if (members.length === 0) return null;
              return (
                <Card key={cat} title={cat === "EXECUTIVE" ? t("staff_category_management") : t("staff_category_staff")}>
                  <div style={{ display: "grid", gap: 12 }}>
                    {members.map((staff) => (
                      <StaffCard key={staff.id} staff={staff} />
                    ))}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </main>
    </RoleGate>
  );
}
