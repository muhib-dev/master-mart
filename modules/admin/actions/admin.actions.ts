"use server";

import { connectDB } from "@/core/db/connect";
import { requireRole } from "@/lib/auth-guards";
import { toPlain } from "@/utils/to-plain";
import { OrderModel } from "@/modules/orders/models/order.model";
import { ProductModel } from "@/modules/products/models/product.model";
import { ReviewModel } from "@/modules/reviews/models/review.model";
import type { Product } from "@/modules/products/types/product.types";

export type AdminStats = {
  totalOrders: number;
  activeOrders: number;
  deliveredOrders: number;
  totalRevenue: number;
  totalProducts: number;
  lowStockProducts: number;
  totalReviews: number;
  pendingReviews: number;
};

export async function getAdminStats(): Promise<AdminStats> {
  await requireRole("admin");
  await connectDB();

  const [
    totalOrders,
    activeOrders,
    deliveredOrders,
    revenueAgg,
    totalProducts,
    lowStockProducts,
    totalReviews,
    pendingReviews,
  ] = await Promise.all([
    OrderModel.countDocuments({}),
    OrderModel.countDocuments({ status: { $ne: "delivered" } }),
    OrderModel.countDocuments({ status: "delivered" }),
    OrderModel.aggregate<{ total: number }>([
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]),
    ProductModel.countDocuments({}),
    ProductModel.countDocuments({ stock: { $lte: 5 } }),
    ReviewModel.countDocuments({ $or: [{ status: "approved" }, { status: { $exists: false } }] }),
    ReviewModel.countDocuments({ status: "pending" }),
  ]);

  return {
    totalOrders,
    activeOrders,
    deliveredOrders,
    totalRevenue: revenueAgg[0]?.total ?? 0,
    totalProducts,
    lowStockProducts,
    totalReviews,
    pendingReviews,
  };
}

export async function getLowStockProducts(limit = 6): Promise<Product[]> {
  await requireRole("admin");
  await connectDB();
  const docs = await ProductModel.find({ stock: { $lte: 5 } })
    .sort({ stock: 1 })
    .limit(Math.min(20, limit))
    .lean();
  return toPlain<Product[]>(docs);
}
