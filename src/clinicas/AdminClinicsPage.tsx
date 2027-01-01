import { AdminDialog } from "../Clinical";
import Pagination, { usePagination } from "../Pagination";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  AdminApiError,
  type ClinicRecord,
  type ClinicReportSummaryRow,
  createClinic,
  getClinicReports,
  listClinics,
  updateClinic,
} from "./clinicsApi";

type FormState = {
  name: string;
  nif: string;
  email: string;
  phone: string;
  address: string;
  active: boolean;
};

const emptyForm = (): FormState => ({
  name: "",
  nif: "",
  email: "",
  phone: "",
  address: "",
  active: true,
});

const fromClinic = (clinic: ClinicRecord): FormState => ({
  name: clinic.name,
  nif: clinic.nif ?? "",
  email: clinic.email ?? "",
  phone: clinic.phone ?? "",
  address: clinic.address ?? "",
  active: clinic.active,
});

const nullableTrimmed = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const errorMessage = (cause: unknown): string => {
  if (cause instanceof AdminApiError) {
    if (cause.code === "CLINIC_CONFLICT") {
      return "Já existe uma clínica com este NIF ou identificador conflituoso.";
    }
    if (cause.code === "VALIDATION_ERROR") {
      return "Verifique os campos introduzidos (o NIF, quando indicado, deve ter 9 dígitos).";
    }
    return cause.message;
  }
  return "Não foi possível concluir a operação.";
};

function ClinicForm({
  mode,
  initial,
  reportRow,
  busy,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  initial: FormState;
  reportRow?: ClinicReportSummaryRow;
  busy: boolean;
  onCancel: () => void;
  onSubmit: (form: FormState) => Promise<void>;
}) {
  const [form, setForm] = useState<FormState>(initial);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  return (
    <form
      className="admin-user-form clinic-form"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        void onSubmit(form);
      }}
    >
      <div className="admin-form-heading">
        <div>
          <p className="eyebrow">ENTIDADE CLIENTE / CLÍNICA</p>
          <h2>{mode === "create" ? "Nova clínica" : "Detalhes da clínica"}</h2>
        </div>
        <button
          type="button"
          className="admin-close"
          onClick={onCancel}
          aria-label="Fechar"
        >
          ×
        </button>
      </div>

      <label>
        <span>Nome da clínica</span>
        <input
          required
          maxLength={200}
          value={form.name}
          onChange={(event) => update("name", event.target.value)}
        />
      </label>

      <label>
        <span>NIF (9 dígitos)</span>
        <input
          maxLength={9}
          pattern="[0-9]{9}"
          placeholder="Ex.: 509482173"
          value={form.nif}
          onChange={(event) => update("nif", event.target.value.replace(/\D+/g, ""))}
        />
      </label>

      <label>
        <span>Email</span>
        <input
          type="email"
          maxLength={254}
          placeholder="geral@clinica.pt"
          value={form.email}
          onChange={(event) => update("email", event.target.value)}
        />
      </label>

      <label>
        <span>Telefone</span>
        <input
          maxLength={30}
          placeholder="+351 232 000 000"
          value={form.phone}
          onChange={(event) => update("phone", event.target.value)}
        />
      </label>

      <label>
        <span>Morada</span>
        <input
          maxLength={300}
          placeholder="Rua, código postal e localidade"
          value={form.address}
          onChange={(event) => update("address", event.target.value)}
        />
      </label>

      {mode === "edit" && (
        <label className="admin-active-toggle">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(event) => update("active", event.target.checked)}
          />
          <span>Clínica ativa</span>
        </label>
      )}

      {mode === "edit" && reportRow && (
        <section className="admin-unavailable-note">
          <b>Resumo operacional registado</b>
          <p>
            {reportRow.totalOrders} encomenda(s) · {reportRow.totalWorks} trabalho(s) ·{" "}
            {reportRow.distinctDoctors} médico(s) associado(s) · {reportRow.distinctPatients} paciente(s) ·{" "}
            {reportRow.associatedUsers} conta(s) associada(s)
          </p>
        </section>
      )}

      <div className="admin-form-actions">
        <button
          type="button"
          className="admin-button secondary"
          onClick={onCancel}
          disabled={busy}
        >
          Cancelar
        </button>
        <button type="submit" className="admin-button" disabled={busy}>
          {busy ? "A guardar…" : "Guardar"}
        </button>
      </div>
    </form>
  );
}

