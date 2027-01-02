import { AdminDialog } from "./Clinical";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";

import {
  AdminDoctor,
  DoctorClinicOption,
  createAdminDoctor,
  listAdminDoctors,
  updateAdminDoctor,
} from "./adminDoctors";
import { AdminApiError } from "./adminUsers";

type FormState = {
  name: string;
  email: string;
  phone: string;
  licenseNumber: string;
  specialty: string;
  active: boolean;
  clinicIds: string[];
};

const emptyForm = (): FormState => ({
  name: "",
  email: "",
  phone: "",
  licenseNumber: "",
  specialty: "",
  active: true,
  clinicIds: [],
});

const fromDoctor = (doctor: AdminDoctor): FormState => ({
  name: doctor.name,
  email: doctor.email,
  phone: doctor.phone,
  licenseNumber: doctor.licenseNumber,
  specialty: doctor.specialty,
  active: doctor.active,
  clinicIds: doctor.clinics.map((clinic) => clinic.id),
});

const message = (cause: unknown) =>
  cause instanceof AdminApiError
    ? cause.message
    : "Não foi possível concluir a operação.";

function DoctorForm({
  mode,
  initial,
  clinics,
  busy,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  initial: FormState;
  clinics: DoctorClinicOption[];
  busy: boolean;
  onCancel: () => void;
  onSubmit: (form: FormState) => Promise<void>;
}) {
  const [form, setForm] = useState(initial);
  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));
  const toggleClinic = (id: string, selected: boolean) =>
    update(
      "clinicIds",
      selected ? [...form.clinicIds, id] : form.clinicIds.filter((value) => value !== id),
    );

  return <form className="admin-user-form" onSubmit={(event: FormEvent) => { event.preventDefault(); void onSubmit(form); }}>
    <div className="admin-form-heading"><div><p className="eyebrow">CONTEXTO CLÍNICO / PROFISSIONAL</p><h2>{mode === "create" ? "Novo médico" : "Detalhes do médico"}</h2></div><button type="button" className="admin-close" onClick={onCancel} aria-label="Fechar">×</button></div>
    <label><span>Nome completo</span><input required maxLength={200} value={form.name} onChange={(event) => update("name", event.target.value)} /></label>
    <label><span>Email</span><input required type="email" maxLength={254} value={form.email} onChange={(event) => update("email", event.target.value)} /></label>
    <label><span>Telefone</span><input required maxLength={30} value={form.phone} onChange={(event) => update("phone", event.target.value)} /></label>
    <label><span>Número de licença</span><input required maxLength={50} value={form.licenseNumber} onChange={(event) => update("licenseNumber", event.target.value)} /></label>
    <label><span>Especialidade</span><input required maxLength={100} value={form.specialty} onChange={(event) => update("specialty", event.target.value)} /></label>
    <fieldset className="admin-permissions"><legend>Clínicas associadas</legend>{clinics.length === 0 ? <small>Não existem clínicas disponíveis.</small> : clinics.map((clinic) => <label key={clinic.id}><input type="checkbox" checked={form.clinicIds.includes(clinic.id)} disabled={!form.active} onChange={(event) => toggleClinic(clinic.id, event.target.checked)} /><span>{clinic.name}</span></label>)}</fieldset>
    {mode === "edit" && <label className="admin-active-toggle"><input type="checkbox" checked={form.active} onChange={(event) => update("active", event.target.checked)} /><span>Médico ativo</span></label>}
    <div className="admin-form-actions"><button type="button" className="admin-button secondary" onClick={onCancel}>Cancelar</button><button className="admin-button" disabled={busy}>{busy ? "A guardar…" : "Guardar"}</button></div>
  </form>;
}

