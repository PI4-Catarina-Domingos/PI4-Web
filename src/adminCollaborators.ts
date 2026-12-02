import { adminRequest } from "./adminUsers";

export type CollaboratorPermissions = {
  canCreateOrders: boolean;
  canCreateWorks: boolean;
};

export type AdminCollaborator = {
  id: string;
  account: {
    id: string;
    email: string;
    displayName: string;
    active: boolean;
    createdAt: string;
    activeSessions: number;
  };
  profile: { permissions: CollaboratorPermissions };
};

export type AvailableAccount = {
  id: string;
  email: string;
  displayName: string;
  active: boolean;
  role: "ADMIN" | "CLINIC";
};

export type CollaboratorTotals = { all: number; active: number; inactive: number };

type ListResponse = {
  data: {
    collaborators: AdminCollaborator[];
    totals: CollaboratorTotals;
    availableAccounts: AvailableAccount[];
  };
};
type DetailResponse = { data: { collaborator: AdminCollaborator } };

export async function listAdminCollaborators(filters: {
  query?: string;
  active?: string;
  permission?: string;
}) {
  const query = new URLSearchParams();
  if (filters.query) query.set("q", filters.query);
  if (filters.active) query.set("active", filters.active);
  if (filters.permission) query.set("permission", filters.permission);
  const suffix = query.size ? `?${query.toString()}` : "";
  return (await adminRequest<ListResponse>(`/api/v1/admin/collaborators${suffix}`)).data;
}

export async function createAdminCollaborator(payload: Record<string, unknown>) {
  return (await adminRequest<DetailResponse>("/api/v1/admin/collaborators", {
    method: "POST",
    body: JSON.stringify(payload),
  })).data.collaborator;
}

export async function updateAdminCollaborator(id: string, payload: Record<string, unknown>) {
  return (await adminRequest<DetailResponse>(`/api/v1/admin/collaborators/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })).data.collaborator;
}
