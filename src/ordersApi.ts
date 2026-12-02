export type CreateOrderInput = {
  doctor: { name: string };
  patient: { name: string };
};

export type ApiOrder = {
  id: string;
  clinicId: string | null;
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
export type ApiOrderSummary = Omit<ApiOrder, "works"> & { workCount: number };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, { ...init, credentials: "same-origin" });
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

export async function listOrders(): Promise<ApiOrderSummary[]> {
  return request<ApiOrderSummary[]>("/api/v1/orders");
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
