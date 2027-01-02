import { AdminDialog } from "./Clinical";
import Pagination, { usePagination } from "./Pagination";
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  AdminApiError,
  AdminRole,
  AdminUser,
  ClinicOption,
  createAdminUser,
  listAdminUsers,
  resetAdminUserPassword,
  revokeAdminUserSessions,
  updateAdminUser,
} from "./adminUsers";

type FormState = {
  email: string;
  displayName: string;
  role: AdminRole;
  active: boolean;
  clinicId: string;
  canCreateOrders: boolean;
  canCreateWorks: boolean;
  password: string;
};

const emptyForm = (): FormState => ({
  email: "",
  displayName: "",
  role: "COLLABORATOR",
  active: true,
  clinicId: "",
  canCreateOrders: false,
  canCreateWorks: false,
  password: "",
});

const roleLabel: Record<AdminRole, string> = {
  ADMIN: "Administrador",
  COLLABORATOR: "Colaborador",
  CLINIC: "Clínica",
};

function fromUser(user: AdminUser): FormState {
  return {
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    active: user.active,
    clinicId: user.clinic?.id || "",
    canCreateOrders: user.permissions.canCreateOrders,
    canCreateWorks: user.permissions.canCreateWorks,
    password: "",
  };
}

function message(error: unknown): string {
  return error instanceof AdminApiError
    ? error.message
    : "Não foi possível concluir a operação.";
}

