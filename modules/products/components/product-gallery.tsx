"use client";

import { Badge } from "@/components/ui/badge";
import { SmartImage } from "@/components/shared/smart-image";
import { useLanguage } from "@/hooks/use-language";

export function ProductGallery({
  src,
  alt,
  discountPercent,
}: {
  src: string;
  alt: string;
  discountPercent?: number;
}) {
  const { dict } = useLanguage();

  return (
    <div className="relative aspect-square overflow-hidden rounded-2xl border bg-muted lg:sticky lg:top-24">
      {discountPercent != null && discountPercent > 0 && (
        <Badge
          variant="outline"
          className="absolute top-3 left-3 z-10 border-primary bg-background text-primary shadow-sm"
        >
          {discountPercent}% {dict.off}
        </Badge>
      )}
      <SmartImage
        src={src}
        alt={alt}
        priority
        className="object-cover transition-transform duration-500 hover:scale-105"
        sizes="(max-width: 1024px) 100vw, 50vw"
      />
    </div>
  );
}
