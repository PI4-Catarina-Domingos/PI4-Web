import { useId, useRef, useEffect, useLayoutEffect, useState, type ReactNode } from "react"
/** Native focus containment and Escape handling for administrative forms. */
export function AdminDialog({ title, busy, close, children }: {
  title: string
  busy: boolean
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const trigger = document.activeElement
    const node = ref.current!
    node.showModal?.()
    return () => {
      node.close?.()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="admin-drawer-backdrop"
      onCancel={event => {
        event.preventDefault()
        if (!busy) close()
      }}
      onMouseDown={event => {
        if (event.target === event.currentTarget && !busy) close()
      }}
    >
      {children}
    </dialog>
  )
}

export function Drawer({
  title,
  children,
  close,
  busy = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  busy?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal?.()
    return () => dialog.close?.()
  }, [])
  return (
    <dialog
      ref={ref}
      className="os-drawer"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
    >
      <header>
        <div>
          <small>CATARINA DOMINGOS / LAB</small>
          <h2 id={id}>{title}</h2>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={busy}
          onClick={close}
        >
          Fechar ×
        </button>
      </header>
      {children}
    </dialog>
  )
}
export function Reference({ id }: { id: string }) {
  return (
    <details className="os-reference">
      <summary>Referência · {id.slice(0, 8).toUpperCase()}</summary>
      <code>{id}</code>
    </details>
  )
}
export function FileUpload({
  busy,
  send,
  fail,
}: {
  busy: boolean
  send: (f: File) => void
  fail: (m: string) => void
}) {
  const [over, setOver] = useState(false)
  function pick(files: FileList | null) {
    if (busy || !files?.length) return
    if (files.length !== 1) return fail("Selecione um ficheiro de cada vez.")
    const file = files[0]
    if (!/\.(pdf|jpe?g|png|stl)$/i.test(file.name))
      return fail("Formato não suportado.")
    if (!file.size || file.size > 50 * 1024 * 1024)
      return fail("Escolha um ficheiro não vazio até 50 MB.")
    send(file)
  }
  return (
    <label
      className="os-drop"
      data-over={over}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(!busy)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        pick(e.dataTransfer.files)
      }}
    >
      <input
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.stl"
        disabled={busy}
        onChange={(e) => {
          pick(e.target.files)
          e.target.value = ""
        }}
      />
      <strong>Selecionar ou largar um ficheiro</strong>
      <small>PDF, JPG, PNG ou STL · até 50 MB · acesso privado</small>
    </label>
  )
}
