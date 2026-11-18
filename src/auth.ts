export type SessionUser = {
  id: string;
  displayName: string;
  role: "ADMIN" | "COLLABORATOR" | "CLINIC";
  clinicId: string | null;
  permissions: { canCreateOrders: boolean; canCreateWorks: boolean };
};

async function parseResponse(response: Response): Promise<SessionUser> {
  if (response.status === 401) throw new Error("Sessão expirada ou credenciais inválidas.");
  if (!response.ok) throw new Error("Não foi possível contactar o serviço de autenticação.");
  const body = await response.json() as { data: { user: SessionUser } };
  return body.data.user;
}

export async function currentSession(): Promise<SessionUser> {
  return parseResponse(await fetch("/api/v1/auth/session", { credentials: "same-origin", cache: "no-store" }));
}

export async function login(email: string, password: string): Promise<SessionUser> {
  return parseResponse(await fetch("/api/v1/auth/login", {
    method: "POST", credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  }));
}

export async function logout(): Promise<void> {
  const response = await fetch("/api/v1/auth/logout", { method: "POST", credentials: "same-origin" });
  if (!response.ok) throw new Error("Não foi possível terminar a sessão. Tente novamente.");
}
