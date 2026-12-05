import Link from "next/link";

import { Button } from "@/components/admin/ui/button";

export default function AdminNotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="max-w-sm text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Not found</h1>
        <p className="mt-2 text-muted-foreground">
          That item doesn&rsquo;t exist, or someone deleted it.
        </p>
        <Button asChild className="mt-6">
          <Link href="/admin">Back to the dashboard</Link>
        </Button>
      </div>
    </main>
  );
}
