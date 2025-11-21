"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function UDashboard() {
  const router = useRouter();
  useEffect(()=>{ router.replace('/dashboard/dean'); },[router]);
  return null;
}

