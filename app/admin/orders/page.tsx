import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import { getOrders, orderKeys } from "@/modules/orders";
import { OrdersTable, PageHeader } from "@/modules/admin";

export const metadata = { title: "Orders" };

export default async function AdminOrdersPage() {
  const queryClient = getQueryClient();
  const params = { page: 1, limit: 10, search: "" };

  await queryClient.prefetchQuery({
    queryKey: orderKeys.list(params),
    queryFn: () => getOrders(params),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders"
        description="Advance the pipeline: Placed, Preparing, On the way, Delivered."
      />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <OrdersTable />
      </HydrationBoundary>
    </div>
  );
}
