import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Copy, FileStack, ScanSearch, Upload, Users } from "lucide-react";
import { getDashboard } from "@/api/dashboard";
import {
  Button,
  Card,
  EmptyState,
  Skeleton,
  StatCard,
  StatusBadge,
  Table,
  Td,
  Tr,
} from "@/components/ui";
import { UploadDrawer } from "@/components/records/UploadDrawer";
import { usePageTitle } from "@/hooks/usePageTitle";
import { confidenceGrade, formatDateTime, formatPercent, humanize } from "@/lib";

// CSS vars so the donut follows the light/dark theme (see index.css tokens).
const STATUS_COLORS: Record<string, string> = {
  validated: "var(--ok)",
  needs_review: "var(--warn)",
  human_verified: "var(--info)",
  failed_ocr: "var(--bad)",
  processing: "var(--ink-3)",
  duplicate: "var(--accent)",
};

const RECENT_HEAD = ["File", "Status", "Confidence", "Uploaded"];

export function DashboardPage() {
  const [uploadOpen, setUploadOpen] = useState(false);
  usePageTitle("Dashboard");
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ["dashboard"],
    queryFn: getDashboard,
    refetchInterval: 15_000,
  });

  if (isLoading) {
    return (
      <div className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error != null || data == null) {
    return (
      <EmptyState
        icon={ScanSearch}
        title="Couldn't load the dashboard"
        hint="Check your connection and try again."
        action={<Button onClick={() => void refetch()}>Retry</Button>}
      />
    );
  }

  const statusData = Object.entries(data.totals)
    .filter(([key]) => key !== "documents")
    .map(([key, value]) => ({
      name: humanize(key),
      value,
      fill: STATUS_COLORS[key] ?? "#94a3b8",
    }));
  const grade = confidenceGrade(data.average_confidence);

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-end">
        <Button onClick={() => setUploadOpen(true)}>
          <Upload className="size-4" aria-hidden="true" />
          Upload
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Documents" value={data.totals.documents} icon={FileStack} />
        <StatCard
          label="Avg confidence"
          value={formatPercent(data.average_confidence)}
          icon={ScanSearch}
          hint={grade.label}
        />
        <StatCard label="Review queue" value={data.totals.needs_review ?? 0} icon={Users} />
        <StatCard label="Duplicates" value={data.duplicates} icon={Copy} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Documents by status">
          {statusData.length === 0 ? (
            <EmptyState icon={ScanSearch} title="Nothing to chart yet" />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={70}
                    isAnimationActive={false}
                  />
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Recent uploads" bodyClassName="p-0">
          {data.recent_records.length === 0 ? (
            <EmptyState
              icon={Upload}
              title="No uploads yet"
              hint="Upload a document to see it here."
            />
          ) : (
            <Table head={RECENT_HEAD}>
              {data.recent_records.map((record) => (
                <Tr key={record.id}>
                  <Td className="max-w-48 truncate font-medium text-ink">
                    {record.file_name}
                  </Td>
                  <Td>
                    {record.validation_status != null ? (
                      <StatusBadge status={record.validation_status} />
                    ) : (
                      "—"
                    )}
                  </Td>
                  <Td>{formatPercent(record.average_confidence)}</Td>
                  <Td>{formatDateTime(record.created_at)}</Td>
                </Tr>
              ))}
            </Table>
          )}
        </Card>
      </div>

      <UploadDrawer open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </div>
  );
}
