import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyAdminSessionToken } from "@/lib/session";
import AdminDashboardClient from "@/components/AdminDashboardClient";

export default async function AdminPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session_token")?.value;

  if (!token) {
    redirect("/admin/login");
  }

  const session = await verifyAdminSessionToken(token);

  if (!session) {
    redirect("/admin/login");
  }

  return <AdminDashboardClient />;
}
