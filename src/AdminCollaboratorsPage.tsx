import { AdminDialog } from "./Clinical";
import Pagination, { usePagination } from "./Pagination";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";

import {
  AdminCollaborator,
  AvailableAccount,
  createAdminCollaborator,
  listAdminCollaborators,
  updateAdminCollaborator,
} from "./adminCollaborators";
import { AdminApiError } from "./adminUsers";

type FormState = {
  source: "new" | "existing";
  userId: string;
  displayName: string;
  email: string;
  password: string;
  active: boolean;
  canCreateOrders: boolean;
  canCreateWorks: boolean;
};

const emptyForm = (): FormState => ({
  source: "new",
  userId: "",
  displayName: "",
  email: "",
  password: "",
  active: true,
  canCreateOrders: false,
  canCreateWorks: false,
});

const fromCollaborator = (item: AdminCollaborator): FormState => ({
  ...emptyForm(),
  displayName: item.account.displayName,
  email: item.account.email,
  active: item.account.active,
  canCreateOrders: item.profile.permissions.canCreateOrders,
  canCreateWorks: item.profile.permissions.canCreateWorks,
});

const errorMessage = (cause: unknown) =>
  cause instanceof AdminApiError
    ? cause.message
    : "Não foi possível concluir a operação.";

function CollaboratorForm({
  mode,
  initial,
  accounts,
  busy,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  initial: FormState;
  accounts: AvailableAccount[];
  busy: boolean;
  onCancel: () => void;
  onSubmit: (form: FormState) => Promise<void>;
}) {
  const [form, setForm] = useState(initial);
  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));
  return <form className="admin-user-form" onSubmit={(event: FormEvent) => { event.preventDefault(); void onSubmit(form); }}>
    <div className="admin-form-heading"><div><p className="eyebrow">EQUIPA / PERFIL PROFISSIONAL</p><h2>{mode === "create" ? "Novo colaborador" : "Detalhes do colaborador"}</h2></div><button type="button" className="admin-close" onClick={onCancel} aria-label="Fechar">×</button></div>
    {mode === "create" && <fieldset className="admin-permissions"><legend>Associação da conta</legend><label><input type="radio" name="source" checked={form.source === "new"} onChange={() => update("source", "new")} /><span>Criar nova conta</span></label><label><input type="radio" name="source" checked={form.source === "existing"} onChange={() => update("source", "existing")} /><span>Associar conta existente</span></label></fieldset>}
    {mode === "create" && form.source === "existing" ? <label><span>Conta existente</span><select required value={form.userId} onChange={(event) => update("userId", event.target.value)}><option value="">Selecionar conta</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.displayName} · {account.email} · {account.role}</option>)}</select><small>A associação altera a role para COLLABORATOR e revoga sessões. A última conta ADMIN ativa permanece protegida.</small></label> : <><label><span>Nome</span><input required maxLength={200} value={form.displayName} onChange={(event) => update("displayName", event.target.value)} /></label><label><span>Email</span><input required type="email" maxLength={254} value={form.email} onChange={(event) => update("email", event.target.value)} /></label>{mode === "create" && <label><span>Palavra-passe inicial</span><input required minLength={12} type="password" autoComplete="new-password" value={form.password} onChange={(event) => update("password", event.target.value)} /><small>12+ caracteres, com maiúscula, minúscula, número e símbolo.</small></label>}</>}
    <fieldset className="admin-permissions"><legend>Permissões profissionais</legend><label><input type="checkbox" checked={form.canCreateOrders} onChange={(event) => update("canCreateOrders", event.target.checked)} /><span>Criar encomendas</span></label><label><input type="checkbox" checked={form.canCreateWorks} onChange={(event) => update("canCreateWorks", event.target.checked)} /><span>Criar trabalhos</span></label></fieldset>
    {mode === "edit" && <label className="admin-active-toggle"><input type="checkbox" checked={form.active} onChange={(event) => update("active", event.target.checked)} /><span>Conta ativa</span></label>}
    <div className="admin-form-actions"><button type="button" className="admin-button secondary" onClick={onCancel}>Cancelar</button><button className="admin-button" disabled={busy}>{busy ? "A guardar…" : "Guardar"}</button></div>
  </form>;
}

