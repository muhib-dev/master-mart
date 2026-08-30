import { MessageSquarePlus, Star } from "lucide-react";
import type { Review } from "../types/review.types";
import { WriteReviewDialog } from "./write-review-dialog";
import { ReviewList } from "./review-list";

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`size-4 ${
            n <= Math.round(rating)
              ? "fill-amber-400 text-amber-400"
              : "text-muted-foreground/30"
          }`}
        />
      ))}
    </span>
  );
}

export function ReviewSummary({
  reviews,
  productId,
  average,
}: {
  reviews: Review[];
  productId: string;
  average: number;
}) {
  const distribution = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviews.filter((r) => r.rating === stars).length,
  }));
  const total = reviews.length;

  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border bg-card px-6 py-12 text-center">
        <MessageSquarePlus className="size-8 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">No reviews yet. Be the first.</p>
        <WriteReviewDialog productId={productId} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-6 rounded-xl border bg-card p-5 sm:flex-row sm:items-center">
        <div className="flex flex-col items-center gap-1 sm:w-36">
          <span className="text-4xl font-black">{average.toFixed(1)}</span>
          <Stars rating={average} />
          <span className="text-xs text-muted-foreground">
            {total} review{total === 1 ? "" : "s"}
          </span>
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          {distribution.map((row) => (
            <div key={row.stars} className="flex items-center gap-2 text-xs">
              <span className="w-8 font-semibold">{row.stars} star</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-amber-400 dark:bg-amber-500"
                  style={{ width: `${total ? (row.count / total) * 100 : 0}%` }}
                />
              </div>
              <span className="w-6 text-right text-muted-foreground">{row.count}</span>
            </div>
          ))}
        </div>
        <WriteReviewDialog productId={productId} />
      </div>
      <ReviewList reviews={reviews} emptyLabel="" />
    </div>
  );
}
