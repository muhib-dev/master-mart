import * as z from "zod"; // Zod 4: plain "zod", NOT "zod/v4"
import { SLUG_PATTERN } from "@/utils/slug";
import { CATEGORY_IDS } from "../constants/categories";

const MAX_IMAGE_CHARS = 8 * 1024 * 1024;

function isProductionImage(value: string): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  return value.startsWith("https://") && value.length <= 2048 && !value.startsWith("data:");
}

/** Server/DB contract — used by Server Actions. Rating is computed from reviews, not client input. */
export const createProductSchema = z.object({
  slug: z.string().regex(SLUG_PATTERN, "Invalid slug"),
  nameEn: z.string().min(2, "English name must be at least 2 characters").max(200),
  nameBn: z.string().min(1, "Bengali name is required").max(200),
  category: z.string().refine((c) => CATEGORY_IDS.includes(c), "Unknown category"),
  price: z.number().positive("Price must be positive"),
  discountPrice: z.number().positive().nullable().optional(),
  unitEn: z.string().min(1).max(50),
  unitBn: z.string().min(1).max(50),
  image: z
    .string()
    .min(1, "Image is required")
    .max(MAX_IMAGE_CHARS, "Image is too large")
    .refine(isProductionImage, "Hosted HTTPS image URL required in production"),
  stock: z.number().int().min(0),
  isVeg: z.boolean().default(false),
  descriptionEn: z.string().max(2000).optional(),
  descriptionBn: z.string().max(2000).optional(),
});

export const updateProductSchema = createProductSchema.partial();
