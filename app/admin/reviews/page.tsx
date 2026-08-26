import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import { getReviewsForAdmin, reviewKeys } from "@/modules/reviews";
import { PageHeader, ReviewsTable } from "@/modules/admin";

export const metadata = { title: "Reviews" };

export default async function AdminReviewsPage() {
  const queryClient = getQueryClient();
  const params = { page: 1, limit: 10, status: "pending" as const };

  await queryClient.prefetchQuery({
    queryKey: reviewKeys.list(params),
    queryFn: () => getReviewsForAdmin(params),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reviews"
        description="Approve reviews before they appear on the storefront and affect ratings."
      />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <ReviewsTable />
      </HydrationBoundary>
    </div>
  );
}
