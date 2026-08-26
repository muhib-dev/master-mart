export type ReviewStatus = "pending" | "approved";

export type Review = {
  _id: string;
  productId: string;
  userName: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  createdAtUtc: string;
  updatedAtUtc: string;
};
