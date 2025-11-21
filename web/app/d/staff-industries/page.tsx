"use client";
import { useEffect, useState } from "react";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import { fetcher } from "@/utils/fetcher";
import PageHeader from "@/components/PageHeader";
import { useI18n } from "@/lib/i18n";

type Staff = { id:string; name:string; position:string; department:string; email:string; phone?:string|null; photoUrl?: string | null; status:string };
type Industry = { id:string; name:string };

export default function DStaffIndustries(){
  const [staff, setStaff] = useState<Staff[]>([]);
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [sForm, setSForm] = useState<Partial<Staff>>({ name:"", position:"", department:"", email:"", phone:"" });
  const [iName, setIName] = useState("");
  const load = async()=>{ const [st, ind] = await Promise.all([ fetcher('/staff'), fetcher('/industries') ]); setStaff(st); setIndustries(ind); };
  useEffect(()=>{ load(); },[]);
  const { t } = useI18n();

  const addStaff = async()=>{
    if (!sForm.name?.trim() || !sForm.position?.trim() || !sForm.department?.trim() || !sForm.email?.trim()) return;
    await fetcher('/staff', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name: sForm.name?.trim(), position: sForm.position?.trim(), department: sForm.department?.trim(), email: sForm.email?.trim(), phone: sForm.phone||null }) });
    setSForm({ name:"", position:"", department:"", email:"", phone:"" });
    load();
  };
  const delStaff = async(id:string)=>{ await fetcher(`/staff/${id}`, { method:'DELETE' }); load(); };

  const addIndustry = async()=>{ if (!iName.trim()) return; await fetcher('/industries', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name: iName.trim() }) }); setIName(""); load(); };
  const delIndustry = async(id:string)=>{ await fetcher(`/industries/${id}`, { method:'DELETE' }); load(); };

  return (
    <RoleGate allowed={["DATA_ENTRY"]}>
      <main style={{ display:'grid', gridTemplateColumns:'220px 1fr', gap:16 }}>
        <Sidebar />
        <div style={{ display:'grid', gap:16 }}>
          <PageHeader title={t('staff_industries_title')} subtitle={t('staff_industries_subtitle')} />
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
            <Card title={t('add_staff')}>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                <input placeholder={`${t('full_name')}*`} value={sForm.name||''} onChange={e=>setSForm(v=>({ ...v, name:e.target.value }))} />
                <input placeholder={`${t('position_label')}*`} value={sForm.position||''} onChange={e=>setSForm(v=>({ ...v, position:e.target.value }))} />
                <input placeholder={`${t('department_label')}*`} value={sForm.department||''} onChange={e=>setSForm(v=>({ ...v, department:e.target.value }))} />
                <input placeholder={`${t('email')}*`} value={sForm.email||''} onChange={e=>setSForm(v=>({ ...v, email:e.target.value }))} />
                <input placeholder={t('phone_label')} value={sForm.phone||''} onChange={e=>setSForm(v=>({ ...v, phone:e.target.value }))} />
                <button onClick={addStaff}>{t('add')}</button>
              </div>
            </Card>
            <Card title={t('add_industry')}>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                <input placeholder={`${t('name')}*`} value={iName} onChange={e=>setIName(e.target.value)} />
                <button onClick={addIndustry}>{t('add')}</button>
              </div>
            </Card>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
            <Card title={t('staff_list')}>
              <div style={{ overflowX:'auto' }}>
                <table>
                  <thead><tr><th>{t('name')}</th><th>{t('position_label')}</th><th>{t('department_label')}</th><th>{t('email')}</th><th>{t('phone_label')}</th><th>{t('action')}</th></tr></thead>
                  <tbody>
                    {staff.map(s=> (
                      <tr key={s.id}>
                        <td>{s.name}</td>
                        <td>{s.position}</td>
                        <td>{s.department}</td>
                        <td>{s.email}</td>
                        <td>{s.phone||'-'}</td>
                        <td><button onClick={()=>delStaff(s.id)}>{t('delete')}</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <Card title={t('industries_list')}>
              <ul>
                {industries.map(i=> (
                  <li key={i.id} style={{ display:'flex', justifyContent:'space-between', padding:'4px 0' }}>
                    <span>{i.name}</span>
                    <button onClick={()=>delIndustry(i.id)}>{t('delete')}</button>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      </main>
    </RoleGate>
  );
}
