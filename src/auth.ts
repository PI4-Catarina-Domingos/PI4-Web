
// Shared cookie changes can invalidate the user previously rendered in another tab.
// Only invalidation signals cross tab boundaries. The identity always comes from Django.
export const sessionInvalidated = "pi4-session-invalidated";
export const sessionChannel = "pi4-web-session";

export type SessionUser = {
  id: string;
  email: string;
  displayName: string;
  role: "ADMIN" | "COLLABORATOR" | "CLINIC";
  clinicId: string | null;
  permissions: {
    canCreateOrders: boolean;
    canCreateWorks: boolean;
  };
};

export class AuthApiError extends Error {
  constructor(
    message: string,
    public readonly kind: "invalid" | "expired" | "unavailable",
  ) {
    super(message);
  }
}

export async function getCsrfToken(): Promise<string> {
  const response = await fetch("/api/v1/auth/csrf", {
    credentials: "same-origin",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new AuthApiError(
      "Não foi possível preparar a autenticação.",
      "unavailable",
    );
  }

  const body = await response.json() as { csrfToken: string };
  return body.csrfToken;
}

async function parseResponse(
  response: Response,
  mode: "login" | "session",
): Promise<SessionUser> {
  if (response.status === 401) {
    throw new AuthApiError(
      mode === "login"
        ? "Email ou palavra-passe inválidos."
        : "Sessão expirada.",
      mode === "login" ? "invalid" : "expired",
    );
  }

  if (!response.ok) {
    throw new AuthApiError(
      "O servidor de autenticação está indisponível.",
      "unavailable",
    );
  }

  const body = await response.json() as {
    data: { user: SessionUser };
  };

  return body.data.user;
}

export async function currentSession(): Promise<SessionUser> {
  try {
    return await parseResponse(
      await fetch("/api/v1/auth/session", {
        credentials: "same-origin",
        cache: "no-store",
      }),
      "session",
    );
  } catch (error) {
    if (error instanceof AuthApiError) throw error;

    throw new AuthApiError(
      "Não foi possível contactar o servidor de autenticação.",
      "unavailable",
    );
  }
}

export async function login(
  email: string,
  password: string,
): Promise<SessionUser> {
  try {
    const csrfToken = await getCsrfToken();

    const response = await fetch("/api/v1/auth/login", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": csrfToken,
      },
      body: JSON.stringify({ email, password }),
    });

    return await parseResponse(response, "login");
  } catch (error) {
    if (error instanceof AuthApiError) throw error;

    throw new AuthApiError(
      "Não foi possível contactar o servidor de autenticação.",
      "unavailable",
    );
  }
}

export async function logout(): Promise<void> {
  const csrfToken = await getCsrfToken();

  const response = await fetch("/api/v1/auth/logout", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "X-CSRFToken": csrfToken,
    },
  });

  if (!response.ok) {
    throw new Error(
      "Não foi possível terminar a sessão. Tente novamente.",
    );
  }
}
