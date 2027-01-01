import { Drawer, FileUpload } from "./Clinical";
import { useEffect, useState } from "react";
import Odontogram, { type Dentition } from "./Odontogram";
import Pagination, { usePagination } from "./Pagination";
import { listClinics, type ClinicRecord } from "./clinicas/clinicsApi";
import { type ApiOrder, type ApiOrderSummary, type ApiOrderWork } from "./ordersApi";
import * as operations from "./operationsApi";

const errorText = (e: unknown) => e instanceof Error ? e.message : "Não foi possível concluir a operação.";
const date = (value: string) => new Date(value).toLocaleString("pt-PT");

const ARCH_CODES: Record<Dentition, number[]> = {
  permanent: [
    18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28,
    48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38,
  ],
  primary: [
    55, 54, 53, 52, 51, 61, 62, 63, 64, 65,
    85, 84, 83, 82, 81, 71, 72, 73, 74, 75,
  ],
};

const TOOTH_STATUS_LABELS: Record<operations.ToothStatus, string> = {
  INTERVENED: "Intervencionado",
  PLANNED: "Planeado",
  MISSING: "Ausente",
  COMPLETED: "Concluído",
};

export function useFeatures() {
  const [features, set] = useState<operations.Features>();
  const [error, fail] = useState("");
  const [revision, retry] = useState(0);
  useEffect(() => {
    let current = true;
    fail("");
    operations.capabilities().then(data => { if (current) set(data); })
      .catch(e => { if (current) fail(errorText(e)); });
    return () => { current = false; };
  }, [revision]);
  return { features, error, retry: () => retry(n => n + 1) };
}

export function useOdontogramFeatures(enabled: boolean) {
  const [features, set] = useState<operations.OdontogramFeatures>({
    patientRecords: enabled,
    patientDetails: false,
    odontogram: false,
    odontogramWritesEnabled: false,
  });
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    operations.odontogramCapabilities()
      .then(data => { if (current) set(data); })
      .catch(() => {
        if (current) {
          set({
            patientRecords: true,
            patientDetails: false,
            odontogram: false,
            odontogramWritesEnabled: false,
          });
        }
      });
    return () => { current = false; };
  }, [enabled]);
  return features;
}

export function RecordChoice({ clinic, value, onChange }: {
  clinic: string; value: string; onChange: (id: string) => void;
}) {
  const { features, error, retry: retryFeatures } = useFeatures();
  const [rows, set] = useState<operations.Patient[]>();
  const [failure, fail] = useState("");
  const [revision, retry] = useState(0);
  useEffect(() => {
    if (!features?.patientRecords || !clinic) return;
    let current = true;
    fail(""); set(undefined);
    operations.records(clinic).then(data => { if (current) set(data); })
      .catch(e => { if (current) fail(errorText(e)); });
    return () => { current = false; };
  }, [features, clinic, revision]);
  if (error) return <div className="record-choice"><p role="alert">{error} <button type="button" className="text-btn" onClick={retryFeatures}>Tentar novamente</button></p></div>;
  if (!features?.patientRecords || !clinic) return null;
  return <div className="record-choice"><label><span>Ficha de paciente</span>
    <select value={value} disabled={!rows} onChange={e => onChange(e.target.value)}>
      <option value="">{rows ? "Introduzir o nome" : "A carregar fichas…"}</option>
      {rows?.map(row => <option key={row.id} value={row.id}>{row.name} · {row.id.slice(0,8)}</option>)}
    </select>
  </label>
    {failure && <p role="alert" className="field-error">{failure} <button type="button" className="text-btn" onClick={() => retry(n => n + 1)}>Tentar novamente</button></p>}
    {!rows && !failure && <small role="status">A carregar fichas…</small>}
    {rows?.length === 0 && <small>Não existem fichas para esta clínica.</small>}
  </div>;
}

