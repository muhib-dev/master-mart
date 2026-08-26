"use server";

import { randomInt } from "node:crypto";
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
import { buildSearchOr } from "@/utils/build-search-or";
import { getCommerceSettings } from "@/modules/settings/actions/setting.actions";
import { ProductModel } from "@/modules/products/models/product.model";
import { OrderModel } from "../models/order.model";
import { placeOrderSchema, updateOrderStatusSchema } from "../schemas/order.schema";
import { sendOrderEmail } from "../utils/order-email";
import type { Order, OrderStatus } from "../types/order.types";

/** Drop leftover courier/driver keys from older documents so they never reach the UI. */
function sanitizeOrder(raw: unknown): Order {
  const d = toPlain<Order>(raw);
  return {
    _id: d._id,
    orderCode: d.orderCode,
    items: d.items,
    subtotal: d.subtotal,
    deliveryFee: d.deliveryFee,
    total: d.total,
    status: d.status,
    paymentMethod: "cod",
    paymentStatus: d.paymentStatus,
    etaMinutes: d.etaMinutes,
    customerName: d.customerName,
    customerPhone: d.customerPhone,
    customerAddress: d.customerAddress,
    customerEmail: d.customerEmail,
    createdAtUtc: d.createdAtUtc,
    updatedAtUtc: d.updatedAtUtc,
  };
}

function revalidateOrder() {
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath("/");
  revalidatePath("/(public)/products/[slug]", "page");
}

function generateOrderCode(): string {
  return `MM-${randomInt(100000, 999999)}`;
}

function cartFingerprint(items: { productId: string; quantity: number }[]): string {
  return items
    .map((item) => `${item.productId}:${item.quantity}`)
    .sort()
    .join("|");
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === 11000
  );
}

async function restoreStock(
  entries: { productId: string; quantity: number }[]
): Promise<void> {
  await Promise.all(
    entries.map((entry) =>
      ProductModel.updateOne({ _id: entry.productId }, { $inc: { stock: entry.quantity } })
    )
  );
}

const DUPLICATE_WINDOW_MS = 10 * 60_000;
const MAX_UNDELIVERED_PER_PHONE = 5;

// ── Reads ───────────────────────────────────────────────────────────────────

/** Admin-only lookup used by the printable invoice. */
export async function getOrderByCode(orderCode: string): Promise<Order> {
  await requireRole("admin");
  await connectDB();
  const code = orderCode.trim().toUpperCase();
  if (!/^MM-\d{6}$/.test(code)) throw new AppError(400, "Invalid order code");
  const doc = await OrderModel.findOne({ orderCode: code }).lean();
  if (!doc) throw new AppError(404, "Order not found");
  return sanitizeOrder(doc);
}

/** Admin list. Authenticated, paginated, searchable. */
export async function getOrders(
  options: PaginationOptions & { status?: OrderStatus } = {}
): Promise<PaginatedResult<Order>> {
  await requireRole("admin");
  await connectDB();
  const { search = "", status, ...rest } = options;
  const or = buildSearchOr(["orderCode", "customerName", "customerPhone"], search);
  const filter: Record<string, unknown> = or ? { $or: or } : {};
  if (status) filter.status = status;
  const result = await paginate<Order>(OrderModel, filter, rest);
  return { ...result, docs: result.docs.map(sanitizeOrder) };
}

export async function getRecentOrders(limit = 5): Promise<Order[]> {
  await requireRole("admin");
  await connectDB();
  const docs = await OrderModel.find({})
    .sort({ createdAtUtc: -1 })
    .limit(Math.min(20, limit))
    .lean();
  return toPlain<unknown[]>(docs).map(sanitizeOrder);
}

// ── Mutations ───────────────────────────────────────────────────────────────

/**
 * PUBLIC mutation — guest checkout, deliberately unauthenticated.
 * Prices, totals and stock are computed server-side from product references;
 * the client can only choose WHAT to buy, never what it costs.
 * Payment is always cash on delivery.
 */
