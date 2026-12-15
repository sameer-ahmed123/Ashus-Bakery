import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { getCatalog } from "@/lib/store-db";

export const metadata = { title: "Bakery Admin", robots: { index: false, follow: false } };

export default async function AdminPage() {
  return <AdminDashboard initialCatalog={await getCatalog()} />;
}