export default function AdminCollaboratorsPage() {
  const [items, setItems] = useState<AdminCollaborator[]>([]);
  const [accounts, setAccounts] = useState<AvailableAccount[]>([]);
  const [totals, setTotals] = useState({ all: 0, active: 0, inactive: 0 });
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("");
  const [permission, setPermission] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [mode, setMode] = useState<"closed" | "create" | "edit">("closed");
  const [selected, setSelected] = useState<AdminCollaborator | null>(null);
  const revision = useRef(0);

  const load = useCallback(async () => {
    const current = ++revision.current;
    setLoading(true); setError("");
    try {
      const data = await listAdminCollaborators({ query: query.trim(), active, permission });
      if (current !== revision.current) return;
      setItems(data.collaborators); setAccounts(data.availableAccounts); setTotals(data.totals);
    } catch (cause) {
      if (current === revision.current) { setItems([]); setError(errorMessage(cause)); }
    } finally {
      if (current === revision.current) setLoading(false);
    }
  }, [query, active, permission]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 180);
    return () => { revision.current++; window.clearTimeout(timer); };
  }, [load]);

  const { items: visible, pagination } = usePagination(items, JSON.stringify([query, active, permission]));
  const announce = (message: string) => {
    setSuccess(message); window.setTimeout(() => setSuccess(""), 4000);
  };
  const save = async (form: FormState) => {
    if (mode === "create" && form.source === "existing" && !window.confirm("Associar esta conta ao perfil COLLABORATOR? A role anterior e as suas relações serão substituídas, e as sessões revogadas.")) return;
    if (mode === "edit" && selected && form.active !== selected.account.active && !window.confirm(`${form.active ? "Ativar" : "Desativar"} ${selected.account.displayName}? As sessões ativas serão revogadas.`)) return;
    setBusy(true); setError("");
    const permissions = { canCreateOrders: form.canCreateOrders, canCreateWorks: form.canCreateWorks };
    try {
      if (mode === "create") {
        const account = form.source === "existing" ? { userId: form.userId } : { email: form.email, displayName: form.displayName, password: form.password };
        await createAdminCollaborator({ account, permissions });
        announce("Colaborador criado com sucesso.");
      } else if (selected) {
        await updateAdminCollaborator(selected.id, { account: { email: form.email, displayName: form.displayName, active: form.active }, permissions });
        announce("Perfil atualizado.");
      }
      setMode("closed"); setSelected(null); await load();
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setBusy(false); }
  };

  return <div className="page admin-users-page">
    <div className="page-title"><div><p className="eyebrow">ADMINISTRAÇÃO / EQUIPA</p><h1>Colaboradores</h1><p>Consulte as contas e defina as permissões dos colaboradores.</p></div><button className="admin-button" onClick={() => { setSelected(null); setMode("create"); }}>+ Novo colaborador</button></div>
    <div className="admin-user-kpis"><div><small>Total</small><strong>{totals.all}</strong></div><div><small>Ativos</small><strong>{totals.active}</strong></div><div><small>Inativos</small><strong>{totals.inactive}</strong></div></div>
    {error && <div className="admin-feedback error" role="alert">{error}</div>}
    {success && <div className="admin-feedback success" role="status">{success}</div>}
    <section className="panel admin-users-panel">
      <div className="admin-user-filters"><label><span>Pesquisar</span><input type="search" maxLength={200} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nome ou email" /></label><label><span>Permissão</span><select value={permission} onChange={(event) => setPermission(event.target.value)}><option value="">Todas</option><option value="orders">Criar encomendas</option><option value="works">Criar trabalhos</option></select></label><label><span>Estado</span><select value={active} onChange={(event) => setActive(event.target.value)}><option value="">Todos</option><option value="true">Ativo</option><option value="false">Inativo</option></select></label></div>
      {loading ? <div className="admin-state">A carregar colaboradores…</div> : items.length === 0 ? <div className="admin-state"><b>Sem colaboradores.</b><span>Experimente outros filtros ou limpe a pesquisa.</span></div> : <div className="admin-users-table" role="table"><div className="admin-user-row admin-collaborator-row heading" role="row"><span role="columnheader">Colaborador / conta</span><span role="columnheader">Encomendas</span><span role="columnheader">Trabalhos</span><span role="columnheader">Estado</span><span role="columnheader">Sessões</span><span role="columnheader">Ações</span></div>{visible.map((item) => <div className="admin-user-row admin-collaborator-row" role="row" key={item.id}><span role="cell" data-label="Colaborador / conta"><b>{item.account.displayName}</b><small>{item.account.email}</small></span><span role="cell" data-label="Encomendas">{item.profile.permissions.canCreateOrders ? <i className="admin-status active">Permitido</i> : <i className="admin-status inactive">Não</i>}</span><span role="cell" data-label="Trabalhos">{item.profile.permissions.canCreateWorks ? <i className="admin-status active">Permitido</i> : <i className="admin-status inactive">Não</i>}</span><span role="cell" data-label="Estado"><i className={`admin-status ${item.account.active ? "active" : "inactive"}`}>{item.account.active ? "Ativo" : "Inativo"}</i></span><span role="cell" data-label="Sessões">{item.account.activeSessions}</span><span role="cell" className="admin-row-actions"><button onClick={() => { setSelected(item); setMode("edit"); }}>Consultar / editar</button></span></div>)}</div>}
      {!loading && items.length === 500 && <p role="status">São apresentados até 500 registos. Refine a pesquisa para localizar os restantes.</p>}
      {!loading && <Pagination {...pagination} label="Colaboradores" />}
    </section>
    {(mode === "create" || mode === "edit") && <AdminDialog title="Colaborador" busy={busy} close={() => setMode("closed")}>
          <aside className="admin-user-drawer">
            {error && <div role="alert" className="admin-feedback error">{error}</div>}
            <CollaboratorForm key={`${mode}-${selected?.id || "new"}`} mode={mode} initial={mode === "edit" && selected ? fromCollaborator(selected) : emptyForm()} accounts={accounts} busy={busy} onCancel={() => setMode("closed")} onSubmit={save} /></aside></AdminDialog>}
  </div>;
}
