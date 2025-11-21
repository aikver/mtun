"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import { authFetch, fetcher } from "@/utils/fetcher";
import PageHeader from "@/components/PageHeader";
import { useI18n } from "@/lib/i18n";
import { MeetingsTrendChart } from "@/components/Charts";

type Series = { month: string; count: number }[];
type Summary = { totals: { industriesCount: number; meetingsCount: number; issuesCount: number } };
type Activity = {
  id: string;
  company?: { id: string; name: string } | null;
  type: string;
  date?: string | null;
  status?: string | null;
  activeProject?: string | null;
  actionsTaken?: string | null;
};
type Staff = { id: string; name: string; position: string; department: string };
type Doc = { id: string; originalName: string; createdAt: string; type?: string | null };

export default function UReports(){
  const [summary, setSummary] = useState<Summary|null>(null);
  const [series, setSeries] = useState<Series>([]);
  const [start, setStart] = useState<string>('');
  const [end, setEnd] = useState<string>('');
  const [activities, setActivities] = useState<Activity[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [documents, setDocuments] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const safeFetch = useCallback(async <T,>(path: string, fallback: T): Promise<T> => {
    try {
      return await fetcher(path);
    } catch (err) {
      console.warn(`[Reports] Failed to fetch ${path}`, err);
      return fallback;
    }
  }, []);

  const load = useCallback(async ()=>{
    const qs = (start||end) ? `?start=${encodeURIComponent(start||'')}&end=${encodeURIComponent(end||'')}` : '';
    setLoading(true);
    setError(null);
    try {
      const [sum, ser] = await Promise.all([
        safeFetch(`/reports/summary${qs}`, null),
        safeFetch(`/reports/meetings-by-month${qs}`, []),
      ]);
      const [activityRows, staffRows, docs] = await Promise.all([
        safeFetch("/activities", []),
        safeFetch("/staff", []),
        safeFetch("/documents", []),
      ]);
      setSummary(sum);
      setSeries(ser);
      setActivities(activityRows.slice(0, 5));
      setStaff(staffRows.slice(0, 5));
      setDocuments(docs.slice(0, 5));
    } catch (err: any) {
      setError(err?.message || "Failed to load reports");
    } finally {
      setLoading(false);
    }
  }, [safeFetch, start, end]);
  useEffect(()=>{ load(); },[load]);

  const exportCsv = useCallback(async (type: string) => {
    try {
      const search = new URLSearchParams({ type, format: 'csv' });
      if (start) search.set('start', start);
      if (end) search.set('end', end);
      const res = await authFetch(`/reports/export?${search.toString()}`, { credentials: 'include' });
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = `${type}-${new Date().toISOString()}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(link.href), 5000);
    } catch (err: any) {
      setError(err?.message || 'Failed to export CSV');
    }
  }, [start, end]);

  const { t, fNumber, fDate } = useI18n();

  const activityList = useMemo(() => activities.map((act) => ({
    id: act.id,
    title: act.type,
    company: act.company?.name || "-",
    date: act.date ? fDate(act.date) : "-",
    status: act.status || "-",
    project: act.activeProject || act.actionsTaken || "-",
  })), [activities, fDate]);

  return (
    <RoleGate allowed={["DEAN"]}>
      <main style={{ display:'grid', gridTemplateColumns:'220px 1fr', gap:16 }}>
        <Sidebar />
        <div style={{ display:'grid', gap:16 }}>
          <PageHeader title={t('reports')} subtitle={t('reports_subtitle')} />
          <Card title={t('filters_title')}>
            <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
              <label>{t('start')} <input type="date" value={start} onChange={e=>setStart(e.target.value)} /></label>
              <label>{t('end')} <input type="date" value={end} onChange={e=>setEnd(e.target.value)} /></label>
              <button onClick={load}>{t('apply')}</button>
            </div>
          </Card>
          <Card title={t('presets_title')}>
            <div style={{ display:'grid', gap:12, gridTemplateColumns:'repeat(auto-fit, minmax(220px,1fr))' }}>
              <div>
                <strong>{t('monthly_activities')}</strong>
                <p style={{ color:'#475569', fontSize:13 }}>{t('export_activities_desc') ?? 'Download latest monitoring records.'}</p>
                <button onClick={()=>exportCsv('activities')}>{t('export_csv')}</button>
              </div>
              <div>
                <strong>{t('issues_summary')}</strong>
                <p style={{ color:'#475569', fontSize:13 }}>{t('export_issues_desc') ?? 'List of open issues and status.'}</p>
                <button onClick={()=>exportCsv('issues')}>{t('export_csv')}</button>
              </div>
              <div>
                <strong>{t('meetings_minutes')}</strong>
                <p style={{ color:'#475569', fontSize:13 }}>{t('export_meetings_desc') ?? 'Published agendas & minutes.'}</p>
                <button onClick={()=>exportCsv('meetings')}>{t('export_csv')}</button>
              </div>
              <div>
                <strong>{t('industry_coverage')}</strong>
                <p style={{ color:'#475569', fontSize:13 }}>{t('export_industry_desc') ?? 'Industry problems and actions.'}</p>
                <button onClick={()=>exportCsv('problems')}>{t('export_csv')}</button>
              </div>
            </div>
          </Card>
          <Card title={t('overview_title')}>
            {loading ? (
              <p>{t('loading')}</p>
            ) : error ? (
              <p style={{ color:'#b91c1c' }}>{error}</p>
            ) : (
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(200px,1fr))', gap:12 }}>
                <div><span style={{ color:'#64748b', fontSize:12 }}>{t('industries')}</span><div style={{ fontSize:28, fontWeight:700 }}>{fNumber(summary?.totals.industriesCount ?? 0)}</div></div>
                <div><span style={{ color:'#64748b', fontSize:12 }}>{t('meetings')}</span><div style={{ fontSize:28, fontWeight:700 }}>{fNumber(summary?.totals.meetingsCount ?? 0)}</div></div>
                <div><span style={{ color:'#64748b', fontSize:12 }}>{t('issues')}</span><div style={{ fontSize:28, fontWeight:700 }}>{fNumber(summary?.totals.issuesCount ?? 0)}</div></div>
                <div><span style={{ color:'#64748b', fontSize:12 }}>{t('meetings_per_month')}</span><div>{series.length ? `${series[series.length-1].month}: ${series[series.length-1].count}` : '-'}</div></div>
              </div>
            )}
          </Card>
          <Card title={t('meetings_per_month')}>
            {series.length ? <MeetingsTrendChart series={series} /> : <p style={{ color:'#64748b' }}>{t('no_items')}</p>}
          </Card>
          <Card title={t('monitoring_activities')}>
            {activityList.length === 0 ? (
              <p style={{ color:'#64748b' }}>{t('no_items')}</p>
            ) : (
              <div style={{ overflowX:'auto' }}>
                <table>
                  <thead><tr><th>{t('name')}</th><th>{t('nav_industry_contacts')}</th><th>{t('date')}</th><th>{t('status')}</th><th>{t('active_project') ?? 'Project / Action'}</th></tr></thead>
                  <tbody>
                    {activityList.map((act) => (
                      <tr key={act.id}>
                        <td>{act.title}</td>
                        <td>{act.company}</td>
                        <td>{act.date}</td>
                        <td>{act.status}</td>
                        <td>{act.project}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          <Card title={t('staff_list')}>
            {staff.length === 0 ? (
              <p style={{ color:'#64748b' }}>{t('no_items')}</p>
            ) : (
              <ul style={{ listStyle:'none', padding:0, margin:0, display:'grid', gap:8 }}>
                {staff.map((member) => (
                  <li key={member.id} style={{ border:'1px solid #e2e8f0', borderRadius:12, padding:12 }}>
                    <strong>{member.name}</strong>
                    <div style={{ color:'#475569', fontSize:13 }}>{member.position}</div>
                    <div style={{ color:'#94a3b8', fontSize:12 }}>{member.department}</div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title={t('documents')}>
            {documents.length === 0 ? (
              <p style={{ color:'#64748b' }}>{t('no_items')}</p>
            ) : (
              <ul style={{ listStyle:'none', padding:0, margin:0, display:'grid', gap:8 }}>
                {documents.map((doc) => (
                  <li key={doc.id} style={{ display:'flex', justifyContent:'space-between', borderBottom:'1px solid #e2e8f0', paddingBottom:8 }}>
                    <span>{doc.originalName}</span>
                    <span style={{ color:'#64748b', fontSize:12 }}>{doc.type || '-'} · {fDate(doc.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </main>
    </RoleGate>
  );
}
