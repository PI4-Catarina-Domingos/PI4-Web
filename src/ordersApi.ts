import { getCsrfToken } from "./auth";

export type CreateOrderInput = {
  doctor: { name: string };
  patient: { name: string };
};

export type ApiOrder = {
  id: string;
  clinicId: string | null;
  clinicName?: string | null;
  status?: string;
  doctor: { name: string };
  patient: { name: string };
  createdAt: string;
  works: ApiOrderWork[];
};

export type ApiOrderWork = {
  id: string;
  workTypeId: string;
  typeName: string;
  stages: Array<{ id: string; position: number; name: string }>;
};
export type ApiWorkType = { id: string; name: string };
export type ApiOrderSummary = Omit<ApiOrder, "works"> & {
  workCount: number;
  clinicName: string | null;
  status: string;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    const headers = new Headers(init?.headers);
    if (init?.body) headers.set("Content-Type", "application/json");
    if (init?.method && init.method !== "GET") headers.set("X-CSRFToken", await getCsrfToken());
    response = await fetch(path, { ...init, headers, credentials: "same-origin", cache: "no-store" });
  } catch {
    throw new Error("Não foi possível contactar a API de encomendas.");
  }

  const body = await response.json() as { data?: T; error?: { code?: string } };
  if (!response.ok) {
    throw new Error(body.error?.code
      ? `A API rejeitou a operação (${body.error.code}).`
      : `A API devolveu um erro (HTTP ${response.status}).`);
  }
  if (body.data === undefined) throw new Error("A API devolveu uma resposta inválida.");
  return body.data;
}

export async function createOrder(input: CreateOrderInput): Promise<ApiOrder> {
  const order = await request<ApiOrder>("/api/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, works: [] }),
  });
  if (!order.id) throw new Error("A API devolveu uma resposta inválida ao criar a encomenda.");
  return order;
}

export async function listOrders(filters: { q?: string; status?: string } = {}): Promise<ApiOrderSummary[]> {
  const orders: ApiOrderSummary[] = [];
  let cursor = "0";
  while (true) {
    const query = new URLSearchParams({ limit: "100", sort: "-createdAt", cursor });
    if (filters.q) query.set("q", filters.q);
    if (filters.status) query.set("status", filters.status);
    let response: Response;
    try { response = await fetch(`/api/v1/orders?${query.toString()}`, { credentials: "same-origin", cache: "no-store" }) }
    catch { throw new Error("Could not contact orders API.") }
    let body: { data?: ApiOrderSummary[]; page?: { hasMore?: boolean; nextCursor?: string | null }; error?: { code?: string } };
    try { body = await response.json() as typeof body } catch { throw new Error("Invalid API response.") }
    if (!response.ok) throw new Error(body.error?.code ? `API error (${body.error.code}).` : `API error (HTTP ${response.status}).`);
    if (!Array.isArray(body.data)) throw new Error("Invalid API response.");
    orders.push(...body.data);
    if (!body.page?.hasMore || !body.page.nextCursor) return orders;
    cursor = body.page.nextCursor;
  }
}

export async function getOrder(id: string): Promise<ApiOrder> {
  return request<ApiOrder>(`/api/v1/orders/${encodeURIComponent(id)}`);
}

export async function listWorkTypes(): Promise<ApiWorkType[]> {
  return request<ApiWorkType[]>("/api/v1/work-types");
}

export async function addOrderWork(orderId: string, workTypeId: string): Promise<ApiOrderWork> {
  return request<ApiOrderWork>(`/api/v1/orders/${encodeURIComponent(orderId)}/works`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ workTypeId }),
  });
}
