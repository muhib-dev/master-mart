"use client";

import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Loader2 } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SmartImage } from "@/components/shared/smart-image";
import { cn } from "@/lib/utils";
import { createProduct, updateProduct } from "../actions/product.actions";
import { productKeys } from "../api/product.keys";
import { CATEGORIES } from "../constants/categories";
import {
  productFormSchema,
  type ProductFormValues,
} from "../schemas/product-form.schema";
import type { Product } from "../types/product.types";

type ProductFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present when editing; absent when creating. */
  product?: Product | null;
};

const EMPTY: ProductFormValues = {
  nameEn: "",
  nameBn: "",
  category: "vegetables-fruits",
  price: 100,
  discountPrice: "",
  unitEn: "1 kg",
  unitBn: "১ কেজি",
  image: "",
  stock: 10,
  isVeg: true,
  descriptionEn: "",
  descriptionBn: "",
};

const STEP1_FIELDS = [
  "nameEn",
  "nameBn",
  "category",
  "price",
  "discountPrice",
  "unitEn",
  "unitBn",
  "stock",
  "isVeg",
  "descriptionEn",
  "descriptionBn",
] as const satisfies readonly (keyof ProductFormValues)[];

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp", "image/avif"]);

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function uploadProductImageFile(file: File): Promise<string> {
  const image = await fileToDataUrl(file);
  const res = await fetch("/api/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image }),
  });
  const payload = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
  if (!res.ok || !payload?.url) {
    throw new Error(payload?.error || "Image upload failed");
  }
  return payload.url;
}

function valuesFrom(product?: Product | null): ProductFormValues {
  if (!product) return EMPTY;
  return {
    nameEn: product.nameEn,
    nameBn: product.nameBn,
    category: product.category,
    price: product.price,
    discountPrice: product.discountPrice ?? "",
    unitEn: product.unitEn,
    unitBn: product.unitBn,
    image: product.image,
    stock: product.stock,
    isVeg: product.isVeg,
    descriptionEn: product.descriptionEn ?? "",
    descriptionBn: product.descriptionBn ?? "",
  };
}

export function ProductFormDialog({ open, onOpenChange, product }: ProductFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <ProductFormBody
          key={product?._id ?? "new"}
          product={product}
          onOpenChange={onOpenChange}
        />
      ) : null}
    </Dialog>
  );
}

