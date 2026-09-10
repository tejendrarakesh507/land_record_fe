import { http } from "./client";

/** Mirrors backend app/schemas/dashboard.py (DashboardOut and friends). */
export interface RecentRecord {
  id: string;
  file_name: string;
  validation_status: string | null;
  average_confidence: number | null;
  created_at: string | null;
}

export interface TrendPoint {
  date: string;
  uploads: number;
  avg_confidence: number | null;
}

export interface HistogramBucket {
  bucket: string;
  count: number;
}

export interface ReviewerWorkload {
  reviewer: string;
  reviews: number;
}

export interface DashboardData {
  totals: Record<string, number>;
  average_confidence: number | null;
  confidence_breakdown: Record<string, number>;
  by_language: Record<string, number>;
  audit_events: number;
  recent_records: RecentRecord[];
  trend: TrendPoint[];
  confidence_histogram: HistogramBucket[];
  reviewer_workload: ReviewerWorkload[];
  duplicates: number;
  avg_pipeline_ms: number | null;
}

export async function getDashboard(): Promise<DashboardData> {
  const { data } = await http.get<DashboardData>("/dashboard");
  return data;
}
