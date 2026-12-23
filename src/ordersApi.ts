import { adminRequest, collectPages } from "./adminUsers.ts";

export type CreateOrderInput = {
  clinicId?: string | null;
  doctor: { name: string };
  patient: { name: string } | { id: string };
};

export type ApiOrder = {
  id: string;
  clinicId: string | null;
  clinicName: string | null;
  status: "Novo" | "Por aceitar" | "Aceite" | "Em processamento" | "Concluído";
  doctor: { name: string };
  patient: { name: string; id?: string };
  createdAt: string;
  works: ApiOrderWork[];
};

export type ApiOrderWork = {
  id: string;
  workTypeId: string;
  typeName: string;
  stages?: Array<{ id: string; position: number; name: string }>;
};
export type ApiWorkType = {
  id: string; name: string; active: boolean; used: boolean;
  stages: { id: string; name: string; position: number }[];
};
export type ApiOrderSummary = Omit<ApiOrder, "works"> & { workCount: number };

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const body = await adminRequest<{ data: T }>(`/api/v1/${path}`, init);
  if (!body?.data) throw new Error("A API devolveu uma resposta inválida.");
  return body.data;
}

export const createOrder = (input: CreateOrderInput) =>
  request<ApiOrder>("orders", { method: "POST", body: JSON.stringify({ ...input, works: [] }) });

export const listOrders = (filters?: string | { clinicId?: string; q?: string; patientId?: string }) => {
  const options = typeof filters === "string" ? { clinicId: filters } : filters;
  const query = new URLSearchParams();
  if (options?.clinicId) query.set("clinicId", options.clinicId);
  if (options?.q) query.set("q", options.q);
  if (options?.patientId) query.set("patientId", options.patientId);
  const suffix = query.toString();
  return collectPages<ApiOrderSummary>("/api/v1/orders" + (suffix ? `?${suffix}` : ""));
};

export const getOrder = (id: string) => request<ApiOrder>(`orders/${encodeURIComponent(id)}`);

export const associateClinic = (id: string, clinicId: string) =>
  request<ApiOrder>(`orders/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ clinicId }) });

export const listWorkTypes = (all = false) =>
  collectPages<ApiWorkType>("/api/v1/work-types" + (all ? "" : "?active=true"));

export const saveType = (id: string, input: { name?: string; active: boolean; stages?: string[] }) =>
  request<ApiWorkType>("work-types" + (id ? "/" + encodeURIComponent(id) : ""), {
    method: id ? "PATCH" : "POST", body: JSON.stringify(input),
  });

export const addOrderWork = (orderId: string, workTypeId: string) =>
  request<ApiOrderWork>(`orders/${encodeURIComponent(orderId)}/works`, {
    method: "POST", body: JSON.stringify({ workTypeId }),
  });

export type Statistics = {
  orders: number; works: number; stages: number; pendingOrders: number; activeCollaborators: number;
};
export const statistics = () => request<Statistics>("dashboard");
