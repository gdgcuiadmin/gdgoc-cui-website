import { Badge } from "@/components/admin/ui/badge";
import { cn } from "@/components/admin/utils";

type Status = "draft" | "pending" | "sending" | "paused" | "sent" | "completed" | "failed";

const TONE: Record<Status, string> = {
  draft: "bg-secondary text-secondary-foreground",
  pending: "bg-secondary text-secondary-foreground",
  sending: "bg-brand-blue/15 text-brand-blue",
  paused: "bg-warning/20 text-foreground",
  sent: "bg-success/15 text-success",
  completed: "bg-success/15 text-success",
  failed: "bg-destructive/15 text-destructive",
};

export default function StatusBadge({ status }: { status: Status }) {
  return <Badge className={cn("border-transparent capitalize", TONE[status])}>{status}</Badge>;
}
