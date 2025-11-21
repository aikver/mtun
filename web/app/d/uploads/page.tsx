"use client";
import { useEffect, useState } from "react";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import { fetcher } from "@/utils/fetcher";
import PageHeader from "@/components/PageHeader";
import { useI18n } from "@/lib/i18n";

type Doc = { id:string; originalName:string; fileName:string; url:string; mimeType?:string; size?:number; createdAt:string; type?:string; tags?:string[] };

const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
const serverBase = (apiBase.endsWith('/api') ? apiBase.slice(0, -4) : apiBase).replace(/\/$/, '');

export default function DUploads(){
  const [rows, setRows] = useState<Doc[]>([]);
  const [file, setFile] = useState<File|null>(null);
  const [entity, setEntity] = useState('');
  const [entityId, setEntityId] = useState('');
  const [type, setType] = useState('AUTO');
  const [tags, setTags] = useState('');
  const { t, fDate, fNumber } = useI18n();
  const [q, setQ] = useState('');
  const [fType, setFType] = useState('');
  const load = async()=>{ setRows(await fetcher('/documents')); };
  useEffect(()=>{ load(); },[]);
  const upload = async()=>{
    if(!file) return; const fd=new FormData();
    fd.append('file', file);
    if (entity) fd.append('linkedEntity', entity);
    if (entityId) fd.append('entityId', entityId);
    if (type && type!=='AUTO') fd.append('type', type);
    if (tags.trim()) fd.append('tags', tags);
    const res=await fetch(`${apiBase}/documents/upload`, { method:'POST', body:fd });
    if(!res.ok) throw new Error('upload failed');
    setFile(null); setEntity(''); setEntityId(''); setType('AUTO'); setTags('');
    load();
  };
  const remove = async(id:string)=>{ await fetcher(`/documents/${id}`, { method:'DELETE' }); load(); };
  return (
    <RoleGate allowed={["DATA_ENTRY"]}>
      <main style={{ display:'grid', gridTemplateColumns:'220px 1fr', gap:16 }}>
        <Sidebar />
        <div style={{ display:'grid', gap:16 }}>
          <PageHeader title={t('uploads')} subtitle="Upload and manage files" actions={<a href="#upload"><button>{t('upload')}</button></a>} />
          <Card title={t('upload')}>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center' }}>
              <input type="file" onChange={(e)=>setFile(e.target.files?.[0] || null)} />
              <select value={entity} onChange={e=>setEntity(e.target.value)}>
                <option value="">Entity</option>
                <option value="Meeting">Meeting</option>
                <option value="Issue">Issue</option>
                <option value="Industry">Industry</option>
                <option value="Staff">Staff</option>
                <option value="Company">Company</option>
                <option value="Activity">Activity</option>
                <option value="Problem">Problem</option>
                <option value="University">University</option>
                <option value="Other">Other</option>
              </select>
              <input placeholder="entity id" value={entityId} onChange={e=>setEntityId(e.target.value)} />
              <select value={type} onChange={e=>setType(e.target.value)}>
                <option value="AUTO">Auto</option>
                <option value="IMAGE">IMAGE</option>
                <option value="PDF">PDF</option>
                <option value="DOC">DOC</option>
                <option value="OTHER">OTHER</option>
              </select>
              <input placeholder="tags (comma-separated)" value={tags} onChange={e=>setTags(e.target.value)} />
              <button onClick={upload} disabled={!file}>Upload</button>
            </div>
          </Card>
          <Card title={t('list')}>
            <div style={{ overflowX:'auto' }}>
              <div style={{ display:'flex', gap:8, marginBottom:8, alignItems:'center', flexWrap:'wrap' }}>
                <input placeholder={t('search')} value={q} onChange={e=>setQ(e.target.value)} />
                <select value={fType} onChange={e=>setFType(e.target.value)}>
                  <option value=''>{t('type_')} — {t('any')}</option>
                  <option>IMAGE</option>
                  <option>PDF</option>
                  <option>DOC</option>
                  <option>OTHER</option>
                </select>
                <button onClick={()=>{ setQ(''); setFType(''); }}>{t('clear_filters')}</button>
              </div>
              <table>
                <thead><tr><th>{t('name')}</th><th>{t('type_')}</th><th>{t('tags')}</th><th>{t('size')}</th><th>{t('date')}</th><th>{t('action')}</th></tr></thead>
                <tbody>
                  {(rows.filter(d => (!q || d.originalName.toLowerCase().includes(q.toLowerCase()) || (d.tags||[]).join(',').toLowerCase().includes(q.toLowerCase())) && (!fType || (d.type||'')===fType)).length===0) ? (
                    <tr><td colSpan={6} style={{ color:'#64748b' }}>{(q||fType) ? t('no_results') : t('no_items')}</td></tr>
                  ) : rows.filter(d => (!q || d.originalName.toLowerCase().includes(q.toLowerCase()) || (d.tags||[]).join(',').toLowerCase().includes(q.toLowerCase())) && (!fType || (d.type||'')===fType)).map(d => (
                    <tr key={d.id}>
                      <td><a href={`${serverBase}/uploads/${d.fileName}`} target="_blank" rel="noreferrer">{d.originalName}</a></td>
                      <td>{d.type || '-'}</td>
                      <td>{d.tags?.join(', ') || '-'}</td>
                      <td>{d.size ? fNumber(d.size) : '-'}</td>
                      <td>{fDate(d.createdAt)}</td>
                      <td><button onClick={()=>remove(d.id)}>Delete</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </main>
    </RoleGate>
  );
}