export async function placeOrder(input: unknown): Promise<ActionResult<Order>> {
  try {
    await assertRateLimit(`place-order:${await clientIp()}`, {
      limit: 5,
      windowMs: 10 * 60_000,
    });
    await connectDB();
    const parsed = placeOrderSchema.safeParse(input);
    if (!parsed.success) {
      throw new AppError(400, parsed.error.issues[0]?.message ?? "Invalid order");
    }
    const data = parsed.data;

    const wanted = new Map<string, number>();
    for (const item of data.items) {
      validateObjectId(item.productId, "product ID");
      wanted.set(item.productId, (wanted.get(item.productId) ?? 0) + item.quantity);
    }

    const fingerprint = cartFingerprint(
      [...wanted.entries()].map(([productId, quantity]) => ({ productId, quantity }))
    );
    const duplicateSince = new Date(Date.now() - DUPLICATE_WINDOW_MS);
    const recentOrders = await OrderModel.find({
      customerPhone: data.customerPhone,
      createdAtUtc: { $gte: duplicateSince },
    })
      .sort({ createdAtUtc: -1 })
      .limit(20)
      .lean();
    const duplicate = recentOrders.find(
      (order) => cartFingerprint(order.items) === fingerprint
    );
    if (duplicate) return ok(sanitizeOrder(duplicate));

    await assertRateLimit(`place-order-phone:${data.customerPhone}`, {
      limit: 3,
      windowMs: 30 * 60_000,
    });

    const openCount = await OrderModel.countDocuments({
      customerPhone: data.customerPhone,
      status: { $ne: "delivered" },
    });
    if (openCount >= MAX_UNDELIVERED_PER_PHONE) {
      throw new AppError(
        429,
        "Too many open orders for this number. Please wait until one is delivered."
      );
    }

    const products = await ProductModel.find({ _id: { $in: [...wanted.keys()] } });
    if (products.length !== wanted.size) {
      throw new AppError(400, "Some products in your cart no longer exist");
    }

    const items = products.map((p) => {
      const quantity = wanted.get(String(p._id)) ?? 0;
      if (p.stock < quantity) {
        throw new AppError(409, `Only ${p.stock} × "${p.nameEn}" left in stock`);
      }
      return {
        productId: String(p._id),
        slug: p.slug,
        nameEn: p.nameEn,
        nameBn: p.nameBn,
        unitEn: p.unitEn,
        unitBn: p.unitBn,
        image: p.image,
        price: p.discountPrice ?? p.price,
        quantity,
      };
    });

    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const commerce = await getCommerceSettings();
    const deliveryFee =
      commerce.freeDeliveryEnabled && subtotal >= commerce.freeDeliveryThreshold
        ? 0
        : commerce.deliveryFee;
    const total = subtotal + deliveryFee;

    const decremented: { productId: string; quantity: number }[] = [];
    try {
      for (const item of items) {
        const res = await ProductModel.updateOne(
          { _id: item.productId, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } }
        );
        if (res.modifiedCount === 0) {
          throw new AppError(409, `"${item.nameEn}" just sold out — please update your cart`);
        }
        decremented.push({ productId: item.productId, quantity: item.quantity });
      }

      let doc;
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          doc = await OrderModel.create({
            orderCode: generateOrderCode(),
            items,
            subtotal,
            deliveryFee,
            total,
            status: "preparing",
            paymentMethod: "cod",
            paymentStatus: "pending",
            etaMinutes: commerce.etaMinutes,
            customerName: data.customerName,
            customerPhone: data.customerPhone,
            customerAddress: data.customerAddress,
            customerEmail: data.customerEmail || undefined,
          });
          break;
        } catch (error) {
          if (isDuplicateKeyError(error) && attempt < 4) continue;
          throw error;
        }
      }
      if (!doc) throw new AppError(500, "Failed to place the order");

      const order = sanitizeOrder(doc.toObject());
      await sendOrderEmail(order);
      revalidateOrder();
      return ok(order);
    } catch (error) {
      if (decremented.length) {
        try {
          await restoreStock(decremented);
        } catch (restoreError) {
          console.error("Failed to restore stock after order error", restoreError);
        }
      }
      throw error;
    }
  } catch (error) {
    return fail(error, "Failed to place the order");
  }
}

/** Admin-only status pipeline. */
export async function updateOrderStatus(
  id: string,
  input: unknown
): Promise<ActionResult<Order>> {
  try {
    await requireRole("admin");
    await connectDB();
    validateObjectId(id, "order ID");
    const data = updateOrderStatusSchema.parse(input);

    const order = await OrderModel.findById(id);
    if (!order) throw new AppError(404, "Order not found");

    order.status = data.status;
    if (data.paymentStatus) order.paymentStatus = data.paymentStatus;
    if (data.status === "delivered" && order.paymentMethod === "cod") {
      order.paymentStatus = "success";
    }

    await order.save();
    const plain = sanitizeOrder(order.toObject());
    await sendOrderEmail(plain);
    revalidateOrder();
    return ok(plain);
  } catch (error) {
    return fail(error, "Failed to update order status");
  }
}
