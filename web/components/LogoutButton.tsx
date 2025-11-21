"use client";
import { clearAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();
  const onClick = () => {
    clearAuth();
    router.push("/login");
  };
  return (
    <button onClick={onClick} title="Logout">Logout</button>
  );
}

