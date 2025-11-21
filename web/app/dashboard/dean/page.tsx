"use client";
import { useEffect, useMemo, useState } from "react";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import PageHeader from "@/components/PageHeader";
import { fetcher } from "@/utils/fetcher";
import { useI18n } from "@/lib/i18n";

type ActivityItem = {
  id: string;
  date?: string | null;
  type: string;
  status?: string | null;
  activeProject?: string | null;
  company?: { id: string; name: string } | null;
};

type MeetingItem = {
  id: string;
  title: string;
  date?: string | null;
  company?: { id: string; name: string } | null;
  visibility?: "PRIVATE" | "UNIVERSITY" | "MTUN";
  published?: boolean;
};

const buildActivitySeries = (activities: ActivityItem[]) => {
  const now = new Date();
  const start = new Date();
  start.setMonth(start.getMonth() - 11);
  start.setDate(1);
  const labels: { key: string; label: string }[] = [];
  const map = new Map<string, number>();
  for (let i = 0; i < 12; i++) {
    const ref = new Date(start);
    ref.setMonth(start.getMonth() + i);
    const key = `${ref.getFullYear()}-${ref.getMonth()}`;
    labels.push({ key, label: ref.toLocaleDateString(undefined, { month: "short" }) });
    map.set(key, 0);
  }
  activities.forEach((act) => {
    if (!act.date) return;
    const dt = new Date(act.date);
    if (dt < start || dt > now) return;
    const key = `${dt.getFullYear()}-${dt.getMonth()}`;
    map.set(key, (map.get(key) || 0) + 1);
  });
  return labels.map((label) => ({ label: label.label, value: map.get(label.key) || 0 }));
};

export default function DeanDashboard() {
  const { t, fDate } = useI18n();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [staffCount, setStaffCount] = useState(0);
  const [industryCount, setIndustryCount] = useState(0);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [meetings, setMeetings] = useState<MeetingItem[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [staffRows, companyRows, activityRows, meetingRows] = await Promise.all([
          fetcher("/staff"),
          fetcher("/companies"),
          fetcher("/activities"),
          fetcher("/meetings"),
        ]);
        setStaffCount(staffRows.length);
        setIndustryCount(companyRows.length);
        setActivities(activityRows);
        setMeetings(meetingRows);
        setError(null);
      } catch (err: any) {
        setError(err?.message || t("failed_to_load_snapshot"));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [t]);

  const activitySeries = useMemo(() => buildActivitySeries(activities), [activities]);
  const maxSeriesValue = Math.max(...activitySeries.map((item) => item.value), 1);
  const recentActivities = useMemo(
    () =>
      [...activities]
        .filter((act) => act.date)
        .sort((a, b) => new Date(b.date || "").getTime() - new Date(a.date || "").getTime())
        .slice(0, 5),
    [activities]
  );
  const recentMeetings = useMemo(
    () =>
      [...meetings]
        .filter((meeting) => meeting.date)
        .sort((a, b) => new Date(b.date || "").getTime() - new Date(a.date || "").getTime())
        .slice(0, 5),
    [meetings]
  );

  const last12MonthsActivities = useMemo(() => {
    const threshold = new Date();
    threshold.setFullYear(threshold.getFullYear() - 1);
    return activities.filter((act) => (act.date ? new Date(act.date) >= threshold : false)).length;
  }, [activities]);

  const kpis = [
    { label: t("staff") || "Staff", value: staffCount },
    { label: t("nav_industry_contacts") || "Industry contacts", value: industryCount },
    { label: t("activities_last_year") || "Activities (12 mo)", value: last12MonthsActivities },
    { label: t("meetings_minutes") || "Meetings & minutes", value: meetings.length },
  ];

  return (
    <RoleGate allowed={["DEAN"]}>
      <main className="grid grid-cols-[220px_1fr] gap-4">
        <Sidebar />
        <div className="space-y-4">
          <PageHeader title={t("dean_dashboard_title") ?? "University Overview"} subtitle={t("dean_dashboard_subtitle")} />
          {error && (
            <Card title={t("failed_to_load")}>
              <p className="text-sm text-rose-500">{error}</p>
            </Card>
          )}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {kpis.map((kpi) => (
              <Card key={kpi.label}>
                <p className="text-xs uppercase tracking-wide text-slate-500">{kpi.label}</p>
                <p className="text-3xl font-semibold text-slate-900">{loading ? "…" : kpi.value}</p>
              </Card>
            ))}
          </div>

          <Card title={t("activities_timeline")}>
            {activitySeries.length === 0 ? (
              <p className="text-sm text-slate-500">{loading ? t("loading") : t("no_items")}</p>
            ) : (
              <div className="flex h-48 items-end gap-3">
                {activitySeries.map((item) => (
                  <div key={item.label} className="flex-1 text-center text-xs text-slate-500">
                    <div
                      className="mx-auto mb-2 w-3 rounded-full bg-primary/70 transition"
                      style={{ height: `${(item.value / maxSeriesValue) * 100}%` }}
                      title={`${item.label}: ${item.value}`}
                    />
                    {item.label}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card title={t("recent_activities") ?? "Recent Activities"}>
              {recentActivities.length === 0 ? (
                <p className="text-sm text-slate-500">{loading ? t("loading") : t("no_items")}</p>
              ) : (
                <ul className="space-y-3">
                  {recentActivities.map((activity) => (
                    <li key={activity.id} className="rounded-xl border border-slate-100 p-4">
                      <p className="text-xs uppercase text-slate-500">{activity.date ? fDate(activity.date) : t("no_date")}</p>
                      <p className="text-sm font-semibold text-slate-900">{activity.type}</p>
                      <p className="text-xs text-slate-500">{activity.company?.name || t("nav_industry_contacts")}</p>
                      {activity.status && <p className="text-xs text-slate-500">{(t("status") || "Status")}: {activity.status}</p>}
                      {activity.activeProject && <p className="text-xs text-slate-500">{(t("active_project") || "Project")}: {activity.activeProject}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title={t("recent_meetings") ?? "Recent Meetings"}>
              {recentMeetings.length === 0 ? (
                <p className="text-sm text-slate-500">{loading ? t("loading") : t("no_items")}</p>
              ) : (
                <ul className="space-y-3">
                  {recentMeetings.map((meeting) => (
                    <li key={meeting.id} className="rounded-xl border border-slate-100 p-4">
                      <p className="text-xs uppercase text-slate-500">{meeting.date ? fDate(meeting.date) : t("no_date")}</p>
                      <p className="text-sm font-semibold text-slate-900">{meeting.title}</p>
                    <p className="text-xs text-slate-500">{meeting.company?.name || t("internal_meeting") || "Internal meeting"}</p>
                    <span className="text-xs text-slate-500">{(t("visibility") || "Visibility")}: {meeting.visibility}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      </main>
    </RoleGate>
  );
}
