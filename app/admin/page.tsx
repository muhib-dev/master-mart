import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader, StatsCards, getAdminStats, getLowStockProducts } from "@/modules/admin";
import { getRecentOrders } from "@/modules/orders";
import { formatTaka } from "@/utils/format-currency";

export const metadata = { title: "Admin Overview" };

export default async function AdminOverviewPage() {
  const [stats, recentOrders, lowStock] = await Promise.all([
    getAdminStats(),
    getRecentOrders(6),
    getLowStockProducts(6),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Live storefront metrics, straight from the database."
      />

      <StatsCards stats={stats} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Recent orders</CardTitle>
            <Link href="/admin/orders" className="text-xs font-semibold text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {recentOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground">No orders yet.</p>
            ) : (
              <ul className="divide-y">
                {recentOrders.map((order) => (
                  <li key={order._id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-bold">{order.orderCode}</p>
                      <p className="truncate text-xs text-muted-foreground">{order.customerName}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-black">{formatTaka(order.total)}</p>
                      <Badge variant="secondary" className="text-[10px]">
                        {order.status.replaceAll("_", " ")}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Low stock</CardTitle>
            <Link href="/admin/products" className="text-xs font-semibold text-primary hover:underline">
              Manage catalog
            </Link>
          </CardHeader>
          <CardContent>
            {lowStock.length === 0 ? (
              <p className="text-sm text-muted-foreground">No products at or below 5 units.</p>
            ) : (
              <ul className="divide-y">
                {lowStock.map((product) => (
                  <li key={product._id} className="flex items-center justify-between gap-3 py-2.5">
                    <p className="truncate text-sm font-semibold">{product.nameEn}</p>
                    <Badge variant={product.stock === 0 ? "destructive" : "warning"}>
                      {product.stock}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