function PatientOdontogramSection({
  patient,
  editable,
  openOrder,
}: {
  patient: operations.Patient;
  editable: boolean;
  openOrder?: (id: string) => void;
}) {
  const [dentition, setDentition] = useState<Dentition>("permanent");
  const [draft, setDraft] = useState<Array<{ fdiCode: number; status: operations.ToothStatus; notes: string }>>([]);
  const [workTeeth, setWorkTeeth] = useState<operations.WorkToothRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError("");
    setFeedback("");
    operations.getPatientOdontogram(patient.id)
      .then(data => {
        if (!current) return;
        setDraft(data.teeth.map(t => ({ fdiCode: t.fdiCode, status: t.status, notes: t.notes ?? "" })));
        setWorkTeeth(data.workTeeth);
      })
      .catch(e => { if (current) setError(errorText(e)); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [patient.id]);

  function handleSelectionChange(nextArchCodes: number[]) {
    const visibleSet = new Set(ARCH_CODES[dentition]);
    const preserved = draft.filter(item => !visibleSet.has(item.fdiCode));
    const existing = new Map(draft.map(item => [item.fdiCode, item]));
    const updatedVisible = nextArchCodes.map(code =>
      existing.get(code) ?? { fdiCode: code, status: "INTERVENED" as const, notes: "" },
    );
    setDraft([...preserved, ...updatedVisible].sort((a, b) => a.fdiCode - b.fdiCode));
    setFeedback("");
  }

  async function save() {
    if (!editable || saving) return;
    setSaving(true);
    setError("");
    setFeedback("");
    try {
      const updated = await operations.savePatientOdontogram(
        patient.id,
        draft.map(t => ({ fdiCode: t.fdiCode, status: t.status, notes: t.notes.trim() || null })),
      );
      setDraft(updated.teeth.map(t => ({ fdiCode: t.fdiCode, status: t.status, notes: t.notes ?? "" })));
      setWorkTeeth(updated.workTeeth);
      setFeedback("Odontograma guardado.");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fdi-section">
      <div className="patient-section-head">
        <div>
          <h3>Odontograma clínico (FDI)</h3>
          <p>{editable ? "Selecione os dentes e indique o estado ou notas clínicas." : "Consulta dos dentes registados para este paciente."}</p>
        </div>
        <label>
          <span>Dentição</span>
          <select value={dentition} onChange={e => setDentition(e.target.value === "primary" ? "primary" : "permanent")}>
            <option value="permanent">Permanente (32)</option>
            <option value="primary">Decídua (20)</option>
          </select>
        </label>
      </div>

      {error && <p role="alert">{error}</p>}
      {feedback && <p role="status">{feedback}</p>}
      {loading ? (
        <p role="status">A carregar odontograma…</p>
      ) : (
        <>
          <Odontogram
            dentition={dentition}
            selected={draft.map(t => t.fdiCode)}
            onChange={editable ? handleSelectionChange : undefined}
          />

          {draft.length > 0 && (
            <div className="tooth-notes-list">
              <h4>Dentes assinalados ({draft.length})</h4>
              {draft.map(item => (
                <div key={item.fdiCode} className="tooth-note-row">
                  <strong className="mono">{item.fdiCode}</strong>
                  <select
                    aria-label={`Estado do dente ${item.fdiCode}`}
                    value={item.status}
                    disabled={!editable || saving}
                    onChange={e => {
                      const nextStatus = e.target.value as operations.ToothStatus;
                      setDraft(curr => curr.map(t => t.fdiCode === item.fdiCode ? { ...t, status: nextStatus } : t));
                      setFeedback("");
                    }}
                  >
                    {Object.entries(TOOTH_STATUS_LABELS).map(([code, labelText]) => (
                      <option key={code} value={code}>{labelText}</option>
                    ))}
                  </select>
                  <input
                    aria-label={`Nota do dente ${item.fdiCode}`}
                    maxLength={500}
                    disabled={!editable || saving}
                    value={item.notes}
                    placeholder="Observação clínica (opcional)"
                    onChange={e => {
                      const nextNotes = e.target.value;
                      setDraft(curr => curr.map(t => t.fdiCode === item.fdiCode ? { ...t, notes: nextNotes } : t));
                      setFeedback("");
                    }}
                  />
                </div>
              ))}
            </div>
          )}

          {editable && (
            <div className="form-actions">
              <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void save()}>
                {saving ? "A guardar…" : "Guardar odontograma"}
              </button>
            </div>
          )}

          {workTeeth.length > 0 && (
            <div className="tooth-notes-list">
              <h4>Dentes associados a trabalhos</h4>
              {workTeeth.map(ref => (
                <div key={`${ref.workId}-${ref.fdiCode}`} className="tooth-note-row">
                  <strong className="mono">{ref.fdiCode}</strong>
                  <span>{ref.typeName}{ref.notes ? ` · ${ref.notes}` : ""}</span>
                  {openOrder ? (
                    <button type="button" className="text-btn" onClick={() => openOrder(ref.orderId)}>
                      Encomenda {ref.orderId.slice(0, 8)}
                    </button>
                  ) : (
                    <span className="mono">{ref.orderId.slice(0, 8)}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function WorkOdontogramPanel({
  workId,
  editable,
}: {
  workId: string;
  editable: boolean;
}) {
  const [opened, setOpened] = useState(false);
  const [dentition, setDentition] = useState<Dentition>("permanent");
  const [draft, setDraft] = useState<Array<{ fdiCode: number; notes: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!opened) return;
    let current = true;
    setLoading(true);
    setError("");
    operations.getWorkOdontogram(workId)
      .then(data => {
        if (!current) return;
        setDraft(data.teeth.map(t => ({ fdiCode: t.fdiCode, notes: t.notes ?? "" })));
      })
      .catch(e => { if (current) setError(errorText(e)); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [opened, workId, revision]);

  function handleSelectionChange(nextArchCodes: number[]) {
    const visibleSet = new Set(ARCH_CODES[dentition]);
    const preserved = draft.filter(item => !visibleSet.has(item.fdiCode));
    const existing = new Map(draft.map(item => [item.fdiCode, item]));
    const updatedVisible = nextArchCodes.map(code => existing.get(code) ?? { fdiCode: code, notes: "" });
    setDraft([...preserved, ...updatedVisible].sort((a, b) => a.fdiCode - b.fdiCode));
    setFeedback("");
  }

  async function save() {
    if (!editable || saving) return;
    setSaving(true);
    setError("");
    setFeedback("");
    try {
      const updated = await operations.saveWorkOdontogram(
        workId,
        draft.map(t => ({ fdiCode: t.fdiCode, notes: t.notes.trim() || null })),
      );
      setDraft(updated.teeth.map(t => ({ fdiCode: t.fdiCode, notes: t.notes ?? "" })));
      setFeedback("Odontograma do trabalho guardado.");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fdi-section" style={{ marginTop: "10px" }}>
      <div className="op-tools">
        <button type="button" className="text-btn" aria-expanded={opened} onClick={() => setOpened(v => !v)}>
          {opened ? "Fechar odontograma" : "Ver odontograma"}
        </button>
        {opened && (
          <button type="button" className="text-btn" disabled={loading || saving} onClick={() => setRevision(v => v + 1)}>
            Atualizar
          </button>
        )}
      </div>
      {opened && (
        <div className="panel form-panel op-panel" style={{ marginTop: "8px" }}>
          <div className="patient-section-head">
            <label>
              <span>Dentição</span>
              <select value={dentition} onChange={e => setDentition(e.target.value === "primary" ? "primary" : "permanent")}>
                <option value="permanent">Permanente (32)</option>
                <option value="primary">Decídua (20)</option>
              </select>
            </label>
          </div>
          {error && <p role="alert">{error}</p>}
          {feedback && <p role="status">{feedback}</p>}
          {loading ? (
            <p role="status">A carregar odontograma…</p>
          ) : !error && (
            <>
              <Odontogram
                dentition={dentition}
                selected={draft.map(t => t.fdiCode)}
                onChange={editable ? handleSelectionChange : undefined}
              />
              {draft.length > 0 && (
                <div className="tooth-notes-list">
                  {draft.map(item => (
                    <div key={item.fdiCode} className="tooth-note-row">
                      <strong className="mono">{item.fdiCode}</strong>
                      <input
                        aria-label={`Nota do dente ${item.fdiCode}`}
                        maxLength={500}
                        disabled={!editable || saving}
                        value={item.notes}
                        placeholder="Indicação técnica do dente (opcional)"
                        onChange={e => {
                          const nextNotes = e.target.value;
                          setDraft(curr => curr.map(t => t.fdiCode === item.fdiCode ? { ...t, notes: nextNotes } : t));
                          setFeedback("");
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}
              {editable && (
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" disabled={saving} onClick={() => void save()}>
                    {saving ? "A guardar…" : "Guardar odontograma"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function PatientRegistry({ clinic, openOrder }: {
  clinic?: string; openOrder?: (id: string) => void;
}) {
  const { features, error: featureError } = useFeatures();
  const odontoFeatures = useOdontogramFeatures(Boolean(features?.patientRecords));
  const [items, setItems] = useState<operations.Patient[]>();
  const [clinics, setClinics] = useState<ClinicRecord[]>([]);
  const [selected, select] = useState<operations.Patient>();
  const [inspected, inspect] = useState<operations.Patient | null>(null);
  const [clinicId, setClinic] = useState("");
  const [name, rename] = useState("");
  const [gender, setGender] = useState<"" | operations.PatientGender>("");
  const [age, setAge] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [nif, setNif] = useState("");
  const [notes, setNotes] = useState("");
  const [error, fail] = useState("");
  const [feedback, notify] = useState("");
  const [query, search] = useState("");
  const [genderFilter, setGenderFilter] = useState("");
  const [saving, busy] = useState(false);
  const [revision, refresh] = useState(0);
  const [links, showLinks] = useState<ApiOrderSummary[]>();
  const [editing, edit] = useState(false);
  const [pendingStatus, askStatus] = useState<operations.Patient>();
  const [linked, link] = useState("");

  useEffect(() => {
    if (!features?.patientRecords) return;
    let current = true;
    Promise.all([operations.records(clinic), clinic ? [] : listClinics()])
      .then(([rows, options]) => {
        if (!current) return;
        setItems(rows);
        setClinics(options);
        setInspectedSafe(rows);
      }).catch(e => { if (current) fail(errorText(e)); });
    return () => { current = false; };
    function setInspectedSafe(rows: operations.Patient[]) {
      inspect(curr => curr ? rows.find(r => r.id === curr.id) ?? null : null);
    }
  }, [clinic, features, revision]);

  useEffect(() => {
    if (!linked) return;
    let current = true;
    operations.patientOrders(linked).then(rows => { if (current) showLinks(rows); })
      .catch(e => { if (current) fail(errorText(e)); });
    return () => { current = false; };
  }, [linked]);

  const visible = items?.filter(row => {
    const q = query.trim().toLowerCase();
    const matchesQuery = !q || [row.name, row.id, row.nif ?? "", row.email ?? "", row.phone ?? ""]
      .join(" ").toLowerCase().includes(q);
    const matchesGender = !genderFilter || row.gender === genderFilter;
    return matchesQuery && matchesGender;
  });
  const { items: records, pagination } = usePagination(visible ?? [], JSON.stringify([query, genderFilter]));
  if (featureError) return <p role="alert">{featureError}</p>;
  if (!features?.patientRecords) return null;

  function reset() {
    select(undefined);
    rename("");
    setClinic("");
    setGender("");
    setAge("");
    setBirthDate("");
    setPhone("");
    setEmail("");
    setNif("");
    setNotes("");
  }

  function closeEditor(){ reset(); fail(""); edit(false); }
  function loadForEdit(row: operations.Patient) {
    edit(true); fail("");
    select(row);
    rename(row.name);
    setClinic(row.clinicId);
    setGender(row.gender ?? "");
    setAge(row.age != null ? String(row.age) : "");
    setBirthDate(row.birthDate ?? "");
    setPhone(row.phone ?? "");
    setEmail(row.email ?? "");
    setNif(row.nif ?? "");
    setNotes(row.notes ?? "");
    notify("");
  }

  function buildDetails(forEdit: boolean): operations.PatientDetailsInput {
    const parsedAge = age.trim() === "" ? (forEdit ? null : undefined) : Number(age.trim());
    return {
      gender: gender || (forEdit ? null : undefined),
      age: parsedAge,
      birthDate: birthDate.trim() || (forEdit ? null : undefined),
      phone: phone.trim() || (forEdit ? null : undefined),
      email: email.trim() || (forEdit ? null : undefined),
      nif: nif.trim() || (forEdit ? null : undefined),
      notes: notes.trim() || (forEdit ? null : undefined),
    };
  }

  async function save(change?: operations.Patient) {
    if (saving) return;
    busy(true); fail(""); notify("");
    try {
      if (change) {
        await operations.editRecord(change, { active: !change.active });
      } else if (selected) {
        await operations.editRecord(selected, {
          name: name.trim(),
          ...(odontoFeatures.patientDetails ? buildDetails(true) : {}),
        });
      } else {
        await operations.register(
          name.trim(),
          clinicId,
          odontoFeatures.patientDetails ? buildDetails(false) : undefined,
        );
      }
      closeEditor(); notify("Ficha guardada."); refresh(v => v + 1);
    } catch (e) { fail(errorText(e)); }
    finally { busy(false); }
  }

  const showDetailsUI = odontoFeatures.patientDetails;
  const showOdontoUI = odontoFeatures.odontogram;

  return <section className="panel form-panel op-panel">
    <div className="os-bar"><h2>Fichas de pacientes</h2>
      {!clinic && <button className="btn btn-primary" onClick={()=>{reset();fail("");notify("");edit(true)}}>Nova ficha</button>}
    </div>
    {pendingStatus && <Drawer title={pendingStatus.active?"Desativar ficha?":"Ativar ficha?"} busy={saving} close={()=>askStatus(undefined)}>
      <p>{pendingStatus.name} · {pendingStatus.id.slice(0,8)}</p>
      <button className="btn btn-primary" disabled={saving} onClick={()=>{askStatus(undefined);void save(pendingStatus)}}>Confirmar alteração</button>
    </Drawer>}
    {!clinic && editing && <Drawer title={selected?"Editar ficha":"Nova ficha"} busy={saving} close={closeEditor}>
    <form onSubmit={event => { event.preventDefault(); void save(); }}>
      <div className="form-grid">
        <h3 className="full-field">Associação à clínica · obrigatória</h3>
        <label>Clínica<select required disabled={!!selected || saving} value={clinicId} onChange={e => setClinic(e.target.value)}>
          <option value="">Escolher clínica</option>
          {clinics.filter(c => c.active || c.id === clinicId).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select></label>
        <h3 className="full-field">Identificação</h3>
        <label>Nome do paciente · obrigatório<input required maxLength={200} disabled={saving} value={name} onChange={e => rename(e.target.value)} /></label>
        {showDetailsUI && <>
          <h3 className="full-field">Informação complementar · opcional</h3>
          <label>Sexo
            <select disabled={saving} value={gender} onChange={e => setGender(e.target.value as "" | operations.PatientGender)}>
              <option value="">Não indicado</option>
              <option value="Feminino">Feminino</option>
              <option value="Masculino">Masculino</option>
              <option value="Outro">Outro</option>
            </select>
          </label>
          <label>Idade
            <input type="number" min={0} max={130} disabled={saving} value={age} onChange={e => setAge(e.target.value)} placeholder="Ex.: 45" />
          </label>
          <label>Data de nascimento
            <input type="date" disabled={saving} value={birthDate} onChange={e => setBirthDate(e.target.value)} />
          </label>
          <label>NIF
            <input maxLength={9} pattern="[0-9]{9}" disabled={saving} value={nif} onChange={e => setNif(e.target.value)} placeholder="9 dígitos" />
          </label>
          <h3 className="full-field">Contactos · opcionais</h3>
          <label>Telefone
            <input maxLength={30} disabled={saving} value={phone} onChange={e => setPhone(e.target.value)} placeholder="+351 9xx xxx xxx" />
          </label>
          <label>Email
            <input type="email" maxLength={254} disabled={saving} value={email} onChange={e => setEmail(e.target.value)} placeholder="paciente@exemplo.pt" />
          </label>
          <label className="full-field">Notas clínicas · opcionais
            <textarea maxLength={4000} disabled={saving} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Alergias, oclusão, notas protéticas..." />
          </label>
        </>}
      </div>
      <div className="form-actions">
        {error && <p role="alert">{error}</p>}
        <button className="btn btn-primary" disabled={saving || !clinicId || !name.trim()}>
          {selected ? "Guardar ficha" : "Criar ficha"}
        </button>
      </div>
    </form></Drawer>}
    <div className="filters" style={{ marginTop: "10px" }}>
      <label className="filter-search">Pesquisar fichas
        <input type="search" value={query} onChange={e => search(e.target.value)} placeholder="Nome, NIF, contacto ou referência…" />
      </label>
      {showDetailsUI && (
        <label className="filter-control"><span>Sexo</span>
          <select value={genderFilter} onChange={e => setGenderFilter(e.target.value)}>
            <option value="">Todos</option>
            <option value="Feminino">Feminino</option>
            <option value="Masculino">Masculino</option>
            <option value="Outro">Outro</option>
          </select>
        </label>
      )}
    </div>

    {error && !editing && <p role="alert">{error} <button className="text-btn" onClick={() => { reset(); fail(""); refresh(v => v + 1); }}>Atualizar</button></p>}
    {feedback && <p role="status">{feedback}</p>}
    {!visible && !error ? <p>A carregar…</p> : visible?.length === 0 ? <p>Sem fichas para mostrar.</p> :
      <div className="table-wrap os-records"><table><thead><tr>
        <th>Nome e referência</th>
        {showDetailsUI && <th>Demografia / NIF</th>}
        {showDetailsUI && <th>Contactos</th>}
        {!clinic && <th>Clínica</th>}
        <th>Ações</th>
      </tr></thead>
        <tbody>{records.map(row => <tr key={row.id}>
          <td data-label="Paciente">{row.name} {!row.active && "· Inativa"}<small className="mono">{row.id.slice(0,8)}</small></td>
          {showDetailsUI && <td data-label="Dados">
            {[row.age != null ? `${row.age} anos` : null, row.gender].filter(Boolean).join(" · ") || "—"}
            {row.nif && <small className="mono">NIF {row.nif}</small>}
          </td>}
          {showDetailsUI && <td data-label="Contactos">
            {row.phone || "—"}
            {row.email && <small>{row.email}</small>}
          </td>}
          {!clinic && <td data-label="Clínica">{clinics.find(c => c.id === row.clinicId)?.name}</td>}
          <td><div className="op-tools">
            {clinic && (
              <button className="text-btn" onClick={() => { showLinks(undefined); link(row.id === linked ? "" : row.id); }}>
                {linked === row.id ? "Fechar" : "Ver encomendas"}
              </button>
            )}
            {(showDetailsUI || showOdontoUI) && (
              <button className="text-btn" onClick={() => inspect(curr => curr?.id === row.id ? null : row)}>
                {inspected?.id === row.id ? "Fechar ficha" : "Ficha e odontograma"}
              </button>
            )}
            {!clinic && <>
              <button disabled={saving} className="text-btn" onClick={() => loadForEdit(row)}>Editar</button>
              <button disabled={saving} className="text-btn" onClick={() => askStatus(row)}>{row.active ? "Desativar" : "Ativar"}</button>
              <button className="text-btn" onClick={() => { showLinks(undefined); link(row.id === linked ? "" : row.id); }}>
                {linked === row.id ? "Fechar" : "Ver encomendas"}
              </button>
            </>}
          </div>{linked === row.id && <div>
            {!links && !error && <p>A carregar…</p>}
            {links?.length === 0 && <p>Sem encomendas associadas.</p>}
            {links?.map(order => <p key={order.id}>
              {openOrder ? <button className="text-btn" onClick={() => openOrder(order.id)}>{order.id.slice(0,8)}</button> : order.id.slice(0,8)}
              {" · "}{order.status} · {date(order.createdAt)}
            </p>)}
          </div>}</td>
        </tr>)}</tbody>
      </table></div>}
    <Pagination {...pagination} label="Fichas de pacientes" />

    {inspected && (
      <article className="patient-detail-card" aria-label={`Ficha clínica de ${inspected.name}`}>
        <div className="patient-section-head">
          <div>
            <p className="eyebrow">FICHA CLÍNICA · {inspected.id.slice(0, 8)}</p>
            <h3>{inspected.name}</h3>
            {!clinic && <p>{clinics.find(c => c.id === inspected.clinicId)?.name || "Clínica associada"}</p>}
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => inspect(null)}>Fechar ficha</button>
        </div>

        {showDetailsUI && (
          <div className="patient-meta-grid">
            <div><small>Sexo</small><b>{inspected.gender || "—"}</b></div>
            <div><small>Idade</small><b>{inspected.age != null ? `${inspected.age} anos` : "—"}</b></div>
            <div><small>Nascimento</small><b>{inspected.birthDate || "—"}</b></div>
            <div><small>NIF</small><b className="mono">{inspected.nif || "—"}</b></div>
            <div><small>Telefone</small><b>{inspected.phone || "—"}</b></div>
            <div><small>Email</small><b>{inspected.email || "—"}</b></div>
            {inspected.notes && <div className="full-field"><small>Notas clínicas</small><p>{inspected.notes}</p></div>}
          </div>
        )}

        {showOdontoUI && (
          <PatientOdontogramSection
            patient={inspected}
            editable={!clinic && odontoFeatures.odontogramWritesEnabled === true}
            openOrder={openOrder}
          />
        )}
      </article>
    )}
  </section>;
}

export function EligibilityPanel() {
  const [query, search] = useState("");
  const [rows, set] = useState<operations.Eligibility[]>();
  const [error, fail] = useState("");
  const [saving, busy] = useState(false);
  useEffect(() => {
    let current = true;
    operations.team().then(data => { if (current) set(data); }).catch(e => { if (current) fail(errorText(e)); });
    return () => { current = false; };
  }, []);
  const filtered = (rows ?? []).filter(row =>
    (row.name + " " + row.id).toLowerCase().includes(query.trim().toLowerCase()));
  const { items, pagination } = usePagination(filtered, query);
  async function change(row: operations.Eligibility) {
    if (saving || !window.confirm("Alterar o acesso de " + row.name + " à fila de trabalhos?")) return;
    busy(true); fail("");
    try {
      const updated = await operations.setEligible(row.id, !row.eligible);
      set(current => current?.map(item => item.id === row.id ? { ...item, ...updated } : item));
    } catch (e) { fail(errorText(e)); }
    finally { busy(false); }
  }
  return <details className="panel form-panel op-panel">
    <summary>Colaboradores elegíveis para a fila de trabalhos</summary>
    {error && <p role="alert">{error}</p>}
    {!rows && !error && <p>A carregar equipa…</p>}
    {!!rows?.length && <label>Pesquisar equipa<input type="search" value={query} onChange={event => search(event.target.value)} /></label>}
    {rows && !filtered.length && <p>{query ? "Sem resultados." : "Sem colaboradores ativos."}</p>}
    {items.map(row => <label key={row.id} className="op-tools">
      <input type="checkbox" checked={row.eligible} disabled={saving} onChange={() => void change(row)}/>
      {row.name} · {row.id.slice(0,8)}
    </label>)}
    <Pagination {...pagination} label="Colaboradores elegíveis" />
  </details>;
}


const labels: Record<string,string> = {
  AVAILABLE: "Disponível", BLOCKED: "Por iniciar", IN_PROGRESS: "Em curso", PAUSED: "Em pausa",
  COMPLETED: "Concluída", CLAIM: "Etapa assumida", START: "Início", PAUSE: "Pausa",
  RESUME: "Retoma", COMPLETE: "Conclusão", FORWARD: "Encaminhamento", NEXT_AVAILABLE: "Próxima etapa disponível",
};

function duration(seconds: number) {
  const values = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  return values.map(value => String(value).padStart(2, "0")).join(":");
}

export function ExecutionSummary({ stages, executions }: {
  stages: ApiOrderWork["stages"]; executions: operations.Execution[];
}) {
  if (!executions.length) return <p>Ainda não existem execuções.</p>;
  const active = executions.reduce((total, e) => total + (e.activeSeconds ?? 0), 0);
  const completed = executions.filter(e => e.status === "COMPLETED").length;
  return <section className="work-times">
    <h3>Execução das etapas</h3>
    <p>{completed} de {executions.length} concluídas · Tempo ativo total {duration(active)}</p>
    <progress aria-label="Etapas concluídas" max={executions.length} value={completed} />
    <ol className="os-timeline">{executions.map(e => <li key={e.id} data-status={e.status}>
      <b>{stages?.find(s => s.id === e.stageId)?.name}</b> <span className="badge">{labels[e.status] || e.status}</span>
      {e.assigneeId && <p title={e.assigneeId}>Responsável · {e.assigneeId.slice(0,8)}</p>}
      {e.startedAt && <p>Início · {date(e.startedAt)}</p>}
      {e.pausedAt && <p>Pausa · {date(e.pausedAt)} {e.pauseReason && " · " + e.pauseReason}</p>}
      {e.completedAt && <p>Conclusão · {date(e.completedAt)}</p>}
      {e.activeSeconds != null && <p>Tempo ativo · {duration(e.activeSeconds)}</p>}
    </li>)}</ol>
    <small>Tempos calculados pelo servidor no momento da consulta, excluindo pausas.</small>
  </section>;
}

export function EventHistory({events}:{events:operations.WorkEvent[]}) {
  return <details><summary>Histórico ({events.length})</summary>
    {events.length===0 && <p>Sem eventos registados.</p>}
    <ol className="os-timeline">{[...events].sort((a,b)=>Date.parse(a.occurredAt)-Date.parse(b.occurredAt)).map(event =>
      <li key={event.id}><b>{labels[event.operation] || event.operation}</b>
        <p>{date(event.occurredAt)} · {event.actorId.slice(0,8)}</p>
        {event.reason && <p>{event.reason}</p>}
      </li>)}</ol>
  </details>
}

function WorkPanel({work}: { work: ApiOrderWork }) {
  const [detail, show] = useState<Awaited<ReturnType<typeof operations.progress>>>();
  const [failure, fail] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [opened, open] = useState(false);
  const [revision, refresh] = useState(0);
  useEffect(() => {
    if (!opened) return;
    let current = true;
    fail(""); show(undefined);
    operations.progress(work.id).then(result => { if (current) show(result); })
      .catch(e => { if (current) fail(errorText(e)); });
    return () => { current = false; };
  }, [work.id, revision, opened]);

  const [success,confirm]=useState("");
  async function submit(file?: File) {
    confirm("");
    if (busy) return;
    setBusy(true); fail("");
    try {
      if (file) await operations.upload(work.id, file);
      else { await operations.addNote(work.id, text.trim()); setText(""); }
      confirm(file?"Documento enviado.":"Nota guardada.");
      refresh(v => v + 1);
    } catch (e) { fail(errorText(e)); }
    finally { setBusy(false); }
  }

  return <section className="panel form-panel op-panel">
    <div className="op-tools">
      <button className="text-btn" aria-expanded={opened} onClick={() => open(!opened)}>
        {opened ? "Fechar" : "Acompanhar"} · {work.typeName} · {work.id.slice(0,8)}
      </button>
      {opened && <button className="text-btn" disabled={busy} onClick={() => refresh(v => v + 1)}>Atualizar</button>}
    </div>
    {opened && <>
      {failure && <p role="alert">{failure}</p>}
      {success && <p role="status">{success}</p>}
      {!failure && !detail && <p role="status">A carregar execução…</p>}
      {detail && <>
        <ExecutionSummary stages={work.stages} executions={detail.executions} />
        <EventHistory events={detail.events}/>
        <h3>Notas internas</h3>
        {!detail.notes.length && <p>Sem notas internas.</p>}
        {[...detail.notes].sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt)).map(note => <div className="os-note" key={note.id}>
          <small>{note.authorName} · {date(note.createdAt)}</small><p>{note.content}</p>
        </div>)}
        <form onSubmit={event => { event.preventDefault(); void submit(); }}>
          <label>Nova nota<textarea value={text} maxLength={4000} required disabled={busy} onChange={event => setText(event.target.value)} /></label>
          <button className="btn btn-secondary" disabled={busy || !text.trim()}>Guardar nota</button>
        </form>
        <h3>Documentos privados</h3>
        {!detail.documents.length && <p>Sem documentos anexados.</p>}
        {detail.documents.map(doc => <p className="os-file" key={doc.id}>
          <a download href={"/api/v1/works/" + work.id + "/documents/" + doc.id}>{doc.name}</a> · {doc.authorName} · {doc.mediaType} · {Math.ceil(doc.sizeBytes/1024)} KB · {date(doc.createdAt)}
        </p>)}
        <FileUpload busy={busy} fail={message=>{confirm("");fail(message)}} send={file=>void submit(file)}/>
        {busy && <p role="status">A guardar…</p>}
      </>}
    </>}
  </section>;
}

export function OrderProgress({order, onChange, saving, setSaving, onStart, onRefresh}: {
  order: ApiOrder; onChange: (value: ApiOrder) => void; saving: boolean; setSaving: (value:boolean) => void; onStart?: () => void; onRefresh?: () => void;
}) {
  const { features, error, retry } = useFeatures();
  const [failure, fail] = useState("");
  if (error) return <p role="alert">{error} <button type="button" className="text-btn" onClick={retry}>Tentar novamente</button></p>;
  if (!features) return <p role="status">A carregar o fluxo do pedido…</p>;
  if (!features?.workflow) return null;
  const next = order.status === "Novo" ? "Por aceitar" : order.status === "Por aceitar" ? "Aceite" : undefined;
  async function advance() {
    if (!next || saving) return;
    if (next === "Aceite" && !window.confirm("Aceitar a encomenda e disponibilizar os trabalhos à equipa? A lista de trabalhos ficará fechada.")) return;
    onStart?.(); setSaving(true); fail("");
    try { onChange(await operations.transition(order.id, next)); }
    catch (e) { fail(errorText(e)); }
    finally { setSaving(false); }
  }
  if (!next) return <>{order.works.map(work => <WorkPanel key={work.id} work={work}/>)}</>;
  return <section className="panel form-panel op-panel">
    <h2>Aceitação</h2>
    {!order.works.length && <p>Adicione um trabalho para poder aceitar esta encomenda.</p>}
    <button type="button" className="btn btn-primary" onClick={() => void advance()} disabled={saving || (!order.works.length && next === "Aceite")}>
      {saving ? "A guardar…" : next === "Aceite" ? "Aceitar encomenda" : "Enviar para aceitação"}
    </button>
    {failure && <div role="alert"><p>{failure}</p>
      {onRefresh && <button type="button" className="text-btn" disabled={saving} onClick={() => { fail(""); onRefresh(); }}>Atualizar pedido</button>}
    </div>}
  </section>;
}
