"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import PageHeader from "@/components/PageHeader";
import { fetcher } from "@/utils/fetcher";

type Overview = {
  universitiesCount: number;
  activeUsersCount: number;
  openIssuesCount: number;
  meetingsThisMonthCount: number;
};

type QuickAction = {
  title: string;
  description: string;
  href: string;
  badge: string;
};

const actions: QuickAction[] = [
  {
    title: "Manage Universities",
    description: "Assign tenants, update branding, configure contact info.",
    href: "/sa/tenants",
    badge: "Universities",
  },
  {
    title: "Manage Users",
    description: "Invite new accounts, reset roles and passwords.",
    href: "/sa/users",
    badge: "Users",
  },
  {
    title: "System Overview",
    description: "View charts, KPIs and MTUN-wide analytics.",
    href: "/sa/dashboard",
    badge: "Reports",
  },
  {
    title: "Audit Trail",
    description: "Track configuration and data changes from every tenant.",
    href: "/sa/audit",
    badge: "Audit",
  },
  {
    title: "Platform Settings",
    description: "Feature flags, default locales and global preferences.",
    href: "/sa/settings",
    badge: "Settings",
  },
];

export default function SuperAdminHome() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await fetcher("/admin/overview");
        setOverview(data);
      } catch {
        setOverview(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <RoleGate allowed={["SUPER_ADMIN"]}>
      <main style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
        <Sidebar />
        <div style={{ display: "grid", gap: 16 }}>
          <PageHeader title="Super Admin" subtitle="MTUN control centre" />
          <Card title="Platform KPIs">
            {loading ? (
              <p>Loading…</p>
            ) : overview ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                <div>
                  <span style={{ color: "#64748b", fontSize: 13 }}>Universities onboarded</span>
                  <div style={{ fontSize: 32, fontWeight: 700 }}>{overview.universitiesCount}</div>
                </div>
                <div>
                  <span style={{ color: "#64748b", fontSize: 13 }}>Active users</span>
                  <div style={{ fontSize: 32, fontWeight: 700 }}>{overview.activeUsersCount}</div>
                </div>
                <div>
                  <span style={{ color: "#64748b", fontSize: 13 }}>Open issues</span>
                  <div style={{ fontSize: 32, fontWeight: 700 }}>{overview.openIssuesCount}</div>
                </div>
                <div>
                  <span style={{ color: "#64748b", fontSize: 13 }}>Meetings this month</span>
                  <div style={{ fontSize: 32, fontWeight: 700 }}>{overview.meetingsThisMonthCount}</div>
                </div>
              </div>
            ) : (
              <p style={{ color: "#b91c1c" }}>Failed to load KPI snapshot.</p>
            )}
          </Card>

          <Card title="Administration Modules">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
              {actions.map((action) => (
                <div
                  key={action.href}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 16,
                    padding: 16,
                    display: "grid",
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 12, textTransform: "uppercase", color: "#0f172a", fontWeight: 600 }}>{action.badge}</span>
                  <strong style={{ fontSize: 16 }}>{action.title}</strong>
                  <p style={{ margin: 0, color: "#475569" }}>{action.description}</p>
                  <Link href={action.href} style={{ color: "#0A66C2", fontWeight: 600, marginTop: "auto" }}>
                    Open
                  </Link>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </main>
    </RoleGate>
  );
}
