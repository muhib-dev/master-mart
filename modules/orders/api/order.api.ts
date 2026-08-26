import type { PaginatedResult, PaginationOptions } from "@/core/types";
import type { Order } from "../types/order.types";

/** Admin orders table + background polling (Route Handler, not a Server Action). */
export async function fetchOrders(
  params: PaginationOptions & { status?: string }
): Promise<PaginatedResult<Order>> {
  const qs = new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== "")
      .map(([k, v]) => [k, String(v)])
  );
  const res = await fetch(`/api/orders?${qs}`);
  if (!res.ok) throw new Error((await res.text()) || "Failed to load orders");
  return res.json();
}
