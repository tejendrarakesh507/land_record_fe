import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Clock, ScanSearch, ScrollText, Upload } from "lucide-react";
import { getDashboard } from "@/api/dashboard";
import { Button, Card, EmptyState, Skeleton, StatCard, Table, Td, Tr } from "@/components/ui";
import { usePageTitle } from "@/hooks/usePageTitle";

// Hex counterparts of the palette in lib/format.ts (Recharts needs fills, not classes).
// CSS vars so charts follow the light/dark theme (see index.css tokens).
const ACCENT = "var(--accent)";
const LINE_COLOR = "var(--info)";

const WORKLOAD_HEAD = ["Reviewer", "Reviews"];

export function AnalyticsPage() {
  usePageTitle("Analytics");
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ["dashboard"],
    queryFn: getDashboard,
  });

  if (isLoading) {
    return (
      <div className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 2 }, (_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-64 rounded-xl" />)}
        </div>
      </div>
    );
  }

  if (error != null || data == null) {
    return (
      <EmptyState
        icon={ScanSearch}
        title="Couldn't load analytics"
        hint="Check your connection and try again."
        action={<Button onClick={() => void refetch()}>Retry</Button>}
      />
    );
  }

  const languageData = Object.entries(data.by_language).map(([name, value]) => ({ name, value }));

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label="Avg pipeline time"
          value={data.avg_pipeline_ms == null ? "—" : `${data.avg_pipeline_ms} ms`}
          icon={Clock}
        />
        <StatCard label="Audit events" value={data.audit_events} icon={ScrollText} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="30-day trend">
          {data.totals.documents === 0 ? (
            <EmptyState
              icon={Upload}
              title="No documents yet"
              hint="Upload a document to see the trend."
            />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data.trend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis yAxisId="uploads" allowDecimals={false} width={32} />
                  <YAxis yAxisId="confidence" orientation="right" domain={[0, 100]} width={32} />
                  <Tooltip />
                  <Legend />
                  <Bar
                    yAxisId="uploads"
                    dataKey="uploads"
                    name="Uploads"
                    fill={ACCENT}
                    isAnimationActive={false}
                  />
                  <Line
                    yAxisId="confidence"
                    dataKey="avg_confidence"
                    name="Avg confidence"
                    stroke={LINE_COLOR}
                    dot={false}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Confidence distribution">
          {data.confidence_histogram.length === 0 ? (
            <EmptyState icon={ScanSearch} title="Nothing to chart yet" />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.confidence_histogram}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} width={32} />
                  <Tooltip />
                  <Bar dataKey="count" name="Documents" fill={ACCENT} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Language mix">
          {languageData.length === 0 ? (
            <EmptyState icon={ScanSearch} title="Nothing to chart yet" />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={languageData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={80}
                    isAnimationActive={false}
                  />
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Reviewer workload" bodyClassName="p-0">
          {data.reviewer_workload.length === 0 ? (
            <EmptyState icon={ScanSearch} title="No reviews yet" />
          ) : (
            <Table head={WORKLOAD_HEAD}>
              {data.reviewer_workload.map((w) => (
                <Tr key={w.reviewer}>
                  <Td className="font-medium text-ink">{w.reviewer}</Td>
                  <Td>{w.reviews}</Td>
                </Tr>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </div>
  );
}
