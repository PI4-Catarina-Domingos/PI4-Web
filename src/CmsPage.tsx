import { useEffect, useRef, useState } from "react"
import { adminRequest } from "./adminUsers"
import { contentError, defaultSite, type SiteContent } from "./website/content"
import SiteView from "./website/SiteView"
import CmsEditor from "./CmsEditor"
import "./CmsPage.css"

const endpoint = "/api/v1/admin/site"
const labels = { save: "Rascunho", publish: "Publicação", restore: "Restauro" }
type Action = keyof typeof labels
type SiteState = {
  version: number
  publishedVersion: number | null
  content: SiteContent | null
  history: { version: number; action: Action; createdAt: string; authorId: string }[]
}

function Preview({ site, label, close }: { site: SiteContent; label: string; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} className="cms-preview" aria-label="Pré-visualização do website"
    onCancel={event => { event.preventDefault(); close() }}>
    <div className="cms-preview-bar">
      <strong>Pré-visualização · {label}</strong>
      <button className="btn btn-primary" onClick={close}>Fechar</button>
    </div>
    <SiteView site={site} preview />
  </dialog>
}

export default function CmsPage() {
  const [snapshot, setSnapshot] = useState<SiteState | null>(null)
  const [draft, setDraft] = useState(defaultSite)
  const [preview, setPreview] = useState<{ site: SiteContent; label: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const dirty = draft !== (snapshot?.content ?? defaultSite)
  const locked = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    void reload(controller.signal)
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  function receive(data: SiteState) {
    if (!Number.isSafeInteger(data?.version) || !Array.isArray(data.history) ||
      (data.content !== null && contentError(data.content))) throw new Error("A resposta do website é inválida.")
    setSnapshot(data)
    setDraft(data.content ?? defaultSite)
  }

  async function reload(signal?: AbortSignal) {
    if (dirty && !window.confirm("Descartar alterações locais e carregar a última versão?")) return
    setBusy(true)
    setError("")
    setMessage("")
    try {
      const { data } = await adminRequest<{ data: SiteState }>(endpoint, { signal })
      if (!signal?.aborted) receive(data)
    } catch (reason) {
      if (!signal?.aborted) setError(reason instanceof Error ? reason.message : "Não foi possível carregar o website.")
    } finally {
      if (!signal?.aborted) setBusy(false)
    }
  }

  async function run(operation: () => Promise<void>) {
    if (locked.current || busy) return
    locked.current = true
    setBusy(true)
    setMessage("")
    setError("")
    try {
      await operation()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível concluir a operação.")
    } finally {
      setBusy(false)
      locked.current = false
    }
  }

  function write(action: Action, sourceVersion?: number) {
    if (!snapshot) return
    if (action === "publish" && (dirty || !snapshot.content ||
      !window.confirm("Publicar o rascunho guardado? O conteúdo visível ficará acessível a qualquer visitante."))) return
    if (action === "restore" && !window.confirm("Substituir o rascunho pela versão " + sourceVersion +
      "? As alterações locais serão descartadas. O website público mantém a publicação atual.")) return
    void run(async () => {
      if (action === "save") {
        const validation = contentError(draft, true)
        if (validation) throw new Error(validation)
      }
      const body = JSON.stringify({ action, version: snapshot.version, sourceVersion,
        content: action === "save" ? draft : undefined })
      if (new TextEncoder().encode(body).length > 64 * 1024) throw new Error("O conteúdo ultrapassa o limite de 64 KiB.")
      const { data } = await adminRequest<{ data: SiteState }>(endpoint, { method: "POST", body })
      receive(data)
      setMessage(action === "save" ? "Rascunho guardado." : action === "publish" ?
        "Website publicado." : "Versão restaurada como novo rascunho.")
    })
  }

  function showRevision(version: number) {
    void run(async () => {
      const { data } = await adminRequest<{ data: SiteContent }>(endpoint + "/revisions/" + version)
      if (contentError(data)) throw new Error("Não foi possível ler a revisão.")
      setPreview({ site: data, label: "Versão " + version })
    })
  }

  return <div className="page cms-page">
    <div className="page-title">
      <div>
        <p className="eyebrow">CONTEÚDO PÚBLICO</p>
        <h1>Website</h1>
        {snapshot && <p>{snapshot.publishedVersion == null ? "Sem publicação" : "Versão pública " + snapshot.publishedVersion}
          {" · "}Revisão {snapshot.version}{dirty && " · Alterações por guardar"}</p>}
      </div>
      <div className="cms-actions">
        <button className="btn btn-secondary" disabled={busy} onClick={() => reload()}>Recarregar</button>
        {snapshot && <>
          <button className="btn btn-secondary" disabled={busy}
            onClick={() => setPreview({ site: draft, label: "Rascunho" })}>Pré-visualizar</button>
          <button className="btn btn-secondary" disabled={busy || (!dirty && !!snapshot.content)}
            onClick={() => write("save")}>Guardar rascunho</button>
          <button className="btn btn-primary" disabled={busy || dirty || !snapshot.content ||
            snapshot.publishedVersion === snapshot.version} onClick={() => write("publish")}>Publicar</button>
        </>}
      </div>
    </div>
    <div className="cms-status">
      {error && <p role="alert">{error}</p>}
      <p role="status">{busy ? "A comunicar com o servidor…" : message}</p>
    </div>
    {snapshot && <fieldset className="cms-body" disabled={busy}>
      <p>Use apenas texto simples e ficheiros autorizados para divulgação. Exclua dados de pacientes, documentos clínicos e metadados pessoais.</p>
      <CmsEditor key={snapshot.version} site={draft} change={next => { setDraft(next); setMessage(""); setError("") }} run={run} />
      <h2>Histórico de revisões</h2>
      {!snapshot.history.length && <p>O histórico começa ao guardar o primeiro rascunho.</p>}
      <ol className="cms-history">
        {snapshot.history.map(entry => <li key={entry.version}>
          <div><strong>{labels[entry.action]} · v{entry.version}</strong>{" · "}
            <time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString("pt-PT")}</time>
            <small>Autor {entry.authorId}</small>
          </div>
          <div className="cms-actions">
            <button className="btn btn-secondary" onClick={() => showRevision(entry.version)}>Ver versão {entry.version}</button>
            <button className="btn btn-secondary" disabled={entry.version === snapshot.version}
              onClick={() => write("restore", entry.version)}>Restaurar versão {entry.version}</button>
          </div>
        </li>)}
      </ol>
    </fieldset>}
    {preview && <Preview {...preview} close={() => setPreview(null)} />}
  </div>
}