function UserForm({
  mode,
  initial,
  clinics,
  busy,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  initial: FormState;
  clinics: ClinicOption[];
  busy: boolean;
  onCancel: () => void;
  onSubmit: (state: FormState) => Promise<void>;
}) {
  const [form, setForm] = useState(initial);
  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void onSubmit(form);
  };
  return (
    <form className="admin-user-form" onSubmit={submit}>
      <div className="admin-form-heading">
        <div>
          <p className="eyebrow">{mode === "create" ? "NOVA CONTA" : "DETALHES DA CONTA"}</p>
          <h2>{mode === "create" ? "Criar utilizador" : "Editar utilizador"}</h2>
        </div>
        <button type="button" className="admin-close" onClick={onCancel} aria-label="Fechar">×</button>
      </div>
      <label><span>Nome</span><input required maxLength={200} value={form.displayName} onChange={(e) => update("displayName", e.target.value)} /></label>
      <label><span>Email</span><input required type="email" maxLength={254} autoComplete="off" value={form.email} onChange={(e) => update("email", e.target.value)} /></label>
      {mode === "create" && <label><span>Palavra-passe inicial</span><input required minLength={12} type="password" autoComplete="new-password" value={form.password} onChange={(e) => update("password", e.target.value)} /><small>12+ caracteres, com maiúscula, minúscula, número e símbolo.</small></label>}
      <label><span>Role</span><select value={form.role} onChange={(e) => update("role", e.target.value as AdminRole)}><option value="ADMIN">Administrador</option><option value="COLLABORATOR">Colaborador</option><option value="CLINIC">Clínica</option></select></label>
      {form.role === "CLINIC" && <label><span>Clínica associada</span><select required value={form.clinicId} onChange={(e) => update("clinicId", e.target.value)}><option value="">Selecionar clínica</option>{clinics.map((clinic) => <option value={clinic.id} key={clinic.id}>{clinic.name}</option>)}</select>{clinics.length === 0 && <small>Sem clínicas disponíveis.</small>}</label>}
      {form.role === "COLLABORATOR" && <fieldset className="admin-permissions"><legend>Permissões</legend><label><input type="checkbox" checked={form.canCreateOrders} onChange={(e) => update("canCreateOrders", e.target.checked)} /><span>Criar encomendas</span></label><label><input type="checkbox" checked={form.canCreateWorks} onChange={(e) => update("canCreateWorks", e.target.checked)} /><span>Criar trabalhos</span></label></fieldset>}
      {mode === "edit" && <label className="admin-active-toggle"><input type="checkbox" checked={form.active} onChange={(e) => update("active", e.target.checked)} /><span>Conta ativa</span></label>}
      <div className="admin-form-actions"><button type="button" className="admin-button secondary" onClick={onCancel}>Cancelar</button><button type="submit" className="admin-button" disabled={busy}>{busy ? "A guardar…" : "Guardar"}</button></div>
    </form>
  );
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [clinics, setClinics] = useState<ClinicOption[]>([]);
  const [totals, setTotals] = useState({ all: 0, active: 0, inactive: 0 });
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [active, setActive] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [mode, setMode] = useState<"closed" | "create" | "edit" | "password">("closed");
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmationPassword, setConfirmationPassword] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [resetReason, setResetReason] = useState("");
  const [resetConfirmed, setResetConfirmed] = useState(false);
  const revision = useRef(0);

  const load = useCallback(async () => {
    const current = ++revision.current;
    setLoading(true);
    setError("");
    try {
      const data = await listAdminUsers({ query: query.trim(), role, active });
      if (current !== revision.current) return;
      setUsers(data.users);
      setClinics(data.clinics);
      setTotals(data.totals);
    } catch (cause) {
      if (current === revision.current) { setUsers([]); setError(message(cause)); }
    } finally {
      if (current === revision.current) setLoading(false);
    }
  }, [query, role, active]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 180);
    return () => { revision.current++; window.clearTimeout(timer); };
  }, [load]);

  const selectedCurrent = useMemo(
    () => users.find((user) => user.id === selected?.id) || selected,
    [selected, users],
  );
  const { items: visible, pagination } = usePagination(users, JSON.stringify([query, active, role]));
  const announce = (value: string) => {
    setSuccess(value);
    window.setTimeout(() => setSuccess(""), 4000);
  };
  const payload = (form: FormState, create: boolean) => ({
    email: form.email,
    displayName: form.displayName,
    role: form.role,
    ...(create ? { password: form.password } : { active: form.active }),
    ...(form.role === "COLLABORATOR" ? { permissions: { canCreateOrders: form.canCreateOrders, canCreateWorks: form.canCreateWorks } } : {}),
    ...(form.role === "CLINIC" ? { clinicId: form.clinicId } : {}),
  });
  const save = async (form: FormState) => {
    if (
      mode === "edit" &&
      selectedCurrent &&
      (form.role !== selectedCurrent.role || form.active !== selectedCurrent.active) &&
      !window.confirm(
        "Confirmar a alteração de role ou estado? As sessões desta conta serão revogadas.",
      )
    ) return;
    setBusy(true); setError("");
    try {
      if (mode === "create") {
        await createAdminUser(payload(form, true));
        announce("Utilizador criado com sucesso.");
      } else if (selectedCurrent) {
        await updateAdminUser(selectedCurrent.id, payload(form, false));
        announce("Alterações guardadas e sessões afetadas revogadas.");
      }
      setMode("closed"); setSelected(null); await load();
    } catch (cause) { setError(message(cause)); }
    finally { setBusy(false); }
  };
  const revoke = async (user: AdminUser) => {
    if (!window.confirm(`Revogar todas as sessões ativas de ${user.displayName}?`)) return;
    setBusy(true); setError("");
    try { const count = await revokeAdminUserSessions(user.id); announce(`${count} sessão(ões) revogada(s).`); await load(); }
    catch (cause) { setError(message(cause)); }
    finally { setBusy(false); }
  };
  const closeReset = () => {
    setMode("closed");
    setNewPassword("");
    setConfirmationPassword("");
    setAdminPassword("");
    setResetReason("");
    setResetConfirmed(false);
    setError("");
  };
  const resetPassword = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedCurrent) return;
    if (newPassword !== confirmationPassword) {
      setError("A confirmação da palavra-passe não coincide.");
      return;
    }
    if (resetReason.trim().length < 10) {
      setError("Indique um motivo com pelo menos 10 caracteres.");
      return;
    }
    if (!resetConfirmed) {
      setError("Confirme a reposição final.");
      return;
    }
    setBusy(true); setError("");
    try {
      await resetAdminUserPassword(selectedCurrent.id, newPassword, confirmationPassword, adminPassword, resetReason.trim());
      setNewPassword("");
      setConfirmationPassword("");
      setAdminPassword("");
      setResetReason("");
      setResetConfirmed(false);
      setMode("closed"); setSelected(null);
      announce("Palavra-passe redefinida e todas as sessões existentes revogadas.");
      await load();
    }
    catch (cause) { setError(message(cause)); }
    finally { setBusy(false); }
  };

  const generatePassword = () => {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
    const values = new Uint32Array(20);
    window.crypto.getRandomValues(values);
    const generated = Array.from(values, (value) => alphabet[value % alphabet.length]).join("");
    setNewPassword(generated);
    setConfirmationPassword(generated);
  };

  return <div className="page admin-users-page">
    <div className="page-title"><div><p className="eyebrow">ADMINISTRAÇÃO / ACESSOS</p><h1>Utilizadores</h1><p>Consulte os perfis, as permissões e as sessões de cada conta.</p></div><button className="admin-button" onClick={() => { setSelected(null); setMode("create"); }}>+ Novo utilizador</button></div>
    <div className="admin-user-kpis"><div><small>Total</small><strong>{totals.all}</strong></div><div><small>Ativos</small><strong>{totals.active}</strong></div><div><small>Inativos</small><strong>{totals.inactive}</strong></div></div>
    {error && <div className="admin-feedback error" role="alert">{error}</div>}
    {success && <div className="admin-feedback success" role="status">{success}</div>}
    <section className="panel admin-users-panel">
      <div className="admin-user-filters"><label><span>Pesquisar</span><input type="search" maxLength={200} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nome ou email" /></label><label><span>Role</span><select value={role} onChange={(e) => setRole(e.target.value)}><option value="">Todas</option><option value="ADMIN">Administrador</option><option value="COLLABORATOR">Colaborador</option><option value="CLINIC">Clínica</option></select></label><label><span>Estado</span><select value={active} onChange={(e) => setActive(e.target.value)}><option value="">Todos</option><option value="true">Ativo</option><option value="false">Inativo</option></select></label></div>
      {loading ? <div className="admin-state">A carregar informação…</div> : users.length === 0 ? <div className="admin-state"><b>Sem registos.</b><span>Experimente outros filtros ou limpe a pesquisa.</span></div> : <div className="admin-users-table" role="table"><div className="admin-user-row heading" role="row"><span role="columnheader">Utilizador</span><span role="columnheader">Role</span><span role="columnheader">Associação</span><span role="columnheader">Estado</span><span role="columnheader">Sessões</span><span role="columnheader">Ações</span></div>{visible.map((user) => <div className="admin-user-row" role="row" key={user.id}><span role="cell" data-label="Utilizador"><b>{user.displayName}</b><small>{user.email}</small></span><span role="cell" data-label="Role"><i className={`admin-role ${user.role.toLowerCase()}`}>{roleLabel[user.role]}</i></span><span role="cell" data-label="Associação">{user.clinic?.name || (user.role === "COLLABORATOR" ? `${user.permissions.canCreateOrders ? "Encomendas" : "—"} · ${user.permissions.canCreateWorks ? "Trabalhos" : "—"}` : "Sem informação")}</span><span role="cell" data-label="Estado"><i className={`admin-status ${user.active ? "active" : "inactive"}`}>{user.active ? "Ativo" : "Inativo"}</i></span><span role="cell" data-label="Sessões">{user.activeSessions}</span><span role="cell" className="admin-row-actions"><button onClick={() => { setSelected(user); setMode("edit"); }}>Editar</button><button onClick={() => { setSelected(user); setError(""); setMode("password"); setNewPassword(""); setConfirmationPassword(""); setAdminPassword(""); setResetReason(""); setResetConfirmed(false); }}>Repor palavra-passe</button><button disabled={busy || user.activeSessions === 0} onClick={() => void revoke(user)}>Revogar</button></span></div>)}</div>}
      {!loading && users.length === 500 && <p role="status">São apresentados até 500 registos. Refine a pesquisa para localizar os restantes.</p>}
      {!loading && <Pagination {...pagination} label="Utilizadores" />}
    </section>
    {(mode === "create" || mode === "edit") && <AdminDialog title="Utilizador" busy={busy} close={() => setMode("closed")}>
          <aside className="admin-user-drawer">
            {error && <div role="alert" className="admin-feedback error">{error}</div>}
            <UserForm mode={mode} initial={mode === "edit" && selectedCurrent ? fromUser(selectedCurrent) : emptyForm()} clinics={clinics} busy={busy} onCancel={() => setMode("closed")} onSubmit={save} /></aside></AdminDialog>}
    {mode === "password" && selectedCurrent && <AdminDialog title="Repor palavra-passe" busy={busy} close={closeReset}>
      <form className="admin-password-modal" onSubmit={resetPassword}><p className="eyebrow">OPERAÇÃO SENSÍVEL</p><h2>Repor palavra-passe</h2>{error && <div className="admin-feedback error" role="alert">{error}</div>}<div className="admin-password-user"><b>{selectedCurrent.displayName}</b><span>{selectedCurrent.email}</span><span>Perfil: {roleLabel[selectedCurrent.role]}</span></div><label><span>Nova palavra-passe temporária</span><input autoFocus required minLength={12} type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></label><button type="button" className="admin-button secondary" onClick={generatePassword}>Gerar palavra-passe segura</button><label><span>Confirmar palavra-passe</span><input required minLength={12} type="password" autoComplete="new-password" value={confirmationPassword} onChange={(e) => setConfirmationPassword(e.target.value)} /></label><label><span>Motivo obrigatório</span><textarea required minLength={10} maxLength={500} value={resetReason} onChange={(e) => setResetReason(e.target.value)} /></label><label><span>Confirmar identidade do administrador</span><input required type="password" autoComplete="current-password" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} /></label><div className="admin-password-warning"><b>Esta operação revoga todas as sessões existentes</b><span>Inclui Backoffice, Portal da Clínica e aplicações móveis desta conta.</span></div><label className="admin-reset-confirm"><input type="checkbox" checked={resetConfirmed} onChange={(e) => setResetConfirmed(e.target.checked)} /><span>Confirmo a reposição desta palavra-passe.</span></label><div className="admin-form-actions"><button type="button" className="admin-button secondary" disabled={busy} onClick={closeReset}>Cancelar</button><button className="admin-button" disabled={busy || !resetConfirmed}>{busy ? "A guardar…" : "Repor palavra-passe"}</button></div></form></AdminDialog>}
  </div>;
}
