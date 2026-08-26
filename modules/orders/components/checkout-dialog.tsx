"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Banknote, CheckCircle2, Loader2, Phone } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useLanguage } from "@/hooks/use-language";
import { formatTaka } from "@/utils/format-currency";
import { placeOrder } from "../actions/order.actions";
import {
  checkoutFormSchema,
  type CheckoutFormValues,
} from "../schemas/order-form.schema";
import type { Order } from "../types/order.types";
import { useCart } from "../hooks/use-cart";

type Step = "details" | "success";

type CheckoutDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CheckoutDialog({ open, onOpenChange }: CheckoutDialogProps) {
  const { lang, dict } = useLanguage();
  const { items, total, clearCart, setOpen: setCartOpen } = useCart();

  const [step, setStep] = useState<Step>("details");
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      customerAddress: "",
      customerEmail: "",
    },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: (values: CheckoutFormValues) =>
      placeOrder({
        items: items.map((i) => ({ productId: i.product._id, quantity: i.quantity })),
        paymentMethod: "cod",
        ...values,
      }),
    onSuccess: (result) => {
      if (!result.success) return toast.error(result.error);
      setPlacedOrder(result.data);
      clearCart();
      setCartOpen(false);
      setStep("success");
      toast.success(dict.paymentSuccess);
    },
    onError: () => toast.error("Something went wrong"),
  });

  const handleDetailsSubmit = form.handleSubmit((values) => {
    mutate(values);
  });

  const resetAndClose = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (!nextOpen) {
      setStep("details");
      setPlacedOrder(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={resetAndClose}>
      <DialogContent className="sm:max-w-lg">
        {step === "details" && (
          <>
            <DialogHeader>
              <DialogTitle>{dict.placeOrder}</DialogTitle>
              <DialogDescription>
                {lang === "en"
                  ? `Grand total ${formatTaka(total, lang)}. Pay cash when your order arrives.`
                  : `সর্বমোট ${formatTaka(total, lang)}। ডেলিভারিতে ক্যাশে পরিশোধ করুন।`}
              </DialogDescription>
            </DialogHeader>

            <div className="flex items-center gap-2 rounded-lg border bg-muted/40 p-3 text-sm font-semibold">
              <Banknote className="size-4 text-primary" />
              {dict.cashOnDelivery}
            </div>

            <form id="checkout-form" onSubmit={handleDetailsSubmit}>
              <FieldGroup className="gap-4">
                <Controller
                  name="customerName"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="checkout-name">{dict.yourName}</FieldLabel>
                      <Input {...field} id="checkout-name" aria-invalid={fieldState.invalid} />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Controller
                    name="customerPhone"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="checkout-phone">
                          {lang === "en" ? "Mobile number" : "মোবাইল নম্বর"}
                        </FieldLabel>
                        <Input
                          {...field}
                          id="checkout-phone"
                          inputMode="numeric"
                          placeholder="01XXXXXXXXX"
                          aria-invalid={fieldState.invalid}
                        />
                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                      </Field>
                    )}
                  />
                  <Controller
                    name="customerEmail"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="checkout-email">
                          {lang === "en" ? "Email (invoice)" : "ইমেইল (ইনভয়েস)"}
                        </FieldLabel>
                        <Input
                          {...field}
                          id="checkout-email"
                          type="email"
                          placeholder={lang === "en" ? "Optional" : "ঐচ্ছিক"}
                          aria-invalid={fieldState.invalid}
                        />
                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                      </Field>
                    )}
                  />
                </div>
                <Controller
                  name="customerAddress"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="checkout-address">
                        {lang === "en" ? "Delivery address" : "ডেলিভারি ঠিকানা"}
                      </FieldLabel>
                      <Textarea
                        {...field}
                        id="checkout-address"
                        rows={2}
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
                <Button type="submit" size="lg" disabled={isPending || items.length === 0}>
                  {isPending && <Loader2 className="animate-spin" />}
                  {dict.placeOrder} {formatTaka(total, lang)}
                </Button>
              </FieldGroup>
            </form>
          </>
        )}

        {step === "success" && placedOrder && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CheckCircle2 className="size-6 text-primary" />
                {dict.paymentSuccess}
              </DialogTitle>
              <DialogDescription>
                {lang === "en"
                  ? "Save this order ID. We will call you shortly to confirm."
                  : "এই অর্ডার আইডিটি রাখুন। আমরা শীঘ্রই নিশ্চিত করতে কল করব।"}
              </DialogDescription>
            </DialogHeader>
            <div className="rounded-xl border bg-muted/40 p-4 text-center">
              <span className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
                Order ID
              </span>
              <p className="mt-1 font-mono text-2xl font-black">{placedOrder.orderCode}</p>
              <p className="mt-2 text-sm font-bold text-primary">
                {formatTaka(placedOrder.total, lang)}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Banknote className="size-3.5" />
                {dict.cashOnDelivery}
              </p>
            </div>
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
              <Phone className="mt-0.5 size-4 shrink-0" />
              {lang === "en"
                ? "Expect a confirmation call from the shop before packing starts."
                : "প্যাকিং শুরুর আগে দোকান থেকে একটি নিশ্চিতকরণ কল আসবে।"}
            </p>
            <Button variant="outline" onClick={() => resetAndClose(false)}>
              {dict.close}
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
