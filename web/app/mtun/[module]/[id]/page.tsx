"use client";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { notFound, useRouter } from "next/navigation";
import Link from "next/link";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import PageHeader from "@/components/PageHeader";
import Card from "@/components/Card";
import { fetcher } from "@/utils/fetcher";
import { useI18n } from "@/lib/i18n";

type University = { id: string; name: string; shortCode?: string | null };
type WithUniversity = { university?: University | null };

type StaffCategory = "EXECUTIVE" | "STAFF";

type StaffEntry = WithUniversity & {
  id: string;
  name: string;
  titlePrefix?: string | null;
  position?: string | null;
  department?: string | null;
  email?: string | null;
  phone?: string | null;
  photoUrl?: string | null;
  category?: StaffCategory | null;
};
type IndustryEntry = WithUniversity & { id: string; name: string };
type MeetingEntry = WithUniversity & { id: string; title: string; date?: string | null; notes?: string | null };
type IssueEntry = WithUniversity & { id: string; title: string; status: string; severity: string };
type DocumentEntry = WithUniversity & { id: string; title: string; type?: string | null; createdAt?: string | null };
type ActivityEntry = WithUniversity & {
  id: string;
  type: string;
  date?: string | null;
  company?: { id: string; name: string } | null;
};

type Modules = {
  staff: StaffEntry[];
  industries: IndustryEntry[];
  meetings: MeetingEntry[];
  issues: IssueEntry[];
  documents: DocumentEntry[];
  activities: ActivityEntry[];
};

type OverviewResponse = { modules: Modules };

const actionButtonStyle: CSSProperties = {
  borderRadius: 999,
  border: "1px solid #cbd5f5",
  padding: "6px 14px",
  background: "#fff",
  color: "#0f172a",
  fontSize: 13,
  cursor: "pointer",
};

const primaryActionButtonStyle: CSSProperties = {
  ...actionButtonStyle,
  background: "#0A66C2",
  color: "#fff",
  borderColor: "#0A66C2",
  textDecoration: "none",
};

const buildConfig = (t: (key: string) => string, fDate: (val?: string | Date | null) => string) => ({
  staff: {
    key: "staff" as const,
    title: t("staff"),
    render: (item: StaffEntry) => [
      { label: t("staff_prefix_label"), value: item.titlePrefix || t("staff_prefix_none") },
      { label: t("position_label"), value: item.position || "-" },
      { label: t("department_label"), value: item.department || "-" },
      { label: t("email"), value: item.email || "-" },
      { label: t("phone_label"), value: item.phone || "-" },
    ],
  },
  news: {
    key: "activities" as const,
    title: t("mtun_news_title"),
    render: (item: ActivityEntry) => [
      { label: t("mtun_contribution_label"), value: item.company?.name || item.university?.name || t("mtun_all_option") },
      { label: t("date"), value: item.date ? fDate(item.date) : "-" },
    ],
  },
  documents: {
    key: "documents" as const,
    title: t("documents"),
    render: (item: DocumentEntry) => [
      { label: t("type_"), value: item.type || "-" },
      { label: t("date"), value: item.createdAt ? fDate(item.createdAt) : "-" },
      { label: t("mtun_contribution_label"), value: item.university?.name || t("mtun_all_option") },
    ],
  },
  industries: {
    key: "industries" as const,
    title: t("industries"),
    render: (item: IndustryEntry) => [
      { label: t("mtun_contribution_label"), value: item.university?.name || t("mtun_all_option") },
    ],
  },
  meetings: {
    key: "meetings" as const,
    title: t("meetings"),
    render: (item: MeetingEntry) => [
      { label: t("date"), value: item.date ? fDate(item.date) : "-" },
      { label: t("description"), value: item.notes || "-" },
    ],
  },
  issues: {
    key: "issues" as const,
    title: t("issues"),
    render: (item: IssueEntry) => [
      { label: t("status"), value: item.status },
      { label: t("severity"), value: item.severity },
      { label: t("mtun_contribution_label"), value: item.university?.name || t("mtun_all_option") },
    ],
  },
});

export default function ModuleDetailEntry({ params }: { params: { module: string; id: string } }) {
  const { module, id } = params;
  const router = useRouter();
  const { t, fDate } = useI18n();
  const configMap = useMemo(() => buildConfig(t, fDate), [t, fDate]);
  const config = configMap[module as keyof typeof configMap];
  if (!config) notFound();

  const [modules, setModules] = useState<Modules | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const res: OverviewResponse = await fetcher("/reports/mtun-overview");
      if (!active) return;
      setModules(res.modules);
      setLoading(false);
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const entries = modules ? (modules[config.key] as any[]) : [];
  const entry = entries.find((item) => item.id === id);
  if (!loading && !entry) notFound();
  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(`/mtun/${module}`);
    }
  };
  const moduleListHref = `/mtun/${module}`;

  return (
    <RoleGate allowed={["SUPER_ADMIN", "DEAN", "DATA_ENTRY", "VIEWER"]}>
      <main style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
        <Sidebar />
        <div style={{ display: "grid", gap: 16 }}>
          <PageHeader
            title={entry?.title || config.title}
            subtitle={config.title}
            actions={
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" onClick={goBack} style={actionButtonStyle}>
                  {t("nav_back")}
                </button>
                <Link href={moduleListHref} style={actionButtonStyle}>
                  {t("nav_module_list")}
                </Link>
                <Link href="/mtun/overview" style={primaryActionButtonStyle}>
                  {t("nav_overview")}
                </Link>
              </div>
            }
          />
          {loading ? (
            <p>{t("loading")}</p>
          ) : (
            <Card title={entry?.title || config.title}>
              <div style={{ display: "grid", gap: 8 }}>
                {config.render(entry).map((row) => (
                  <div key={`${row.label}`} style={{ display: "grid", gap: 4 }}>
                    <span style={{ fontSize: 12, color: "#94a3b8" }}>{row.label}</span>
                    <strong>{row.value}</strong>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </main>
    </RoleGate>
  );
}
