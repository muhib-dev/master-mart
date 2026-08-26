"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-center">
      <h2 className="text-lg font-black">Something went wrong</h2>
      <p className="max-w-md text-sm text-muted-foreground">
        The admin page failed to load. Try again, or sign out and back in if the session expired.
      </p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
