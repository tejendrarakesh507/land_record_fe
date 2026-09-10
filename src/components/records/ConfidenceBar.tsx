import { Progress } from "@/components/ui";
import { confidenceGrade } from "@/lib";

/** Confidence Progress bar with its spec grade label (Excellent / Good / Fair / …). */
export function ConfidenceBar({ value, className }: { value: number | null; className?: string }) {
  const grade = confidenceGrade(value);
  return (
    <div className={className}>
      <Progress value={value ?? 0} label={grade.label} />
    </div>
  );
}