export default function AdminClinicsPage() {
  const [clinics, setClinics] = useState<ClinicRecord[]>([]);
  const [reportsById, setReportsById] = useState<Record<string, ClinicReportSummaryRow>>({});
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "true" | "false">("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [mode, setMode] = useState<"closed" | "create" | "edit">("closed");
  const [selected, setSelected] = useState<ClinicRecord | null>(null);

  const revision = useRef(0);
  const toastTimer = useRef<number | null>(null);

  const announce = useCallback((value: string) => {
    setSuccess(value);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setSuccess("");
      toastTimer.current = null;
    }, 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const load = useCallback(async () => {
    const current = ++revision.current;
    setLoading(true);
    setError("");
    try {
      const [clinicRows, reports] = await Promise.all([
        listClinics(),
        getClinicReports().catch(() => null),
      ]);
      if (current !== revision.current) return;
      setClinics(clinicRows);
      if (reports) {
        const map: Record<string, ClinicReportSummaryRow> = {};
        for (const row of reports.summary) {
          map[row.clinicId] = row;
        }
        setReportsById(map);
      } else {
        setReportsById({});
      }
    } catch (cause) {
      if (current === revision.current) setError(errorMessage(cause));
    } finally {
      if (current === revision.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [load]);

  const totals = {
    all: clinics.length,
    active: clinics.filter((item) => item.active).length,
    inactive: clinics.filter((item) => !item.active).length,
  };

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = clinics.filter((clinic) => {
    if (statusFilter === "true" && !clinic.active) return false;
    if (statusFilter === "false" && clinic.active) return false;
    if (!normalizedQuery) return true;
    const haystack = [
      clinic.name,
      clinic.nif ?? "",
      clinic.email ?? "",
      clinic.phone ?? "",
      clinic.address ?? "",
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const { items, pagination } = usePagination(filtered, JSON.stringify([query, statusFilter]));

  const save = async (form: FormState) => {
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      setError("O nome da clínica é obrigatório.");
      return;
    }

    const nifValue = nullableTrimmed(form.nif);
    if (nifValue && !/^[0-9]{9}$/.test(nifValue)) {
      setError("O NIF deve conter exatamente 9 dígitos.");
      return;
    }

    if (
      mode === "edit" &&
      selected &&
      form.active !== selected.active &&
      !window.confirm(
        `${form.active ? "Ativar" : "Desativar"} a clínica "${selected.name}"?`,
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");
    try {
      if (mode === "create") {
        await createClinic({
          name: trimmedName,
          nif: nifValue,
          email: nullableTrimmed(form.email),
          phone: nullableTrimmed(form.phone),
          address: nullableTrimmed(form.address),
          active: true,
        });
        announce("Clínica criada e guardada na base de dados.");
      } else if (selected) {
        await updateClinic(selected.id, {
          name: trimmedName,
          nif: nifValue,
          email: nullableTrimmed(form.email),
          phone: nullableTrimmed(form.phone),
          address: nullableTrimmed(form.address),
          active: form.active,
        });
        announce("Dados da clínica atualizados.");
      }
      setMode("closed");
      setSelected(null);
      await load();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page admin-users-page">
      <div className="page-title">
        <div>
          <p className="eyebrow">ADMINISTRAÇÃO / ENTIDADES CLIENTES</p>
          <h1>Clínicas</h1>
          <p>Gestão de clínicas clientes, NIF, contactos e atividade registada no laboratório.</p>
        </div>
        <button
          type="button"
          className="admin-button"
          onClick={() => {
            setSelected(null);
            setError("");
            setMode("create");
          }}
        >
          + Nova clínica
        </button>
      </div>

      <div className="admin-user-kpis">
        <div>
          <small>Total</small>
          <strong>{totals.all}</strong>
        </div>
        <div>
          <small>Ativas</small>
          <strong>{totals.active}</strong>
        </div>
        <div>
          <small>Inativas</small>
          <strong>{totals.inactive}</strong>
        </div>
      </div>

      {error && (
        <div className="admin-feedback error" role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="admin-feedback success" role="status">
          {success}
        </div>
      )}

      <section className="panel admin-users-panel">
        <div className="admin-user-filters">
          <label>
            <span>Pesquisar</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Nome, NIF, email, telefone ou morada"
            />
          </label>
          <label>
            <span>Estado</span>
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as "" | "true" | "false")
              }
            >
              <option value="">Todas</option>
              <option value="true">Ativa</option>
              <option value="false">Inativa</option>
            </select>
          </label>
        </div>

        {loading ? (
          <div className="admin-state">A carregar clínicas…</div>
        ) : filtered.length === 0 ? (
          <div className="admin-state">
            <b>Sem clínicas.</b>
            <span>Não existem clínicas que correspondam aos critérios atuais.</span>
          </div>
        ) : (
          <div className="admin-users-table" role="table">
            <div className="admin-user-row heading" role="row">
              <span role="columnheader">Clínica</span>
              <span role="columnheader">NIF</span>
              <span role="columnheader">Contactos</span>
              <span role="columnheader">Atividade</span>
              <span role="columnheader">Estado</span>
              <span role="columnheader">Ações</span>
            </div>
            {items.map((clinic) => {
              const summary = reportsById[clinic.id];
              return (
                <div className="admin-user-row" role="row" key={clinic.id}>
                  <span role="cell" data-label="Clínica">
                    <b>{clinic.name}</b>
                    <small>{clinic.address || "Morada não indicada"}</small>
                  </span>
                  <span role="cell" data-label="NIF">{clinic.nif || "—"}</span>
                  <span role="cell" data-label="Contactos">
                    <b>{clinic.email || "Sem email"}</b>
                    <small>{clinic.phone || "Sem telefone"}</small>
                  </span>
                  <span role="cell" data-label="Atividade">
                    {summary
                      ? `${summary.totalOrders} ped. · ${summary.totalWorks} trab.`
                      : "Sem resumo"}
                  </span>
                  <span role="cell" data-label="Estado">
                    <i className={`admin-status ${clinic.active ? "active" : "inactive"}`}>
                      {clinic.active ? "Ativa" : "Inativa"}
                    </i>
                  </span>
                  <span role="cell" className="admin-row-actions">
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(clinic);
                        setError("");
                        setMode("edit");
                      }}
                    >
                      Consultar / editar
                    </button>
                  </span>
                </div>
              );
            })}
          </div>
        )}
        {!loading && <Pagination {...pagination} label="Clínicas" />}
      </section>

      {(mode === "create" || mode === "edit") && (
        <AdminDialog title="Clínica" busy={busy} close={() => setMode("closed")}>
          <aside className="admin-user-drawer">
            {error && <div role="alert" className="admin-feedback error">{error}</div>}

            <ClinicForm
              key={`${mode}-${selected?.id || "new"}`}
              mode={mode}
              initial={mode === "edit" && selected ? fromClinic(selected) : emptyForm()}
              reportRow={selected ? reportsById[selected.id] : undefined}
              busy={busy}
              onCancel={() => {
                setMode("closed");
                setSelected(null);
              }}
              onSubmit={save}
            />
          </aside>
        </AdminDialog>
      )}
    </div>
  );
}