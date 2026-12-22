import type { Metadata } from "next";
import { AdminApp } from "@/components/AdminApp";

export const metadata: Metadata = {
  title: "Command Center",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <main className="admin-shell">
      <div className="admin-wide">
        <AdminApp />
      </div>
    </main>
  );
}
