import { http } from "./client";
import { uploadRecord, type RecordDetail } from "./records";

/** Mirrors backend app/api/routes/samples.py GET /api/samples. */
export interface SampleFile {
  name: string;
  size_kb: number;
}

export async function listSamples(): Promise<SampleFile[]> {
  const { data } = await http.get<SampleFile[]>("/samples");
  return data;
}

/** Download the sample as a blob (keeps the Authorization header) and upload it. */
export async function uploadSample(name: string): Promise<RecordDetail> {
  const { data } = await http.get<Blob>(`/samples/${encodeURIComponent(name)}`, {
    responseType: "blob",
  });
  return uploadRecord(new File([data], name));
}
