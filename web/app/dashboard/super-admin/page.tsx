"use client";
import { useEffect, useState } from "react";
import { fetcher } from "@/utils/fetcher";
import Card from "@/components/Card";
import { IssuesStatusChart, MeetingsTrendChart, BarChart, AreaChart } from "@/components/Charts";
import Sidebar from "@/components/Sidebar";
import RoleGate from "@/components/RoleGate";
import PageHeader from "@/components/PageHeader";

type Summary = {
  scopeUniversityId: string | null;
  totals: { industriesCount: number; meetingsCount: number; issuesCount: number };
  issuesByStatus: { OPEN: number; IN_PROGRESS: number; RESOLVED: number };
};

type University = { id: string; name: string };

export default function SuperAdminPage() {
  const [universities, setUniversities] = useState<University[]>([]);
  const [selectedUni, setSelectedUni] = useState<string | "">("");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trend, setTrend] = useState<{ month: string; count: number }[]>([]);
  const [start, setStart] = useState<string>(() => {
    const d = new Date(); d.setMonth(d.getMonth() - 5); return d.toISOString().slice(0,10);
  });
  const [end, setEnd] = useState<string>(() => new Date().toISOString().slice(0,10));

  const loadSummary = async (universityId?: string) => {
    try {
      setLoading(true);
      setError(null);
      const qsBase = universityId ? `?universityId=${encodeURIComponent(universityId)}` : "?";
      const sep = qsBase.includes('?universityId=') ? '&' : '';
      const qs = `${qsBase}${sep}start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
      const [sum, series] = await Promise.all([
        fetcher(`/reports/summary${qs}`),
        fetcher(`/reports/meetings-by-month${qs}`),
      ]);
      setSummary(sum);
      setTrend(series);
    } catch (e: any) {
      setError(e?.message || 'Failed to load summary');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const list = await fetcher('/universities');
        setUniversities(list);
        if (list.length) {
          setSelectedUni(list[0].id);
          loadSummary(list[0].id);
        } else {
          loadSummary();
        }
      } catch (e) {
        loadSummary();
      }
    })();
  }, []);

  // Simple tabs for SA sections
  const [tab, setTab] = useState<'overview'|'tenants'|'users'|'audit'|'settings'>('overview');

  return (
    <RoleGate allowed={["SUPER_ADMIN"]}>
      <main style={{ display:'grid', gridTemplateColumns: '220px 1fr', gap: 16 }}>
        <Sidebar />
        <div style={{ display:'grid', gap: 16 }}>
        <PageHeader title="Super Admin" subtitle="Overview and tenant controls" />
        <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
          {(['overview','tenants','users','audit','settings'] as const).map(k => (
            <button key={k} onClick={()=>setTab(k)} disabled={tab===k}>{k.toUpperCase()}</button>
          ))}
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
          <label>
            <span>University: </span>
            <select value={selectedUni} onChange={(e) => { setSelectedUni(e.target.value); loadSummary(e.target.value || undefined); }}>
              {universities.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </label>
          <label>Start <input type="date" value={start} onChange={(e) => setStart(e.target.value)} /></label>
          <label>End <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} /></label>
          <button onClick={() => loadSummary(selectedUni || undefined)}>Apply</button>
        </div>
        {loading && <p>Loading...</p>}
        {error && <p style={{ color:'crimson' }}>{error}</p>}
        {tab==='overview' && summary && (
          <>
            <div style={{ display:'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
              <Card title="Industries"><strong>{summary.totals.industriesCount}</strong></Card>
              <Card title="Meetings"><strong>{summary.totals.meetingsCount}</strong></Card>
              <Card title="Issues">
                <strong>{summary.totals.issuesCount}</strong>
                <div style={{ marginTop: 8, fontSize: 12, color: '#555' }}>
                  OPEN: {summary.issuesByStatus.OPEN} · IN_PROGRESS: {summary.issuesByStatus.IN_PROGRESS} · RESOLVED: {summary.issuesByStatus.RESOLVED}
                </div>
              </Card>
          </div>
          <OverviewExtras />
          <div style={{ display:'grid', gap:12, gridTemplateColumns:'repeat(auto-fit, minmax(300px, 1fr))' }}>
            <Card title="Issues by Status">
              <IssuesStatusChart data={summary.issuesByStatus} />
            </Card>
            <Card title="Meetings per Month">
              <MeetingsTrendChart series={trend} />
            </Card>
          </div>
          </>
        )}
        {tab==='tenants' && <TenantsPanel />}
        {tab==='users' && <UsersPanel />}
        {tab==='audit' && <AuditPanel />}
        {tab==='settings' && <SettingsPanel />}
        </div>
      </main>
    </RoleGate>
  );
}

function OverviewExtras() {
  const [rows, setRows] = useState<{ label:string; count:number }[]>([]);
  const [pubTrend, setPubTrend] = useState<{ month:string; count:number }[]>([]);
  const [kpi, setKpi] = useState<{ universitiesCount:number; activeUsersCount:number; openIssuesCount:number; meetingsThisMonthCount:number }|null>(null);
  useEffect(() => { (async()=>{ try{ setRows(await fetcher('/reports/issues-by-university')); }catch{} })(); }, []);
  useEffect(() => { (async()=>{ try{ setPubTrend(await fetcher('/reports/meetings-by-month?publishedOnly=true')); }catch{} })(); }, []);
  useEffect(() => { (async()=>{ try{ setKpi(await fetcher('/admin/overview')); }catch{} })(); }, []);
  return (
    <div style={{ display:'grid', gap:12, gridTemplateColumns:'repeat(auto-fit, minmax(300px, 1fr))' }}>
      <Card title="Issues by University (bar)">
        {rows.length===0 ? <p>No data</p> : (
          <BarChart labels={rows.map(r=>r.label)} values={rows.map(r=>r.count)} title="Issues" />
        )}
      </Card>
      <Card title="Shared Minutes (area)">
        {pubTrend.length===0 ? <p>No data</p> : (
          <AreaChart labels={pubTrend.map(s=>s.month)} values={pubTrend.map(s=>s.count)} title="Published Meetings" />
        )}
      </Card>
      {kpi && (
        <Card title="KPIs">
          <ul>
            <li>Universities: {kpi.universitiesCount}</li>
            <li>Active Users: {kpi.activeUsersCount}</li>
            <li>Open Issues: {kpi.openIssuesCount}</li>
            <li>Meetings This Month: {kpi.meetingsThisMonthCount}</li>
          </ul>
        </Card>
      )}
    </div>
  );
}

function TenantsPanel() {
  const [list, setList] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ name:'', shortCode:'', domain:'', deanName:'', deanEmail:'' });
  const load = async()=>{ try{ setList(await fetcher('/universities')); }catch(e){} };
  useEffect(()=>{ load(); }, []);
  const submit = async()=>{ await fetcher('/universities', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(form) }); setForm({ name:'', shortCode:'', domain:'', deanName:'', deanEmail:'' }); load(); };
  return (
    <div style={{ display:'grid', gap:16 }}>
      <Card title="Create Tenant">
        <div style={{ display:'grid', gap:8, maxWidth:600 }}>
          <input placeholder="Name*" value={form.name} onChange={e=>setForm({ ...form, name:e.target.value })} />
          <input placeholder="Short Code" value={form.shortCode} onChange={e=>setForm({ ...form, shortCode:e.target.value })} />
          <input placeholder="Domain" value={form.domain} onChange={e=>setForm({ ...form, domain:e.target.value })} />
          <input placeholder="Dean Name" value={form.deanName} onChange={e=>setForm({ ...form, deanName:e.target.value })} />
          <input placeholder="Dean Email" value={form.deanEmail} onChange={e=>setForm({ ...form, deanEmail:e.target.value })} />
          <button onClick={submit}>Create</button>
        </div>
      </Card>
      <Card title="Tenants">
        <table><thead><tr><th>Name</th><th>Code</th><th>Domain</th><th>Dean</th></tr></thead>
        <tbody>
          {list.map(u => <tr key={u.id}><td>{u.name}</td><td>{u.shortCode}</td><td>{u.domain}</td><td>{u.deanEmail}</td></tr>)}
        </tbody></table>
      </Card>
    </div>
  );
}

function UsersPanel() {
  const [csv, setCsv] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('DATA_ENTRY');
  const [list, setList] = useState<any[]>([]);
  const [uni, setUni] = useState<string>('');
  const load = async()=>{ try{ const qs = uni? `?universityId=${encodeURIComponent(uni)}`:''; setList(await fetcher('/users'+qs)); }catch{} };
  useEffect(()=>{ load(); }, [uni]);
  const invite = async()=>{ await fetcher('/users/invite', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ email, role, universityId: uni || undefined }) }); setEmail(''); load(); };
  const bulk = async()=>{ await fetcher('/users/bulk-import', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ csv, universityId: uni || undefined }) }); setCsv(''); load(); };
  return (
    <div style={{ display:'grid', gap:16 }}>
      <Card title="Users">
        <div style={{ overflowX:'auto' }}>
          <table><thead><tr><th>Email</th><th>Role</th><th>University</th><th>Actions</th></tr></thead>
            <tbody>
              {list.map(u=> (
                <tr key={u.id}>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>{u.universityId}</td>
                  <td>
                    <button onClick={async()=>{ await fetcher(`/users/${u.id}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ status:'INACTIVE' }) }); load(); }}>Deactivate</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="Invite User">
        <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
          <input placeholder="email@example.com" value={email} onChange={e=>setEmail(e.target.value)} />
          <select value={role} onChange={e=>setRole(e.target.value)}>
            <option>DATA_ENTRY</option>
            <option>VIEWER</option>
            <option>DEAN</option>
          </select>
          <button onClick={invite}>Send Invite</button>
        </div>
      </Card>
      <Card title="Bulk Import (CSV: email,role)">
        <textarea rows={6} placeholder="user1@example.com,DATA_ENTRY\nuser2@example.com,VIEWER" value={csv} onChange={e=>setCsv(e.target.value)} />
        <button onClick={bulk}>Import</button>
      </Card>
    </div>
  );
}

