export type OrderStatus = "placed" | "preparing" | "on_the_way" | "delivered";
export type PaymentStatus = "pending" | "success" | "failed";
export type PaymentMethod = "cod";

export type OrderItem = {
  productId: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  unitEn: string;
  unitBn: string;
  image: string;
  /** Effective unit price at purchase time (discount applied). */
  price: number;
  quantity: number;
};

export type Order = {
  _id: string;
  /** Public order code (e.g. MM-482910) shown on the confirmation dialog. */
  orderCode: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  etaMinutes: number;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerEmail?: string;
  createdAtUtc: string;
  updatedAtUtc: string;
};
