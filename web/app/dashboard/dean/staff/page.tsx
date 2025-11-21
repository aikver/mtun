"use client";
import { useEffect, useState } from "react";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import { fetcher } from "@/utils/fetcher";

type Staff = { id:string; name:string; position:string; department:string; email:string; phone?:string; photoUrl?: string | null; status:string };

export default function DeanStaffPage() {
  const [rows, setRows] = useState<Staff[]>([]);
  const [qDept, setQDept] = useState("");
  const [qStatus, setQStatus] = useState("");

  const load = async () => {
    const qs = new URLSearchParams();
    if (qDept) qs.set('department', qDept);
    if (qStatus) qs.set('status', qStatus);
    setRows(await fetcher('/staff' + (qs.toString()?`?${qs}`:"")));
  };

  useEffect(() => { load(); }, [qDept, qStatus]);

  return (
    <RoleGate allowed={["DEAN"]}>
      <main style={{ display:'grid', gridTemplateColumns:'220px 1fr', gap:16 }}>
        <Sidebar />
        <div style={{ display:'grid', gap:16 }}>
          <h3>Staff Directory</h3>
          <Card title="Filters">
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              <input placeholder="Department" value={qDept} onChange={e=>setQDept(e.target.value)} />
              <select value={qStatus} onChange={e=>setQStatus(e.target.value)}>
                <option value="">All</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>
          </Card>
          <Card title="How to update staff information">
            <p style={{ color:'#475569', fontSize:14 }}>
              This view is read-only. Contact your assigned data-entry officer if you need to add or update staff profiles.
            </p>
          </Card>
          <Card title="Staff List">
            <div style={{ overflowX:'auto' }}>
              <table>
                <thead><tr><th>Name</th><th>Position</th><th>Department</th><th>Email</th><th>Phone</th><th>Status</th></tr></thead>
                <tbody>
                  {rows.map(s=> (
                    <tr key={s.id}>
                      <td>{s.name}</td>
                      <td>{s.position}</td>
                      <td>{s.department}</td>
                      <td>{s.email}</td>
                      <td>{s.phone || '-'}</td>
                      <td>{s.status}</td>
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
