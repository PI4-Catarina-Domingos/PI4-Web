import { adminRequest } from "./adminUsers";

export type DoctorClinic = { id: string; name: string; active: boolean };

export type AdminDoctor = {
  id: string;
  name: string;
  email: string;
  phone: string;
  licenseNumber: string;
  specialty: string;
  active: boolean;
  createdAt: string;
  clinics: DoctorClinic[];
  associations: DoctorClinic[];
};

export type DoctorClinicOption = { id: string; name: string };
export type DoctorTotals = { all: number; active: number; inactive: number };

type ListResponse = {
  data: {
    doctors: AdminDoctor[];
    page: { hasMore: boolean; nextCursor: string | null };
    clinics: DoctorClinicOption[];
    totals: DoctorTotals;
  };
};
type DetailResponse = { data: { doctor: AdminDoctor } };

export async function listAdminDoctors(filters: {
  query?: string;
  active?: string;
  clinicId?: string;
  cursor?: string;
  sort?: string;
}) {
  const query = new URLSearchParams({ limit: "15", cursor: filters.cursor ?? "0", sort: filters.sort ?? "name" });
  if (filters.query) query.set("q", filters.query);
  if (filters.active) query.set("active", filters.active);
  if (filters.clinicId) query.set("clinicId", filters.clinicId);
  const suffix = query.size ? `?${query.toString()}` : "";
  return (await adminRequest<ListResponse>(`/api/v1/admin/doctors${suffix}`)).data;
}

export async function createAdminDoctor(payload: Record<string, unknown>) {
  return (await adminRequest<DetailResponse>("/api/v1/admin/doctors", {
    method: "POST",
    body: JSON.stringify(payload),
  })).data.doctor;
}

export async function updateAdminDoctor(id: string, payload: Record<string, unknown>) {
  return (await adminRequest<DetailResponse>(`/api/v1/admin/doctors/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })).data.doctor;
}
