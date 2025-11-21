"use client";
import { useEffect, useState } from "react";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import PageHeader from "@/components/PageHeader";
import { fetcher } from "@/utils/fetcher";
import { AreaChart, BarChart, DonutChart } from "@/components/Charts";

type Overview = { universitiesCount:number; activeUsersCount:number; openIssuesCount:number; meetingsThisMonthCount:number };

export default function SaDashboard(){
  const [ov, setOv] = useState<Overview|null>(null);
  const [meetingsSeries, setMeetingsSeries] = useState<{ month:string; count:number }[]>([]);
  const [issuesByUni, setIssuesByUni] = useState<{ label:string; count:number }[]>([]);
  const [usersByRole, setUsersByRole] = useState<{ role:string; count:number }[]>([]);
  const load = async()=>{
    try{
      const [o, m, isu, ubr] = await Promise.all([
        fetcher('/admin/overview'),
        fetcher('/reports/meetings-by-month'),
        fetcher('/reports/issues-by-university'),
        fetcher('/reports/users-by-role'),
      ]);
      setOv(o);
      setMeetingsSeries(m);
      setIssuesByUni(isu.map((r:any)=>({ label:r.label, count:r.count })));
      setUsersByRole(ubr);
    } catch {
      setOv(null); setMeetingsSeries([]); setIssuesByUni([]); setUsersByRole([]);
    }
  };
  useEffect(()=>{ load(); },[]);
  return (
    <RoleGate allowed={["SUPER_ADMIN"]}>
      <main style={{ display:'grid', gridTemplateColumns:'220px 1fr', gap:16 }}>
        <Sidebar />
        <div style={{ display:'grid', gap:16 }}>
          <PageHeader title="Super Admin" subtitle="Global KPIs and charts" />
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(220px,1fr))', gap:12 }}>
            <Card title="Universities">{ov? ov.universitiesCount : '—'}</Card>
            <Card title="Active Users">{ov? ov.activeUsersCount : '—'}</Card>
            <Card title="Open Issues">{ov? ov.openIssuesCount : '—'}</Card>
            <Card title="Meetings This Month">{ov? ov.meetingsThisMonthCount : '—'}</Card>
          </div>
          <div style={{ display:'grid', gap:12, gridTemplateColumns:'repeat(auto-fit, minmax(360px,1fr))' }}>
            <Card title="Meetings by Month">
              {meetingsSeries.length ? (
                <AreaChart labels={meetingsSeries.map(s=>s.month)} values={meetingsSeries.map(s=>s.count)} title="Meetings" />
              ) : (
                <div style={{ color:'#64748b' }}>No data</div>
              )}
            </Card>
            <Card title="Issues by University">
              {issuesByUni.length ? (
                <BarChart labels={issuesByUni.map(r=>r.label)} values={issuesByUni.map(r=>r.count)} title="Issues" />
              ) : (
                <div style={{ color:'#64748b' }}>No data</div>
              )}
            </Card>
            <Card title="Users by Role">
              {usersByRole.length ? (
                <DonutChart labels={usersByRole.map(r=>r.role)} values={usersByRole.map(r=>r.count)} />
              ) : (
                <div style={{ color:'#64748b' }}>No data</div>
              )}
            </Card>
          </div>
        </div>
      </main>
    </RoleGate>
  );
}
