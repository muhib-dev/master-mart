import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Banknote, Star, Timer, Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { siteConfig } from "@/core/config";
import {
  CATEGORIES,
  getProductBySlug,
  getProductSlugs,
  getRelatedProducts,
  ProductGallery,
  ProductInfoTabs,
  ProductPurchasePanel,
  RelatedProducts,
} from "@/modules/products";
import { getProductReviews, ReviewSummary } from "@/modules/reviews";
import { DEFAULT_COMMERCE, getCommerceSettings } from "@/modules/settings";
import { resolveSlugParam } from "@/utils/slug";
import { formatTaka } from "@/utils/format-currency";

const loadProduct = cache(async (slug: string) =>
  getProductBySlug(slug).catch(() => null)
);

export async function generateStaticParams() {
  const slugs = await getProductSlugs().catch(() => []);
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await loadProduct(resolveSlugParam(slug));
  if (!product) return {};
  return {
    title: product.nameEn,
    description: product.descriptionEn ?? `${product.nameEn} — ${product.unitEn}`,
    openGraph: {
      title: product.nameEn,
      description: product.descriptionEn ?? undefined,
      images: product.image.startsWith("http") ? [product.image] : undefined,
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await loadProduct(resolveSlugParam(slug));
  if (!product) notFound();

  const [reviews, related, commerce] = await Promise.all([
    getProductReviews(product._id).catch(() => []),
    getRelatedProducts(product.category, product._id).catch(() => []),
    getCommerceSettings().catch(() => DEFAULT_COMMERCE),
  ]);

  const category = CATEGORIES.find((c) => c.id === product.category);
  const hasDiscount = product.discountPrice != null && product.discountPrice > 0;
  const effective = product.discountPrice ?? product.price;
  const savings = hasDiscount ? product.price - effective : 0;
  const discountPercent = hasDiscount
    ? Math.round((savings / product.price) * 100)
    : 0;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.nameEn,
    image: product.image.startsWith("http") ? product.image : undefined,
    description: product.descriptionEn,
    offers: {
      "@type": "Offer",
      priceCurrency: siteConfig.commerce.currency,
      price: effective,
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
    ...(reviews.length > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: reviews.length,
          },
        }
      : {}),
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/">Home</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          {category && (
            <>
              <BreadcrumbItem>
                <BreadcrumbPage>{category.nameEn}</BreadcrumbPage>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
            </>
          )}
          <BreadcrumbItem>
            <BreadcrumbPage>{product.nameEn}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="grid items-start gap-8 lg:grid-cols-2">
        <ProductGallery
          src={product.image}
          alt={product.nameEn}
          discountPercent={discountPercent || undefined}
        />

        <Card>
          <CardContent className="flex flex-col gap-4 pt-6">
            <div className="flex flex-wrap items-center gap-2">
              {category && <Badge variant="secondary">{category.nameEn}</Badge>}
              <Badge variant={product.isVeg ? "success" : "warning"}>
                {product.isVeg ? "VEG" : "NON-VEG"}
              </Badge>
            </div>

            <div>
              <h1 className="text-3xl font-black tracking-tight">{product.nameEn}</h1>
              <p className="mt-1 text-lg font-semibold text-muted-foreground">
                {product.nameBn}
              </p>
            </div>

            <a
              href="#reviews"
              className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              <Star className="size-4 fill-amber-400 text-amber-400" />
              {product.rating.toFixed(1)}
              <span>
                ({reviews.length} review{reviews.length === 1 ? "" : "s"})
              </span>
            </a>

            <div>
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-black text-primary">
                  {formatTaka(effective)}
                </span>
                {hasDiscount && (
                  <span className="text-lg text-muted-foreground line-through">
                    {formatTaka(product.price)}
                  </span>
                )}
              </div>
              {hasDiscount && (
                <p className="mt-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  Save {formatTaka(savings)} ({discountPercent}% off)
                </p>
              )}
              <p className="mt-1 text-sm text-muted-foreground">
                {product.unitEn} / {product.unitBn}
              </p>
            </div>

            {product.stock <= 0 ? (
              <Badge variant="destructive">Out of stock</Badge>
            ) : product.stock <= 5 ? (
              <p className="text-sm font-semibold text-destructive">
                Only {product.stock} left
              </p>
            ) : (
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                In stock
              </p>
            )}

            <ProductPurchasePanel product={product} />

            <ul className="grid gap-2 border-t pt-4 text-sm">
              <li className="flex items-center gap-2 text-muted-foreground">
                <Timer className="size-4 text-primary" />
                Delivery in about {commerce.etaMinutes} minutes
              </li>
              <li className="flex items-center gap-2 text-muted-foreground">
                <Truck className="size-4 text-primary" />
                {commerce.freeDeliveryEnabled
                  ? `Free delivery on orders over ${formatTaka(commerce.freeDeliveryThreshold)}`
                  : `Delivery fee ${formatTaka(commerce.deliveryFee)}`}
              </li>
              <li className="flex items-center gap-2 text-muted-foreground">
                <Banknote className="size-4 text-primary" />
                Cash on delivery
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      <ProductInfoTabs
        reviewCount={reviews.length}
        description={
          <div className="space-y-4 text-sm leading-relaxed">
            {product.descriptionEn ? (
              <p>{product.descriptionEn}</p>
            ) : (
              <p className="text-muted-foreground">No description yet.</p>
            )}
            {product.descriptionBn && (
              <p className="text-muted-foreground">{product.descriptionBn}</p>
            )}
            <dl className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-lg border bg-card p-3">
                <dt className="text-xs font-semibold text-muted-foreground uppercase">
                  Unit
                </dt>
                <dd className="mt-1 font-medium">
                  {product.unitEn} / {product.unitBn}
                </dd>
              </div>
              <div className="rounded-lg border bg-card p-3">
                <dt className="text-xs font-semibold text-muted-foreground uppercase">
                  Category
                </dt>
                <dd className="mt-1 font-medium">{category?.nameEn ?? product.category}</dd>
              </div>
            </dl>
          </div>
        }
        reviews={
          <ReviewSummary
            reviews={reviews}
            productId={product._id}
            average={product.rating}
          />
        }
      />

      <RelatedProducts products={related} />
    </main>
  );
}
