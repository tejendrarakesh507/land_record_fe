import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ClipboardCheck } from "lucide-react";
import { listRecords, reviewRecord, type RecordListItem } from "@/api/records";
import { Badge, Button, Card, EmptyState, Skeleton, Table, Td, Tr } from "@/components/ui";
import { ConfidenceBar } from "@/components/records/ConfidenceBar";
import { usePageTitle } from "@/hooks/usePageTitle";

const HEAD = ["File", "Owner / Village", "Confidence", ""];

/** Worst confidence first — the reviewer's job is the noisiest records. */
function worstFirst(a: RecordListItem, b: RecordListItem): number {
  return (a.average_confidence ?? 0) - (b.average_confidence ?? 0);
}

export function ReviewQueuePage() {
  const qc = useQueryClient();
  // Optimistically dropped while the approve request is in flight.
  const [pending, setPending] = useState<Set<string>>(new Set());
  usePageTitle("Review queue");

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["records", { status: "needs_review", limit: 50 }],
    queryFn: () => listRecords({ status: "needs_review", limit: 50 }),
    refetchInterval: 10_000,
  });

  const approve = useMutation({
    mutationFn: (id: string) => reviewRecord(id, { decision: "approve" }),
    onMutate: (id) => setPending((s) => new Set(s).add(id)),
    onSuccess: (_d, id) => {
      toast.success("Record approved");
      void qc.invalidateQueries({ queryKey: ["records"] });
      setPending((s) => {
        const next = new Set(s);
        next.delete(id);
        return next;
      });
    },
    onError: (err, id) => {
      setPending((s) => {
        const next = new Set(s);
        next.delete(id);
        return next;
      });
      toast.error(err instanceof Error ? err.message : "Approve failed. Please try again.");
    },
  });

  const items = (data?.items ?? []).filter((r) => !pending.has(r.id)).sort(worstFirst);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-lg font-semibold text-ink">Review queue</h1>
        <Badge tone={items.length === 0 ? "emerald" : "amber"}>{items.length} pending</Badge>
        <p className="ml-auto text-sm text-ink-2">Refreshes every 10 seconds</p>
      </div>

      {isLoading ? (
        <Card bodyClassName="p-0">
          <div className="grid gap-3 p-5">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-10 rounded-lg" />
            ))}
          </div>
        </Card>
      ) : data == null ? (
        /* Gate on data only: a failed background poll keeps the loaded rows
           on screen instead of blanking a queue the reviewer is working. */
        <Card>
          <EmptyState
            icon={ClipboardCheck}
            title="Couldn't load the queue"
            hint="Check your connection and try again."
            action={<Button onClick={() => void refetch()}>Retry</Button>}
          />
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState icon={ClipboardCheck} title="Queue is clear" hint="Nothing needs review right now." />
        </Card>
      ) : (
        <Card bodyClassName="p-0">
          <Table head={HEAD}>
            {items.map((r) => (
              <Tr key={r.id}>
                <Td className="max-w-56">
                  <span className="font-medium text-ink">{r.file_name}</span>
                  <Link
                    to={`/records/${r.id}`}
                    className="ml-2 text-accent hover:underline"
                  >
                    Review
                  </Link>
                </Td>
                <Td className="max-w-48 truncate">
                  {r.owner_name ?? "—"} · {r.village ?? "—"}
                </Td>
                <Td>
                  <ConfidenceBar value={r.average_confidence ?? null} className="w-36" />
                </Td>
                <Td>
                  <Button size="sm" variant="secondary" onClick={() => approve.mutate(r.id)}>
                    Approve
                  </Button>
                </Td>
              </Tr>
            ))}
          </Table>
        </Card>
      )}
    </div>
  );
}
