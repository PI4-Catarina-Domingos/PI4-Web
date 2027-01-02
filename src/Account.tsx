import { useState, type FormEvent } from "react"
import { getCsrfToken, sessionChannel, type SessionUser } from "./auth"
import LaboratoryLogo from "./LaboratoryLogo"
type Action = "change" | "request" | "reset" | "sessions"
const titles = {
  change: "Alterar palavra-passe",
  request: "Recuperar acesso",
  reset: "Definir palavra-passe",
  sessions: "Terminar outras sessões",
}
function PasswordForm({
  action,
  token,
  exit,
  changed,
}: {
  changed?: () => void
  action: Action
  token?: string
  exit?: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [done, setDone] = useState("")
  const current = action === "change" || action === "sessions"
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    setError("")
    if (data.newPassword !== data.repeat)
      return setError("As palavras-passe não coincidem.")
    delete data.repeat
    if (action === "reset") data.token = token ?? ""
    setBusy(true)
    try {
      const response = await fetch("/api/v1/auth/password/" + action, {
        method: "POST",
        credentials: "same-origin",
        redirect: "error",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": await getCsrfToken(),
        },
        body: JSON.stringify(data),
      })
      const body = await response.json().catch(() => null)
      if (
        !response.ok ||
        !(
          body?.ok === true ||
          (action === "sessions" && typeof body?.revoked === "number")
        )
      ) {
        setError(
          typeof body?.error === "string"
            ? body.error
            : "Operação indisponível. Contacte o laboratório.",
        )
        return
      }
      form.reset()
      if (action === "request")
        setDone(
          "Se existir uma conta ativa para este email, receberá uma ligação válida durante 30 minutos.",
        )
      else if (action === "sessions")
        setDone("Outras sessões terminadas: " + body.revoked)
      else {
        setDone(
          "Palavra-passe alterada. As sessões anteriores foram terminadas.",
        )
        changed?.()
        if ("BroadcastChannel" in window) {
          const c = new BroadcastChannel(sessionChannel)
          c.postMessage("changed")
          c.close()
        }
      }
    } catch {
      setError("Não foi possível contactar o servidor. Tente novamente.")
    } finally {
      setBusy(false)
    }
  }
  return (
    <form
      className={
        current ? "panel form-panel os-password" : "login-card os-password"
      }
      onSubmit={submit}
    >
      <div>
        <p className="eyebrow">Segurança</p>
        <h2>{titles[action]}</h2>
      </div>
      {done ? (
        <>
          <p role="status">{done}</p>
          {action === "sessions" ? (
            <button
              type="button"
              className="text-btn"
              onClick={() => setDone("")}
            >
              Voltar
            </button>
          ) : (
            <a className="btn btn-primary" href={location.pathname}>
              Voltar ao acesso
            </a>
          )}
        </>
      ) : (
        <>
          {action === "request" && (
            <label>
              Email
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                maxLength={254}
              />
            </label>
          )}
          {current && (
            <label>
              Palavra-passe atual
              <input
                type="password"
                name="currentPassword"
                autoComplete="current-password"
                required
                maxLength={1024}
              />
            </label>
          )}
          {(action === "change" || action === "reset") && (
            <>
              <label>
                Nova palavra-passe
                <input
                  type="password"
                  name="newPassword"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={1024}
                  required
                />
              </label>
              <p>
                Use 12 ou mais caracteres, com maiúscula, minúscula, número e
                símbolo. A alteração encerra todas as sessões da conta.
              </p>
              <label>
                Confirmar nova palavra-passe
                <input
                  type="password"
                  name="repeat"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={1024}
                  required
                />
              </label>
            </>
          )}
          {action === "sessions" && (
            <p>
              Esta sessão fica aberta. O acesso nos outros dispositivos termina
              de imediato.
            </p>
          )}
          {error && (
            <p role="alert" className="field-error">
              {error}
            </p>
          )}
          <button disabled={busy} className="btn btn-primary" type="submit">
            {busy
              ? "A processar…"
              : action === "request"
                ? "Pedir ligação"
                : titles[action]}
          </button>
          {exit && (
            <button
              type="button"
              disabled={busy}
              className="text-btn"
              onClick={exit}
            >
              Voltar ao acesso
            </button>
          )}
        </>
      )}
    </form>
  )
}
export function Recovery({ token, exit }: { token?: string; exit: () => void }) {
  return (
    <div className="login-page">
      <div className="login-brand">
        <LaboratoryLogo dark decorative />
        Catarina Domingos
      </div>
      <div className="login-panel">
        <div className="login-copy">
          <p className="eyebrow">Área reservada</p>
          <h1>Acesso seguro</h1>
        </div>
        <PasswordForm
          action={token === undefined ? "request" : "reset"}
          token={token}
          exit={exit}
        />
      </div>
    </div>
  )
}
export default function Account({
  user,
  logout,
  changed,
}: {
  changed: () => void
  user: SessionUser
  logout: () => void
}) {
  return (
    <div className="page">
      <div className="page-title">
        <div>
          <p className="eyebrow">Perfil pessoal</p>
          <h1>A minha conta</h1>
        </div>
        <button className="btn btn-secondary" onClick={logout}>
          Terminar sessão
        </button>
      </div>
      <section className="panel form-panel os-identity">
        <h2>{user.displayName}</h2>
        <p>{user.email}</p>
        <b>{user.role === "CLINIC" ? "Clínica" : user.role === "ADMIN" ? "Administrador" : "Colaborador"}</b>
        {user.role !== "CLINIC" && <p>
          Criar pedidos · {user.permissions.canCreateOrders ? "Sim" : "Não"}　
          Criar trabalhos · {user.permissions.canCreateWorks ? "Sim" : "Não"}
        </p>}
        <small>Perfil e permissões apenas para consulta.</small>
      </section>
      <div className="os-columns">
        <PasswordForm action="change" changed={changed} />
        <PasswordForm action="sessions" />
      </div>
    </div>
  )
}
