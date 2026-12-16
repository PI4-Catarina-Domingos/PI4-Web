import { AdminApiError, adminRequest } from "../adminUsers";
import { getOrder, type ApiOrderSummary } from "../ordersApi";

export type ClinicRecord = {
  id: string;
  name: string;
  nif: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  active: boolean;
  createdAt: string | null;
};

export type CreateClinicPayload = {
  name: string;
  nif: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  active?: boolean;
};

export type UpdateClinicPayload = {
  name?: string;
  nif?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  active?: boolean;
};

export type ClinicReportSummaryRow = {
  clinicId: string;
  clinicName: string;
  nif: string | null;
  active: boolean;
  totalOrders: number;
  totalWorks: number;
  distinctDoctors: number;
  distinctPatients: number;
  associatedUsers: number;
  firstOrderAt: string | null;
  lastOrderAt: string | null;
};

export type ClinicWorkTypeReportRow = {
  clinicId: string;
  clinicName: string;
  workType: string;
  totalWorks: number;
};

export type ClinicMonthlyReportRow = {
  clinicId: string;
  clinicName: string;
  month: string;
  totalOrders: number;
  totalWorks: number;
};

export type ClinicReportsPayload = {
  filters: {
    from: string | null;
    to: string | null;
    clinicId: string | null;
  };
  summary: ClinicReportSummaryRow[];
  byWorkType: ClinicWorkTypeReportRow[];
  monthly: ClinicMonthlyReportRow[];
};

type ClinicListResponse = { data: ClinicRecord[] };
type ClinicItemResponse = { data: ClinicRecord };
type ClinicReportsResponse = { data: ClinicReportsPayload };

export async function listClinics(): Promise<ClinicRecord[]> {
  const response = await adminRequest<ClinicListResponse>("/api/v1/clinics");
  return response.data;
}

export async function getClinic(id: string): Promise<ClinicRecord> {
  const response = await adminRequest<ClinicItemResponse>(
    `/api/v1/clinics/${encodeURIComponent(id)}`,
  );
  return response.data;
}

export async function createClinic(payload: CreateClinicPayload): Promise<ClinicRecord> {
  const response = await adminRequest<ClinicItemResponse>("/api/v1/clinics", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function updateClinic(
  id: string,
  payload: UpdateClinicPayload,
): Promise<ClinicRecord> {
  const response = await adminRequest<ClinicItemResponse>(
    `/api/v1/clinics/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  return response.data;
}

export async function getClinicReports(params?: {
  from?: string;
  to?: string;
  clinicId?: string;
}): Promise<ClinicReportsPayload> {
  const search = new URLSearchParams();
  if (params?.from) search.set("from", params.from);
  if (params?.to) search.set("to", params.to);
  if (params?.clinicId) search.set("clinicId", params.clinicId);
  const suffix = search.size ? `?${search.toString()}` : "";
  const response = await adminRequest<ClinicReportsResponse>(
    `/api/v1/clinics/reports${suffix}`,
  );
  return response.data;
}

export async function listClinicOrders(clinicId: string): Promise<ApiOrderSummary[]> {
  const response = await adminRequest<{ data: ApiOrderSummary[] }>(
    `/api/v1/clinics/${encodeURIComponent(clinicId)}/orders`,
  );
  return response.data;
}

export { AdminApiError, getOrder };