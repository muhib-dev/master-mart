"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { formatTaka } from "@/utils/format-currency";
import { updateCommerceSettings } from "../actions/setting.actions";
import { commerceSchema, type CommerceFormValues } from "../schemas/setting.schema";
import type { CommerceSettings } from "../types/setting.types";

export function CommerceSettingsForm({ initial }: { initial: CommerceSettings }) {
  const form = useForm<CommerceFormValues>({
    resolver: zodResolver(commerceSchema),
    defaultValues: initial,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: updateCommerceSettings,
    onSuccess: (result) => {
      if (!result.success) return toast.error(result.error);
      toast.success("Delivery and pricing saved");
    },
    onError: () => toast.error("Something went wrong"),
  });

  const deliveryFee = Number(form.watch("deliveryFee") ?? 0);
  const freeEnabled = form.watch("freeDeliveryEnabled");
  const threshold = Number(form.watch("freeDeliveryThreshold") ?? 0);

  return (
    <form id="commerce-settings-form" onSubmit={form.handleSubmit((v) => mutate(v))}>
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="deliveryFee"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="commerce-fee">Delivery fee (৳)</FieldLabel>
                <Input
                  id="commerce-fee"
                  type="number"
                  min={0}
                  name={field.name}
                  value={field.value}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  onChange={(e) => field.onChange(e.target.valueAsNumber)}
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="etaMinutes"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="commerce-eta">Delivery ETA (minutes)</FieldLabel>
                <Input
                  id="commerce-eta"
                  type="number"
                  min={1}
                  name={field.name}
                  value={field.value}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  onChange={(e) => field.onChange(e.target.valueAsNumber)}
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        </div>

        <Controller
          name="freeDeliveryEnabled"
          control={form.control}
          render={({ field }) => (
            <Field className="flex-row items-center gap-2">
              <Switch
                id="commerce-free-enabled"
                checked={field.value}
                onCheckedChange={field.onChange}
                name={field.name}
              />
              <FieldLabel htmlFor="commerce-free-enabled">Offer free delivery over a threshold</FieldLabel>
            </Field>
          )}
        />

        <Controller
          name="freeDeliveryThreshold"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="commerce-threshold">Free delivery threshold (৳)</FieldLabel>
              <Input
                id="commerce-threshold"
                type="number"
                min={0}
                name={field.name}
                value={field.value}
                onBlur={field.onBlur}
                ref={field.ref}
                disabled={!freeEnabled}
                onChange={(e) => field.onChange(e.target.valueAsNumber)}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <FieldDescription>
          {freeEnabled
            ? `Orders over ${formatTaka(threshold)} ship free, otherwise ${formatTaka(deliveryFee)}.`
            : `Every order is charged ${formatTaka(deliveryFee)} for delivery.`}
        </FieldDescription>

        <Button type="submit" disabled={isPending} className="w-fit">
          {isPending && <Loader2 className="animate-spin" />}
          Save delivery settings
        </Button>
      </FieldGroup>
    </form>
  );
}
