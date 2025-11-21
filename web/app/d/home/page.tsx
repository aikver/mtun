"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import { fetcher } from "@/utils/fetcher";
import PageHeader from "@/components/PageHeader";
import TenantLanding, { TenantLandingData } from "@/components/TenantLanding";
import { useI18n } from "@/lib/i18n";
import { getRole, getToken, getUniversityId } from "@/lib/auth";
import { useTheme } from "@/lib/theme";

type Summary = { totals: { industriesCount:number; meetingsCount:number; issuesCount:number } };
type DeanOverview = { staffCount:number; industriesCount:number; openIssues:number; upcomingMeetings:number };
type Meeting = { id: string; title: string; date?: string | null; published: boolean };
type Issue = { id: string; title: string; status: string; severity: string; assigneeId?: string | null };

const decodeUserId = (): string | null => {
  if (typeof window === "undefined") return null;
  const token = getToken();
  if (!token) return null;
  const payloadPart = token.split(".")[1];
  if (!payloadPart) return null;
  try {
    const normalized = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = atob(normalized);
    const parsed = JSON.parse(decoded);
    return parsed?.id || null;
  } catch {
    return null;
  }
};

export default function DHome(){
  const [sum, setSum] = useState<Summary|null>(null);
  const [drafts, setDrafts] = useState<number>(0);
  const [openIssues, setOpenIssues] = useState<number>(0);
  const [upcoming, setUpcoming] = useState<number>(0);
  const [overview, setOverview] = useState<DeanOverview | null>(null);
  const [myTasks, setMyTasks] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tenantLanding, setTenantLanding] = useState<TenantLandingData | null>(null);
  const [tenantLandingError, setTenantLandingError] = useState<string | null>(null);
  const { t } = useI18n();
  const { tenant } = useTheme();
  const currentUserId = useMemo(() => decodeUserId(), []);
  const landingErrorText = tenantLandingError
    ? (tenantLandingError.includes('universityId') || tenantLandingError.includes('TENANT_SCOPE_MISSING') ? t('tenant_scope_missing') : tenantLandingError)
    : null;

  const safeFetch = async <T,>(path: string, fallback: T): Promise<T> => {
    try {
      return await fetcher(path);
    } catch (err) {
      console.warn(`[DataEntry] Failed to fetch ${path}`, err);
      return fallback;
    }
  };

  useEffect(()=>{
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [summary, meetings, issues, overviewData] = await Promise.all([
          safeFetch<Summary | null>('/reports/summary', null),
          safeFetch<Meeting[]>('/meetings', []),
          safeFetch<Issue[]>('/issues', []),
          safeFetch<DeanOverview | null>('/reports/dean-overview', null),
        ]);
        if (!mounted) return;
        setSum(summary);
        setOverview(overviewData);
        const now = new Date();
        setDrafts(meetings.filter((m)=>!m.published).length);
        setUpcoming(meetings.filter((m)=>m.date && new Date(m.date) >= now).length);
        setOpenIssues(issues.filter((i)=>i.status === 'OPEN').length);
        const assigned = currentUserId
          ? issues.filter((issue) => issue.assigneeId === currentUserId && issue.status !== 'RESOLVED')
          : [];
        setMyTasks(assigned.slice(0, 5));
      } catch (err: any) {
        if (!mounted) return;
        setError(err?.message || t('failed_to_load'));
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[t, currentUserId]);

  useEffect(() => {
    const loadTenantLanding = async () => {
      const currentRole = getRole();
      const uniId = getUniversityId();
      const params = new URLSearchParams();
      if (currentRole === 'SUPER_ADMIN' && !uniId) {
        if (!tenant) {
          setTenantLanding(null);
          setTenantLandingError('TENANT_SCOPE_MISSING');
          return;
        }
        params.set('tenantCode', tenant);
      }
      try {
        const url = `/reports/tenant-home${params.toString() ? `?${params.toString()}` : ''}`;
        const landing = await fetcher(url);
        setTenantLanding(landing);
        setTenantLandingError(null);
      } catch (e:any) {
        setTenantLanding(null);
        setTenantLandingError(e?.message || t('failed_to_load_snapshot'));
      }
    };
    loadTenantLanding();
  }, [tenant, t]);
  const quickActions = [
    {
      title: t("new_meeting_draft"),
      description: t("nav_meeting_drafts") ?? "",
      href: "/d/meetings",
      badge: t("meetings"),
    },
    {
      title: t("add_industry_contact") ?? t("add_company"),
      description: t("industries_list") ?? t("industries"),
      href: "/d/industries",
      badge: t("industries"),
    },
    {
      title: t("add_activity"),
      description: t("activities_tab"),
      href: "/d/industries#activities",
      badge: t("activities_tab"),
    },
    {
      title: t("add_staff"),
      description: t("staff_list"),
      href: "/d/staff",
      badge: t("staff"),
    },
    {
      title: t("add_facility"),
      description: t("nav_facilities"),
      href: "/d/facilities",
      badge: t("nav_facilities"),
    },
    {
      title: t("upload_document_action"),
      description: t("documents"),
      href: "/d/uploads",
      badge: t("documents"),
    },
  ];
  return (
    <RoleGate allowed={["DATA_ENTRY"]}>
      <main style={{ display:'grid', gridTemplateColumns:'220px 1fr', gap:16 }}>
        <Sidebar />
        <div style={{ display:'grid', gap:16 }}>
          {tenantLanding ? (
            <TenantLanding data={tenantLanding} modulePrefix="d" />
          ) : landingErrorText ? (
            <Card title={t('tenant_snapshot')}>
              <p style={{ color:'#b91c1c' }}>{landingErrorText}</p>
            </Card>
          ) : null}
          <PageHeader title={t('data_entry_home_title')} subtitle={t('data_entry_home_subtitle')} />
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(220px, 1fr))', gap:12 }}>
            <Card title={t('staff')}><div style={{ fontSize:28, fontWeight:700 }}>{overview ? overview.staffCount : '—'}</div></Card>
            <Card title={t('industries')}><div style={{ fontSize:28, fontWeight:700 }}>{overview?.industriesCount ?? sum?.totals.industriesCount ?? '—'}</div></Card>
            <Card title={t('draft_meetings')}><div style={{ fontSize:28, fontWeight:700 }}>{drafts}</div></Card>
            <Card title={t('meetings')}><div style={{ fontSize:28, fontWeight:700 }}>{sum?.totals.meetingsCount ?? '—'}</div></Card>
            <Card title={t('open_issues')}><div style={{ fontSize:28, fontWeight:700 }}>{overview?.openIssues ?? openIssues}</div></Card>
            <Card title={t('upcoming_meetings')}><div style={{ fontSize:28, fontWeight:700 }}>{overview?.upcomingMeetings ?? upcoming}</div></Card>
          </div>
          {(overview || sum) && (
            <Card title={t('quick_summary')}>
              <ul style={{ listStyle:'none', padding:0, margin:0, display:'grid', gap:8 }}>
                <li style={{ display:'flex', justifyContent:'space-between' }}>
                  <span>{t('staff')}</span>
                  <strong>{overview ? overview.staffCount : '—'}</strong>
                </li>
                <li style={{ display:'flex', justifyContent:'space-between' }}>
                  <span>{t('industries')}</span>
                  <strong>{overview?.industriesCount ?? sum?.totals.industriesCount ?? '—'}</strong>
                </li>
                <li style={{ display:'flex', justifyContent:'space-between' }}>
                  <span>{t('meetings')}</span>
                  <strong>{sum?.totals.meetingsCount ?? '—'}</strong>
                </li>
                <li style={{ display:'flex', justifyContent:'space-between' }}>
                  <span>{t('open_issues')}</span>
                  <strong>{overview?.openIssues ?? openIssues}</strong>
                </li>
                <li style={{ display:'flex', justifyContent:'space-between' }}>
                  <span>{t('draft_meetings')}</span>
                  <strong>{drafts}</strong>
                </li>
                <li style={{ display:'flex', justifyContent:'space-between' }}>
                  <span>{t('upcoming_meetings')}</span>
                  <strong>{overview?.upcomingMeetings ?? upcoming}</strong>
                </li>
              </ul>
            </Card>
          )}
          <Card
            title={t('my_tasks')}
            cta={<Link href="/d/issues" style={{ color:'#0A66C2' }}>{t('view_all_tasks') ?? t('view_all')}</Link>}
          >
            {loading ? (
              <p>{t('loading')}</p>
            ) : error ? (
              <p style={{ color:'#b91c1c' }}>{error}</p>
            ) : myTasks.length === 0 ? (
              <p style={{ color:'#64748b' }}>{t('no_items')}</p>
            ) : (
              <ul style={{ listStyle:'none', padding:0, margin:0 }}>
                {myTasks.map((task) => (
                  <li key={task.id} style={{ borderBottom:'1px solid #e2e8f0', padding:'10px 0' }}>
                    <div style={{ fontWeight:600 }}>{task.title}</div>
                    <div style={{ display:'flex', gap:8, fontSize:12, color:'#475569' }}>
                      <span>{task.status}</span>
                      <span style={{ textTransform:'capitalize' }}>{task.severity?.toLowerCase()}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title={t('quick_create')}>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(220px, 1fr))', gap:12 }}>
              {quickActions.map((action) => (
                <div key={action.href} style={{ border:'1px solid #e2e8f0', borderRadius:12, padding:16, display:'grid', gap:6 }}>
                  <span style={{ fontSize:12, color:'#0f172a', fontWeight:600 }}>{action.badge}</span>
                  <div style={{ fontWeight:700 }}>{action.title}</div>
                  <p style={{ margin:0, fontSize:13, color:'#475569' }}>{action.description}</p>
                  <Link href={action.href} style={{ color:'#0A66C2', fontWeight:600 }}>{t('start')}</Link>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </main>
    </RoleGate>
  );
}
