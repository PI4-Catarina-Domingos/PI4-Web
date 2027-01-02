import { useEffect, useRef, useState } from "react";
import {
  AdminApiError,
  type ClinicRecord,
  type ClinicReportsPayload,
  getClinicReports,
  listClinics,
} from "./clinicsApi";

const formatDate = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("pt-PT", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

const formatMonth = (month: string) => {
  const [year, monthNumber] = month.split("-");
  if (!year || !monthNumber) return month;
  const date = new Date(Number(year), Number(monthNumber) - 1, 1);
  if (Number.isNaN(date.getTime())) return month;
  return new Intl.DateTimeFormat("pt-PT", {
    month: "long",
    year: "numeric",
  }).format(date);
};

const errorMessage = (cause: unknown) =>
  cause instanceof AdminApiError
    ? cause.message
    : "Não foi possível carregar os relatórios das clínicas.";

export default function ClinicReportsPage() {
  const [clinics, setClinics] = useState<ClinicRecord[]>([]);
  const [reports, setReports] = useState<ClinicReportsPayload | null>(null);
  const [clinicId, setClinicId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [clinicsError, setClinicsError] = useState("");
  const [reportsError, setReportsError] = useState("");
  const reportRevision = useRef(0);

  useEffect(() => {
    let active = true;
    setClinicsError("");
    void listClinics()
      .then((rows) => {
        if (active) setClinics(rows);
      })
      .catch((cause: unknown) => {
        if (active) setClinicsError(errorMessage(cause));
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const revision = ++reportRevision.current;
    setLoading(true);
    setReportsError("");
    void getClinicReports({
      clinicId: clinicId || undefined,
      from: from || undefined,
      to: to || undefined,
    })
      .then((payload) => {
        if (revision === reportRevision.current) setReports(payload);
      })
      .catch((cause: unknown) => {
        if (revision === reportRevision.current) {
          setReports(null);
          setReportsError(errorMessage(cause));
        }
      })
      .finally(() => {
        if (revision === reportRevision.current) setLoading(false);
      });
  }, [clinicId, from, to]);

  const clearFilters = () => {
    setClinicId("");
    setFrom("");
    setTo("");
  };

  const summary = reports?.summary ?? [];
  const totalOrders = summary.reduce((total, row) => total + row.totalOrders, 0);
  const totalWorks = summary.reduce((total, row) => total + row.totalWorks, 0);
  const totalDoctors = summary.reduce(
    (total, row) => total + row.distinctDoctors,
    0,
  );
  const totalPatients = summary.reduce(
    (total, row) => total + row.distinctPatients,
    0,
  );
  const hasFilters = Boolean(clinicId || from || to);

  return (
    <div className="page admin-users-page">
      <div className="page-title">
        <div>
          <p className="eyebrow">RELATÓRIOS / CLIENTES E CLÍNICAS</p>
          <h1>Relatórios das clínicas</h1>
          <p>
            Os totais somam as clínicas selecionadas. Os médicos contam por associação ativa.
            Os pacientes contam por nome distinto nas encomendas de cada clínica durante o período.
          </p>
        </div>
        <button
          type="button"
          className="admin-button secondary"
          onClick={clearFilters}
          disabled={!hasFilters}
        >
          Limpar filtros
        </button>
      </div>

      {(clinicsError || reportsError) && (
        <div className="admin-feedback error" role="alert">
          {clinicsError && <p>{clinicsError}</p>}
          {reportsError && <p>{reportsError}</p>}
        </div>
      )}

      <section className="panel admin-users-panel clinic-report-filters">
        <div className="admin-user-filters">
          <label>
            <span>Clínica</span>
            <select
              value={clinicId}
              onChange={(event) => setClinicId(event.target.value)}
            >
              <option value="">Todas as clínicas</option>
              {clinics.map((clinic) => (
                <option key={clinic.id} value={clinic.id}>
                  {clinic.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Desde</span>
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(event) => setFrom(event.target.value)}
            />
          </label>
          <label>
            <span>Até</span>
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(event) => setTo(event.target.value)}
            />
          </label>
        </div>
      </section>

      {loading ? (
        <div className="admin-state">A carregar relatórios…</div>
      ) : reports ? (
        <>
          <div className="clinic-report-period">
            <span>Período aplicado</span>
            <b>
              {reports.filters.from || reports.filters.to
                ? `${reports.filters.from || "Início"} — ${reports.filters.to || "Atual"}`
                : "Todo o histórico"}
            </b>
          </div>

          <div className="admin-user-kpis">
            <div>
              <small>Encomendas</small>
              <strong>{totalOrders}</strong>
            </div>
            <div>
              <small>Trabalhos</small>
              <strong>{totalWorks}</strong>
            </div>
            <div>
              <small>Médicos</small>
              <strong>{totalDoctors}</strong>
            </div>
            <div>
              <small>Nomes de pacientes</small>
              <strong>{totalPatients}</strong>
            </div>
          </div>

          <section className="panel admin-users-panel clinic-report-section">
            <div className="page-title">
              <div>
                <p className="eyebrow">RESUMO POR CLÍNICA</p>
                <h2>Atividade registada</h2>
              </div>
            </div>
            {summary.length === 0 ? (
              <div className="admin-state">
                <b>Sem atividade.</b>
                <span>Não existem dados para os filtros selecionados.</span>
              </div>
            ) : (
              <div className="clinic-report-table" role="table">
                <div className="clinic-report-row heading" role="row">
                  <span role="columnheader">Clínica</span>
                  <span role="columnheader">Encomendas</span>
                  <span role="columnheader">Trabalhos</span>
                  <span role="columnheader">Médicos</span>
                  <span role="columnheader">Pacientes</span>
                  <span role="columnheader">Contas</span>
                  <span role="columnheader">Última encomenda</span>
                </div>
                {summary.map((row) => (
                  <div className="clinic-report-row" role="row" key={row.clinicId}>
                    <span role="cell" data-label="Clínica">
                      <b>{row.clinicName}</b>
                      <small>{row.nif || "NIF não indicado"}</small>
                    </span>
                    <span role="cell" data-label="Encomendas">{row.totalOrders}</span>
                    <span role="cell" data-label="Trabalhos">{row.totalWorks}</span>
                    <span role="cell" data-label="Médicos">{row.distinctDoctors}</span>
                    <span role="cell" data-label="Pacientes">{row.distinctPatients}</span>
                    <span role="cell" data-label="Contas">{row.associatedUsers}</span>
                    <span role="cell" data-label="Última encomenda">{row.lastOrderAt ? formatDate(row.lastOrderAt) : "—"}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="clinic-report-grid">
            <section className="panel admin-users-panel clinic-report-section">
              <div className="page-title">
                <div>
                  <p className="eyebrow">DISTRIBUIÇÃO</p>
                  <h2>Por tipo de trabalho</h2>
                </div>
              </div>
              {reports.byWorkType.length === 0 ? (
                <p className="admin-state">Sem tipos de trabalho registados.</p>
              ) : (
                <div className="clinic-report-simple">
                  {reports.byWorkType.map((row) => (
                    <div key={`${row.clinicId}-${row.workType}`}>
                      <span>
                        <b>{row.workType}</b>
                        <small>{row.clinicName}</small>
                      </span>
                      <strong>{row.totalWorks}</strong>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="panel admin-users-panel clinic-report-section">
              <div className="page-title">
                <div>
                  <p className="eyebrow">EVOLUÇÃO</p>
                  <h2>Por mês</h2>
                </div>
              </div>
              {reports.monthly.length === 0 ? (
                <p className="admin-state">Sem atividade mensal registada.</p>
              ) : (
                <div className="clinic-report-simple">
                  {reports.monthly.map((row) => (
                    <div key={`${row.clinicId}-${row.month}`}>
                      <span>
                        <b>{formatMonth(row.month)}</b>
                        <small>{row.clinicName}</small>
                      </span>
                      <strong>
                        {row.totalOrders} ped. · {row.totalWorks} trab.
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}