function ProductFormBody({
  product,
  onOpenChange,
}: {
  product?: Product | null;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: valuesFrom(product),
  });
  const imageValue = useWatch({ control: form.control, name: "image" });

  const replacePreview = (next: string | null) => {
    if (previewUrlRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    previewUrlRef.current = next;
    setPreviewUrl(next);
  };

  useEffect(() => {
    return () => {
      if (previewUrlRef.current?.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const { mutate, isPending } = useMutation({
    mutationFn: async ({
      values,
      file,
    }: {
      values: ProductFormValues;
      file: File | null;
    }) => {
      const image = file ? await uploadProductImageFile(file) : values.image;
      const payload = {
        ...values,
        image,
        discountPrice:
          values.discountPrice === "" || values.discountPrice == null
            ? null
            : Number(values.discountPrice),
      };
      return product ? updateProduct(product._id, payload) : createProduct(payload);
    },
    onSuccess: (result) => {
      if (!result.success) return toast.error(result.error);
      queryClient.invalidateQueries({ queryKey: productKeys.all });
      toast.success(product ? "Product updated" : "Product created");
      onOpenChange(false);
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Something went wrong"),
  });

  const goNext = async () => {
    const valid = await form.trigger([...STEP1_FIELDS]);
    if (valid) setStep(2);
  };

  const onSave = (values: ProductFormValues) => {
    if (!pendingFile && !values.image) {
      form.setError("image", { message: "Add a product image" });
      return;
    }
    mutate({ values, file: pendingFile });
  };

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    const mime = file.type === "image/jpg" ? "image/jpeg" : file.type;
    if (!ALLOWED_MIME.has(mime) && !ALLOWED_MIME.has(file.type)) {
      toast.error("Unsupported image type. Use PNG, JPEG, WebP or AVIF.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image is too large (max ~8 MB)");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setPendingFile(file);
    replacePreview(URL.createObjectURL(file));
    form.clearErrors("image");
  };

  const displaySrc = previewUrl ?? (imageValue || null);

  return (
    <DialogContent size="xl">
        <DialogHeader>
          <DialogTitle>{product ? "Edit product" : "Add a new product"}</DialogTitle>
          <DialogDescription>
            {product
              ? "Update the catalog entry. Changes go live on the storefront instantly."
              : "New products appear on the storefront as soon as you save."}
          </DialogDescription>
          <ol className="flex items-center gap-2 pt-1 text-xs">
            <li
              aria-current={step === 1 ? "step" : undefined}
              className={cn(
                "rounded-full px-2.5 py-0.5 font-medium",
                step === 1
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              )}
            >
              1 Details
            </li>
            <li className="text-muted-foreground" aria-hidden>
              /
            </li>
            <li
              aria-current={step === 2 ? "step" : undefined}
              className={cn(
                "rounded-full px-2.5 py-0.5 font-medium",
                step === 2
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              )}
            >
              2 Image
            </li>
          </ol>
        </DialogHeader>

        <form
          id="product-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (step !== 2) {
              void goNext();
              return;
            }
            void form.handleSubmit(onSave)();
          }}
          className="space-y-5"
        >
          {step === 1 ? (
            <FieldGroup className="gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  name="nameEn"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="product-form-name-en">Name (English)</FieldLabel>
                      <Input
                        {...field}
                        id="product-form-name-en"
                        size="lg"
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
                <Controller
                  name="nameBn"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="product-form-name-bn">Name (বাংলা)</FieldLabel>
                      <Input
                        {...field}
                        id="product-form-name-bn"
                        size="lg"
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              </div>
              <Controller
                name="category"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid} className="w-full">
                    <FieldLabel htmlFor="product-form-category">Category</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange} name={field.name}>
                      <SelectTrigger
                        id="product-form-category"
                        className="h-11 w-full min-w-full text-base"
                      >
                        <SelectValue placeholder="Pick a category" />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.nameEn}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  name="unitEn"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="product-form-unit-en">Unit (EN)</FieldLabel>
                      <Input
                        {...field}
                        id="product-form-unit-en"
                        size="lg"
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
                <Controller
                  name="unitBn"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="product-form-unit-bn">Unit (BN)</FieldLabel>
                      <Input
                        {...field}
                        id="product-form-unit-bn"
                        size="lg"
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <Controller
                  name="price"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="product-form-price">Price (৳)</FieldLabel>
                      <Input
                        {...field}
                        id="product-form-price"
                        size="lg"
                        type="number"
                        min={0}
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
                <Controller
                  name="discountPrice"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="product-form-discount">Discount price</FieldLabel>
                      <Input
                        {...field}
                        value={field.value ?? ""}
                        id="product-form-discount"
                        size="lg"
                        type="number"
                        min={0}
                        placeholder="Optional"
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
                <Controller
                  name="stock"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="product-form-stock">Stock</FieldLabel>
                      <Input
                        {...field}
                        id="product-form-stock"
                        size="lg"
                        type="number"
                        min={0}
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              </div>
              <Controller
                name="isVeg"
                control={form.control}
                render={({ field }) => (
                  <Field className="flex-row items-center gap-2">
                    <Checkbox
                      id="product-form-isveg"
                      checked={field.value}
                      onCheckedChange={(v) => field.onChange(v === true)}
                      name={field.name}
                    />
                    <FieldLabel htmlFor="product-form-isveg">Vegetarian item</FieldLabel>
                  </Field>
                )}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  name="descriptionEn"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="product-form-desc-en">Description (EN)</FieldLabel>
                      <Textarea
                        {...field}
                        id="product-form-desc-en"
                        rows={3}
                        className="min-h-24 text-base md:text-base"
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
                <Controller
                  name="descriptionBn"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="product-form-desc-bn">Description (BN)</FieldLabel>
                      <Textarea
                        {...field}
                        id="product-form-desc-bn"
                        rows={3}
                        className="min-h-24 text-base md:text-base"
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              </div>
            </FieldGroup>
          ) : (
            <FieldGroup className="gap-4">
              <Controller
                name="image"
                control={form.control}
                render={({ fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="product-form-image-file">Product image</FieldLabel>
                    <div className="flex flex-col gap-4">
                      <div className="relative mx-auto aspect-square w-full max-w-72 overflow-hidden rounded-lg border bg-muted">
                        {displaySrc ? (
                          displaySrc.startsWith("blob:") ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={displaySrc}
                              alt="Product preview"
                              className="size-full object-cover"
                            />
                          ) : (
                            <SmartImage
                              src={displaySrc}
                              alt="Product preview"
                              className="object-cover"
                              sizes="192px"
                            />
                          )
                        ) : (
                          <span className="flex h-full items-center justify-center text-muted-foreground">
                            <ImagePlus className="size-8" />
                          </span>
                        )}
                      </div>
                      <input
                        ref={fileInputRef}
                        id="product-form-image-file"
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif"
                        className="hidden"
                        onChange={(e) => handleFileChange(e.target.files?.[0])}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        {displaySrc ? "Replace image" : "Choose image"}
                      </Button>
                    </div>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            </FieldGroup>
          )}

          <DialogFooter>
            {step === 1 ? (
              <>
                <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="button" size="lg" onClick={() => void goNext()}>
                  Next
                </Button>
              </>
            ) : (
              <>
                <Button type="button" variant="outline" size="lg" onClick={() => setStep(1)} disabled={isPending}>
                  Back
                </Button>
                <Button
                  type="button"
                  size="lg"
                  disabled={isPending}
                  onClick={() => void form.handleSubmit(onSave)()}
                >
                  {isPending && <Loader2 className="animate-spin" />}
                  {isPending ? "Saving…" : product ? "Save changes" : "Create product"}
                </Button>
              </>
            )}
          </DialogFooter>
        </form>
    </DialogContent>
  );
}
