import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import { getProducts, productKeys } from "@/modules/products";
import { PageHeader, ProductsTable } from "@/modules/admin";

export const metadata = { title: "Products" };

export default async function AdminProductsPage() {
  const queryClient = getQueryClient();
  const params = { page: 1, limit: 10, search: "" };

  await queryClient.prefetchQuery({
    queryKey: productKeys.list(params),
    queryFn: () => getProducts(params),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description="Catalog management — changes revalidate the public storefront instantly."
      />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <ProductsTable />
      </HydrationBoundary>
    </div>
  );
}
