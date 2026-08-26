"use server";

import { revalidatePath } from "next/cache";
import { connectDB } from "@/core/db/connect";
import { paginate, validateObjectId } from "@/core/db/utils";
import { AppError } from "@/core/errors";
import {
  ok,
  fail,
  type ActionResult,
  type PaginationOptions,
  type PaginatedResult,
} from "@/core/types";
import { requireRole } from "@/lib/auth-guards";
import { assertRateLimit, clientIp } from "@/lib/rate-limit";
import { toPlain } from "@/utils/to-plain";
import { ProductModel } from "@/modules/products/models/product.model";
import { ReviewModel } from "../models/review.model";
import { createReviewSchema } from "../schemas/review.schema";
import type { Review, ReviewStatus } from "../types/review.types";

const APPROVED_FILTER = {
  $or: [{ status: "approved" as const }, { status: { $exists: false } }],
};

async function recomputeProductRating(productId: string): Promise<void> {
  const agg = await ReviewModel.aggregate<{ avg: number }>([
    { $match: { productId, ...APPROVED_FILTER } },
    { $group: { _id: null, avg: { $avg: "$rating" } } },
  ]);
  const avg = agg[0]?.avg;
  await ProductModel.updateOne(
    { _id: productId },
    { $set: { rating: avg ? Math.round(avg * 10) / 10 : 0 } }
  );
}

function revalidateReview(slug?: string) {
  revalidatePath("/");
  revalidatePath("/(public)/products/[slug]", "page");
  revalidatePath("/admin/reviews");
  revalidatePath("/admin");
  if (slug) revalidatePath(`/products/${slug}`);
}

// ── PUBLIC reads ────────────────────────────────────────────────────────────

export async function getProductReviews(productId: string): Promise<Review[]> {
  await connectDB();
  const docs = await ReviewModel.find({ productId, ...APPROVED_FILTER })
    .sort({ createdAtUtc: -1 })
    .limit(50)
    .lean();
  return toPlain<Review[]>(docs);
}

export async function getRecentReviews(limit = 12): Promise<Review[]> {
  await connectDB();
  const docs = await ReviewModel.find(APPROVED_FILTER)
    .sort({ createdAtUtc: -1 })
    .limit(Math.min(50, limit))
    .lean();
  return toPlain<Review[]>(docs);
}

export async function getPendingReviewCount(): Promise<number> {
  await requireRole("admin");
  await connectDB();
  return ReviewModel.countDocuments({ status: "pending" });
}

export async function getReviewsForAdmin(
  options: PaginationOptions & { status?: ReviewStatus | "all" } = {}
): Promise<PaginatedResult<Review>> {
  await requireRole("admin");
  await connectDB();
  const { status = "pending", ...rest } = options;
  const filter: Record<string, unknown> = {};
  if (status && status !== "all") filter.status = status;
  return paginate<Review>(ReviewModel, filter, rest);
}

// ── PUBLIC mutation ─────────────────────────────────────────────────────────

export async function createReview(input: unknown): Promise<ActionResult<Review>> {
  try {
    await assertRateLimit(`create-review:${await clientIp()}`, {
      limit: 5,
      windowMs: 10 * 60_000,
    });
    await connectDB();
    const data = createReviewSchema.parse(input);
    validateObjectId(data.productId, "product ID");

    const product = await ProductModel.findById(data.productId);
    if (!product) throw new AppError(404, "Product not found");

    const doc = await ReviewModel.create({ ...data, status: "pending" });
    revalidateReview(product.slug);
    return ok(toPlain<Review>(doc.toObject()));
  } catch (error) {
    return fail(error, "Failed to submit the review");
  }
}

// ── ADMIN mutations ─────────────────────────────────────────────────────────

export async function approveReview(id: string): Promise<ActionResult<Review>> {
  try {
    await requireRole("admin");
    await connectDB();
    validateObjectId(id, "review ID");

    const review = await ReviewModel.findByIdAndUpdate(
      id,
      { $set: { status: "approved" } },
      { new: true }
    ).lean();
    if (!review) throw new AppError(404, "Review not found");

    await recomputeProductRating(review.productId as string);
    const product = await ProductModel.findById(review.productId).select("slug").lean();
    revalidateReview(product?.slug as string | undefined);
    return ok(toPlain<Review>(review));
  } catch (error) {
    return fail(error, "Failed to approve the review");
  }
}

export async function deleteReview(id: string): Promise<ActionResult<null>> {
  try {
    await requireRole("admin");
    await connectDB();
    validateObjectId(id, "review ID");

    const review = await ReviewModel.findByIdAndDelete(id).lean();
    if (!review) throw new AppError(404, "Review not found");

    if (review.status === "approved" || review.status == null) {
      await recomputeProductRating(review.productId as string);
    }
    const product = await ProductModel.findById(review.productId).select("slug").lean();
    revalidateReview(product?.slug as string | undefined);
    return ok(null);
  } catch (error) {
    return fail(error, "Failed to delete the review");
  }
}