function AuditPanel() {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(()=>{ (async()=>{ try{ const r = await fetcher('/admin/audit'); setRows(r); }catch{} })(); }, []);
  return (
    <Card title="Audit Logs (latest)">
      {rows.length===0 ? <p>No logs</p> : (
        <table>
          <thead><tr><th>Time</th><th>Actor</th><th>Role</th><th>Action</th><th>Entity</th><th>EntityId</th></tr></thead>
          <tbody>
            {rows.map((x:any)=> (
              <tr key={x.id}><td>{new Date(x.createdAt).toLocaleString()}</td><td>{x.actorId || '-'}</td><td>{x.actorRole || '-'}</td><td>{x.action}</td><td>{x.entity}</td><td>{x.entityId || '-'}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}

function SettingsPanel() {
  const [items, setItems] = useState<{ key:string; value:string }[]>([]);
  const [k, setK] = useState('');
  const [v, setV] = useState('');
  const save = async()=>{ await fetcher('/admin/settings', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ key:k, value:v }) }); setK(''); setV(''); };
  return (
    <div style={{ display:'grid', gap:16 }}>
      <Card title="Set Setting">
        <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
          <input placeholder="KEY" value={k} onChange={e=>setK(e.target.value)} />
          <input placeholder="VALUE" value={v} onChange={e=>setV(e.target.value)} />
          <button onClick={save}>Save</button>
        </div>
      </Card>
      <Card title="Settings">
        <p>Settings API wiring placeholder.</p>
      </Card>
    </div>
  );
}
