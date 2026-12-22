import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvoiceSheet } from "@/components/InvoiceSheet";
import { getAdminSession } from "@/lib/auth";
import { getQuoteById, getSettings } from "@/lib/db";

export const metadata: Metadata = {
  title: "Quote / Invoice",
  robots: { index: false, follow: false },
};

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) {
    return (
      <main className="admin-shell">
        <div className="shell">
          <p>Admin sign-in is required to open this invoice.</p>
          <p>
            <a href="/admin">Back to Command Center</a>
          </p>
        </div>
      </main>
    );
  }

  const { id } = await params;
  const quote = getQuoteById(Number(id));
  if (!quote) notFound();

  return <InvoiceSheet quote={quote} settings={getSettings()} />;
}
