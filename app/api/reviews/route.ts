import { AppError } from "@/core/errors";
import { getReviewsForAdmin, type ReviewStatus } from "@/modules/reviews";

const STATUSES: Array<ReviewStatus | "all"> = ["pending", "approved", "all"];

export async function GET(request: Request) {
  try {
    const sp = new URL(request.url).searchParams;
    const statusParam = sp.get("status") ?? "pending";
    const result = await getReviewsForAdmin({
      page: Number(sp.get("page") ?? 1),
      limit: Number(sp.get("limit") ?? 10),
      sortBy: sp.get("sortBy") ?? "createdAtUtc",
      sortOrder: (sp.get("sortOrder") as "asc" | "desc") ?? "desc",
      search: sp.get("search") ?? "",
      ...(STATUSES.includes(statusParam as ReviewStatus | "all")
        ? { status: statusParam as ReviewStatus | "all" }
        : {}),
    });
    return Response.json(result);
  } catch (error) {
    const status = error instanceof AppError ? error.statusCode : 500;
    const message = error instanceof AppError ? error.message : "Internal server error";
    if (status === 500) console.error("GET /api/reviews", error);
    return Response.json({ error: message }, { status });
  }
}
