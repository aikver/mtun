"use client";
import { useEffect, useState } from "react";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import PageHeader from "@/components/PageHeader";
import { fetcher } from "@/utils/fetcher";
import { useI18n } from "@/lib/i18n";

type Staff = {
  id: string;
  name: string;
  titlePrefix?: string | null;
  position: string;
  department: string;
  faculty?: string | null;
  researchField?: string | null;
  project?: string | null;
  collaborationCompany?: string | null;
  description?: string | null;
  email: string;
  phone?: string | null;
  category?: "EXECUTIVE" | "STAFF";
};

export default function DStaff(){
  const [rows, setRows] = useState<Staff[]>([]);
  const [form, setForm] = useState<Partial<Staff>>({
    name: "",
    titlePrefix: "",
    position: "",
    department: "",
    faculty: "",
    researchField: "",
    project: "",
    collaborationCompany: "",
    description: "",
    email: "",
    phone: "",
    category: "STAFF",
  });
  const [edit, setEdit] = useState<Staff|null>(null);
  const [loading, setLoading] = useState(true);
  const load = async()=>{ setLoading(true); try { setRows(await fetcher('/staff')); } finally { setLoading(false); } };
  useEffect(()=>{ load(); },[]);
  const { t } = useI18n();
  const add = async()=>{
    const { name, position, department, email } = form;
    if (!name?.trim() || !position?.trim() || !department?.trim() || !email?.trim()) return;
    await fetcher('/staff', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body: JSON.stringify({
        name:name.trim(),
        titlePrefix: form.titlePrefix?.trim() || null,
        position:position.trim(),
        department:department.trim(),
        faculty: form.faculty || null,
        researchField: form.researchField || null,
        project: form.project || null,
        collaborationCompany: form.collaborationCompany || null,
        description: form.description || null,
        category: form.category || "STAFF",
        email:email.trim(),
        phone: (form.phone||'').trim()||null
      })
    });
    setForm({
      name: "",
      titlePrefix: "",
      position: "",
      department: "",
      faculty: "",
      researchField: "",
      project: "",
      collaborationCompany: "",
      description: "",
      email: "",
      phone: "",
      category: "STAFF",
    });
    load();
  };
  const save = async()=>{
    if(!edit) return;
    if(!edit.name?.trim()||!edit.position?.trim()||!edit.department?.trim()||!edit.email?.trim()) return;
    await fetcher(`/staff/${edit.id}`, {
      method:'PUT',
      headers:{'Content-Type':'application/json'},
      body: JSON.stringify({
        name: edit.name.trim(),
        titlePrefix: edit.titlePrefix?.trim() || null,
        position: edit.position.trim(),
        department: edit.department.trim(),
        faculty: edit.faculty || null,
        researchField: edit.researchField || null,
        project: edit.project || null,
        collaborationCompany: edit.collaborationCompany || null,
        description: edit.description || null,
        category: edit.category || "STAFF",
        email: edit.email.trim(),
        phone:(edit.phone||'').trim()||null
      })
    });
    setEdit(null); load();
  };
  const categories = [
    { value: "EXECUTIVE", label: t("staff_category_management") },
    { value: "STAFF", label: t("staff_category_staff") }
  ];
  return (
    <RoleGate allowed={["DATA_ENTRY"]}>
      <main style={{ display:'grid', gridTemplateColumns:'220px 1fr', gap:16 }}>
        <Sidebar />
        <div style={{ display:'grid', gap:16 }}>
          <PageHeader title={t('data_entry_staff_title')} subtitle={t('data_entry_staff_subtitle')} />
          <Card title={t('add_staff')}>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              <input placeholder={t('nav_title_prefix') ?? "Prefix"} value={form.titlePrefix||''} onChange={e=>setForm(v=>({ ...v, titlePrefix:e.target.value }))} />
              <input placeholder={`${t('full_name')}*`} value={form.name||''} onChange={e=>setForm(v=>({ ...v, name:e.target.value }))} />
              <input placeholder={`${t('position_label')}*`} value={form.position||''} onChange={e=>setForm(v=>({ ...v, position:e.target.value }))} />
              <input placeholder={`${t('department_label')}*`} value={form.department||''} onChange={e=>setForm(v=>({ ...v, department:e.target.value }))} />
              <input placeholder={t('faculty_label') ?? "Faculty/CoE"} value={form.faculty||''} onChange={e=>setForm(v=>({ ...v, faculty:e.target.value }))} />
              <input placeholder={t('research_field_label') ?? "Research field"} value={form.researchField||''} onChange={e=>setForm(v=>({ ...v, researchField:e.target.value }))} />
              <input placeholder={t('project_label') ?? "Project"} value={form.project||''} onChange={e=>setForm(v=>({ ...v, project:e.target.value }))} />
              <input placeholder={t('collaboration_company_label') ?? "Collaboration company"} value={form.collaborationCompany||''} onChange={e=>setForm(v=>({ ...v, collaborationCompany:e.target.value }))} />
              <textarea placeholder={t('description')} value={form.description||''} onChange={e=>setForm(v=>({ ...v, description:e.target.value }))} />
              <input placeholder={`${t('email')}*`} value={form.email||''} onChange={e=>setForm(v=>({ ...v, email:e.target.value }))} />
              <input placeholder={t('phone_label')} value={form.phone||''} onChange={e=>setForm(v=>({ ...v, phone:e.target.value }))} />
              <select value={form.category || "STAFF"} onChange={e=>setForm(v=>({ ...v, category: e.target.value as any }))}>
                {categories.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
              <button onClick={add}>{t('add')}</button>
            </div>
          </Card>
          <Card title={t('staff_list')}>
            {loading? <p>{t('loading')}</p> : (
              <div style={{ overflowX:'auto' }}>
                <table>
                  <thead><tr><th>{t('full_name')}</th><th>{t('position_label')}</th><th>{t('department_label')}</th><th>{t('faculty_label') ?? "Faculty/CoE"}</th><th>{t('research_field_label') ?? "Research field"}</th><th>{t('project_label') ?? "Project"}</th><th>{t('collaboration_company_label') ?? "Collaboration company"}</th><th>{t('email')}</th><th>{t('phone_label')}</th><th>{t('staff_category_field')}</th><th>{t('action')}</th></tr></thead>
                  <tbody>
                    {rows.length===0 ? (<tr><td colSpan={6} style={{ color:'#64748b' }}>{t('no_items')}</td></tr>) : rows.map(s=> (
                      <tr key={s.id}>
                        <td style={{ minWidth:180 }}>
                          {edit?.id===s.id ? (
                            <>
                              <input placeholder={t('nav_title_prefix') ?? "Prefix"} value={edit.titlePrefix || ''} onChange={e=>setEdit({ ...edit!, titlePrefix:e.target.value })} />
                              <input value={edit.name} onChange={e=>setEdit({ ...edit!, name:e.target.value })} />
                            </>
                          ) : (
                            <>
                              {s.titlePrefix ? `${s.titlePrefix} ` : ''}
                              {s.name}
                            </>
                          )}
                        </td>
                        <td>{edit?.id===s.id ? <input value={edit.position} onChange={e=>setEdit({ ...edit!, position:e.target.value })} /> : s.position}</td>
                        <td>{edit?.id===s.id ? <input value={edit.department} onChange={e=>setEdit({ ...edit!, department:e.target.value })} /> : s.department}</td>
                        <td>{edit?.id===s.id ? <input value={edit.faculty || ''} onChange={e=>setEdit({ ...edit!, faculty:e.target.value })} /> : (s.faculty || '-')}</td>
                        <td>{edit?.id===s.id ? <input value={edit.researchField || ''} onChange={e=>setEdit({ ...edit!, researchField:e.target.value })} /> : (s.researchField || '-')}</td>
                        <td>{edit?.id===s.id ? <input value={edit.project || ''} onChange={e=>setEdit({ ...edit!, project:e.target.value })} /> : (s.project || '-')}</td>
                        <td>{edit?.id===s.id ? <input value={edit.collaborationCompany || ''} onChange={e=>setEdit({ ...edit!, collaborationCompany:e.target.value })} /> : (s.collaborationCompany || '-')}</td>
                        <td>{edit?.id===s.id ? <input value={edit.email} onChange={e=>setEdit({ ...edit!, email:e.target.value })} /> : s.email}</td>
                        <td>{edit?.id===s.id ? <input value={edit.phone||''} onChange={e=>setEdit({ ...edit!, phone:e.target.value })} /> : (s.phone||'-')}</td>
                        <td>{edit?.id===s.id ? (
                          <select value={edit.category || "STAFF"} onChange={e=>setEdit({ ...edit!, category: e.target.value as any })}>
                            {categories.map(opt=> <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                          </select>
                        ) : (
                          categories.find(opt=>opt.value===s.category)?.label || '-'
                        )}</td>
                        <td>
                          {edit?.id===s.id ? (
                            <>
                              <button onClick={save}>{t('save')}</button>
                              <button onClick={()=>setEdit(null)}>{t('cancel')}</button>
                            </>
                          ) : (
                            <button onClick={()=>setEdit(s)}>{t('edit')}</button>
                          )}
                        </td>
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
