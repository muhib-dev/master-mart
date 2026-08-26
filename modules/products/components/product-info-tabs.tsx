"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLanguage } from "@/hooks/use-language";

export function ProductInfoTabs({
  description,
  reviews,
  reviewCount,
}: {
  description: ReactNode;
  reviews: ReactNode;
  reviewCount: number;
}) {
  const { lang } = useLanguage();
  const [tab, setTab] = useState("description");

  useEffect(() => {
    const apply = () => {
      if (window.location.hash === "#reviews") setTab("reviews");
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);

  const handleChange = (next: string) => {
    setTab(next);
    const url = next === "reviews" ? "#reviews" : window.location.pathname;
    window.history.replaceState(null, "", url);
  };

  return (
    <Tabs value={tab} onValueChange={handleChange} className="mt-12">
      <TabsList>
        <TabsTrigger value="description">
          {lang === "en" ? "Description" : "বিবরণ"}
        </TabsTrigger>
        <TabsTrigger value="reviews">
          {lang === "en" ? "Reviews" : "রিভিউ"} ({reviewCount})
        </TabsTrigger>
      </TabsList>
      <TabsContent value="description" className="mt-6">
        {description}
      </TabsContent>
      <TabsContent value="reviews" className="mt-6" id="reviews">
        {reviews}
      </TabsContent>
    </Tabs>
  );
}
