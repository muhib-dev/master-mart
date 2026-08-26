import { Skeleton } from "@/components/ui/skeleton";

export default function AdminReviewsLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-36" />
      <Skeleton className="h-10 w-44 ml-auto" />
      <Skeleton className="h-80 w-full" />
    </div>
  );
}
