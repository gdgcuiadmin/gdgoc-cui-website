import { cn } from "@/components/admin/utils";

const TONE = {
  blue: "bg-brand-blue",
  red: "bg-brand-red",
  yellow: "bg-brand-yellow",
  green: "bg-brand-green",
} as const;

export type GoogleColorName = keyof typeof TONE;

export default function ColorDot({
  color,
  className,
}: {
  color: GoogleColorName;
  className?: string;
}) {
  return (
    <span
      className={cn("inline-block size-2.5 shrink-0 rounded-full", TONE[color], className)}
      aria-hidden="true"
    />
  );
}
