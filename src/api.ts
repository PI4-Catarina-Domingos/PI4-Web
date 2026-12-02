// Pedidos à PI4-API (rotas /api/v1). O cookie de sessão é enviado automaticamente
// porque a página e a api partilham a mesma origem através do proxy do Vite.

const MENSAGENS: Record<string, string> = {
  UNAUTHENTICATED: "A sessão expirou ou não está autenticada. Volte a entrar.",
  FORBIDDEN: "Só o administrador pode usar esta página.",
  INVALID_INPUT: "Há campos inválidos ou em falta.",
  INVALID_ID: "Identificador inválido.",
  WORK_TYPE_SLUG_EXISTS: "Já existe um tipo de trabalho com esse identificador.",
  WORK_TYPE_NOT_FOUND: "O tipo de trabalho não existe.",
  WORK_TYPE_IN_USE: "Este tipo já é usado por trabalhos e não pode ser eliminado. Desative-o em vez disso.",
  WORK_TYPE_HAS_NO_STEPS: "O tipo de trabalho escolhido não tem etapas.",
  JOB_NOT_FOUND: "O trabalho não existe.",
  INTERNAL_ERROR: "Erro interno no servidor.",
};

async function pedir<T>(url: string, opcoes?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await fetch("/api/v1" + url, {
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      ...opcoes,
    });
  } catch {
    throw new Error("Não foi possível contactar a api. Confirme que está a correr.");
  }
  if (!r.ok) {
    const corpo = await r.json().catch(() => ({})) as { error?: { code?: string } };
    const codigo = corpo.error?.code;
    throw new Error((codigo && MENSAGENS[codigo]) || codigo || `Erro ${r.status}`);
  }
  if (r.status === 204) return undefined as T;
  return (await r.json() as { data: T }).data;
}

export type TipoTrabalho = {
  id_tipo_trabalho: number;
  slug: string;
  nome: string;
  descricao: string | null;
  ativo: boolean;
  etapas: string[];
};

export type EstadoTrabalho = "disponivel" | "em_processamento" | "em_pausa" | "concluido" | "entregue";

export type Trabalho = {
  id_trabalho: number;
  codigo: string;
  tipo: string;
  estado: EstadoTrabalho;
  prioridade: string;
  prazo: string | null;
  etapa_atual: string | null;
  etapas_concluidas: number;
  total_etapas: number;
};

export const api = {
  listarTipos: () => pedir<TipoTrabalho[]>("/tipos-trabalho"),
  criarTipo: (dados: { slug: string; nome: string; descricao?: string; etapas: string[] }) =>
    pedir<{ id_tipo_trabalho: number }>("/tipos-trabalho", { method: "POST", body: JSON.stringify(dados) }),
  editarTipo: (id: number, dados: { nome?: string; descricao?: string; ativo?: boolean }) =>
    pedir<void>(`/tipos-trabalho/${id}`, { method: "PATCH", body: JSON.stringify(dados) }),
  eliminarTipo: (id: number) => pedir<void>(`/tipos-trabalho/${id}`, { method: "DELETE" }),

  listarTrabalhos: (filtros: { estado?: string; q?: string } = {}) => {
    const p = new URLSearchParams();
    if (filtros.estado) p.set("estado", filtros.estado);
    if (filtros.q) p.set("q", filtros.q);
    const qs = p.toString();
    return pedir<Trabalho[]>("/trabalhos" + (qs ? "?" + qs : ""));
  },
  criarTrabalho: (dados: { id_tipo_trabalho: number; prazo?: string; prioridade?: string }) =>
    pedir<{ id_trabalho: number; codigo: string }>("/trabalhos", { method: "POST", body: JSON.stringify(dados) }),
  mudarEstado: (id: number, estado: EstadoTrabalho) =>
    pedir<void>(`/trabalhos/${id}/estado`, { method: "PATCH", body: JSON.stringify({ estado }) }),
  avancar: (id: number) => pedir<void>(`/trabalhos/${id}/avancar`, { method: "POST" }),
  eliminarTrabalho: (id: number) => pedir<void>(`/trabalhos/${id}`, { method: "DELETE" }),
};
