import type { PaginationOptions } from "@/core/types";

export const reviewKeys = {
  all: ["reviews"] as const,
  lists: () => [...reviewKeys.all, "list"] as const,
  list: (p: PaginationOptions & { status?: string }) => [...reviewKeys.lists(), p] as const,
};
