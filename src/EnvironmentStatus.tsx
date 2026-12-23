import { useEffect, useState } from "react";

type State = "loading" | "neon" | "staging" | "local" | "database-down" | "api-down" | "unknown";

const labels: Record<State, string> = {
  loading: "Estado da ligação desconhecido",
  staging: "Neon staging — Ligado",
  neon: "Neon development — Ligado",
  local: "PostgreSQL local — Não ligado à Neon",
  "database-down": "Base de dados indisponível",
  "api-down": "API indisponível",
  unknown: "Estado da ligação desconhecido",
};

export default function EnvironmentStatus() {
  const [state, setState] = useState<State>("loading");
  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const response = await fetch("/api/health", { cache: "no-store" });
        const body = await response.json() as { database?: string; environment?: string };
        if (!active) return;
        if (!response.ok || body.database !== "up") setState("database-down");
        else if (body.environment === "neon-development") setState("neon");
        else if (body.environment === "neon-staging") setState("staging");
        else if (body.environment === "postgresql-local") setState("local");
        else setState("unknown");
      } catch { if (active) setState("api-down"); }
    };
    void check();
    const timer = window.setInterval(() => { void check(); }, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  return <span className={`environment-status ${state}`}><i />{labels[state]}</span>;
}
