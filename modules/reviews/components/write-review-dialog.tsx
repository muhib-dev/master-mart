"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useLanguage } from "@/hooks/use-language";
import { AddReviewForm } from "./add-review-form";

export function WriteReviewDialog({
  productId,
  trigger,
}: {
  productId: string;
  trigger?: React.ReactNode;
}) {
  const { lang, dict } = useLanguage();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? <Button size="sm">{dict.addReview}</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{dict.addReview}</DialogTitle>
          <DialogDescription>
            {lang === "en"
              ? "Reviews are checked by the shop before they appear on the product page."
              : "রিভিউ প্রকাশের আগে দোকান যাচাই করে নেয়।"}
          </DialogDescription>
        </DialogHeader>
        <AddReviewForm productId={productId} onSuccess={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
