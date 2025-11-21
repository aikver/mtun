"use client";
import { useEffect, useState } from "react";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import { fetcher } from "@/utils/fetcher";
import { useI18n } from "@/lib/i18n";
import PageHeader from "@/components/PageHeader";

type Issue = { id:string; title:string; description?:string; status:string; severity:string; assigneeId?:string|null; createdAt:string };
type User = { id:string; email:string };

export default function UIssues() {
  const [rows, setRows] = useState<Issue[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const { t, fDate } = useI18n();
  const [q, setQ] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [fSeverity, setFSeverity] = useState('');
  const [fAssignee, setFAssignee] = useState('');
  const load = async () => {
    setLoading(true);
    try {
      const [iss, us] = await Promise.all([
        fetcher('/issues'),
        fetcher('/users'),
      ]);
      setRows(iss);
      setUsers(us);
    } finally { setLoading(false); }
  };
  useEffect(()=>{ load(); },[]);

  const update = async (id:string, patch:Partial<Issue>) => {
    await fetcher(`/issues/${id}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(patch) });
    load();
  };

  const filtered = rows.filter(i => (
    (!q || i.title.toLowerCase().includes(q.toLowerCase())) &&
    (!fStatus || i.status === fStatus) &&
    (!fSeverity || i.severity === fSeverity) &&
    (!fAssignee || (i.assigneeId || '') === fAssignee)
  ));
  const clearFilters = () => { setQ(''); setFStatus(''); setFSeverity(''); setFAssignee(''); };

  return (
    <RoleGate allowed={["DEAN"]}>
      <main style={{ display:'grid', gridTemplateColumns:'220px 1fr', gap:16 }}>
        <Sidebar />
        <div style={{ display:'grid', gap:16 }}>
          <PageHeader title="Issues" subtitle="Assign owners, update status and severity" />
          <Card title={t('filters')}>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center' }}>
              <input placeholder={t('search')} value={q} onChange={e=>setQ(e.target.value)} />
              <select value={fStatus} onChange={e=>setFStatus(e.target.value)}>
                <option value="">{t('status')} — {t('any')}</option>
                <option>OPEN</option>
                <option>IN_PROGRESS</option>
                <option>RESOLVED</option>
              </select>
              <select value={fSeverity} onChange={e=>setFSeverity(e.target.value)}>
                <option value="">{t('severity')} — {t('any')}</option>
                <option>LOW</option>
                <option>MEDIUM</option>
                <option>HIGH</option>
              </select>
              <select value={fAssignee} onChange={e=>setFAssignee(e.target.value)}>
                <option value="">{t('assignee')} — {t('any')}</option>
                {users.map(u=> <option key={u.id} value={u.id}>{u.email}</option>)}
              </select>
              <button onClick={clearFilters}>{t('clear_filters')}</button>
            </div>
          </Card>
          <Card title="List">
            {loading? <p>{t('loading')}</p> : (
              <div style={{ overflowX:'auto' }}>
                <table>
                  <thead><tr><th>{t('title_col')}</th><th>{t('severity')}</th><th>{t('status')}</th><th>{t('assignee')}</th><th>{t('created')}</th></tr></thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr><td colSpan={5} style={{ color:'#64748b' }}>{(q||fStatus||fSeverity||fAssignee) ? t('no_results') : t('no_items')}</td></tr>
                    ) : filtered.map(i=> (
                      <tr key={i.id}>
                        <td>{i.title}</td>
                        <td>
                          <select value={i.severity} onChange={e=>update(i.id, { severity: e.target.value as any })}>
                            <option>LOW</option>
                            <option>MEDIUM</option>
                            <option>HIGH</option>
                          </select>
                        </td>
                        <td>
                          <select value={i.status} onChange={e=>update(i.id, { status: e.target.value as any })}>
                            <option>OPEN</option>
                            <option>IN_PROGRESS</option>
                            <option>RESOLVED</option>
                          </select>
                        </td>
                        <td>
                          <select value={i.assigneeId || ''} onChange={e=>update(i.id, { assigneeId: e.target.value || null })}>
                            <option value="">Unassigned</option>
                            {users.map(u=> <option key={u.id} value={u.id}>{u.email}</option>)}
                          </select>
                        </td>
                        <td>{fDate(i.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </main>
    </RoleGate>
  );
}
