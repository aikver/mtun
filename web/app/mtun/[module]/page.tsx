"use client";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { notFound, useRouter } from "next/navigation";
import Link from "next/link";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import PageHeader from "@/components/PageHeader";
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

const buildModuleConfig = (t: (key: string) => string, fDate: (value?: string | Date | null) => string) => ({
  staff: {
    dataKey: "staff" as const,
    title: t("staff"),
    description: t("mtun_staff_desc"),
    render: (item: StaffEntry) => (
      <article key={item.id} style={detailCardStyle}>
        <h3 style={{ marginTop: 0 }}>{item.titlePrefix ? `${item.titlePrefix} ${item.name}` : item.name}</h3>
        <p style={{ margin: "4px 0", color: "#475569" }}>{item.position}</p>
        <p style={{ margin: "4px 0", color: "#94a3b8" }}>{item.department || "-"}</p>
        {item.email && <p style={{ margin: "4px 0" }}>{item.email}</p>}
        {item.phone && <p style={{ margin: "4px 0" }}>{item.phone}</p>}
      </article>
    ),
  },
  news: {
    dataKey: "activities" as const,
    title: t("mtun_news_title"),
    description: t("mtun_news_desc"),
    render: (item: ActivityEntry) => (
      <article key={item.id} style={detailCardStyle}>
        <h3 style={{ marginTop: 0 }}>{item.type}</h3>
        <p style={{ margin: "4px 0", color: "#475569" }}>{item.company?.name || item.university?.name || t("mtun_all_option")}</p>
        <span style={{ fontSize: 13, color: "#94a3b8" }}>{item.date ? fDate(item.date) : "-"}</span>
      </article>
    ),
  },
  documents: {
    dataKey: "documents" as const,
    title: t("documents"),
    description: t("mtun_documents_slider_desc"),
    render: (item: DocumentEntry) => (
      <article key={item.id} style={detailCardStyle}>
        <h3 style={{ marginTop: 0 }}>{item.title}</h3>
        <p style={{ margin: "4px 0", color: "#475569" }}>{item.type || "-"}</p>
        <span style={{ fontSize: 13, color: "#94a3b8" }}>{item.createdAt ? fDate(item.createdAt) : "-"}</span>
      </article>
    ),
  },
  meetings: {
    dataKey: "meetings" as const,
    title: t("meetings"),
    description: t("mtun_meetings_slider_desc"),
    render: (item: MeetingEntry) => (
      <article key={item.id} style={detailCardStyle}>
        <h3 style={{ marginTop: 0 }}>{item.title}</h3>
        {item.notes && <p style={{ margin: "4px 0", color: "#475569" }}>{item.notes}</p>}
        <span style={{ fontSize: 13, color: "#94a3b8" }}>{item.date ? fDate(item.date) : "-"}</span>
      </article>
    ),
  },
  industries: {
    dataKey: "industries" as const,
    title: t("industries"),
    description: t("mtun_industries_slider_desc"),
    render: (item: IndustryEntry) => (
      <article key={item.id} style={detailCardStyle}>
        <h3 style={{ marginTop: 0 }}>{item.name}</h3>
        <p style={{ margin: "4px 0", color: "#475569" }}>
          {t("mtun_contribution_label")}: {item.university ? item.university.shortCode || item.university.name : t("mtun_all_option")}
        </p>
      </article>
    ),
  },
  issues: {
    dataKey: "issues" as const,
    title: t("issues"),
    description: t("mtun_issues_slider_desc"),
    render: (item: IssueEntry) => (
      <article key={item.id} style={detailCardStyle}>
        <p style={{ margin: 0, fontSize: 13, color: "#94a3b8" }}>
          {item.status} · {item.severity}
        </p>
        <h3 style={{ marginTop: 4 }}>{item.title}</h3>
      </article>
    ),
  },
});

const detailCardStyle: CSSProperties = {
  background: "#fff",
  padding: 20,
  borderRadius: 16,
  border: "1px solid #e2e8f0",
  boxShadow: "0 8px 20px rgba(15,23,42,0.05)",
};

const navButtonStyle: CSSProperties = {
  borderRadius: 999,
  border: "1px solid #cbd5f5",
  padding: "6px 14px",
  background: "#fff",
  color: "#0f172a",
  fontSize: 13,
  cursor: "pointer",
};

const navPrimaryButtonStyle: CSSProperties = {
  ...navButtonStyle,
  background: "#0A66C2",
  color: "#fff",
  borderColor: "#0A66C2",
  textDecoration: "none",
};

export default function MtunModuleDetailPage({ params }: { params: { module: string } }) {
  const { module } = params;
  const router = useRouter();
  const { t, fDate } = useI18n();
  const configMap = useMemo(() => buildModuleConfig(t, fDate), [t, fDate]);
  const config = configMap[module as keyof typeof configMap];

  if (!config) notFound();

  const [modules, setModules] = useState<Modules | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res: OverviewResponse = await fetcher("/reports/mtun-overview");
        if (active) setModules(res.modules);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const items = modules ? (modules[config.dataKey] as unknown as any[]) : [];
  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/mtun/overview");
    }
  };

  return (
    <RoleGate allowed={["SUPER_ADMIN", "DEAN", "DATA_ENTRY", "VIEWER"]}>
      <main style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
        <Sidebar />
        <div style={{ display: "grid", gap: 16 }}>
          <PageHeader
            title={config.title}
            subtitle={config.description}
            actions={
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" onClick={goBack} style={navButtonStyle}>
                  {t("nav_back")}
                </button>
                <Link href="/mtun/overview" style={navPrimaryButtonStyle}>
                  {t("nav_overview")}
                </Link>
              </div>
            }
          />
          {loading ? (
            <p>{t("loading")}</p>
          ) : items.length === 0 ? (
            <p>{t("no_items")}</p>
          ) : (
            <div style={{ display: "grid", gap: 16 }}>
              {items.map((item) => (
                <Link key={item.id} href={`/mtun/${module}/${item.id}`} style={{ textDecoration: "none", color: "inherit" }}>
                  {config.render(item)}
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </RoleGate>
  );
}
