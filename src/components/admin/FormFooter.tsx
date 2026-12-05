import Link from "next/link";

import { Button } from "@/components/admin/ui/button";

// Sticky save bar at the bottom of long forms.
export default function FormFooter({
  cancelHref,
  submitting,
  submitLabel = "Save",
}: {
  cancelHref: string;
  submitting: boolean;
  submitLabel?: string;
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-4 flex justify-end gap-2 border-t bg-background/90 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
      <Button asChild variant="ghost">
        <Link href={cancelHref}>Cancel</Link>
      </Button>
      <Button type="submit" disabled={submitting}>
        {submitting ? "Saving…" : submitLabel}
      </Button>
    </div>
  );
}
