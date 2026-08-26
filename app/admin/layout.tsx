import { redirect } from "next/navigation";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { getSession } from "@/lib/auth-guards";
import { AdminHeader, AdminSidebar, getAdminStats } from "@/modules/admin";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin");
  if (session.user.role !== "admin") redirect("/");

  const stats = await getAdminStats();
  const user = { name: session.user.name, email: session.user.email };

  return (
    <SidebarProvider>
      <AdminSidebar
        activeOrders={stats.activeOrders}
        pendingReviews={stats.pendingReviews}
        user={user}
      />
      <SidebarInset>
        <AdminHeader user={user} />
        <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