export default function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState<AdminDoctor[]>([]);
  const [clinics, setClinics] = useState<DoctorClinicOption[]>([]);
  const [totals, setTotals] = useState({ all: 0, active: 0, inactive: 0 });
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("name");
  const [cursors, move] = useState(["0"]);
  const [next, setNext] = useState<string | null>(null);
  const cursor = cursors[cursors.length - 1];
  const [active, setActive] = useState("");
  const [clinicId, setClinicId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [mode, setMode] = useState<"closed" | "create" | "edit">("closed");
  const [selected, setSelected] = useState<AdminDoctor | null>(null);
  const revision = useRef(0);

  const load = useCallback(async () => {
    const current = ++revision.current;
    setLoading(true); setError("");
    try {
      const data = await listAdminDoctors({ query: query.trim(), active, clinicId, cursor, sort });
      if (current !== revision.current) return;
      setNext(data.page.hasMore ? data.page.nextCursor : null);
      setDoctors(data.doctors); setClinics(data.clinics); setTotals(data.totals);
    } catch (cause) {
      if (current === revision.current) { setNext(null); setDoctors([]); setError(message(cause)); }
    } finally {
      if (current === revision.current) setLoading(false);
    }
  }, [query, active, clinicId, cursor, sort]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 180);
    return () => { revision.current++; window.clearTimeout(timer); };
  }, [load]);

  const announce = (value: string) => {
    setSuccess(value); window.setTimeout(() => setSuccess(""), 4000);
  };
  const save = async (form: FormState) => {
    if (mode === "edit" && selected && form.active !== selected.active && !window.confirm(`${form.active ? "Ativar" : "Desativar"} ${selected.name}? Ao desativar, as associações ativas serão também desativadas.`)) return;
    setBusy(true); setError("");
    try {
      const payload = { ...form, clinicIds: form.active ? form.clinicIds : [] };
      if (mode === "create") {
        await createAdminDoctor(payload);
        announce("Médico criado com sucesso.");
      } else if (selected) {
        await updateAdminDoctor(selected.id, payload);
        announce("Médico e associações atualizados.");
      }
      setMode("closed"); setSelected(null); await load();
    } catch (cause) { setError(message(cause)); }
    finally { setBusy(false); }
  };

  return <div className="page admin-users-page">
    <div className="page-title"><div><p className="eyebrow">ADMINISTRAÇÃO / CONTEXTO CLÍNICO</p><h1>Médicos</h1><p>Profissionais clínicos e associações a clínicas, sem contas de autenticação implícitas.</p></div><button className="admin-button" disabled={error.includes("aguarda a aplicação")} onClick={() => { setSelected(null); setMode("create"); }}>+ Novo médico</button></div>
    <div className="admin-user-kpis"><div><small>Total</small><strong>{totals.all}</strong></div><div><small>Ativos</small><strong>{totals.active}</strong></div><div><small>Inativos</small><strong>{totals.inactive}</strong></div></div>
    {error && <div className="admin-feedback error" role="alert">{error}</div>}
    {success && <div className="admin-feedback success" role="status">{success}</div>}
    <section className="panel admin-users-panel">
      <div className="admin-user-filters"><label><span>Pesquisar</span><input type="search" maxLength={200} value={query} onChange={(event) => { move(["0"]); setQuery(event.target.value); }} placeholder="Nome, email, licença ou especialidade" /></label><label><span>Clínica</span><select value={clinicId} onChange={(event) => { move(["0"]); setClinicId(event.target.value); }}><option value="">Todas</option>{clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}</select></label><label><span>Estado</span><select value={active} onChange={(event) => { move(["0"]); setActive(event.target.value); }}><option value="">Todos</option><option value="true">Ativo</option><option value="false">Inativo</option></select></label></div>
      <div className="list-pager">
        <label className="filter-control"><span>Ordenar médicos</span>
          <select value={sort} onChange={event => { move(["0"]); setSort(event.target.value); }}>
            <option value="name">Nome A–Z</option><option value="-name">Nome Z–A</option>
            <option value="-createdAt">Registos recentes</option><option value="createdAt">Registos antigos</option>
          </select>
        </label>
      </div>
      {loading ? <div className="admin-state">A carregar médicos…</div> : doctors.length === 0 ? <div className="admin-state"><b>Sem médicos.</b><span>Experimente outros filtros ou limpe a pesquisa.</span></div> : <div className="admin-users-table" role="table"><div className="admin-user-row admin-doctor-row heading" role="row"><span role="columnheader">Médico</span><span role="columnheader">Especialidade</span><span role="columnheader">Licença</span><span role="columnheader">Clínicas</span><span role="columnheader">Estado</span><span role="columnheader">Ações</span></div>{doctors.map((doctor) => <div className="admin-user-row admin-doctor-row" role="row" key={doctor.id}><span role="cell" data-label="Médico"><b>{doctor.name}</b><small>{doctor.email} · {doctor.phone}</small></span><span role="cell" data-label="Especialidade">{doctor.specialty}</span><span role="cell" data-label="Licença">{doctor.licenseNumber}</span><span role="cell" data-label="Clínicas">{doctor.clinics.length ? doctor.clinics.map((clinic) => clinic.name).join(", ") : "Sem associação ativa"}</span><span role="cell" data-label="Estado"><i className={`admin-status ${doctor.active ? "active" : "inactive"}`}>{doctor.active ? "Ativo" : "Inativo"}</i></span><span role="cell" className="admin-row-actions"><button onClick={() => { setSelected(doctor); setMode("edit"); }}>Consultar / editar</button></span></div>)}</div>}
      {(next || cursors.length > 1) && <nav className="list-pager" aria-label="Médicos">
        <button className="btn btn-secondary" disabled={loading || cursors.length === 1}
          onClick={() => move(history => history.slice(0, -1))}>Anterior</button>
        <span role="status">Página {cursors.length}</span>
        <button className="btn btn-secondary" disabled={loading || !next}
          onClick={() => { if (next) { setNext(null); move(history => [...history, next]); } }}>Seguinte</button>
      </nav>}
    </section>
    {(mode === "create" || mode === "edit") && <AdminDialog title="Médico" busy={busy} close={() => setMode("closed")}>
          <aside className="admin-user-drawer">
            {error && <div role="alert" className="admin-feedback error">{error}</div>}
            <DoctorForm key={`${mode}-${selected?.id || "new"}`} mode={mode} initial={mode === "edit" && selected ? fromDoctor(selected) : emptyForm()} clinics={clinics} busy={busy} onCancel={() => setMode("closed")} onSubmit={save} /></aside></AdminDialog>}
  </div>;
}
