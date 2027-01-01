import { getCsrfToken, sessionInvalidated } from "./auth.ts";

export type AdminRole = "ADMIN" | "COLLABORATOR" | "CLINIC";

export type AdminUser = {
  id: string;
  email: string;
  displayName: string;
  active: boolean;
  createdAt: string;
  role: AdminRole;
  clinic: { id: string; name: string } | null;
  permissions: {
    canCreateOrders: boolean;
    canCreateWorks: boolean;
  };
  activeSessions: number;
};

export type ClinicOption = { id: string; name: string };
export type UserTotals = { all: number; active: number; inactive: number };

type UsersResponse = {
  data: {
    users: AdminUser[];
    clinics: ClinicOption[];
    totals: UserTotals;
  };
};

type UserResponse = { data: { user: AdminUser } };
type ActionResponse = { data: { sessionsRevoked: number } };

export class AdminApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
  }
}

export async function adminRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (init.method && init.method !== "GET") {
    headers.set("X-CSRFToken", await getCsrfToken());
  }
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new AdminApiError("Não foi possível estabelecer ligação ao servidor.", 0, "unavailable");
  }
  const body = await response.json().catch(() => ({})) as {
    error?: { code?: string; message?: string };
  };
  if (!response.ok) {
    if (response.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new window.Event(sessionInvalidated));
    }
    throw new AdminApiError(
      body.error?.message || "Não foi possível concluir a operação.",
      response.status,
      body.error?.code || "request_failed",
    );
  }
  return body as T;
}

export async function listAdminUsers(filters: {
  query?: string;
  role?: string;
  active?: string;
}): Promise<UsersResponse["data"]> {
  const query = new URLSearchParams();
  if (filters.query) query.set("q", filters.query);
  if (filters.role) query.set("role", filters.role);
  if (filters.active) query.set("active", filters.active);
  const suffix = query.size ? `?${query.toString()}` : "";
  return (await adminRequest<UsersResponse>(`/api/v1/admin/users${suffix}`)).data;
}

export async function createAdminUser(payload: Record<string, unknown>): Promise<AdminUser> {
  return (await adminRequest<UserResponse>("/api/v1/admin/users", {
    method: "POST",
    body: JSON.stringify(payload),
  })).data.user;
}

export async function updateAdminUser(
  id: string,
  payload: Record<string, unknown>,
): Promise<AdminUser> {
  return (await adminRequest<UserResponse>(`/api/v1/admin/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })).data.user;
}

export async function resetAdminUserPassword(
  id: string,
  password: string,
  confirmationPassword: string,
  adminPassword: string,
  reason: string,
): Promise<number> {
  return (await adminRequest<ActionResponse>(`/api/v1/admin/users/${id}/password`, {
    method: "POST",
    body: JSON.stringify({ password, confirmationPassword, adminPassword, reason }),
  })).data.sessionsRevoked;
}

export async function revokeAdminUserSessions(id: string): Promise<number> {
  return (await adminRequest<ActionResponse>(`/api/v1/admin/users/${id}/sessions/revoke`, {
    method: "POST",
    body: JSON.stringify({}),
  })).data.sessionsRevoked;
}


export async function collectPages<T>(path: string): Promise<T[]> {
  const values: T[] = [];
  let cursor = "0";
  for (;;) {
    const suffix = path.includes("?") ? "&" : "?";
    const body = await adminRequest<{ data: T[]; page: { hasMore: boolean; nextCursor: string | null } }>(
      path + suffix + new URLSearchParams({ limit: "100", cursor }),
    );
    if (!Array.isArray(body.data) || typeof body.page?.hasMore !== "boolean") {
      throw new Error("A API devolveu uma lista inválida.");
    }
    values.push(...body.data);
    if (!body.page.hasMore) return values;
    const next = body.page.nextCursor;
    if (!next || !/^[0-9]+$/.test(next) || Number(next) <= Number(cursor)) {
      throw new Error("A API devolveu uma página inválida.");
    }
    cursor = next;
  }
}
