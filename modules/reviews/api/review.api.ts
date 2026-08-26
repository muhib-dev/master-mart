import type { PaginatedResult, PaginationOptions } from "@/core/types";
import type { Review } from "../types/review.types";

export async function fetchReviews(
  params: PaginationOptions & { status?: string }
): Promise<PaginatedResult<Review>> {
  const qs = new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== "")
      .map(([k, v]) => [k, String(v)])
  );
  const res = await fetch(`/api/reviews?${qs}`);
  if (!res.ok) throw new Error((await res.text()) || "Failed to load reviews");
  return res.json();
}
