import * as z from "zod";

export const chatSupportSchema = z.object({
  activePlatform: z.enum(["facebook", "whatsapp", "both", "none"]),
  facebookUrl: z.string().max(300),
  whatsappNumber: z.string().max(20),
  whatsappMessage: z.string().max(300),
});

export const commerceSchema = z
  .object({
    deliveryFee: z.number().int().min(0).max(10_000),
    freeDeliveryEnabled: z.boolean(),
    freeDeliveryThreshold: z.number().int().min(0).max(1_000_000),
    etaMinutes: z.number().int().min(1).max(1440),
  })
  .refine((data) => !data.freeDeliveryEnabled || data.freeDeliveryThreshold >= 1, {
    message: "Set a free-delivery threshold of at least ৳1, or turn free delivery off",
    path: ["freeDeliveryThreshold"],
  });

export type CommerceFormValues = z.infer<typeof commerceSchema>;
