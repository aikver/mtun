"use client";
import RoleGate from "@/components/RoleGate";
import { ReactNode } from "react";

export default function DataEntryLayout({ children }: { children: ReactNode }) {
  return <RoleGate allowed={["DATA_ENTRY"]}>{children}</RoleGate>;
}
