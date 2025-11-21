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

export default function UDocuments() {
  const [rows, setRows] = useState<Doc[]>([]);
  const { t, fDate, fNumber } = useI18n();
  const [q, setQ] = useState('');
  const [fType, setFType] = useState('');
  const [previewDoc, setPreviewDoc] = useState<Doc | null>(null);

  const load = async()=>{ setRows(await fetcher('/documents')); };
  useEffect(()=>{ load(); },[]);
  const filtered = rows.filter(d => (
    (!q || d.originalName.toLowerCase().includes(q.toLowerCase()) || (d.tags||[]).join(',').toLowerCase().includes(q.toLowerCase())) &&
    (!fType || (d.type || '') === fType)
  ));

  const previewContent = (() => {
    if (!previewDoc) return null;
    const isImage = previewDoc.type === "IMAGE" || (previewDoc.mimeType?.startsWith("image/") ?? false);
    const isPdf = previewDoc.type === "PDF" || previewDoc.mimeType === "application/pdf";
    const src = previewDoc.url || `${serverBase}/uploads/${previewDoc.fileName}`;
    if (isImage) {
      return <img src={src} alt={previewDoc.originalName} style={{ maxWidth: "100%", maxHeight: 480, borderRadius: 12 }} />;
    }
    if (isPdf) {
      return <iframe src={src} title={previewDoc.originalName} style={{ width: "100%", height: 480, border: "1px solid #e2e8f0", borderRadius: 12 }} />;
    }
    return (
      <p>
        {t("download")}:{" "}
        <a href={src} target="_blank" rel="noreferrer" style={{ color: "#0A66C2" }}>
          {previewDoc.originalName}
        </a>
      </p>
    );
  })();

  return (
    <RoleGate allowed={["DEAN"]}>
      <main style={{ display:'grid', gridTemplateColumns:'220px 1fr', gap:16 }}>
        <Sidebar />
        <div style={{ display:'grid', gap:16 }}>
          <PageHeader
            title={t('documents')}
            subtitle={t("documents_read_only") ?? "View documents and reports shared inside your university"}
          />
          {previewDoc && (
            <Card title={`${t("documents")} - ${t("preview")}`}>
              <div style={{ marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <strong style={{ fontSize: 16 }}>{previewDoc.originalName}</strong>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <a
                    href={previewDoc.url || `${serverBase}/uploads/${previewDoc.fileName}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      borderRadius: 999,
                      border: "1px solid #0A66C2",
                      padding: "6px 14px",
                      color: "#0A66C2",
                      textDecoration: "none",
                      fontSize: 13,
                    }}
                  >
                    {t("download")}
                  </a>
                  <button
                    onClick={() => setPreviewDoc(null)}
                    style={{
                      borderRadius: 999,
                      border: "1px solid #cbd5f5",
                      padding: "6px 14px",
                      background: "#fff",
                      color: "#0f172a",
                      cursor: "pointer",
                    }}
                  >
                    {t("close")}
                  </button>
                </div>
              </div>
              {previewContent}
            </Card>
          )}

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
                  {filtered.length === 0 ? (
                    <tr><td colSpan={6} style={{ color:'#64748b' }}>{(q||fType) ? t('no_results') : t('no_items')}</td></tr>
                  ) : filtered.map(d => (
                    <tr key={d.id}>
                      <td><a href={`${serverBase}/uploads/${d.fileName}`} target="_blank" rel="noreferrer">{d.originalName}</a></td>
                      <td>{d.type || '-'}</td>
                      <td>{d.tags?.join(', ') || '-'}</td>
                      <td>{d.size ? fNumber(d.size) : '-'}</td>
                      <td>{fDate(d.createdAt)}</td>
                      <td style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button onClick={() => setPreviewDoc(d)}>{t("preview")}</button>
                        <a href={`${serverBase}/uploads/${d.fileName}`} target="_blank" rel="noreferrer">
                          {t("download")}
                        </a>
                      </td>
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
