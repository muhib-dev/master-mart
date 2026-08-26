"use client";

import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  approveReview,
  deleteReview,
  fetchReviews,
  reviewKeys,
  type ReviewStatus,
} from "@/modules/reviews";

export function ReviewsTable() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("pending");

  const params = {
    page,
    limit: 10,
    status: statusFilter,
  };

  const { data, isPending } = useQuery({
    queryKey: reviewKeys.list(params),
    queryFn: () => fetchReviews(params),
    placeholderData: keepPreviousData,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: reviewKeys.all });

  const { mutate: approve, isPending: isApproving } = useMutation({
    mutationFn: approveReview,
    onSuccess: (result) => {
      if (!result.success) return toast.error(result.error);
      invalidate();
      toast.success("Review approved");
    },
    onError: () => toast.error("Something went wrong"),
  });

  const { mutate: remove, isPending: isDeleting } = useMutation({
    mutationFn: deleteReview,
    onSuccess: (result) => {
      if (!result.success) return toast.error(result.error);
      invalidate();
      toast.success("Review deleted");
    },
    onError: () => toast.error("Something went wrong"),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Select
          value={statusFilter}
          onValueChange={(v) => {
            setStatusFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="all">All</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isPending ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : (
        <>
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Comment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.docs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                      No reviews in this queue.
                    </TableCell>
                  </TableRow>
                )}
                {data?.docs.map((review) => {
                  const status = (review.status ?? "approved") as ReviewStatus;
                  return (
                    <TableRow key={review._id}>
                      <TableCell>
                        <span className="text-xs font-bold">{review.userName}</span>
                        <span className="block text-[10px] text-muted-foreground">
                          {new Date(review.createdAtUtc).toLocaleString()}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold">
                          <Star className="size-3.5 fill-amber-400 text-amber-400" />
                          {review.rating}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-sm text-xs text-muted-foreground">
                        {review.comment}
                      </TableCell>
                      <TableCell>
                        <Badge variant={status === "approved" ? "success" : "warning"}>
                          {status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {status !== "approved" && (
                            <Button
                              size="sm"
                              disabled={isApproving}
                              onClick={() => approve(review._id)}
                            >
                              {isApproving ? <Loader2 className="animate-spin" /> : <Check />}
                              Approve
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-destructive hover:text-destructive"
                            disabled={isDeleting}
                            onClick={() => remove(review._id)}
                            aria-label="Delete review"
                          >
                            {isDeleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                Page {data.page} of {data.totalPages} ({data.totalDocs} reviews)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.hasPrevPage}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
